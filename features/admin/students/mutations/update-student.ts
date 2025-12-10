"use server";

import { db } from "@/lib/db";
import { StudentStatus, Title, BloodGroup, Category, Qualification, Occupation, ParentStatus } from "@prisma/client";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";
import { isAdmin } from "@/features/auth/queries/is-admin";
import { s3 } from "@/lib/aws/s3";
import { PutObjectCommand, DeleteObjectCommand } from "@aws-sdk/client-s3";
import { generateS3Key } from "@/utils/generate-s3-key";
import { MAX_FILE_SIZE } from "@/lib/constants";
import { logSuccess, logFailure } from "@/lib/audit/log-audit-event";

const ACCEPTED_IMAGE_TYPES = [
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/gif",
  "image/webp",
];

interface UpdateStudentParams {
  id: string;
  firstName?: string;
  lastName?: string;
  email?: string;
  mobileNumber?: string;
  address?: string;
  suspended?: boolean;
  suspendedReason?: string | null;
  suspendedAt?: string;
  suspendedBy?: string | null;
  unsuspendedAt?: string;
  unsuspendedBy?: string | null;
  grade?: string;
  gradeId?: string;
  section?: string;
  pictureFile?: File | null;
  [key: string]: any; // Allow other fields
}

export async function updateStudent(params: UpdateStudentParams | FormData) {
  // Check admin access
  await isAdmin();

  // Handle FormData or regular params object
  let studentId: string;
  let pictureFile: File | null = null;
  let regularParams: UpdateStudentParams;

  if (params instanceof FormData) {
    studentId = params.get("id") as string;
    pictureFile = params.get("pictureFile") as File | null;
    // Convert FormData to regular params object
    regularParams = {
      id: studentId,
      firstName: params.get("firstName") as string | undefined,
      lastName: params.get("lastName") as string | undefined,
      middleName: params.get("middleName") as string | undefined,
      dateOfBirth: params.get("dateOfBirth") as string | undefined,
      gender: params.get("gender") as string | undefined,
      bloodGroup: params.get("bloodGroup") as string | undefined,
      aadhaarNumber: params.get("aadhaarNumber") as string | undefined,
      motherTongue: params.get("motherTongue") as string | undefined,
      nationality: params.get("nationality") as string | undefined,
      category: params.get("category") as string | undefined,
      previousSchoolName: params.get("previousSchoolName") as string | undefined,
      fatherName: params.get("fatherName") as string | undefined,
      fatherPhoneNumber: params.get("fatherPhoneNumber") as string | undefined,
      fatherEmail: params.get("fatherEmail") as string | undefined,
      fatherOccupation: params.get("fatherOccupation") as string | undefined,
      motherName: params.get("motherName") as string | undefined,
      motherPhoneNumber: params.get("motherPhoneNumber") as string | undefined,
      motherEmail: params.get("motherEmail") as string | undefined,
      motherOccupation: params.get("motherOccupation") as string | undefined,
      guardianName: params.get("guardianName") as string | undefined,
      guardianPhoneNumber: params.get("guardianPhoneNumber") as string | undefined,
      residentialAddress: params.get("residentialAddress") as string | undefined,
      residentialPinCode: params.get("residentialPinCode") as string | undefined,
      mobileNumber: params.get("mobileNumber") as string | undefined,
      primaryEmail: params.get("primaryEmail") as string | undefined,
      pictureFile: pictureFile,
    };
  } else {
    studentId = params.id;
    pictureFile = params.pictureFile || null;
    regularParams = params;
  }

  if (!studentId) {
    throw new Error("Student ID is required");
  }

  // Get existing student to check current picture
  const existingStudent = await db.student.findUnique({
    where: { id: studentId },
    select: { pictures3Key: true },
  });

  if (!existingStudent) {
    throw new Error("Student not found");
  }

  const updateData: any = {};

  if (regularParams.firstName !== undefined) updateData.firstName = regularParams.firstName.trim();
  if (regularParams.lastName !== undefined) updateData.lastName = regularParams.lastName.trim();
  if (regularParams.primaryEmail !== undefined) updateData.primaryEmail = regularParams.primaryEmail.trim();
  if (regularParams.email !== undefined) updateData.primaryEmail = regularParams.email.trim();
  if (regularParams.mobileNumber !== undefined) updateData.mobileNumber = regularParams.mobileNumber.trim();
  if (regularParams.gradeId !== undefined) {
    updateData.gradeId = regularParams.gradeId;
  } else if (regularParams.grade !== undefined) {
    // If grade name is provided, find the grade ID
    const grade = await db.grade.findFirst({
      where: { name: regularParams.grade },
    });
    if (grade) {
      updateData.gradeId = grade.id;
    } else {
      throw new Error(`Grade "${regularParams.grade}" not found`);
    }
  }
  // Note: section is not a direct field on Student model
  // It's managed through gradeSectionId relation to GradeSection
  // Section updates should be handled through gradeSectionId instead
  // if (params.section !== undefined) updateData.section = params.section;

  // Handle address
  if (regularParams.address !== undefined) {
    updateData.residentialAddress = regularParams.address;
  }

  // Handle suspended status
  if (regularParams.suspended !== undefined) {
    if (regularParams.suspended) {
      updateData.status = StudentStatus.SUSPENDED;
      // Set suspension details
      if (regularParams.suspendedAt) {
        updateData.suspendedAt = new Date(regularParams.suspendedAt);
      } else {
        updateData.suspendedAt = new Date();
      }
      if (regularParams.suspendedReason !== undefined) {
        updateData.suspendedReason = regularParams.suspendedReason || null;
      }
      // Get current user ID for suspendedBy
      if (regularParams.suspendedBy !== undefined) {
        updateData.suspendedBy = regularParams.suspendedBy || null;
      } else {
        // Auto-populate suspendedBy with current user if not provided
        const { user } = await getAuthOrRedirect(true);
        if (user) {
          updateData.suspendedBy = user.id;
        }
      }
    } else {
      updateData.status = StudentStatus.ACTIVE;
      // Don't clear suspension history - preserve it for records
      // Instead, track when and who unsuspended
      if (regularParams.unsuspendedAt) {
        updateData.unsuspendedAt = new Date(regularParams.unsuspendedAt);
      } else {
        updateData.unsuspendedAt = new Date();
      }
      // Get current user ID for unsuspendedBy
      if (regularParams.unsuspendedBy !== undefined) {
        updateData.unsuspendedBy = regularParams.unsuspendedBy || null;
      } else {
        // Auto-populate unsuspendedBy with current user if not provided
        const { user } = await getAuthOrRedirect(true);
        if (user) {
          updateData.unsuspendedBy = user.id;
        }
      }
    }
  }

  // Helper function to convert display values to enum values
  const convertToEnum = (field: string, value: string | null): any => {
    if (!value || value === null || value === "") return null;

    const valueStr = String(value).trim();

    // Title enum conversion
    if (field.includes("Title")) {
      const titleMap: Record<string, Title> = {
        "Dr": Title.Dr,
        "Mr": Title.Mr,
        "Mrs": Title.Mrs,
        "Ms": Title.Ms,
        "Prof": Title.Prof,
      };
      return titleMap[valueStr] || null;
    }

    // BloodGroup enum conversion
    if (field === "bloodGroup") {
      const bloodGroupMap: Record<string, BloodGroup> = {
        "A+": BloodGroup.A_PLUS,
        "A-": BloodGroup.A_MINUS,
        "B+": BloodGroup.B_PLUS,
        "B-": BloodGroup.B_MINUS,
        "AB+": BloodGroup.AB_PLUS,
        "AB-": BloodGroup.AB_MINUS,
        "O+": BloodGroup.O_PLUS,
        "O-": BloodGroup.O_MINUS,
      };
      return bloodGroupMap[valueStr] || null;
    }

    // Category enum conversion
    if (field === "category") {
      const categoryMap: Record<string, Category> = {
        "None": Category.None,
        "OBC": Category.OBC,
        "OBC-II": Category.OBC_II,
        "OC": Category.OC,
        "SC-MALA": Category.SC_MALA,
        "ST": Category.ST,
        "BC": Category.BC,
        "BC (IB)": Category.BC_IB,
      };
      return categoryMap[valueStr] || null;
    }

    // Qualification enum conversion
    if (field.includes("Qualification")) {
      const qualMap: Record<string, Qualification> = {
        "Undergraduate": Qualification.Undergraduate,
        "Graduate": Qualification.Graduate,
        "Postgraduate": Qualification.Postgraduate,
        "Diploma": Qualification.Diploma,
        "Professional": Qualification.Professional,
        "Doctorate": Qualification.Doctorate,
        "Other": Qualification.Other,
      };
      return qualMap[valueStr] || null;
    }

    // Occupation enum conversion
    if (field.includes("Occupation")) {
      const occMap: Record<string, Occupation> = {
        "Business": Occupation.Business,
        "Homemaker": Occupation.Homemaker,
        "Service": Occupation.Service,
        "Teaching": Occupation.Teaching,
        "Retired": Occupation.Retired,
        "Self-employed": Occupation.Self_employed,
        "Other": Occupation.Other,
      };
      return occMap[valueStr] || null;
    }

    // ParentStatus enum conversion
    if (field === "parentStatus") {
      const statusMap: Record<string, ParentStatus> = {
        "Both": ParentStatus.Both,
        "Father": ParentStatus.Father,
        "Mother": ParentStatus.Mother,
      };
      return statusMap[valueStr] || null;
    }

    return value;
  };

  // Allow updating other fields directly
  const allowedFields = [
    "middleName", "admissionClass", "dateOfBirth", "gender", "motherTongue",
    "placeOfBirth", "secondLanguage", "thirdLanguage", "bloodGroup",
    "identificationMarks", "caste", "religion", "category", "nationality",
    "aadhaarNumber", "requiresSchoolTransport", "parentStatus",
    "residentialAddress", "residentialPinCode", "residentialPhoneNumber",
    "permanentAddress", "permanentPinCode", "permanentPhoneNumber",
    "fatherTitle", "fatherName", "fatherDateOfBirth", "fatherAadhaarNumber",
    "fatherEmail", "fatherPhoneNumber", "fatherQualification", "fatherOccupation",
    "motherTitle", "motherName", "motherDateOfBirth", "motherAadhaarNumber",
    "motherEmail", "motherPhoneNumber", "motherQualification", "motherOccupation",
    "guardianName", "guardianRelation", "guardianPhoneNumber",
    "previousSchoolName", "previousSchoolAddress", "previousSchoolStandardPassed",
    "previousSchoolTcNumber", "previousSchoolBoard", "previousSchoolRollNumber",
    "previousSchoolReasonForLeaving",
    "suspendedAt", "suspendedReason", "suspendedBy",
    "unsuspendedAt", "unsuspendedBy",
  ];

  for (const field of allowedFields) {
    if (regularParams[field] !== undefined) {
      // Case-insensitive check for date fields
      const fieldLower = field.toLowerCase();
      if (fieldLower.includes("dateofbirth") || fieldLower.includes("date")) {
        // Convert date string to proper Date object for Prisma
        if (regularParams[field] && regularParams[field] !== null && regularParams[field] !== "") {
          // If it's already a Date object, use it; otherwise convert from string
          if (regularParams[field] instanceof Date) {
            updateData[field] = regularParams[field];
          } else {
            // Handle date strings (e.g., "2009-08-20" from date input)
            // Add time component to ensure proper ISO-8601 format
            const dateString = String(regularParams[field]).trim();
            let dateValue: Date;
            
            // If it's just a date (YYYY-MM-DD), add time to make it a proper datetime
            if (/^\d{4}-\d{2}-\d{2}$/.test(dateString)) {
              // Add midnight UTC time to the date string
              dateValue = new Date(dateString + "T00:00:00.000Z");
            } else {
              // Try parsing as-is (might be ISO string already)
              dateValue = new Date(dateString);
            }
            
            if (isNaN(dateValue.getTime())) {
              throw new Error(`Invalid date format for ${field}: ${regularParams[field]}`);
            }
            updateData[field] = dateValue;
          }
        } else {
          updateData[field] = null;
        }
      } else {
        // Check if this is an enum field and convert if needed
        const enumFields = ["fatherTitle", "motherTitle", "bloodGroup", "category", 
                           "fatherQualification", "motherQualification", 
                           "fatherOccupation", "motherOccupation", "parentStatus"];
        
        if (enumFields.includes(field)) {
          updateData[field] = convertToEnum(field, regularParams[field]);
      } else {
        updateData[field] = regularParams[field];
        }
      }
    }
  }

  // Handle picture file upload if provided
  if (pictureFile) {
    // Check if S3 bucket is configured
    if (!process.env.AWS_S3_BUCKET_NAME) {
      throw new Error("AWS S3 bucket is not configured. Please set AWS_S3_BUCKET_NAME environment variable.");
    }

    // Validate picture file
    const fileSizeMB = pictureFile.size / (1024 * 1024);
    if (fileSizeMB > MAX_FILE_SIZE) {
      throw new Error(`Picture size is ${fileSizeMB.toFixed(2)}MB, which exceeds the maximum allowed size of ${MAX_FILE_SIZE}MB`);
    }

    if (!ACCEPTED_IMAGE_TYPES.includes(pictureFile.type)) {
      throw new Error(`Picture type "${pictureFile.type || "unknown"}" is not supported. Only image files (JPG, PNG, GIF, WEBP) are allowed.`);
    }

    try {
      // Delete old picture from S3 if it exists
      if (existingStudent.pictures3Key && process.env.AWS_S3_BUCKET_NAME) {
        try {
          await s3.send(
            new DeleteObjectCommand({
              Bucket: process.env.AWS_S3_BUCKET_NAME,
              Key: existingStudent.pictures3Key,
            })
          );
        } catch (deleteError) {
          console.error("Error deleting old picture:", deleteError);
          // Continue with upload even if deletion fails
        }
      }

      // Upload new picture
      const buffer = Buffer.from(await pictureFile.arrayBuffer());

      // Generate S3 key for student picture
      const s3Key = generateS3Key({
        studentId: studentId,
        filename: pictureFile.name,
        isStudentPicture: true,
      });

      // Upload to S3
      await s3.send(
        new PutObjectCommand({
          Bucket: process.env.AWS_S3_BUCKET_NAME,
          Key: s3Key,
          Body: buffer,
          ContentType: pictureFile.type,
        })
      );

      updateData.pictures3Key = s3Key;
    } catch (uploadError) {
      console.error("Error uploading picture:", uploadError);
      throw new Error(`Failed to upload picture: ${uploadError instanceof Error ? uploadError.message : "Upload failed"}`);
    }
  }

  try {
    const student = await db.student.update({
      where: { id: studentId },
      data: updateData,
      include: {
        grade: {
          select: {
            id: true,
            name: true,
          },
        },
        gradeSection: {
          select: {
            id: true,
            section: true,
          },
        },
      },
    });

    // Get section from gradeSection relation if available
    const section = student.gradeSection?.section || null;
    const gradeName = student.grade?.name || null;

    // Log successful update
    const auth = await getAuthOrRedirect();
    await logSuccess("UPDATE", "Student", {
      userId: auth.user.id,
      userEmail: auth.user.email,
      details: `Updated student "${student.firstName} ${student.lastName}" (${student.primaryEmail || "N/A"}) in grade section "${gradeName}${section ? `-${section}` : ""}"`,
      metadata: {
        studentId: studentId,
        studentName: `${student.firstName} ${student.lastName}`,
        studentEmail: student.primaryEmail,
        grade: gradeName,
        gradeId: student.gradeId,
        section: section,
        rollNumber: student.rollNumber,
      },
    });

    return {
      id: student.id,
      firstName: student.firstName,
      lastName: student.lastName,
      displayName: `${student.firstName} ${student.lastName}`,
      email: student.primaryEmail,
      role: "STUDENT" as const,
      department: gradeName ? `${gradeName}${section ? `-${section}` : ""}` : "",
      address: student.residentialAddress || student.permanentAddress || "",
      suspended: student.status === "SUSPENDED",
      grade: gradeName || "",
      section: section || "",
      mobileNumber: student.mobileNumber,
    };
  } catch (error) {
    // Log failed update
    const auth = await getAuthOrRedirect();
    await logFailure("UPDATE", "Student", {
      userId: auth.user.id,
      userEmail: auth.user.email,
      details: `Failed to update student (ID: ${studentId}): ${error instanceof Error ? error.message : "Unknown error"}`,
    });
    throw error;
  }
}

