"use client";

import React, { useState, useEffect, useMemo } from "react";
import {
  Award,
  Search,
  User,
  Calendar,
  Loader2,
  Send,
  Filter,
  ChevronRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { toastSuccess, toastError } from "@/lib/toast-helpers";

import { getBadges } from "@/features/admin/appreciation/queries/get-badges";
import { getAwardedBadges } from "@/features/admin/appreciation/queries/get-awarded-badges";
import { awardBadge } from "@/features/admin/appreciation/mutations/award-badge";
import { searchStudents } from "@/features/admin/students/queries/search-students";

interface BadgeOption {
  id: string;
  name: string;
  description: string | null;
  imageUrl: string | null;
}

interface StudentOption {
  id: string;
  name: string;
  grade: string;
  section: string;
  displayText: string;
}

interface AwardedBadge {
  id: string;
  student: {
    id: string;
    name: string;
    picture: string | null;
    grade: string | undefined;
    section: string | undefined;
  };
  badge: {
    id: string;
    name: string;
    description: string | null;
    imageUrl: string | null;
  };
  awardedBy: {
    id: string;
    name: string;
  };
  note: string;
  academicYear: string;
  createdAt: Date;
}

export default function AwardBadgePage() {
  // State
  const [badges, setBadges] = useState<BadgeOption[]>([]);
  const [awardedBadges, setAwardedBadges] = useState<AwardedBadge[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Student search
  const [studentSearch, setStudentSearch] = useState("");
  const [studentResults, setStudentResults] = useState<StudentOption[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [studentPopoverOpen, setStudentPopoverOpen] = useState(false);

  // Form state
  const [selectedStudent, setSelectedStudent] = useState<StudentOption | null>(
    null
  );
  const [selectedBadgeId, setSelectedBadgeId] = useState<string>("");
  const [note, setNote] = useState("");

  // History filter
  const [historyFilter, setHistoryFilter] = useState("all");

  // Fetch badges and awarded badges
  useEffect(() => {
    const fetchData = async () => {
      try {
        setIsLoading(true);
        const [badgesData, awardedData] = await Promise.all([
          getBadges(),
          getAwardedBadges(),
        ]);
        setBadges(badgesData);
        setAwardedBadges(awardedData);
      } catch (error) {
        console.error("Error fetching data:", error);
        toastError("Failed to load data");
      } finally {
        setIsLoading(false);
      }
    };
    fetchData();
  }, []);

  // Search students with debounce
  useEffect(() => {
    if (studentSearch.length < 2) {
      setStudentResults([]);
      return;
    }

    const timer = setTimeout(async () => {
      setIsSearching(true);
      try {
        const results = await searchStudents(studentSearch);
        setStudentResults(results);
      } catch (error) {
        console.error("Error searching students:", error);
      } finally {
        setIsSearching(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [studentSearch]);

  // Filter awarded badges
  const filteredAwardedBadges = useMemo(() => {
    if (historyFilter === "all") return awardedBadges;
    return awardedBadges.filter((ab) => ab.badge.id === historyFilter);
  }, [awardedBadges, historyFilter]);

  // Get selected badge details
  const selectedBadge = badges.find((b) => b.id === selectedBadgeId);

  // Handle form submission
  const handleAwardBadge = async () => {
    if (!selectedStudent) {
      toastError("Please select a student");
      return;
    }
    if (!selectedBadgeId) {
      toastError("Please select a badge");
      return;
    }
    if (!note.trim()) {
      toastError("Please provide a note explaining why this badge is being awarded");
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await awardBadge({
        studentId: selectedStudent.id,
        badgeId: selectedBadgeId,
        note: note.trim(),
      });

      // Refresh awarded badges
      const awardedData = await getAwardedBadges();
      setAwardedBadges(awardedData);

      // Reset form
      setSelectedStudent(null);
      setSelectedBadgeId("");
      setNote("");
      setStudentSearch("");

      toastSuccess(`Badge "${result.badgeName}" awarded to ${result.studentName}`);
    } catch (error: any) {
      console.error("Error awarding badge:", error);
      toastError(error.message || "Failed to award badge");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Format date
  const formatDate = (date: Date) => {
    return new Date(date).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-30 bg-background border-b px-6 py-4">
        <div className="max-w-[1400px] mx-auto">
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <Award className="w-6 h-6 text-amber-500" />
            Award Badge
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Recognize students with appreciation badges
          </p>
        </div>
      </header>

      <main className="max-w-[1400px] mx-auto p-6 space-y-6">
        <div className="grid lg:grid-cols-[1fr_400px] gap-6">
          {/* Award Form */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Award a Badge</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Student Selection */}
              <div className="space-y-2">
                <Label>Select Student *</Label>
                <Popover open={studentPopoverOpen} onOpenChange={setStudentPopoverOpen}>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      role="combobox"
                      className="w-full justify-between"
                    >
                      {selectedStudent ? (
                        <span className="flex items-center gap-2">
                          <User className="w-4 h-4 text-muted-foreground" />
                          {selectedStudent.displayText}
                        </span>
                      ) : (
                        <span className="text-muted-foreground">
                          Search for a student...
                        </span>
                      )}
                      <ChevronRight className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-[400px] p-0" align="start">
                    <Command shouldFilter={false}>
                      <CommandInput
                        placeholder="Type student name or grade..."
                        value={studentSearch}
                        onValueChange={setStudentSearch}
                      />
                      <CommandList>
                        {isSearching ? (
                          <div className="p-4 text-center">
                            <Loader2 className="w-4 h-4 animate-spin mx-auto" />
                          </div>
                        ) : studentSearch.length < 2 ? (
                          <CommandEmpty>Type at least 2 characters to search...</CommandEmpty>
                        ) : studentResults.length === 0 ? (
                          <CommandEmpty>No students found.</CommandEmpty>
                        ) : (
                          <CommandGroup>
                            {studentResults.map((student) => (
                              <CommandItem
                                key={student.id}
                                onSelect={() => {
                                  setSelectedStudent(student);
                                  setStudentPopoverOpen(false);
                                }}
                                className="cursor-pointer"
                              >
                                <User className="mr-2 h-4 w-4" />
                                <span>{student.displayText}</span>
                              </CommandItem>
                            ))}
                          </CommandGroup>
                        )}
                      </CommandList>
                    </Command>
                  </PopoverContent>
                </Popover>
              </div>

              {/* Badge Selection */}
              <div className="space-y-2">
                <Label>Select Badge *</Label>
                {isLoading ? (
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Loading badges...
                  </div>
                ) : badges.length === 0 ? (
                  <p className="text-muted-foreground text-sm">
                    No badges available. Ask an admin to create some.
                  </p>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                    {badges.map((badge) => (
                      <button
                        key={badge.id}
                        type="button"
                        onClick={() => setSelectedBadgeId(badge.id)}
                        className={`p-4 rounded-xl border-2 transition-all text-center hover:border-amber-300 hover:bg-amber-50/50 dark:hover:bg-amber-900/10 ${
                          selectedBadgeId === badge.id
                            ? "border-amber-500 bg-amber-50 dark:bg-amber-900/20"
                            : "border-transparent bg-muted/30"
                        }`}
                      >
                        <div className="w-12 h-12 mx-auto mb-2 rounded-lg bg-gradient-to-br from-amber-100 to-amber-200 dark:from-amber-900/30 dark:to-amber-800/30 flex items-center justify-center">
                          {badge.imageUrl ? (
                            <img
                              src={badge.imageUrl}
                              alt={badge.name}
                              className="w-10 h-10 rounded object-cover"
                            />
                          ) : (
                            <Award className="w-6 h-6 text-amber-600 dark:text-amber-400" />
                          )}
                        </div>
                        <p className="text-sm font-medium truncate">{badge.name}</p>
                      </button>
                    ))}
                  </div>
                )}
                {selectedBadge?.description && (
                  <p className="text-sm text-muted-foreground mt-2">
                    {selectedBadge.description}
                  </p>
                )}
              </div>

              {/* Note */}
              <div className="space-y-2">
                <Label htmlFor="note">Reason / Note *</Label>
                <Textarea
                  id="note"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Explain why this badge is being awarded (e.g., 'Excellent performance in the weekly math quiz!')"
                  rows={3}
                />
                <p className="text-xs text-muted-foreground">
                  This note will be visible to the student and their parents.
                </p>
              </div>

              {/* Submit */}
              <Button
                onClick={handleAwardBadge}
                disabled={isSubmitting || !selectedStudent || !selectedBadgeId || !note.trim()}
                className="w-full bg-amber-600 hover:bg-amber-700 text-white"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Awarding...
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4 mr-2" />
                    Award Badge
                  </>
                )}
              </Button>
            </CardContent>
          </Card>

          {/* Recent Awards Preview */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Recent Awards</CardTitle>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
                </div>
              ) : awardedBadges.length === 0 ? (
                <p className="text-center text-muted-foreground py-8">
                  No badges awarded yet.
                </p>
              ) : (
                <div className="space-y-4">
                  {awardedBadges.slice(0, 5).map((award) => (
                    <div
                      key={award.id}
                      className="flex items-start gap-3 p-3 rounded-lg bg-muted/30"
                    >
                      <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-amber-100 to-amber-200 dark:from-amber-900/30 dark:to-amber-800/30 flex items-center justify-center shrink-0">
                        <Award className="w-5 h-5 text-amber-600 dark:text-amber-400" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="font-medium text-sm truncate">
                          {award.student.name}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {award.badge.name}
                        </p>
                        <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
                          {award.note}
                        </p>
                      </div>
                      <span className="text-xs text-muted-foreground shrink-0">
                        {formatDate(award.createdAt)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Award History */}
        <Card>
          <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <CardTitle className="text-lg">Award History</CardTitle>
            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-muted-foreground" />
              <Select value={historyFilter} onValueChange={setHistoryFilter}>
                <SelectTrigger className="w-[180px]">
                  <SelectValue placeholder="Filter by badge" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Badges</SelectItem>
                  {badges.map((badge) => (
                    <SelectItem key={badge.id} value={badge.id}>
                      {badge.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </CardHeader>
          <CardContent>
            <div className="rounded-lg border overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Student</TableHead>
                    <TableHead>Badge</TableHead>
                    <TableHead className="hidden md:table-cell">Note</TableHead>
                    <TableHead>Date</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {isLoading ? (
                    <TableRow>
                      <TableCell colSpan={4} className="h-24 text-center">
                        <Loader2 className="w-6 h-6 animate-spin mx-auto" />
                      </TableCell>
                    </TableRow>
                  ) : filteredAwardedBadges.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={4} className="h-24 text-center">
                        No awards found.
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredAwardedBadges.map((award) => (
                      <TableRow key={award.id}>
                        <TableCell>
                          <div>
                            <p className="font-medium">{award.student.name}</p>
                            <p className="text-xs text-muted-foreground">
                              {award.student.grade}
                              {award.student.section && `-${award.student.section}`}
                            </p>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant="outline"
                            className="bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-900/20 dark:text-amber-400 dark:border-amber-800"
                          >
                            <Award className="w-3 h-3 mr-1" />
                            {award.badge.name}
                          </Badge>
                        </TableCell>
                        <TableCell className="hidden md:table-cell max-w-[300px]">
                          <span className="text-sm text-muted-foreground line-clamp-2">
                            {award.note}
                          </span>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1 text-sm text-muted-foreground">
                            <Calendar className="w-3 h-3" />
                            {formatDate(award.createdAt)}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
