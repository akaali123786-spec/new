"use client";

import { cn } from "@/lib/utils";
import { useRouter } from "next/navigation";
import {
	CATEGORY_GRADIENTS,
	DEFAULT_CATEGORY_GRADIENT,
	PILL_COLORS,
	DEFAULT_PILL_COLOR,
} from "@/lib/constants";

export interface CourseCardProps {
	id: string;
	title: string;
	courseCode: string;
	category: string;
	instructor: string;
	duration: string;
	progress?: number;
	progressStatus?: "NOT_STARTED" | "IN_PROGRESS" | "COMPLETED";
	year?: number | null;
	semester?: string | null;
	onClick?: () => void;
}

const getCategoryGradient = (category: string): string => {
	return CATEGORY_GRADIENTS[category] || DEFAULT_CATEGORY_GRADIENT;
};

const getCourseCodeColor = (courseCode: string) => {
	// Prioritize full course codes first
	if (PILL_COLORS[courseCode]) {
		return PILL_COLORS[courseCode];
	}

	// Check for CS course codes (CS100, CS200, CS350, etc)
	if (courseCode.startsWith("CS")) {
		return PILL_COLORS.CS;
	}

	// Check for MATH course codes (MATH100, MATH301, etc)
	if (courseCode.startsWith("MATH")) {
		return PILL_COLORS.MATH;
	}

	// Check for MAT course codes (MAT 630, MAT 230, etc)
	if (courseCode.startsWith("MAT ")) {
		return PILL_COLORS.MATH;
	}

	// Check for PHYS course codes (PHYS100, PHYS200, etc)
	if (courseCode.startsWith("PHYS")) {
		return PILL_COLORS.PHYS;
	}

	// Check for AI course codes (AI100, AI200, etc)
	if (courseCode.startsWith("AI")) {
		return PILL_COLORS.AI;
	}

	// Check for WEB course codes (WEB100, WEB200, etc)
	if (courseCode.startsWith("WEB")) {
		return PILL_COLORS.WEB;
	}

	// Check for MKT course codes (MKT100, MKT200, etc)
	if (courseCode.startsWith("MKT")) {
		return PILL_COLORS.MKT;
	}

	// Check for DES course codes (DES100, DES200, etc)
	if (courseCode.startsWith("DES")) {
		return PILL_COLORS.DES;
	}

	// Default color for unknown codes
	return DEFAULT_PILL_COLOR;
};

export default function CourseCard({
	id,
	title,
	courseCode,
	category,
	instructor,
	duration,
	progress = 0,
	progressStatus,
	year,
	semester,
	onClick,
}: CourseCardProps) {
	const router = useRouter();
	const gradientClass = getCategoryGradient(category);
	const displayCourseCode = courseCode || "UNKNOWN";
	
	// Use progressStatus if provided, otherwise fall back to progress-based logic
	let status: string;
	if (progressStatus) {
		switch (progressStatus) {
			case "IN_PROGRESS":
				status = "In Progress";
				break;
			case "COMPLETED":
				status = "Completed";
				break;
			case "NOT_STARTED":
			default:
				status = "Not Started";
				break;
		}
	} else {
		status = progress > 0 ? "In Progress" : "Not Started";
	}
	
	const courseCodeColor = getCourseCodeColor(displayCourseCode);

	const handleClick = () => {
		if (onClick) {
			onClick();
		} else {
			router.push(`/courses/${id}`);
		}
	};

	const handleKeyDown = (e: React.KeyboardEvent) => {
		if (e.key === "Enter" || e.key === " ") {
			e.preventDefault();
			handleClick();
		}
	};

	return (
		<div
			className="bg-card border border-border rounded-sm overflow-hidden transition-shadow duration-200 hover:shadow-md flex flex-col h-full group cursor-pointer"
			onClick={handleClick}
			tabIndex={0}
			role="button"
			aria-label={`Go to course: ${title}`}
			onKeyDown={handleKeyDown}
		>
			<div className={`relative h-28 w-full ${gradientClass}`}></div>
			<div className="p-3 flex flex-col flex-grow">
				<div className="mb-2">
					<span
						className={cn(
							"inline-flex items-center rounded-md border px-2.5 py-0.5 text-xs font-medium",
							courseCodeColor
						)}
					>
						{displayCourseCode}
					</span>
				</div>
				<h3 className="text-base mb-1 line-clamp-2 text-foreground leading-tight group-hover:text-primary transition-colors" style={{ fontFamily: 'var(--font-new-simple-2)' }}>
					{title}
				</h3>
				<p className="text-xs text-muted-foreground mb-2 truncate">
					{instructor}
				</p>
				{(year || semester) && (
					<p className="text-xs text-muted-foreground mb-2">
						{year && semester ? `${semester} ${year}` : year ? year.toString() : semester || ""}
					</p>
				)}
				<div className="mt-auto flex items-center gap-2 pt-1">
					<span
						className={cn(
							"inline-flex items-center rounded-md border px-2.5 py-0.5 text-xs font-medium",
							PILL_COLORS[status] || DEFAULT_PILL_COLOR
						)}
					>
						{status}
					</span>
					<span className="inline-flex items-center rounded-md border px-2.5 py-0.5 text-xs font-medium bg-zinc-50 text-zinc-800 border-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:border-zinc-700">
						{duration}
					</span>
				</div>
				{progress > 0 && (
					<div className="mt-2">
						<div className="w-full bg-secondary h-1 rounded-full overflow-hidden">
							<div
								className="bg-primary h-full rounded-full"
								style={{ width: `${progress}%` }}
							></div>
						</div>
					</div>
				)}
			</div>
		</div>
	);
}

