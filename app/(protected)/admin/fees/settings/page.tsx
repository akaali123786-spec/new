"use client";

import React, { useState, useEffect, useMemo } from "react";
import {
  Plus, LayoutDashboard, Settings, Loader2, CheckCircle2, CreditCard,
  Trash2, Edit, MoreVertical, X, Search, Ticket
} from "lucide-react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetFooter } from "@/components/ui/sheet";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { toastSuccess, toastError } from "@/lib/toast-helpers";
import { getAllDiscounts, StudentDiscountData } from "@/features/admin/discounts/queries/get-student-discounts";
import { createDiscount } from "@/features/admin/discounts/mutations/create-discount";
import { updateDiscount } from "@/features/admin/discounts/mutations/update-discount";
import { deleteDiscount } from "@/features/admin/discounts/mutations/delete-discount";
import { getAllActiveStudents } from "@/features/admin/students/queries/get-all-active-students";

const formatINR = (value: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(value);

interface StudentBasic {
  id: string;
  name: string;
  grade: string;
  avatar: string;
}

export default function FeeSettingsPage() {
  const router = useRouter();

  // Discounts State
  const [discounts, setDiscounts] = useState<StudentDiscountData[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isDiscountSheetOpen, setIsDiscountSheetOpen] = useState(false);
  const [editingDiscount, setEditingDiscount] = useState<StudentDiscountData | null>(null);
  const [discountSuccessMessage, setDiscountSuccessMessage] = useState("");
  const [students, setStudents] = useState<StudentBasic[]>([]);
  const [discountSearchQuery, setDiscountSearchQuery] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  
  // Discount form state
  const [discountFormStudent, setDiscountFormStudent] = useState<StudentBasic | null>(null);
  const [discountFormName, setDiscountFormName] = useState("");
  const [discountFormAmount, setDiscountFormAmount] = useState("");
  const [discountFormReason, setDiscountFormReason] = useState("");

  // Fetch data
  useEffect(() => {
    const fetchData = async () => {
      try {
        setIsLoading(true);
        const [discountsData, studentsData] = await Promise.all([
          getAllDiscounts(),
          getAllActiveStudents(),
        ]);
        setDiscounts(discountsData);
        setStudents(studentsData.map((s: any) => ({
          id: s.id,
          name: s.name,
          grade: s.grade,
          avatar: s.avatar,
        })));
      } catch (error) {
        console.error("Error fetching data:", error);
        toastError("Failed to load settings");
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, []);

  // Filter discounts based on search
  const filteredDiscounts = useMemo(() => {
    if (!discountSearchQuery.trim()) return discounts;
    const query = discountSearchQuery.toLowerCase();
    return discounts.filter(d =>
      d.studentName.toLowerCase().includes(query) ||
      d.studentGrade.toLowerCase().includes(query) ||
      d.name.toLowerCase().includes(query)
    );
  }, [discountSearchQuery, discounts]);

  // Student search for form
  const [studentSearchQuery, setStudentSearchQuery] = useState("");
  const studentSearchResults = useMemo(() => {
    if (!studentSearchQuery.trim()) return [];
    const query = studentSearchQuery.toLowerCase();
    return students.filter(s =>
      s.name.toLowerCase().includes(query) ||
      s.grade.toLowerCase().includes(query)
    ).slice(0, 5);
  }, [studentSearchQuery, students]);

  // === DISCOUNT FUNCTIONS ===
  
  // Open discount sheet for create/edit
  const handleOpenDiscountSheet = (discount?: StudentDiscountData) => {
    if (discount) {
      setEditingDiscount(discount);
      const student = students.find(s => s.id === discount.studentId);
      setDiscountFormStudent(student || { id: discount.studentId, name: discount.studentName, grade: discount.studentGrade, avatar: "" });
      setDiscountFormName(discount.name);
      setDiscountFormAmount(discount.amount.toString());
      setDiscountFormReason(discount.reason || "");
    } else {
      setEditingDiscount(null);
      setDiscountFormStudent(null);
      setDiscountFormName("");
      setDiscountFormAmount("");
      setDiscountFormReason("");
    }
    setStudentSearchQuery("");
    setDiscountSuccessMessage("");
    setIsDiscountSheetOpen(true);
  };

  // Save discount
  const handleSaveDiscount = async () => {
    if (!discountFormStudent) {
      toastError("Please select a student");
      return;
    }

    if (!discountFormName.trim()) {
      toastError("Please enter a discount name");
      return;
    }

    const amount = parseFloat(discountFormAmount);
    if (isNaN(amount) || amount <= 0) {
      toastError("Please enter a valid discount amount");
      return;
    }

    setIsProcessing(true);
    try {
      if (editingDiscount) {
        await updateDiscount({
          discountId: editingDiscount.id,
          name: discountFormName,
          amount,
          reason: discountFormReason || undefined,
        });
        setDiscountSuccessMessage("Discount updated successfully!");
        toastSuccess("Discount updated!");
      } else {
        await createDiscount({
          studentId: discountFormStudent.id,
          name: discountFormName,
          amount,
          reason: discountFormReason || undefined,
        });
        setDiscountSuccessMessage("Discount created successfully!");
        toastSuccess("Discount created!");
      }

      // Refresh data
      const data = await getAllDiscounts();
      setDiscounts(data);

      setTimeout(() => {
        setIsDiscountSheetOpen(false);
        resetDiscountForm();
      }, 1500);
    } catch (error: any) {
      console.error("Error saving discount:", error);
      toastError(error.message || "Failed to save discount");
    } finally {
      setIsProcessing(false);
    }
  };

  // Delete discount
  const handleDeleteDiscount = async (discount: StudentDiscountData) => {
    if (!confirm(`Are you sure you want to delete the discount "${discount.name}" for ${discount.studentName}?`)) {
      return;
    }

    try {
      await deleteDiscount({ discountId: discount.id });
      toastSuccess("Discount deleted");
      const data = await getAllDiscounts();
      setDiscounts(data);
    } catch (error: any) {
      console.error("Error deleting discount:", error);
      toastError(error.message || "Failed to delete discount");
    }
  };

  // Toggle discount active status
  const handleToggleDiscountStatus = async (discount: StudentDiscountData) => {
    try {
      await updateDiscount({
        discountId: discount.id,
        isActive: !discount.isActive,
      });
      toastSuccess(`Discount ${discount.isActive ? "deactivated" : "activated"}`);
      const data = await getAllDiscounts();
      setDiscounts(data);
    } catch (error: any) {
      console.error("Error toggling discount:", error);
      toastError(error.message || "Failed to update discount");
    }
  };

  // Reset discount form
  const resetDiscountForm = () => {
    setEditingDiscount(null);
    setDiscountFormStudent(null);
    setDiscountFormName("");
    setDiscountFormAmount("");
    setDiscountFormReason("");
    setStudentSearchQuery("");
    setDiscountSuccessMessage("");
  };

  return (
    <div className="min-h-screen bg-muted/5 dark:bg-background font-sans">
      <div className="p-6 md:p-8 max-w-[1600px] mx-auto space-y-6">
        {/* Header Section */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl md:text-3xl font-medium tracking-tight text-foreground">Student Discounts</h1>
            <p className="text-sm text-muted-foreground mt-1.5">
              Manage scholarships and discounts for individual students
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button 
              variant="outline" 
              size="sm"
              onClick={() => router.push("/admin/fees")}
            >
              <LayoutDashboard className="w-4 h-4 mr-2" /> Overview
            </Button>
            <Button 
              variant="outline" 
              size="sm"
              onClick={() => router.push("/admin/fees/payments")}
            >
              <CreditCard className="w-4 h-4 mr-2" /> History
            </Button>
            <Button 
              variant="outline" 
              size="sm"
              onClick={() => router.push("/admin/fees/structures")}
            >
              <Settings className="w-4 h-4 mr-2" /> Structures
            </Button>
            <Button 
              onClick={() => handleOpenDiscountSheet()}
              className="gap-2"
            >
              <Plus className="h-4 w-4" />
              Add Discount
          </Button>
        </div>
      </div>

        {/* Student Discounts Table */}
        <div className="rounded-sm border bg-background overflow-hidden">
          <div className="p-4 border-b flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search discounts..."
                  className="pl-9 w-[250px]"
                  value={discountSearchQuery}
                  onChange={(e) => setDiscountSearchQuery(e.target.value)}
                />
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Badge variant="secondary">
                {discounts.filter(d => d.isActive).length} Active
              </Badge>
            </div>
          </div>

              {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                    </div>
          ) : filteredDiscounts.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <Ticket className="w-8 h-8 mx-auto mb-2 opacity-50" />
              <p>{discounts.length === 0 ? "No student discounts defined" : "No discounts match your search"}</p>
              {discounts.length === 0 && (
                <Button variant="link" className="mt-2" onClick={() => handleOpenDiscountSheet()}>
                  Add your first discount
                          </Button>
              )}
            </div>
          ) : (
          <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Student</TableHead>
                      <TableHead className="w-[150px]">Discount</TableHead>
                      <TableHead className="w-[120px]">Amount</TableHead>
                      <TableHead>Reason</TableHead>
                      <TableHead className="w-[100px]">Status</TableHead>
                      <TableHead className="w-[80px]">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
                    {filteredDiscounts.map((discount) => (
                      <TableRow key={discount.id} className="hover:bg-muted/50 transition-colors">
                        <TableCell>
                      <div className="flex items-center gap-3">
                        <Avatar className="h-8 w-8">
                              <AvatarFallback className="bg-primary/10 text-primary text-xs">
                            {discount.studentName.split(" ").map(n => n[0]).join("")}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                              <div className="font-medium">{discount.studentName}</div>
                              <div className="text-xs text-muted-foreground">{discount.studentGrade}</div>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                          <span className="font-medium">{discount.name}</span>
                    </TableCell>
                    <TableCell>
                          <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                        {formatINR(discount.amount)}
                      </span>
                    </TableCell>
                    <TableCell>
                          <span className="text-sm text-muted-foreground max-w-[200px] truncate block">
                        {discount.reason || "-"}
                      </span>
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={discount.isActive ? "default" : "secondary"}
                            className={discount.isActive ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/20 dark:text-emerald-400 cursor-pointer" : "cursor-pointer"}
                        onClick={() => handleToggleDiscountStatus(discount)}
                      >
                        {discount.isActive ? "Active" : "Inactive"}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon" className="h-8 w-8">
                            <MoreVertical className="w-4 h-4" />
                          </Button>
                        </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem onClick={() => handleOpenDiscountSheet(discount)}>
                            <Edit className="w-4 h-4 mr-2" /> Edit
                          </DropdownMenuItem>
                          <DropdownMenuItem
                                className="text-destructive"
                            onClick={() => handleDeleteDiscount(discount)}
                          >
                            <Trash2 className="w-4 h-4 mr-2" /> Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
        </div>
      </div>

      {/* Create/Edit Discount Sheet */}
      <Sheet open={isDiscountSheetOpen} onOpenChange={(open) => {
        if (!open) {
          setIsDiscountSheetOpen(false);
          resetDiscountForm();
        }
      }}>
        <SheetContent className="w-full sm:max-w-lg overflow-y-auto p-0">
          <SheetHeader className="p-6 border-b">
            <SheetTitle className="text-xl font-semibold">
              {editingDiscount ? "Edit Discount" : "New Student Discount"}
            </SheetTitle>
            <p className="text-sm text-muted-foreground">
              {editingDiscount ? "Update the discount details below" : "Apply a scholarship or discount to a student"}
            </p>
          </SheetHeader>

          {discountSuccessMessage ? (
            <div className="flex flex-col items-center justify-center py-20 px-6 text-center space-y-4">
              <div className="h-16 w-16 bg-emerald-50 dark:bg-emerald-950/20 text-emerald-600 dark:text-emerald-400 rounded-full flex items-center justify-center">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <div>
                <h3 className="text-lg font-semibold">{discountSuccessMessage}</h3>
              </div>
            </div>
          ) : (
            <div className="space-y-6 p-6">
              {/* Student Selection */}
              <div className="space-y-2">
                <Label>Student *</Label>
                {discountFormStudent ? (
                  <div className="flex items-center justify-between p-3 border rounded-sm bg-muted/30">
                    <div className="flex items-center gap-3">
                      <Avatar className="h-8 w-8">
                        <AvatarFallback className="bg-primary/10 text-primary text-xs">
                          {discountFormStudent.name.split(" ").map(n => n[0]).join("")}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="font-medium">{discountFormStudent.name}</p>
                        <p className="text-xs text-muted-foreground">{discountFormStudent.grade}</p>
                      </div>
                    </div>
                    {!editingDiscount && (
                      <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setDiscountFormStudent(null)}>
                        <X className="w-4 h-4" />
                      </Button>
                    )}
                  </div>
                ) : (
                  <div className="space-y-2">
                    <div className="relative">
                      <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                      <Input
                        placeholder="Search student by name or grade..."
                        className="pl-9"
                        value={studentSearchQuery}
                        onChange={(e) => setStudentSearchQuery(e.target.value)}
                        disabled={isProcessing}
                      />
                    </div>
                    {studentSearchResults.length > 0 && (
                      <div className="border rounded-sm overflow-hidden">
                        {studentSearchResults.map((student) => (
                          <div
                            key={student.id}
                            className="flex items-center gap-3 p-3 hover:bg-muted/50 cursor-pointer border-b last:border-0"
                            onClick={() => {
                              setDiscountFormStudent(student);
                              setStudentSearchQuery("");
                            }}
                          >
                            <Avatar className="h-8 w-8">
                              <AvatarFallback className="bg-primary/10 text-primary text-xs">
                                {student.name.split(" ").map(n => n[0]).join("")}
                              </AvatarFallback>
                            </Avatar>
                            <div>
                              <p className="font-medium text-sm">{student.name}</p>
                              <p className="text-xs text-muted-foreground">{student.grade}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Discount Name */}
              <div className="space-y-2">
                <Label>Discount Name *</Label>
                <Input
                  placeholder="e.g., Merit Scholarship, Sibling Discount"
                  value={discountFormName}
                  onChange={(e) => setDiscountFormName(e.target.value)}
                  disabled={isProcessing}
                />
              </div>

              {/* Discount Amount */}
              <div className="space-y-2">
                <Label>Discount Amount *</Label>
                <div className="relative">
                  <span className="absolute left-3 top-2.5 text-muted-foreground">₹</span>
                  <Input
                    type="number"
                    placeholder="e.g., 10000"
                    className="pl-8"
                    value={discountFormAmount}
                    onChange={(e) => setDiscountFormAmount(e.target.value)}
                    disabled={isProcessing}
                  />
                </div>
              </div>

              {/* Reason */}
              <div className="space-y-2">
                <Label>Reason (optional)</Label>
                <Textarea
                  placeholder="Why is this discount being applied?"
                  className="resize-none"
                  rows={3}
                  value={discountFormReason}
                  onChange={(e) => setDiscountFormReason(e.target.value)}
                  disabled={isProcessing}
                />
              </div>
            </div>
          )}

          <SheetFooter className="sticky bottom-0 left-0 w-full p-6 border-t bg-background">
            {!discountSuccessMessage && (
              <Button
                className="w-full"
                onClick={handleSaveDiscount}
                disabled={isProcessing || !discountFormStudent || !discountFormName.trim() || !discountFormAmount}
              >
                {isProcessing ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    {editingDiscount ? "Updating..." : "Creating..."}
                  </>
                ) : editingDiscount ? (
                  "Update Discount"
                ) : (
                  "Create Discount"
                )}
              </Button>
            )}
          </SheetFooter>
        </SheetContent>
      </Sheet>
    </div>
  );
}

