"use server";

import { db } from "@/lib/db";
import { FeeCategory, LogType } from "@prisma/client";
import { isAdmin } from "@/features/auth/queries/is-admin";
import { getActiveAcademicYear } from "@/features/admin/academic-year/queries/get-active-academic-year";
import { logSuccess } from "@/lib/audit/log-audit-event";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";

/**
 * Maps display name to Prisma FeeCategory enum value
 */
function mapCategoryToEnum(categoryName: string): FeeCategory {
  const categoryMap: Record<string, FeeCategory> = {
    "Tuition Fee": FeeCategory.Tuition_Fee,
    "Lab Fees": FeeCategory.Lab_Fees,
    "Library Fees": FeeCategory.Library_Fees,
    "Transport Fees": FeeCategory.Transport_Fees,
    "Sports Fees": FeeCategory.Sports_Fees,
    "Exam Fees": FeeCategory.Exam_Fees,
    "Admission Fee": FeeCategory.Admission_Fee,
    "Development Fee": FeeCategory.Development_Fee,
    "Hostel Fees": FeeCategory.Hostel_Fees,
    "Mess Fees": FeeCategory.Mess_Fees,
    "Uniform Fees": FeeCategory.Uniform_Fees,
    "Book Fees": FeeCategory.Book_Fees,
    "Activity Fees": FeeCategory.Activity_Fees,
    "Maintenance Fee": FeeCategory.Maintenance_Fee,
    "Other": FeeCategory.Other,
  };
  return categoryMap[categoryName] || FeeCategory.Other;
}

interface FeeComponent {
  id: string;
  name: string;
  amount: number;
  dueDate: Date | string;
}

interface UpdateFeeStructureParams {
  structureId: string;
  name: string;
  components: FeeComponent[];
}

