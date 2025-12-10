export const SCHOOL_NAME = "Indic International School";
export const SCHOOL_ADDRESS = "Kompally, Hyderabad ";
export const PROVIDES_DINING = true;
export const PROVIDES_TRANSPORT = true;

// All available grades
export const GRADES = ["KG", "LKG", "UKG", "1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12"];

// All available sections (used as fallback)
export const SECTIONS = ["A", "B", "C", "D", "E", "F", "G"];

export const LOGO = {
	src: "/indic_logo.png",
	alt: SCHOOL_NAME,
	name: SCHOOL_NAME,
	description: SCHOOL_ADDRESS,
	loginImage: "/pic.png", // URL or path to login page background image
} as const;





// Grade to sections mapping
// Grades with null have no sections (single class)
// Grades with array have those specific sections
export const GRADE_SECTIONS: Record<string, string[] | null> = {
  "KG": null,        // No sections
  "LKG": null,       // No sections
  "UKG": null,       // No sections
  "1": ["A", "B", "C"],      // 3 sections
  "2": ["A", "B", "C"],      // 3 sections
  "3": ["A", "B", "C", "D"], // 4 sections
  "4": ["A", "B", "C", "D"], // 4 sections
  "5": ["A", "B", "C", "D", "E"], // 5 sections
  "6": ["A", "B", "C", "D", "E"], // 5 sections
  "7": ["A", "B", "C", "D", "E", "F"], // 6 sections
  "8": ["A", "B", "C", "D", "E", "F"], // 6 sections
  "9": ["A", "B", "C", "D", "E", "F", "G"], // 7 sections
  "10": ["A", "B", "C", "D", "E", "F", "G"], // 7 sections
  "11": ["A", "B", "C", "D"], // 4 sections (Science, Commerce, Arts streams)
  "12": ["A", "B", "C", "D"], // 4 sections (Science, Commerce, Arts streams)
};

// Helper function to get sections for a grade
export function getSectionsForGrade(grade: string): string[] | null {
  return GRADE_SECTIONS[grade] ?? null;
}

// Helper function to check if grade has sections
export function gradeHasSections(grade: string): boolean {
  return GRADE_SECTIONS[grade] !== null;
}

// Current Academic Year (format: "YYYY-YYYY" or "YYYY-YY")
// Update this at the start of each academic year
export const CURRENT_ACADEMIC_YEAR = "2024-2025";

// ============================================================================
// School Contact & Bank Details (for invoices and receipts)
// ============================================================================

/**
 * School Contact Information
 */
export const SCHOOL_CONTACT = {
  phone: "+91 40-XXXXXXXX",
  email: "info@indicschool.edu.in",
} as const;

/**
 * School Bank Account Details (for fee payments)
 */
export const SCHOOL_BANK_DETAILS = {
  accountName: SCHOOL_NAME,
  accountNumber: "1234567890123456",
  bankName: "State Bank of India",
  bankShortName: "SBI",
  ifscCode: "SBIN0000001",
  branch: "Kompally, Hyderabad",
  upiId: "indicschool@sbi",
} as const;

// Admin User ID (will be replaced by logged-in user ID later)
export const ADMIN_USER_ID = "ADM-001";

// Dashboard routes for different user roles
export const DASHBOARD_ROUTES = {
  admin: "/admin",
  teacher: "/teacher/dashboard", // Teachers use the same dashboard as students for now
  student: "/dashboard",
} as const;

// Fee component/category options (full names)
export const FEE_COMPONENT_OPTIONS = [
  "Tuition Fee",
  "Lab Fees",
  "Library Fees",
  "ERP Fees",
  "Transport Fees",
  "Mess Fees",
  "Exam Fees",
  "Sports Fees",
  "Admission Fee",
  "Development Fee",
  "Hostel Fees",
  "Uniform Fees",
  "Book Fees",
  "Activity Fees",
  "Maintenance Fee",
  "Other",
] as const;

// ============================================================================
// ESSL Biometric Device Configuration
// ============================================================================

/**
 * Default late threshold for staff attendance
 * Staff checking in after this time will be marked as "Late"
 * Format: Hour (0-23), Minute (0-59)
 */
export const ESSL_DEFAULT_LATE_THRESHOLD_HOUR = 9; // 9:00 AM
export const ESSL_DEFAULT_LATE_THRESHOLD_MINUTE = 0;

/**
 * Default device type for new devices
 * - AUTO: Uses status field from device (0=check-in, 1=check-out)
 * - CHECK_IN: All scans from this device are treated as check-in
 * - CHECK_OUT: All scans from this device are treated as check-out
 */
export const ESSL_DEFAULT_DEVICE_TYPE: "AUTO" | "CHECK_IN" | "CHECK_OUT" = "AUTO";

/**
 * ESSL Webhook Endpoint Path
 * This is where ESSL devices send attendance data via iClock protocol
 */
export const ESSL_WEBHOOK_PATH = "/iclock/cdata.aspx";

/**
 * ESSL Device API Endpoints
 */
export const ESSL_API_PATHS = {
  WEBHOOK: "/iclock/cdata.aspx",
  GET_REQUEST: "/iclock/getrequest.aspx",
  DEVICE_CMD: "/iclock/devicecmd.aspx",
  DEVICES: "/api/essl/devices",
} as const;

/**
 * ESSL Device Configuration
 * These values are used when creating new devices or as fallbacks
 */
export const ESSL_CONFIG = {
  DEFAULT_LATE_THRESHOLD_HOUR: ESSL_DEFAULT_LATE_THRESHOLD_HOUR,
  DEFAULT_LATE_THRESHOLD_MINUTE: ESSL_DEFAULT_LATE_THRESHOLD_MINUTE,
  DEFAULT_DEVICE_TYPE: ESSL_DEFAULT_DEVICE_TYPE,
  WEBHOOK_PATH: ESSL_WEBHOOK_PATH,
} as const;
