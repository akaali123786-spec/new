"use server";

import { db } from "@/lib/db";
import { StaffStatus, StaffDesignation } from "@prisma/client";
import { isAdmin } from "@/features/auth/queries/is-admin";
import { s3 } from "@/lib/aws/s3";
import { PutObjectCommand, DeleteObjectCommand } from "@aws-sdk/client-s3";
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

export async function updateStaff(formData: FormData) {
  // Check admin access
  await isAdmin();

  // Extract form data
  const id = formData.get("id") as string;
  const name = formData.get("name") as string;
  const email = formData.get("email") as string;
  const phone = formData.get("phone") as string;
  const role = formData.get("role") as StaffDesignation;
  const department = formData.get("department") as string;
  const designation = formData.get("designation") as string;
  const joinDate = formData.get("joinDate") as string;
  const status = formData.get("status") as "Active" | "On Leave" | "Resigned" | "Suspended";
  const address = formData.get("address") as string;
  const pictureFile = formData.get("pictureFile") as File | null;
  const biometricId = (formData.get("biometricId") as string)?.trim() || null;

  if (!id) {
    throw new Error("Staff ID is required");
  }

  // Get existing staff to check current picture
  const existingStaff = await db.staff.findUnique({
    where: { id },
    select: { pictures3Key: true },
  });

  if (!existingStaff) {
    throw new Error("Staff member not found");
  }

  const updateData: any = {};

  if (name !== undefined) updateData.name = name.trim();
  if (email !== undefined) updateData.email = email.trim();
  if (phone !== undefined) updateData.phone = phone.trim();
  if (address !== undefined) updateData.address = address.trim();
  if (joinDate !== undefined) updateData.joinDate = new Date(joinDate);
  if (biometricId !== undefined) updateData.biometricId = biometricId;

  // Use role directly as designation (no mapping needed)
  if (role !== undefined) {
    updateData.designation = role as StaffDesignation;
  }

  // Map UI status to Prisma status if status is provided
  if (status !== undefined) {
    switch (status) {
      case "Active":
        updateData.status = StaffStatus.ACTIVE;
        break;
      case "On Leave":
        updateData.status = StaffStatus.ON_LEAVE;
        break;
      case "Resigned":
        updateData.status = StaffStatus.RESIGNED;
        break;
      case "Suspended":
        updateData.status = StaffStatus.SUSPENDED;
        break;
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
      if (existingStaff.pictures3Key && process.env.AWS_S3_BUCKET_NAME) {
        try {
          await s3.send(
            new DeleteObjectCommand({
              Bucket: process.env.AWS_S3_BUCKET_NAME,
              Key: existingStaff.pictures3Key,
            })
          );
        } catch (deleteError) {
          console.error("Error deleting old picture:", deleteError);
          // Continue with upload even if deletion fails
        }
      }

      // Upload new picture
      const buffer = Buffer.from(await pictureFile.arrayBuffer());

      // Generate S3 key for staff picture
      const s3Key = generateS3Key({
        staffId: id,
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

      updateData.pictures3Key = s3Key;
    } catch (uploadError) {
      console.error("Error uploading picture:", uploadError);
      throw new Error(`Failed to upload picture: ${uploadError instanceof Error ? uploadError.message : "Upload failed"}`);
    }
  }

  try {
    const auth = await getAuthOrRedirect();
    // Update staff
    const staff = await db.staff.update({
      where: { id },
      data: updateData,
    });

    await logSuccess("UPDATE", "Staff", {
      userId: auth.user.id,
      userEmail: auth.user.email,
      details: `Updated staff member "${staff.name}" (${staff.email}) - ${staff.designation.replace(/_/g, " ")}${department ? ` in ${department}` : ""} - Status: ${staff.status === StaffStatus.ACTIVE ? "Active" : staff.status === StaffStatus.ON_LEAVE ? "On Leave" : staff.status === StaffStatus.RESIGNED ? "Resigned" : staff.status === StaffStatus.SUSPENDED ? "Suspended" : "Other"}`,
      metadata: {
        staffId: staff.id,
        name: staff.name,
        email: staff.email,
        phone: staff.phone,
        designation: staff.designation,
        status: staff.status,
        department,
        changes: Object.keys(updateData),
      },
    });

    return {
      id: staff.id,
      name: staff.name,
      email: staff.email,
      phone: staff.phone,
      role: staff.designation,
      department: department || (staff.designation === StaffDesignation.DRIVER ? "Transport" : "Support"),
      designation: staff.designation.replace(/_/g, " "),
      joinDate: staff.joinDate.toISOString().split("T")[0],
      status: staff.status === StaffStatus.ACTIVE ? "Active" : 
              staff.status === StaffStatus.ON_LEAVE ? "On Leave" :
              staff.status === StaffStatus.RESIGNED ? "Resigned" :
              staff.status === StaffStatus.SUSPENDED ? "Suspended" : "Other",
      avatar: staff.pictures3Key,
      attendanceToday: "Present" as const,
      performance: 0,
      address: staff.address,
      emergencyContact: "",
      biometricId: staff.biometricId || null,
      schedule: [],
    };
  } catch (error) {
    const auth = await getAuthOrRedirect();
    await logFailure("UPDATE", "Staff", {
      userId: auth.user.id,
      userEmail: auth.user.email,
      details: `Failed to update staff (ID: ${id}): ${error instanceof Error ? error.message : "Unknown error"}`,
    });
    throw error;
  }
}
