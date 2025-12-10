"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Search, Loader2, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { searchStudents } from "@/features/admin/students/queries/search-students";

interface HeaderProps {
  className?: string;
}

interface StudentSearchResult {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  grade: string;
  section: string;
  rollNumber: string;
  displayText: string;
}

export function Header({ className }: HeaderProps) {
  const [searchQuery, setSearchQuery] = React.useState("");
  const [searchResults, setSearchResults] = React.useState<StudentSearchResult[]>([]);
  const [isSearching, setIsSearching] = React.useState(false);
  const [isPopoverOpen, setIsPopoverOpen] = React.useState(false);
  const router = useRouter();
  const searchTimeoutRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  // Debounced search
  React.useEffect(() => {
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }

    if (searchQuery.trim().length < 2) {
      setSearchResults([]);
      setIsPopoverOpen(false);
      return;
    }

    setIsSearching(true);
    setIsPopoverOpen(true);

    searchTimeoutRef.current = setTimeout(async () => {
      try {
        const results = await searchStudents(searchQuery);
        setSearchResults(results);
      } catch (error) {
        console.error("Error searching students:", error);
        setSearchResults([]);
      } finally {
        setIsSearching(false);
      }
    }, 300);

    return () => {
      if (searchTimeoutRef.current) {
        clearTimeout(searchTimeoutRef.current);
      }
    };
  }, [searchQuery]);

  const handleStudentClick = (studentId: string) => {
    setSearchQuery("");
    setSearchResults([]);
    setIsPopoverOpen(false);
    router.push(`/admin/students/${studentId}`);
  };

  const handleInputFocus = () => {
    if (searchResults.length > 0 || searchQuery.trim().length >= 2) {
      setIsPopoverOpen(true);
    }
  };

  return (
    <header
      className={cn(
        "sticky top-0 z-1 w-full backdrop-blur-md border-b border-border/40 pl-20",
        className
      )}
    >
      {/* Top Section */}
      <div className="flex h-16 items-center justify-between gap-4 px-6">
        {/* Left Side - Search Bar */}
        <div className="flex items-center flex-1">
          <Popover open={isPopoverOpen} onOpenChange={setIsPopoverOpen}>
            <PopoverTrigger asChild>
              <div className="relative w-full max-w-2xl">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground pointer-events-none" />
                <Input
                  type="search"
                  placeholder="Search students..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onFocus={handleInputFocus}
                  className="w-full pl-9 h-8 py-1 rounded-sm border-[0.5px] border-black dark:border-zinc-700"
                />
                {isSearching && (
                  <Loader2 className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-muted-foreground pointer-events-none" />
                )}
              </div>
            </PopoverTrigger>
            {(searchResults.length > 0 || (isSearching && searchQuery.trim().length >= 2)) && (
              <PopoverContent
                className="w-[var(--radix-popover-trigger-width)] p-0"
                align="start"
                onOpenAutoFocus={(e) => e.preventDefault()}
              >
                <div className="max-h-[400px] overflow-auto">
                  {isSearching ? (
                    <div className="flex items-center justify-center p-4">
                      <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                      <span className="ml-2 text-sm text-muted-foreground">Searching...</span>
                    </div>
                  ) : searchResults.length === 0 ? (
                    <div className="p-4 text-center text-sm text-muted-foreground">
                      No students found
                    </div>
                  ) : (
                    <div className="divide-y">
                      {searchResults.map((student) => (
                        <button
                          key={student.id}
                          type="button"
                          onClick={() => handleStudentClick(student.id)}
                          className="w-full px-4 py-3 text-left hover:bg-accent hover:text-accent-foreground transition-colors"
                        >
                          <div className="flex items-center gap-3">
                            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10">
                              <User className="h-4 w-4 text-primary" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="font-medium text-sm truncate">{student.name}</div>
                              <div className="text-xs text-muted-foreground truncate">
                                {student.grade}
                                {student.section && `-${student.section}`}
                                {student.rollNumber && ` • ${student.rollNumber}`}
                              </div>
                              {student.email && (
                                <div className="text-xs text-muted-foreground truncate">
                                  {student.email}
                                </div>
                              )}
                            </div>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </PopoverContent>
            )}
          </Popover>
        </div>

        {/* Right Side - Action Buttons */}
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            className="rounded-sm"
            style={{ fontFamily: "var(--font-5)" }}
            asChild
          >
            <Link href="/admin/staff">Staff</Link>
          </Button>
          <Button 
            variant="outline" 
            size="sm" 
            className="rounded-sm" 
            style={{ fontFamily: "var(--font-5)" }}
            asChild
          >
            <Link href="/admin/students">Students</Link>
          </Button>
          <Button 
            variant="outline" 
            size="sm" 
            className="rounded-sm" 
            style={{ fontFamily: "var(--font-5)" }}
            asChild
          >
            <Link href="/support">Support</Link>
          </Button>
        </div>
      </div>
    </header>
  );
}

