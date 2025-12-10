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
  // Map display names to Prisma FeeCategory enum values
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
  dueDate: Date | string; // Can be Date object or ISO string
}

interface CreateFeeStructureParams {
  name: string;
  grade: string;
  gradeId?: string;
  components: FeeComponent[];
}

export async function createFeeStructure({
  name,
  grade,
  gradeId,
  components,
}: CreateFeeStructureParams) {
  // Check admin access and get auth user
  await isAdmin();
  const auth = await getAuthOrRedirect();

  // Validate inputs
  if (!name.trim()) {
    throw new Error("Structure name is required");
  }

  if (!grade && !gradeId) {
    throw new Error("Grade is required");
  }

  if (components.length === 0) {
    throw new Error("At least one fee component is required");
  }

  const academicYear = await getActiveAcademicYear();

  // Use a transaction to ensure data consistency
  const result = await db.$transaction(async (tx) => {
    // Find or get grade
    let finalGradeId = gradeId;
    if (!finalGradeId && grade) {
      const gradeRecord = await tx.grade.findFirst({
        where: { name: grade },
      });
      if (!gradeRecord) {
        throw new Error(`Grade "${grade}" not found`);
      }
      finalGradeId = gradeRecord.id;
    }

    if (!finalGradeId) {
      throw new Error("Grade ID is required");
    }

    // Check if structure already exists for this academic year and grade
    const existing = await tx.feeStructure.findFirst({
      where: {
        academicYearId: academicYear.id,
        gradeId: finalGradeId,
      },
    });

    if (existing) {
      const gradeName = grade || (await tx.grade.findUnique({ where: { id: finalGradeId } }))?.name || "Unknown";
      throw new Error(
        `A fee structure already exists for Grade ${gradeName} in ${academicYear.year}`
      );
    }

    // 1. Create the FeeStructure record
    const feeStructure = await tx.feeStructure.create({
      data: {
        academicYearId: academicYear.id,
        gradeId: finalGradeId,
      },
    });

    // 2. Create FeeStructureCategory records for each component
    const categories = await Promise.all(
      components.map((component) => {
        const category = mapCategoryToEnum(component.name);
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

        return tx.feeStructureCategory.create({
          data: {
            feeStructureId: feeStructure.id,
            category,
            amount: component.amount,
            dueDate,
          },
        });
      })
    );

    // 3. Find all active students matching this structure's grade (all sections)
    // Include their payment plans and discounts
    const students = await tx.student.findMany({
      where: {
        status: "ACTIVE",
        gradeId: feeStructure.gradeId,
      },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        totalBalanceAmount: true,
        paymentPlans: {
          where: {
            academicYearId: academicYear.id,
          },
          include: {
            paymentSchedule: {
              include: {
                terms: {
                  orderBy: { termNumber: "asc" },
                },
              },
            },
          },
        },
        discounts: {
          where: {
            academicYearId: academicYear.id,
            isActive: true,
          },
        },
      },
    });

    // 4. Apply structure to each student by creating Fee records
    let totalFeesCreated = 0;
    const totalStructureAmount = categories.reduce(
      (sum, cat) => sum + Number(cat.amount),
      0
    );

    for (const student of students) {
      // Calculate total active discount for this student
      const totalDiscount = student.discounts.reduce(
        (sum, discount) => sum + Number(discount.amount),
        0
      );

      // Get student's payment plan (if any)
      const paymentPlan = student.paymentPlans[0];
      const schedule = paymentPlan?.paymentSchedule;
      const terms = schedule?.terms || [];

      // Calculate discount per category proportionally
      const discountPerCategory = totalStructureAmount > 0 
        ? totalDiscount / categories.length 
        : 0;

      let studentFeesCreated = 0;
      let studentTotalAmount = 0;

      // Create Fee records for each category in the structure
      for (const category of categories) {
        const categoryAmount = Number(category.amount);
        const categoryDiscount = Math.min(discountPerCategory, categoryAmount);
        const netCategoryAmount = categoryAmount - categoryDiscount;

        if (terms.length > 1) {
          // Split into multiple fees based on payment schedule terms
          for (const term of terms) {
            const termPercentage = Number(term.percentageShare) / 100;
            const termAmount = Math.round(netCategoryAmount * termPercentage * 100) / 100;
            const termOriginalAmount = Math.round(categoryAmount * termPercentage * 100) / 100;
            const termDiscountAmount = Math.round(categoryDiscount * termPercentage * 100) / 100;

            await tx.fee.create({
              data: {
                studentId: student.id,
                academicYearId: academicYear.id,
                category: category.category,
                amount: termAmount,
                originalAmount: termDiscountAmount > 0 ? termOriginalAmount : null,
                discountAmount: termDiscountAmount,
                paidAmount: 0,
                status: "PENDING",
                dueDate: term.dueDate,
                termNumber: term.termNumber,
              },
            });

            studentFeesCreated++;
            studentTotalAmount += termAmount;
          }
        } else {
          // Single fee record (annual or no payment plan)
          const dueDate = terms.length === 1 ? terms[0].dueDate : category.dueDate;
          
          await tx.fee.create({
            data: {
              studentId: student.id,
              academicYearId: academicYear.id,
              category: category.category,
              amount: netCategoryAmount,
              originalAmount: categoryDiscount > 0 ? categoryAmount : null,
              discountAmount: categoryDiscount,
              paidAmount: 0,
              status: "PENDING",
              dueDate,
              termNumber: terms.length === 1 ? 1 : null,
            },
          });

          studentFeesCreated++;
          studentTotalAmount += netCategoryAmount;
        }
      }

      // Update student's totalBalanceAmount
      const currentBalance = Number(student.totalBalanceAmount);
      const newBalance = currentBalance + studentTotalAmount;

      await tx.student.update({
        where: { id: student.id },
        data: {
          totalBalanceAmount: newBalance,
        },
      });

      totalFeesCreated += studentFeesCreated;

      // Create activity log for fee structure application
      const studentName = `${student.firstName} ${student.lastName}`;
      const gradeName = grade || (await tx.grade.findUnique({ where: { id: feeStructure.gradeId } }))?.name || "Unknown";
      const discountInfo = totalDiscount > 0 ? ` (Discount: ₹${totalDiscount.toLocaleString('en-IN')})` : '';
      const scheduleInfo = schedule ? ` using ${schedule.name}` : '';
      
      await tx.activityLog.create({
        data: {
          type: LogType.FEES,
          action: "Fee Structure Applied",
          description: `Fee structure applied to ${studentName}\nGrade: ${gradeName}\nTotal: ₹${studentTotalAmount.toLocaleString('en-IN')}${discountInfo}${scheduleInfo}`,
          affectedId: student.id,
          creatorUserId: auth.user.id,
          metadata: JSON.stringify({
            feeStructureId: feeStructure.id,
            totalAmount: studentTotalAmount,
            originalAmount: totalStructureAmount,
            discountApplied: totalDiscount,
            paymentSchedule: schedule?.name || "None",
            feesCreated: studentFeesCreated,
          }),
        },
      });
    }

    const gradeRecord = await tx.grade.findUnique({ where: { id: feeStructure.gradeId } });

    return {
      id: feeStructure.id,
      academicYearId: feeStructure.academicYearId,
      grade: gradeRecord?.name || grade || "Unknown",
      gradeId: feeStructure.gradeId,
      categories: categories.map((cat) => ({
        id: cat.id,
        category: cat.category,
        amount: Number(cat.amount),
        dueDate: cat.dueDate.toISOString().split("T")[0],
      })),
      studentsApplied: students.length,
      feesCreated: totalFeesCreated,
    };
  });

  try {
    await logSuccess("CREATE", "FeeStructure", {
      userId: auth.user.id,
      userEmail: auth.user.email,
      details: `Created fee structure "${name}" for grade "${result.grade}" with ${result.categories.length} fee category/categories - applied to ${result.studentsApplied} student(s), created ${result.feesCreated} fee record(s)`,
      metadata: {
        feeStructureId: result.id,
        structureName: name,
        grade: result.grade,
        gradeId: result.gradeId,
        studentsApplied: result.studentsApplied,
        feesCreated: result.feesCreated,
        categoriesCount: result.categories.length,
        categories: result.categories.map(cat => ({ name: cat.category, amount: cat.amount })),
      },
    });
  } catch (logError) {
    console.error("Failed to log fee structure creation:", logError);
  }

  return result;
}

