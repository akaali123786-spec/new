// File upload constants
export const MAX_FILE_SIZE = 10; // MB
export const ACCEPTED_FILE_TYPES = [
  // Documents
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document", // .docx
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", // .xlsx
  "application/vnd.ms-powerpoint",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation", // .pptx
  // Images
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/gif",
  "image/webp",
  // Archives
  "application/zip",
  "application/x-zip-compressed",
];
export const LOGO = {
	src: null,
	alt: "Garden Tuitions",
	name: "Garden Housing Tuition",
	description: "This platform is developed for the students of the Garden Housing Tuition.",
} as const;


// Course Category Gradients
export const CATEGORY_GRADIENTS: Record<string, string> = {
	"Computer Science": "bg-gradient-to-br from-blue-500 via-purple-500 to-indigo-600",
	"Mathematics": "bg-gradient-to-br from-green-400 via-cyan-500 to-teal-500",
	"Physics": "bg-gradient-to-br from-sky-500 via-indigo-500 to-violet-600",
	"AI & ML": "bg-gradient-to-br from-blue-500 via-purple-500 to-indigo-600",
	"Marketing": "bg-gradient-to-br from-green-400 via-cyan-500 to-teal-500",
	"Web Development": "bg-gradient-to-br from-sky-500 via-indigo-500 to-violet-600",
	"Design": "bg-gradient-to-br from-pink-500 via-rose-500 to-red-600",
};

export const DEFAULT_CATEGORY_GRADIENT = "bg-gradient-to-br from-gray-400 via-gray-500 to-gray-600";

// Course Code Pill Colors
export const PILL_COLORS: Record<string, string> = {
	AI: "bg-orange-50 text-orange-800 border-orange-200 dark:bg-orange-900/30 dark:text-orange-300 dark:border-orange-800/30",
	MKT: "bg-green-50 text-green-800 border-green-200 dark:bg-green-900/30 dark:text-green-300 dark:border-green-800/30",
	WEB: "bg-blue-50 text-blue-800 border-blue-200 dark:bg-blue-900/30 dark:text-blue-300 dark:border-blue-800/30",
	DES: "bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-900/30 dark:text-rose-300 dark:border-rose-800/30",
	CS: "bg-violet-50 text-violet-800 border-violet-200 dark:bg-violet-900/30 dark:text-violet-300 dark:border-violet-800/30",
	// Add course codes for our real data
	CS350: "bg-violet-50 text-violet-800 border-violet-200 dark:bg-violet-900/30 dark:text-violet-300 dark:border-violet-800/30",
	CS480: "bg-violet-50 text-violet-800 border-violet-200 dark:bg-violet-900/30 dark:text-violet-300 dark:border-violet-800/30",
	MATH301: "bg-green-50 text-green-800 border-green-200 dark:bg-green-900/30 dark:text-green-300 dark:border-green-800/30",
	MATH: "bg-green-50 text-green-800 border-green-200 dark:bg-green-900/30 dark:text-green-300 dark:border-green-800/30",
	MAT: "bg-green-50 text-green-800 border-green-200 dark:bg-green-900/30 dark:text-green-300 dark:border-green-800/30",
	PHYS: "bg-blue-50 text-blue-800 border-blue-200 dark:bg-blue-900/30 dark:text-blue-300 dark:border-blue-800/30",
	// Status colors
	"In Progress": "bg-blue-50 text-blue-800 border-blue-200 dark:bg-blue-900/30 dark:text-blue-300 dark:border-blue-800/30",
	"Not Started": "bg-gray-50 text-gray-800 border-gray-200 dark:bg-gray-900/30 dark:text-gray-300 dark:border-gray-800/30",
};

export const DEFAULT_PILL_COLOR = "bg-slate-50 text-slate-800 border-slate-200 dark:bg-slate-900/30 dark:text-slate-300 dark:border-slate-800/30";

// Teacher Dashboard Menu Items
export const TEACHER_MENU_ITEMS = [
	{ title: "Dashboard", iconName: "Grid3X3", href: "/teacher/dashboard" },
	{ title: "My Courses", iconName: "BookOpen", href: "/teacher/courses" },
	// { title: "Students", iconName: "Users", href: "/teacher/students" },
	// { title: "Assignments", iconName: "FileText", href: "/teacher/assignments" },
	// { title: "Grades", iconName: "GraduationCap", href: "/teacher/grades" },
  // { title: "AI Assistant", iconName: "Bot", href: "/teacher/ai-assistant" },
	{ title: "Calendar", iconName: "Calendar", href: "/teacher/calendar" },
	{ title: "Requests", iconName: "FileText", href: "/teacher/requests" },
	// { title: "Analytics", iconName: "BarChart3", href: "/teacher/analytics" },
] as const;

// Teacher Content Types (excluding quiz)
export const TEACHER_CONTENT_TYPES = [
	{ value: "homework", label: "Homework", icon: "BookOpen" },
	{ value: "assignment", label: "Assignment", icon: "FileText" },
	{ value: "lecture", label: "Lecture", icon: "PlayCircle" },
	{ value: "exam", label: "Exam", icon: "ClipboardCheck" },
	{ value: "project", label: "Project", icon: "Folder" },
	{ value: "discussion", label: "Discussion", icon: "MessageSquare" },
	{ value: "reading", label: "Reading", icon: "BookOpen" },
	{ value: "video", label: "Video", icon: "Video" },
	{ value: "resource", label: "Resource", icon: "File" },
] as const;
