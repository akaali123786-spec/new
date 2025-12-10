"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Search, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import CourseCard from "@/components/reusable/CourseCard";	
import { getTeacherCourses } from "@/features/courses/queries/get-teacher-courses";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";

interface Course {
	id: string;
	title: string;
	courseCode: string;
	category: string;
	instructor: string;
	duration: string;
	progress: number;
	progressStatus?: "NOT_STARTED" | "IN_PROGRESS" | "COMPLETED";
}

// Get unique categories from constants
const categories = ["All", "Computer Science", "Mathematics", "Physics", "AI & ML", "Marketing", "Web Development", "Design"];

// Course Card Skeleton Component
function CourseCardSkeleton() {
	return (
		<div className="bg-card border border-border rounded-sm overflow-hidden flex flex-col h-full">
			<Skeleton className="h-28 w-full" />
			<div className="p-3 flex flex-col flex-grow space-y-3">
				<Skeleton className="h-5 w-20" />
				<Skeleton className="h-5 w-full" />
				<Skeleton className="h-4 w-2/3" />
				<div className="mt-auto flex items-center gap-2">
					<Skeleton className="h-6 w-24" />
					<Skeleton className="h-6 w-20" />
				</div>
			</div>
		</div>
	);
}

// Courses Header Component
function CoursesHeader() {
	return (
		<div className="w-full flex flex-col items-center mb-8">
			<h1 className="text-4xl md:text-4xl lg:text-4xl text-center tracking-tight" style={{ fontFamily: 'var(--font-new-simple-2)' }}>
				My Courses
			</h1>
            <p className="text-muted-foreground mt-2 text-center max-w-2xl">  
				Manage and organize your teaching courses.
			</p>
		</div>
	);
}

// Filter Bar Component
function FilterBar({
	searchQuery,
	setSearchQuery,
	selectedCategory,
	setSelectedCategory,
	categories,
}: {
	searchQuery: string;
	setSearchQuery: (query: string) => void;
	selectedCategory: string;
	setSelectedCategory: (category: string) => void;
	categories: string[];
}) {
	const hasActiveFilters = searchQuery !== "" || selectedCategory !== "All";

	const handleResetFilters = () => {
		setSearchQuery("");
		setSelectedCategory("All");
	};

	return (
		<div className="mb-8">
			<div className="flex flex-col md:flex-row items-center gap-4">
				{/* Search Input */}
				<div className="relative w-full md:flex-1">
					<label htmlFor="search-courses" className="sr-only">
						Search courses
					</label>
					<Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
					<Input
						id="search-courses"
						type="search"
						placeholder="Search courses by title, code, or instructor..."
						value={searchQuery}
						onChange={(e) => setSearchQuery(e.target.value)}
						className="pl-10 pr-4 py-2 w-full"
						aria-label="Search courses by title, code, or instructor"
					/>
				</div>

				{/* Category Filter */}
				<div className="flex items-center gap-3 w-full md:w-auto">
					<label htmlFor="category-filter" className="sr-only">
						Filter by category
					</label>
					<select
						id="category-filter"
						value={selectedCategory}
						onChange={(e) => setSelectedCategory(e.target.value)}
						className="h-9 px-3 rounded-md border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2"
						aria-label="Filter courses by category"
					>
						{categories.map((category) => (
							<option key={category} value={category}>
								{category}
							</option>
						))}
					</select>

					{hasActiveFilters && (
						<Button
							variant="ghost"
							size="sm"
							onClick={handleResetFilters}
							className="text-muted-foreground hover:text-foreground"
							aria-label="Reset filters"
						>
							<X className="h-4 w-4 mr-1" /> Reset
						</Button>
					)}
				</div>
			</div>
		</div>
	);
}

