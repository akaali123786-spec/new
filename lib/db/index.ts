import { PrismaClient, Category, ParentStatus, BloodGroup, Title, Qualification, Occupation } from '@prisma/client';
import type { Prisma } from '@prisma/client';
import { createId } from '@paralleldrive/cuid2';

// PrismaClient is attached to the `global` object in development to prevent
// exhausting your database connection limit.
// Learn more: https://pris.ly/d/help/nextjs-best-practices

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['query', 'error', 'warn'] : ['error'],
  });

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma;

// Export Prisma client as db for backward compatibility
export const db = prisma;

// Export types from Prisma
export type Family = Prisma.FamilyGetPayload<{}>;
export type Student = Prisma.StudentGetPayload<{}>;
export type AdmissionFile = Prisma.AdmissionFileGetPayload<{}>;

// Export enums
export type { Category, ParentStatus, BloodGroup, Title, Qualification, Occupation };

// Export type helpers for creating new records
export type NewFamily = Prisma.FamilyCreateInput;
export type NewStudent = Prisma.StudentCreateInput;
export type NewAdmissionFile = Prisma.AdmissionFileCreateInput;

// Export createId for use in application code if needed
export { createId };
