import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Prose } from "@/components/reusable/Prose";

export default function TeacherCoursePageSkeleton() {
  return (
    <Prose className="aeonik">
      <div className="min-h-screen bg-background mb-10">
        {/* Header Skeleton */}
        <div className="relative p-6 md:p-10 bg-background">
          <div className="max-w-screen-xl mx-auto">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-3">
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-8 w-64" />
                <Skeleton className="h-4 w-48" />
              </div>
              <Skeleton className="h-9 w-32" />
            </div>
          </div>
        </div>

        {/* Navigation Skeleton */}
        <div className="sticky top-0 z-10 w-full bg-background border-b border-border">
          <div className="max-w-screen-xl mx-auto px-4">
            <div className="flex items-center space-x-6 overflow-x-auto h-14">
              {[1, 2].map((i) => (
                <Skeleton key={i} className="h-4 w-32" />
              ))}
            </div>
          </div>
        </div>

        <div className="max-w-screen-xl mx-auto px-4">
          <div className="pt-6 space-y-8">
            {/* Announcements Skeleton */}
            <div className="border border-border rounded-lg bg-background shadow-sm overflow-hidden">
              <div className="bg-background px-4 sm:px-6 py-3 border-b border-border flex justify-between items-center">
                <Skeleton className="h-6 w-32" />
                <div className="flex gap-2">
                  <Skeleton className="h-8 w-24" />
                  <Skeleton className="h-8 w-32" />
                </div>
              </div>
              <div className="p-4 sm:p-6 space-y-4">
                {[1, 2].map((i) => (
                  <div key={i} className="p-4 rounded-lg bg-muted border border-border">
                    <div className="flex items-center justify-between mb-2">
                      <Skeleton className="h-5 w-48" />
                      <Skeleton className="h-4 w-24" />
                    </div>
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-4 w-3/4 mt-2" />
                  </div>
                ))}
              </div>
            </div>

            {/* Course Content Skeleton */}
            <div className="border border-border rounded-lg bg-background shadow-sm overflow-hidden">
              <div className="bg-background px-4 sm:px-6 py-3 border-b border-border flex justify-between items-center">
                <Skeleton className="h-6 w-32" />
                <Skeleton className="h-8 w-28" />
              </div>
              <div className="divide-y divide-border">
                {[1, 2, 3].map((moduleIndex) => (
                  <div key={moduleIndex} className="bg-background">
                    <div className="flex items-center p-4 justify-between border-b border-border">
                      <div className="flex items-center gap-2">
                        <Skeleton className="h-4 w-4" />
                        <Skeleton className="h-5 w-48" />
                      </div>
                    </div>
                    <div className="divide-y divide-border/50">
                      {[1, 2, 3].map((itemIndex) => (
                        <div
                          key={itemIndex}
                          className="flex items-center p-4 gap-4"
                        >
                          <Skeleton className="h-5 w-5" />
                          <div className="flex-1 space-y-2">
                            <Skeleton className="h-4 w-3/4" />
                            <Skeleton className="h-3 w-1/2" />
                          </div>
                          <div className="flex items-center gap-2">
                            <Skeleton className="h-6 w-20" />
                            <Skeleton className="h-7 w-7" />
                          </div>
                        </div>
                      ))}
                      <div className="p-4">
                        <Skeleton className="h-9 w-full" />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </Prose>
  );
}

