// NOTE: This file is kept for reference only. The database has been migrated to Prisma.
// Import types and database client from '../index' instead.
// This file will be removed in a future cleanup.

import { pgTable, text, date, varchar, timestamp, pgEnum, boolean, integer, index } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { createId } from "@paralleldrive/cuid2";

// Enum for category options in secondary information
export const categoryEnum = pgEnum("category", [
  "None",
  "OBC",
  "OBC-II",
  "OC",
  "SC-MALA",
  "ST",
  "BC",
  "BC (IB)",
]);

// Enum for parent status
export const parentStatusEnum = pgEnum("parent_status", [
  "Both",
  "Father",
  "Mother"
]);

// Enum for blood group
export const bloodGroupEnum = pgEnum("blood_group", [
  "A+",
  "A-",
  "B+",
  "B-",
  "AB+",
  "AB-",
  "O+",
  "O-",
]);

// Enum for title/prefix
export const titleEnum = pgEnum("title", [
  "Dr.",
  "Mr.",
  "Mrs.",
  "Ms.",
  "Prof.",
]);

// Enum for qualification
export const qualificationEnum = pgEnum("qualification", [
  "Undergraduate",
  "Graduate",
  "Postgraduate",
  "Diploma",
  "Professional",
  "Doctorate",
  "Other",
]);

// Enum for occupation
export const occupationEnum = pgEnum("occupation", [
  "Business",
  "Homemaker",
  "Service",
  "Teaching",
  "Retired",
  "Self-employed",
  "Other",
]);

// Families table to group siblings and parents together
export const families = pgTable("families", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => createId()),
  name: text("name"), // Optional family name (e.g., "Sharma Family")
  // Primary contact (usually one parent) for communications
  primaryContactName: text("primary_contact_name"),
  primaryContactPhone: varchar("primary_contact_phone", { length: 20 }),
  primaryContactEmail: varchar("primary_contact_email", { length: 255 }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// Student table with general information
export const students = pgTable("students", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => createId()),
  
  // Family relationship - links siblings together
  familyId: text("family_id").references(() => families.id, { onDelete: "set null" }),
  
  // General Information - Required fields
  firstName: text("first_name").notNull(),
  lastName: text("last_name").notNull(),
  admissionClass: text("admission_class").notNull(),
  dateOfBirth: date("date_of_birth").notNull(),
  mobileNumber: varchar("mobile_number", { length: 20 }).notNull(), // For SMS
  gender: text("gender").notNull(), // e.g., "Male", "Female", "Other"
  primaryEmail: varchar("primary_email", { length: 255 }).notNull(),

  // school related information
  grade: text("grade").notNull(),
  section: text("section").notNull(),
  
  // General Information - Optional fields
  middleName: text("middle_name"),
  motherTongue: text("mother_tongue"),
  placeOfBirth: text("place_of_birth"),
  secondLanguage: text("second_language"),
  thirdLanguage: text("third_language"),
  bloodGroup: bloodGroupEnum("blood_group"),
  identificationMarks: text("identification_marks"),
  caste: text("caste"),
  religion: text("religion"),
  
  // Secondary Information - Optional fields
  category: categoryEnum("category"), // None, OBC, OBC-II, OC, SC-MALA, ST, BC, BC (IB)
  nationality: text("nationality"),
  
  // Secondary Information - Required fields
  aadhaarNumber: varchar("aadhaar_number", { length: 12 }).notNull(), // 12-digit Aadhaar number
  requiresSchoolTransport: boolean("requires_school_transport").notNull().default(false),
  parentStatus: parentStatusEnum("parent_status").notNull(), // Father, Mother, or Both
  
  // Address Information
  residentialAddress: text("residential_address"),
  residentialPinCode: varchar("residential_pin_code", { length: 10 }),
  residentialPhoneNumber: varchar("residential_phone_number", { length: 20 }),
  permanentAddress: text("permanent_address"),
  permanentPinCode: varchar("permanent_pin_code", { length: 10 }),
  permanentPhoneNumber: varchar("permanent_phone_number", { length: 20 }),
  
  // Further Details - Father's Information (Optional - required if parentStatus is "Father" or "Both")
  fatherTitle: titleEnum("father_title"), // Dr., Mr., etc.
  fatherName: text("father_name"),
  fatherDateOfBirth: date("father_date_of_birth"),
  fatherAadhaarNumber: varchar("father_aadhaar_number", { length: 12 }),
  fatherEmail: varchar("father_email", { length: 255 }),
  fatherPhoneNumber: varchar("father_phone_number", { length: 20 }),
  fatherQualification: qualificationEnum("father_qualification"), // Graduate, Postgraduate, Undergraduate, etc.
  fatherOccupation: occupationEnum("father_occupation"), // Business, Homemaker, Service, Teaching, etc.
  
  // Further Details - Mother's Information (Optional - required if parentStatus is "Mother" or "Both")
  motherTitle: titleEnum("mother_title"), // Dr., Mrs., Ms., etc.
  motherName: text("mother_name"),
  motherDateOfBirth: date("mother_date_of_birth"),
  motherAadhaarNumber: varchar("mother_aadhaar_number", { length: 12 }),
  motherEmail: varchar("mother_email", { length: 255 }),
  motherPhoneNumber: varchar("mother_phone_number", { length: 20 }),
  motherQualification: qualificationEnum("mother_qualification"), // Graduate, Postgraduate, Undergraduate, etc.
  motherOccupation: occupationEnum("mother_occupation"), // Business, Homemaker, Service, Teaching, etc.
  
  // Guardian Details (Optional)
  guardianName: text("guardian_name"),
  guardianRelation: text("guardian_relation"), // e.g., Uncle, Aunt, Grandfather, etc.
  guardianPhoneNumber: varchar("guardian_phone_number", { length: 20 }),
  
  // Previous School History (Optional)
  previousSchoolName: text("previous_school_name"),
  previousSchoolAddress: text("previous_school_address"),
  previousSchoolStandardPassed: text("previous_school_standard_passed"), // Standard/Class passed out
  previousSchoolTcNumber: text("previous_school_tc_number"), // Transfer Certificate number
  previousSchoolBoard: text("previous_school_board"), // e.g., CBSE, ICSE, State Board, etc.
  previousSchoolRollNumber: text("previous_school_roll_number"),
  previousSchoolReasonForLeaving: text("previous_school_reason_for_leaving"),
  
  // Timestamps
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// Admission Files table for storing file metadata
export const admissionFiles = pgTable("admission_files", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => createId()),
  studentId: text("student_id")
    .notNull()
    .references(() => students.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  s3Key: text("s3_key").notNull(),
  size: integer("size").notNull(),
  mimeType: text("mime_type"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => ({
  studentIdIdx: index("admission_files_student_id_idx").on(table.studentId),
}));

// Relations for querying
export const familiesRelations = relations(families, ({ many }) => ({
  students: many(students),
}));

export const studentsRelations = relations(students, ({ one, many }) => ({
  family: one(families, {
    fields: [students.familyId],
    references: [families.id],
  }),
  admissionFiles: many(admissionFiles),
}));

export const admissionFilesRelations = relations(admissionFiles, ({ one }) => ({
  student: one(students, {
    fields: [admissionFiles.studentId],
    references: [students.id],
  }),
}));

// Type exports for TypeScript
export type Family = typeof families.$inferSelect;
export type NewFamily = typeof families.$inferInsert;
export type Student = typeof students.$inferSelect;
export type NewStudent = typeof students.$inferInsert;
export type AdmissionFile = typeof admissionFiles.$inferSelect;
export type NewAdmissionFile = typeof admissionFiles.$inferInsert;


