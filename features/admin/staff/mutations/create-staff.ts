"use server";

import { db } from "@/lib/db";
import { StaffStatus, StaffDesignation } from "@prisma/client";
import { isAdmin } from "@/features/auth/queries/is-admin";
import { s3 } from "@/lib/aws/s3";
import { PutObjectCommand } from "@aws-sdk/client-s3";
import { generateS3Key } from "@/utils/generate-s3-key";
import { MAX_FILE_SIZE } from "@/lib/constants";
import { logSuccess, logFailure } from "@/lib/audit/log-audit-event";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";

const ACCEPTED_IMAGE_TYPES = [
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/gif",
  "image/webp",
];

export async function createStaff(formData: FormData) {
  // Check admin access
  await isAdmin();

  // Extract form data
  const name = formData.get("name") as string;
  const email = formData.get("email") as string;
  const phone = formData.get("phone") as string;
  const role = formData.get("role") as StaffDesignation;
  const department = formData.get("department") as string;
  const designation = formData.get("designation") as string;
  const joinDate = formData.get("joinDate") as string;
  const status = formData.get("status") as "Active" | "On Leave" | "Resigned" | "Suspended";
  const address = formData.get("address") as string;
  const pictureFile = formData.get("pictureFile") as File;
  const aadharNumber = formData.get("aadharNumber") as string;
  const biometricId = (formData.get("biometricId") as string)?.trim() || null;

  // Validate inputs
  if (!name?.trim() || !email?.trim() || !phone?.trim()) {
    throw new Error("Name, email, and phone are required");
  }
  
  if (!pictureFile) {
    throw new Error("Picture file is required");
  }
  
  if (!aadharNumber?.trim() || aadharNumber.length !== 12) {
    throw new Error("Aadhar number is required and must be 12 digits");
  }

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

  // Use role directly as designation (no mapping needed)
  const staffDesignation = role as StaffDesignation;

  // Map UI status to Prisma status
  let staffStatus: StaffStatus;
  switch (status) {
    case "Active":
      staffStatus = StaffStatus.ACTIVE;
      break;
    case "On Leave":
      staffStatus = StaffStatus.ON_LEAVE;
      break;
    case "Resigned":
      staffStatus = StaffStatus.RESIGNED;
      break;
    case "Suspended":
      staffStatus = StaffStatus.SUSPENDED;
      break;
    default:
      staffStatus = StaffStatus.ACTIVE;
  }

  // Create staff first (without pictures3Key, will update after upload)
  const staff = await db.staff.create({
    data: {
      name: name.trim(),
      email: email.trim(),
      phone: phone.trim(),
      designation: staffDesignation,
      joinDate: new Date(joinDate),
      status: staffStatus,
      pictures3Key: "", // Will be updated after upload
      address: address.trim(),
      aadharNumber: aadharNumber.trim(),
      biometricId: biometricId,
    },
  });

  // Upload picture to S3
  try {
    const buffer = Buffer.from(await pictureFile.arrayBuffer());

    // Generate S3 key for staff picture
    const s3Key = generateS3Key({
      staffId: staff.id,
      filename: pictureFile.name,
      isStaffPicture: true,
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

    // Update staff with S3 key
    await db.staff.update({
      where: { id: staff.id },
      data: {
        pictures3Key: s3Key,
      },
    });

    const result = {
      id: staff.id,
      name: staff.name,
      email: staff.email,
      phone: staff.phone,
      role: staff.designation,
      department: department,
      designation: staff.designation.replace(/_/g, " "),
      joinDate: staff.joinDate.toISOString().split("T")[0],
      status: status,
      avatar: s3Key,
      attendanceToday: "Present" as const,
      performance: 0,
      address: staff.address,
      emergencyContact: "",
      biometricId: staff.biometricId || null,
      schedule: [],
    };

    try {
      const auth = await getAuthOrRedirect();
      await logSuccess("CREATE", "Staff", {
        userId: auth.user.id,
        userEmail: auth.user.email,
        details: `Created staff member "${staff.name}" (${staff.email}) - ${staff.designation.replace(/_/g, " ")}${department ? ` in ${department}` : ""}${joinDate ? ` - Joined: ${new Date(joinDate).toLocaleDateString()}` : ""}`,
        metadata: {
          staffId: staff.id,
          name: staff.name,
          email: staff.email,
          phone: staff.phone,
          designation: staff.designation,
          department,
          joinDate: joinDate ? new Date(joinDate).toISOString() : null,
          status,
        },
      });
    } catch (logError) {
      console.error("Failed to log staff creation:", logError);
    }

    return result;
  } catch (uploadError) {
    console.error("Error uploading picture:", uploadError);
    // Delete the staff if picture upload fails
    await db.staff.delete({ where: { id: staff.id } });
    
    try {
      const auth = await getAuthOrRedirect();
      await logFailure("CREATE", "Staff", {
        userId: auth.user.id,
        userEmail: auth.user.email,
        details: `Failed to create staff: Picture upload failed - ${uploadError instanceof Error ? uploadError.message : "Upload failed"}`,
      });
    } catch (logError) {
      console.error("Failed to log staff creation failure:", logError);
    }
    
    throw new Error(`Failed to upload picture: ${uploadError instanceof Error ? uploadError.message : "Upload failed"}`);
  }
}