// Main Courses Page Component
export default function TeacherCoursesPage() {
	const router = useRouter();
	const [searchQuery, setSearchQuery] = useState("");
	const [selectedCategory, setSelectedCategory] = useState("All");
	const [courses, setCourses] = useState<Course[]>([]);
	const [isLoading, setIsLoading] = useState(true);
	const [error, setError] = useState<string | null>(null);

	// Fetch courses function
	async function fetchCourses() {
		try {
			setIsLoading(true);
			setError(null);
			const data = await getTeacherCourses();
			setCourses(data);
		} catch (error) {
			console.error("Error fetching courses:", error);
			const errorMessage = error instanceof Error ? error.message : "Failed to load courses. Please try again.";
			setError(errorMessage);
			setCourses([]);
		} finally {
			setIsLoading(false);
		}
	}

	// Fetch courses on mount
	useEffect(() => {
		fetchCourses();
	}, []);

	// Filter courses
	const filteredCourses = courses.filter((course) => {
		const matchesSearch =
			searchQuery === "" ||
			course.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
			course.courseCode.toLowerCase().includes(searchQuery.toLowerCase()) ||
			course.instructor.toLowerCase().includes(searchQuery.toLowerCase()) ||
			course.category.toLowerCase().includes(searchQuery.toLowerCase());

		const matchesCategory =
			selectedCategory === "All" || course.category === selectedCategory;

		return matchesSearch && matchesCategory;
	});

	// Separate courses into sections
	const inProgressCourses = filteredCourses.filter((course) => course.progressStatus === "IN_PROGRESS");
	const allCourses = filteredCourses.filter((course) => course.progressStatus !== "IN_PROGRESS");

	return (

			<div className="flex flex-col gap-8 max-w-5xl mx-auto">
				<Breadcrumb className="mb-4">
					<BreadcrumbList>
						<BreadcrumbItem>
							<BreadcrumbLink href="/teacher/dashboard">Dashboard</BreadcrumbLink>
						</BreadcrumbItem>
						<BreadcrumbSeparator />
						<BreadcrumbItem>
							<BreadcrumbPage>My Courses</BreadcrumbPage>
						</BreadcrumbItem>
					</BreadcrumbList>
				</Breadcrumb>
				
				<CoursesHeader />

				{/* Filter Bar */}
				<FilterBar
					searchQuery={searchQuery}
					setSearchQuery={setSearchQuery}
					selectedCategory={selectedCategory}
					setSelectedCategory={setSelectedCategory}
					categories={categories}
				/>

				{/* Error State */}
				{error && (
					<div className="col-span-full text-center py-10 rounded-lg border border-destructive/50 bg-destructive/10">
						<p className="text-lg font-medium text-destructive mb-2">
							Error Loading Courses
						</p>
						<p className="text-muted-foreground mb-4">
							{error}
						</p>
						<Button
							onClick={fetchCourses}
							variant="default"
							className="mt-2"
						>
							Try Again
						</Button>
					</div>
				)}

				{/* Loading State */}
				{isLoading ? (
					<>
						{/* In Progress Section Skeleton */}
						<section className="mb-12">
							<h2 className="text-2xl font-semibold mb-4">
								In Progress
							</h2>
							<div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
								{Array(3)
									.fill(0)
									.map((_, index) => (
										<CourseCardSkeleton key={`in-progress-${index}`} />
									))}
							</div>
						</section>

						{/* All Courses Section Skeleton */}
						<section>
							<h2 className="text-2xl font-semibold mb-4">
								All Courses
							</h2>
							<div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
								{Array(6)
									.fill(0)
									.map((_, index) => (
										<CourseCardSkeleton key={`all-courses-${index}`} />
									))}
							</div>
						</section>
					</>
				) : !error ? (
					<>
						{/* No Results Message */}
						{filteredCourses.length === 0 && (
							<div className="col-span-full text-center py-10 rounded-lg">
								<Search className="h-12 w-12 mx-auto text-muted-foreground mb-3" />
								<p className="text-lg font-medium text-foreground mb-1">
									No Courses Found
								</p>
								<p className="text-muted-foreground">
									Try adjusting your search or filter criteria.
								</p>
							</div>
						)}

						{/* In Progress Section */}
						{inProgressCourses.length > 0 && (
							<section className="mb-12">
								<h2 className="text-2xl font-semibold mb-4">
									In Progress
								</h2>
								<div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
									{inProgressCourses.map((course) => (
										<CourseCard
											key={course.id}
											id={course.id}
											title={course.title}
											courseCode={course.courseCode}
											category={course.category}
											instructor={course.instructor}
											duration={course.duration}
											progress={course.progress}
											progressStatus={course.progressStatus}
											onClick={() => {
												// Navigate to teacher course page
												router.push(`/teacher/courses/${course.id}`);
											}}
										/>
									))}
								</div>
							</section>
						)}

						{/* All Courses Section */}
						{allCourses.length > 0 && (
							<section>
								<h2 className="text-2xl font-semibold mb-4">
									All Courses
								</h2>
								<div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
									{allCourses.map((course) => (
										<CourseCard
											key={course.id}
											id={course.id}
											title={course.title}
											courseCode={course.courseCode}
											category={course.category}
											instructor={course.instructor}
											duration={course.duration}
											progress={course.progress}
											progressStatus={course.progressStatus}
											onClick={() => {
												// Navigate to teacher course page
												router.push(`/teacher/courses/${course.id}`);
											}}
										/>
									))}
								</div>
							</section>
						)}
					</>
				) : null}
			</div>

	);
}