export async function updateFeeStructure({
  structureId,
  name,
  components,
}: UpdateFeeStructureParams) {
  // Check admin access and get auth user
  await isAdmin();
  const auth = await getAuthOrRedirect();
  const academicYear = await getActiveAcademicYear();

  // Validate inputs
  if (!name.trim()) {
    throw new Error("Structure name is required");
  }

  if (components.length === 0) {
    throw new Error("At least one fee component is required");
  }

  // Use a transaction to ensure data consistency
  const result = await db.$transaction(async (tx) => {
    // 1. Get existing structure with categories
    const existingStructure = await tx.feeStructure.findUnique({
      where: { id: structureId },
      include: {
        grade: {
          select: {
            id: true,
            name: true,
          },
        },
        categories: true,
      },
    });

    if (!existingStructure) {
      throw new Error("Fee structure not found");
    }

    // 2. Get all students matching this structure (all sections)
    const students = await tx.student.findMany({
      where: {
        status: "ACTIVE",
        gradeId: existingStructure.gradeId,
      },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        totalBalanceAmount: true,
      },
    });

    // 3. Process category updates
    const existingCategoriesMap = new Map(
      existingStructure.categories.map((cat) => [cat.category, cat])
    );
    const newCategoriesMap = new Map(
      components.map((comp) => [mapCategoryToEnum(comp.name), comp])
    );

    let feesUpdated = 0;
    let feesCreated = 0;
    const updatedCategoryIds: string[] = [];
    const newCategories: FeeComponent[] = [];

    // Process each new category
    for (const component of components) {
      const categoryEnum = mapCategoryToEnum(component.name);
      const existingCategory = existingCategoriesMap.get(categoryEnum);

      if (existingCategory) {
        // Category exists - update it
        const oldAmount = Number(existingCategory.amount);
        const newAmount = component.amount;

        // Check if amount is being decreased
        if (newAmount < oldAmount) {
          throw new Error(
            `Cannot decrease amount for ${component.name}. Current amount: ₹${oldAmount.toLocaleString('en-IN')}, New amount: ₹${newAmount.toLocaleString('en-IN')}. Decreasing amounts is not allowed.`
          );
        }

        // Parse due date if provided
        let dueDate: Date | undefined;
        if (component.dueDate) {
          dueDate = typeof component.dueDate === 'string' 
            ? new Date(component.dueDate) 
            : component.dueDate;
        }

        // Update FeeStructureCategory (including due date if provided)
        const updatedCategory = await tx.feeStructureCategory.update({
          where: { id: existingCategory.id },
          data: {
            amount: newAmount,
            ...(dueDate && { dueDate }),
          },
        });

        updatedCategoryIds.push(existingCategory.id);

        // If amount changed, update all student fees for this category
        if (newAmount !== oldAmount) {
          const amountDifference = newAmount - oldAmount;

          // Update all student fees for this category
          const studentFees = await tx.fee.findMany({
            where: {
              studentId: { in: students.map((s) => s.id) },
              academicYearId: academicYear.id,
              category: categoryEnum,
            },
          });

          // Track balance updates per student to avoid multiple updates
          const studentBalanceUpdates = new Map<string, number>();

          for (const fee of studentFees) {
            // Update fee amount
            await tx.fee.update({
              where: { id: fee.id },
              data: {
                amount: newAmount,
              },
            });

            // Track balance update for this student
            const currentBalanceUpdate = studentBalanceUpdates.get(fee.studentId) || 0;
            studentBalanceUpdates.set(fee.studentId, currentBalanceUpdate + amountDifference);

            feesUpdated++;
          }

          // Update student balances (once per student)
          for (const [studentId, totalDifference] of studentBalanceUpdates.entries()) {
            const student = students.find((s) => s.id === studentId);
            if (student) {
              const currentBalance = Number(student.totalBalanceAmount);
              const newBalance = currentBalance + totalDifference;

              await tx.student.update({
                where: { id: studentId },
                data: {
                  totalBalanceAmount: newBalance,
                },
              });
            }
          }
        }
      } else {
        // New category - will be created after processing updates
        newCategories.push(component);
      }
    }

    // 4. Create new categories and fees for students
    // Track total balance increase per student for new categories
    const studentNewCategoryTotals = new Map<string, number>();

    for (const component of newCategories) {
      const categoryEnum = mapCategoryToEnum(component.name);
      // Use provided due date or default to 30 days from now
      let dueDate: Date;
      if (component.dueDate) {
        dueDate = typeof component.dueDate === 'string' 
          ? new Date(component.dueDate) 
          : component.dueDate;
      } else {
        dueDate = new Date();
        dueDate.setDate(dueDate.getDate() + 30);
      }

      // Create FeeStructureCategory
      await tx.feeStructureCategory.create({
        data: {
          feeStructureId: structureId,
          category: categoryEnum,
          amount: component.amount,
          dueDate,
        },
      });

      // Create Fee records for all matching students and track balance updates
      for (const student of students) {
        await tx.fee.create({
          data: {
            studentId: student.id,
            academicYearId: academicYear.id,
            category: categoryEnum,
            amount: Number(component.amount),
            paidAmount: 0,
            status: "PENDING",
            dueDate,
          },
        });

        // Track total balance increase for this student
        const currentTotal = studentNewCategoryTotals.get(student.id) || 0;
        studentNewCategoryTotals.set(student.id, currentTotal + component.amount);

        feesCreated++;
      }
    }

    // Update student balances once per student for all new categories
    for (const [studentId, totalIncrease] of studentNewCategoryTotals.entries()) {
      const student = students.find((s) => s.id === studentId);
      if (student) {
        // Get current balance from database (in case it was updated earlier in transaction)
        const currentStudent = await tx.student.findUnique({
          where: { id: studentId },
          select: { totalBalanceAmount: true },
        });

        if (currentStudent) {
          const currentBalance = Number(currentStudent.totalBalanceAmount);
          const newBalance = currentBalance + totalIncrease;

          await tx.student.update({
            where: { id: studentId },
            data: {
              totalBalanceAmount: newBalance,
            },
          });
        }
      }
    }

    // 5. Create activity log
    await tx.activityLog.create({
      data: {
        type: LogType.FEES,
        action: "Fee Structure Updated",
        description: `Fee structure updated: ${name}\nGrade: ${existingStructure.grade.name}\nCategories updated: ${updatedCategoryIds.length}, New categories: ${newCategories.length}, Fees updated: ${feesUpdated}, Fees created: ${feesCreated}`,
        affectedId: structureId,
        creatorUserId: auth.user.id,
        metadata: JSON.stringify({
          structureId,
          categoriesUpdated: updatedCategoryIds.length,
          categoriesAdded: newCategories.length,
          feesUpdated,
          feesCreated,
        }),
      },
    });

    return {
      id: structureId,
      gradeName: existingStructure.grade.name,
      gradeId: existingStructure.gradeId,
      categoriesUpdated: updatedCategoryIds.length,
      categoriesAdded: newCategories.length,
      feesUpdated,
      feesCreated,
      studentsAffected: students.length,
    };
  });

  try {
    await logSuccess("UPDATE", "FeeStructure", {
      userId: auth.user.id,
      userEmail: auth.user.email,
      details: `Updated fee structure "${name}" for grade "${result.gradeName}" - ${result.categoriesUpdated} category/categories updated, ${result.categoriesAdded} new category/categories added, ${result.feesUpdated} fee record(s) updated, ${result.feesCreated} new fee record(s) created (affecting ${result.studentsAffected} student(s))`,
      metadata: {
        structureId,
        structureName: name,
        gradeName: result.gradeName,
        gradeId: result.gradeId,
        categoriesUpdated: result.categoriesUpdated,
        categoriesAdded: result.categoriesAdded,
        feesUpdated: result.feesUpdated,
        feesCreated: result.feesCreated,
        studentsAffected: result.studentsAffected,
      },
    });
  } catch (logError) {
    console.error("Failed to log fee structure update:", logError);
  }

  return result;
}

