"use server";

import { db } from "@/lib/db";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";
import { isAdmin } from "@/features/auth/queries/is-admin";
import { logSuccess, logFailure } from "@/lib/audit/log-audit-event";

export async function createSubject(name: string, code?: string) {
  await isAdmin();
  
  if (!name.trim()) {
    throw new Error("Subject name is required");
  }

  // Check if subject with same name already exists
  const existing = await db.subject.findFirst({
    where: {
      name: name.trim(),
    },
  });

  if (existing) {
    throw new Error("Subject with this name already exists");
  }

  try {
    const auth = await getAuthOrRedirect();
    const subject = await db.subject.create({
      data: {
        name: name.trim(),
        code: code?.trim() || null,
      },
    });

    await logSuccess("CREATE", "Subject", {
      userId: auth.user.id,
      userEmail: auth.user.email,
      details: `Created new subject: "${subject.name}"${subject.code ? ` with code "${subject.code}"` : ""}`,
      metadata: { subjectId: subject.id, name: subject.name, code: subject.code },
    });

    return {
      id: subject.id,
      name: subject.name,
      code: subject.code,
    };
  } catch (error) {
    const auth = await getAuthOrRedirect();
    await logFailure("CREATE", "Subject", {
      userId: auth.user.id,
      userEmail: auth.user.email,
      details: `Failed to create subject: ${error instanceof Error ? error.message : "Unknown error"}`,
    });
    throw error;
  }
}

