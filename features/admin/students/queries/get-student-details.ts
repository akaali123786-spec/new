"use server";

import { db } from "@/lib/db";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";
import { getActiveAcademicYear } from "@/features/admin/academic-year/queries/get-active-academic-year";

export async function getStudentDetails(studentId: string) {
  await getAuthOrRedirect();
  const academicYear = await getActiveAcademicYear();
  
  const student = await db.student.findUnique({
    where: { id: studentId },
    include: {
      user: {
        select: {
          id: true,
          status: true,
          lastLogin: true,
          email: true,
        },
      },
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
      transportRoute: {
        select: {
          id: true,
          name: true,
          vehicleNumber: true,
        },
      },
      transportRouteStop: {
        select: {
          id: true,
          stopName: true,
          stopNumber: true,
          pickupTime: true,
          dropoffTime: true,
          route: {
            select: {
              id: true,
              name: true,
              routeNumber: true,
            },
          },
        },
      },
      enrollments: {
        where: {
          academicYearId: academicYear.id,
        },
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
          academicYear: {
            select: {
              id: true,
              year: true,
            },
          },
        },
      },
      promotions: {
        orderBy: {
          createdAt: "desc",
        },
        include: {
          fromGrade: {
            select: {
              name: true,
            },
          },
          toGrade: {
            select: {
              name: true,
            },
          },
          fromAcademicYear: {
            select: {
              year: true,
            },
          },
        },
        take: 1,
      },
      family: {
        select: {
          id: true,
          name: true,
          primaryContactName: true,
          primaryContactPhone: true,
          primaryContactEmail: true,
          students: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              dateOfBirth: true,
              gender: true,
              pictures3Key: true,
              grade: {
                select: {
                  name: true,
                },
              },
              gradeSection: {
                select: {
                  section: true,
                },
              },
            },
          },
        },
      },
      admissionFiles: {
        orderBy: {
          createdAt: "desc",
        },
      },
    },
  });

  if (!student) {
    throw new Error("Student not found");
  }

  const currentEnrollment = student.enrollments[0] || null;
  const latestPromotion = student.promotions[0] || null;

  return {
    id: student.id,
    firstName: student.firstName,
    lastName: student.lastName,
    middleName: student.middleName,
    admissionClass: student.admissionClass,
    dateOfBirth: student.dateOfBirth?.toISOString().split("T")[0] || null,
    mobileNumber: student.mobileNumber,
    gender: student.gender,
    primaryEmail: student.primaryEmail,
    grade: currentEnrollment?.grade.name || student.grade?.name || null,
    gradeId: currentEnrollment?.grade.id || student.grade?.id || null,
    section: currentEnrollment?.section || student.gradeSection?.section || null,
    rollNumber: currentEnrollment?.rollNumber || null,
    academicYear: currentEnrollment?.academicYear.year || null,
    motherTongue: student.motherTongue,
    placeOfBirth: student.placeOfBirth,
    secondLanguage: student.secondLanguage,
    thirdLanguage: student.thirdLanguage,
    bloodGroup: student.bloodGroup,
    identificationMarks: student.identificationMarks,
    caste: student.caste,
    religion: student.religion,
    category: student.category,
    nationality: student.nationality,
    aadhaarNumber: student.aadhaarNumber,
    requiresSchoolTransport: student.requiresSchoolTransport,
    parentStatus: student.parentStatus,
    residentialAddress: student.residentialAddress,
    residentialPinCode: student.residentialPinCode,
    residentialPhoneNumber: student.residentialPhoneNumber,
    permanentAddress: student.permanentAddress,
    permanentPinCode: student.permanentPinCode,
    permanentPhoneNumber: student.permanentPhoneNumber,
    fatherTitle: student.fatherTitle,
    fatherName: student.fatherName,
    fatherDateOfBirth: student.fatherDateOfBirth?.toISOString().split("T")[0] || null,
    fatherAadhaarNumber: student.fatherAadhaarNumber,
    fatherEmail: student.fatherEmail,
    fatherPhoneNumber: student.fatherPhoneNumber,
    fatherQualification: student.fatherQualification,
    fatherOccupation: student.fatherOccupation,
    motherTitle: student.motherTitle,
    motherName: student.motherName,
    motherDateOfBirth: student.motherDateOfBirth?.toISOString().split("T")[0] || null,
    motherAadhaarNumber: student.motherAadhaarNumber,
    motherEmail: student.motherEmail,
    motherPhoneNumber: student.motherPhoneNumber,
    motherQualification: student.motherQualification,
    motherOccupation: student.motherOccupation,
    guardianName: student.guardianName,
    guardianRelation: student.guardianRelation,
    guardianPhoneNumber: student.guardianPhoneNumber,
    previousSchoolName: student.previousSchoolName,
    previousSchoolAddress: student.previousSchoolAddress,
    previousSchoolStandardPassed: student.previousSchoolStandardPassed,
    previousSchoolTcNumber: student.previousSchoolTcNumber,
    previousSchoolBoard: student.previousSchoolBoard,
    previousSchoolRollNumber: student.previousSchoolRollNumber,
    previousSchoolReasonForLeaving: student.previousSchoolReasonForLeaving,
    suspendedAt: student.suspendedAt?.toISOString() || null,
    suspendedReason: student.suspendedReason || null,
    suspendedBy: student.suspendedBy || null,
    unsuspendedAt: student.unsuspendedAt?.toISOString() || null,
    unsuspendedBy: student.unsuspendedBy || null,
    status: student.status,
    createdAt: student.createdAt.toISOString(),
    updatedAt: student.updatedAt.toISOString(),
    // User account information
    userAccount: student.user ? {
      id: student.user.id,
      status: student.user.status,
      lastLogin: student.user.lastLogin?.toISOString() || null,
      email: student.user.email,
    } : null,
    // Transport information
    transportRoute: student.transportRoute ? {
      id: student.transportRoute.id,
      name: student.transportRoute.name,
      vehicleNumber: student.transportRoute.vehicleNumber,
    } : null,
    transportRouteStop: student.transportRouteStop ? {
      id: student.transportRouteStop.id,
      stopName: student.transportRouteStop.stopName,
      stopNumber: student.transportRouteStop.stopNumber,
      pickupTime: student.transportRouteStop.pickupTime,
      dropoffTime: student.transportRouteStop.dropoffTime,
      routeName: student.transportRouteStop.route.name,
      routeNumber: student.transportRouteStop.route.routeNumber,
    } : null,
    // Promotion information
    promotedFrom: latestPromotion ? {
      grade: latestPromotion.fromGrade.name,
      academicYear: latestPromotion.fromAcademicYear.year,
    } : null,
    // Family information
    family: student.family ? {
      id: student.family.id,
      name: student.family.name,
      primaryContactName: student.family.primaryContactName,
      primaryContactPhone: student.family.primaryContactPhone,
      primaryContactEmail: student.family.primaryContactEmail,
      // Siblings (exclude current student)
      siblings: student.family.students
        .filter(s => s.id !== student.id)
        .map(s => ({
          id: s.id,
          firstName: s.firstName,
          lastName: s.lastName,
          dateOfBirth: s.dateOfBirth?.toISOString().split("T")[0] || null,
          gender: s.gender,
          grade: s.grade?.name || null,
          section: s.gradeSection?.section || null,
          pictures3Key: s.pictures3Key,
        })),
    } : null,
    admissionFiles: student.admissionFiles.map((file) => ({
      id: file.id,
      name: file.name,
      s3Key: file.s3Key,
      size: file.size,
      mimeType: file.mimeType,
      documentType: file.documentType,
      createdAt: file.createdAt.toISOString(),
    })),
    pictures3Key: student.pictures3Key,
  };
}

