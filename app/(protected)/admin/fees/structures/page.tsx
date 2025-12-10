"use client";

import React, { useState, useMemo, useEffect } from "react";
import { 
  Plus, FileText, Users, Search, MoreVertical, Copy, 
  Trash2, Edit, LayoutDashboard, Loader2, CheckCircle2, CreditCard, X, CalendarDays, Ticket
} from "lucide-react";
import { useRouter } from "next/navigation";
import { format } from "date-fns";
import { getFeeStructures } from "@/features/admin/fees/queries/get-fee-structures";
import { createFeeStructure } from "@/features/admin/fees/mutations/create-fee-structure";
import { updateFeeStructure } from "@/features/admin/fees/mutations/update-fee-structure";
import { getAllGrades } from "@/features/admin/grades/queries/get-all-grades";
import { CURRENT_ACADEMIC_YEAR, FEE_COMPONENT_OPTIONS } from "@/lib/school_constants";
import { toastSuccess, toastError } from "@/lib/toast-helpers";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetFooter } from "@/components/ui/sheet";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DatePicker } from "@/components/ui/date-picker";

const formatINR = (value: number) => 
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(value);

interface FeeComponent {
  id: string;
  name: string;
  amount: number;
  dueDate: Date;
}

interface FeeStructureComponent {
  id: string;
  name: string;
  amount: number;
  dueDate?: string; // ISO string from server
}

interface FeeStructure {
  id: string;
  name: string;
  year: string;
  grade?: string;
  total: number;
  students: number;
  items: string[];
  components: FeeStructureComponent[];
}



export default function FeeStructuresPage() {
  const router = useRouter();
  const [structures, setStructures] = useState<FeeStructure[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [editingStructure, setEditingStructure] = useState<FeeStructure | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");

  // Form state
  const [formName, setFormName] = useState("");
  const [formGrade, setFormGrade] = useState("");
  const [formComponents, setFormComponents] = useState<FeeComponent[]>([]);
  const [grades, setGrades] = useState<Array<{ id: string; name: string }>>([]);

  // Fetch grades and fee structures from database
  useEffect(() => {
    const fetchData = async () => {
      try {
        setIsLoading(true);
        const [gradesData, structuresData] = await Promise.all([
          getAllGrades(),
          getFeeStructures(),
        ]);
        setGrades(gradesData);
        setStructures(structuresData);
      } catch (error) {
        console.error("Error fetching data:", error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, []);

  // Filter structures based on search
  const filteredStructures = useMemo(() => {
    if (!searchQuery) return structures;
    const query = searchQuery.toLowerCase();
    return structures.filter(s => 
      s.name.toLowerCase().includes(query) ||
      s.year.toLowerCase().includes(query) ||
      s.items.some(item => item.toLowerCase().includes(query))
    );
  }, [structures, searchQuery]);

  // Calculate total from components
  const calculateTotal = (components: FeeComponent[]) => {
    return components.reduce((sum, comp) => sum + comp.amount, 0);
  };

  // Open sheet for create/edit
  const handleOpenSheet = (structure?: FeeStructure) => {
    if (structure) {
      setEditingStructure(structure);
      setFormName(structure.name);
      // Use grade directly from structure if available, otherwise extract from name
      if (structure.grade) {
        setFormGrade(structure.grade);
      } else {
        const gradeMatch = structure.name.match(/Grade\s+(.+)/);
        setFormGrade(gradeMatch ? gradeMatch[1] : "");
      }
      
      // Convert components with due dates from strings to Date objects
      const componentsWithDates: FeeComponent[] = structure.components.map(comp => ({
        id: comp.id,
        name: comp.name,
        amount: comp.amount,
        dueDate: comp.dueDate ? new Date(comp.dueDate) : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
      }));
      setFormComponents(componentsWithDates);
    } else {
      setEditingStructure(null);
      setFormName("");
      setFormGrade("");
      setFormComponents([]);
    }
    setSuccessMessage("");
    setIsSheetOpen(true);
  };

  // Add component
  const handleAddComponent = () => {
    // Default due date is 30 days from now
    const defaultDueDate = new Date();
    defaultDueDate.setDate(defaultDueDate.getDate() + 30);
    
    const newComponent: FeeComponent = {
      id: `c-${Date.now()}`,
      name: FEE_COMPONENT_OPTIONS[0],
      amount: 0,
      dueDate: defaultDueDate
    };
    setFormComponents([...formComponents, newComponent]);
  };

  // Remove component
  const handleRemoveComponent = (id: string) => {
    setFormComponents(components => components.filter(c => c.id !== id));
  };

  // Update component
  const handleUpdateComponent = (id: string, field: keyof FeeComponent, value: string | number | Date) => {
    setFormComponents(components =>
      components.map(comp =>
        comp.id === id ? { ...comp, [field]: value } : comp
      )
    );
  };


  // Save structure
  const handleSaveStructure = async () => {
    if (!formName.trim() || !formGrade || formComponents.length === 0) {
      toastError("Please fill in all required fields");
      return;
    }

    // Validate components have amounts
    if (formComponents.some(c => c.amount <= 0)) {
      toastError("All components must have an amount greater than 0");
      return;
    }

    setIsProcessing(true);
    try {
      if (editingStructure) {
        // Update existing structure
        const result = await updateFeeStructure({
          structureId: editingStructure.id,
          name: formName,
          components: formComponents,
        });

        const categoriesUpdated = result.categoriesUpdated || 0;
        const categoriesAdded = result.categoriesAdded || 0;
        const feesUpdated = result.feesUpdated || 0;
        const feesCreated = result.feesCreated || 0;
        const studentsAffected = result.studentsAffected || 0;

        setSuccessMessage(
          `Structure updated successfully! ${categoriesUpdated} categories updated, ${categoriesAdded} categories added. ${feesUpdated} fees updated, ${feesCreated} fees created for ${studentsAffected} students.`
        );
        toastSuccess("Fee structure updated successfully!");

        // Refresh structures list
        const data = await getFeeStructures();
        setStructures(data);

        setTimeout(() => {
          setIsSheetOpen(false);
          setEditingStructure(null);
          setFormName("");
          setFormGrade("");
          setFormComponents([]);
          setSuccessMessage("");
        }, 2000);
      } else {
        // Create new structure
        const result = await createFeeStructure({
          name: formName,
          grade: formGrade,
          components: formComponents,
        });

        const studentsCount = result.studentsApplied || 0;
        const feesCount = result.feesCreated || 0;
        
        setSuccessMessage(
          studentsCount > 0
            ? `Structure created and applied to ${studentsCount} student${studentsCount === 1 ? '' : 's'}! (${feesCount} fees created)`
            : "Structure created successfully! (No matching students found)"
        );
        toastSuccess(
          studentsCount > 0
            ? `Fee structure created and applied to ${studentsCount} student${studentsCount === 1 ? '' : 's'}!`
            : "Fee structure created! (No matching students found)"
        );

        // Refresh structures list
        const data = await getFeeStructures();
        setStructures(data);

        setTimeout(() => {
          setIsSheetOpen(false);
          setEditingStructure(null);
          setFormName("");
          setFormGrade("");
          setFormComponents([]);
          setSuccessMessage("");
        }, 1500);
      }
    } catch (error: any) {
      console.error("Error saving structure:", error);
      toastError(error.message || "Failed to create fee structure");
      setIsProcessing(false);
    }
  };

  // Duplicate structure
  const handleDuplicate = (structure: FeeStructure) => {
    const duplicated: FeeStructure = {
      ...structure,
      id: `FS-${Date.now()}`,
      name: `${structure.name} (Copy)`,
      students: 0
    };
    setStructures([...structures, duplicated]);
  };

  // Delete structure
  const handleDelete = (id: string) => {
    if (confirm("Are you sure you want to delete this fee structure?")) {
      setStructures(structures => structures.filter(s => s.id !== id));
    }
  };

  return (
    <div className="min-h-screen bg-muted/5 dark:bg-background font-sans">
      <div className="p-6 md:p-8 max-w-[1600px] mx-auto space-y-6">
        {/* Header Section */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl md:text-3xl font-medium tracking-tight text-foreground">Fee Structures</h1>
            <p className="text-sm text-muted-foreground mt-1.5">
              Create and manage fee structure templates for different grades
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button 
              variant="outline" 
              size="sm"
              onClick={() => router.push('/admin/fees')}
            >
              <LayoutDashboard className="w-4 h-4 mr-2" /> Overview
            </Button>
            <Button 
              variant="outline" 
              size="sm"
              onClick={() => router.push('/admin/fees/payments')}
            >
              <CreditCard className="w-4 h-4 mr-2" /> History
            </Button>
            <Button 
              variant="outline" 
              size="sm"
              onClick={() => router.push('/admin/fees/settings')}
            >
              <Ticket className="w-4 h-4 mr-2" /> Discounts
            </Button>
            <Button 
              onClick={() => handleOpenSheet()}
              className="gap-2"
            >
              <Plus className="h-4 w-4" />
              Create Structure
          </Button>
        </div>
      </div>

        {/* Structures Table */}
        <div className="rounded-sm border bg-background overflow-hidden">
          <div className="p-4 border-b flex flex-col sm:flex-row justify-between items-center gap-4">
            <div className="relative w-full sm:w-72">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input 
                placeholder="Search structures..." 
                className="pl-9" 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            <span className="text-sm text-muted-foreground">{filteredStructures.length} templates</span>
          </div>

              {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                    </div>
              ) : filteredStructures.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <p>No structures found</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[300px]">Structure Name</TableHead>
                  <TableHead>Components</TableHead>
                  <TableHead className="w-[100px]">Students</TableHead>
                  <TableHead className="w-[140px] text-right">Total Fee</TableHead>
                  <TableHead className="w-[80px]">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredStructures.map((item) => (
                  <TableRow key={item.id} className="hover:bg-muted/50 transition-colors">
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-primary/10 rounded-sm">
                          <FileText className="w-4 h-4 text-primary" />
                        </div>
                        <div>
                          <div className="font-medium">{item.name}</div>
                          <div className="text-xs text-muted-foreground">{item.year}</div>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-1 flex-wrap">
                        {item.items.map(i => (
                          <Badge key={i} variant="secondary" className="text-xs">{i}</Badge>
                        ))}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1 text-sm">
                        <Users className="w-3.5 h-3.5 text-muted-foreground" /> 
                        <span>{item.students}</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-right font-semibold">
                      {formatINR(item.total)}
                    </TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-8 w-8"><MoreVertical className="w-4 h-4" /></Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => handleOpenSheet(item)}><Edit className="w-4 h-4 mr-2" /> Edit</DropdownMenuItem>
                          <DropdownMenuItem onClick={() => handleDuplicate(item)}><Copy className="w-4 h-4 mr-2" /> Duplicate</DropdownMenuItem>
                          <DropdownMenuItem className="text-destructive" onClick={() => handleDelete(item.id)}><Trash2 className="w-4 h-4 mr-2" /> Delete</DropdownMenuItem>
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

      {/* Create/Edit Structure Sheet */}
      <Sheet open={isSheetOpen} onOpenChange={(open) => {
        if (!open) {
          setIsSheetOpen(false);
          setEditingStructure(null);
          setFormName("");
          setFormGrade("");
          setFormComponents([]);
          setSuccessMessage("");
        } else {
          setIsSheetOpen(true);
        }
      }}>
        <SheetContent className="w-full sm:max-w-lg overflow-y-auto p-0">
          <div className="h-full flex flex-col">
            <div className="p-6 border-b">
              <SheetTitle className="text-xl font-semibold">
              {editingStructure ? "Edit Fee Structure" : "New Fee Structure"}
            </SheetTitle>
              <p className="text-sm text-muted-foreground mt-1.5">
                {editingStructure ? "Update the fee structure details" : "Create a new fee structure template"}
              </p>
            </div>
          
            <div className="flex-1 overflow-y-auto p-6">
          {successMessage ? (
                <div className="flex flex-col items-center justify-center py-20 text-center space-y-4">
                  <div className="h-16 w-16 bg-emerald-50 dark:bg-emerald-950/20 text-emerald-600 dark:text-emerald-400 rounded-full flex items-center justify-center">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <div>
                    <h3 className="text-lg font-semibold">{successMessage}</h3>
              </div>
            </div>
          ) : (
                <div className="space-y-6">
              <div className="space-y-2">
                    <Label>Structure Name *</Label>
                <Input 
                  placeholder="e.g. Grade 11 Science" 
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  disabled={isProcessing}
                />
              </div>
                  
              <div className="space-y-2">
                    <Label>Grade *</Label>
                <Select
                  value={formGrade}
                  onValueChange={(value) => {
                    setFormGrade(value);
                  }}
                  disabled={isProcessing}
                >
                      <SelectTrigger>
                    <SelectValue placeholder="Select grade" />
                  </SelectTrigger>
                  <SelectContent>
                    {grades.map((grade) => (
                      <SelectItem key={grade.id} value={grade.name}>
                        {grade.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
                  
              <div className="space-y-2">
                    <Label>Academic Year</Label>
                <Input 
                  value={CURRENT_ACADEMIC_YEAR}
                      className="cursor-not-allowed bg-muted" 
                  disabled
                  readOnly
                />
                    <p className="text-xs text-muted-foreground">Academic year is set automatically</p>
              </div>
                  
                  <div className="pt-4 border-t">
                    <div className="flex justify-between items-center mb-4">
                      <Label>Fee Components *</Label>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    onClick={handleAddComponent}
                    disabled={isProcessing}
                        className="text-xs h-8"
                  >
                        <Plus className="w-3 h-3 mr-1" /> Add Component
                  </Button>
                </div>
                
                {formComponents.length === 0 ? (
                      <div className="mt-2 p-6 border border-dashed rounded-sm bg-muted/30 text-center">
                    <div className="flex flex-col items-center justify-center py-4">
                          <FileText className="w-8 h-8 mb-2 opacity-50 text-muted-foreground" />
                          <p className="text-sm text-muted-foreground mb-2">No components added</p>
                      <Button 
                        variant="link" 
                            className="h-auto p-0" 
                        onClick={handleAddComponent}
                        disabled={isProcessing}
                      >
                            Add your first component
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3 mt-2">
                    {formComponents.map((component) => (
                          <div key={component.id} className="p-4 border rounded-sm bg-background space-y-3">
                        <div className="flex items-center justify-between">
                              <Label className="text-xs text-muted-foreground">Component</Label>
                          <Button
                            variant="ghost"
                            size="icon"
                                className="h-7 w-7 text-muted-foreground hover:text-destructive"
                            onClick={() => handleRemoveComponent(component.id)}
                            disabled={isProcessing}
                          >
                                <X className="w-4 h-4" />
                          </Button>
                        </div>
                            <div className="grid grid-cols-2 gap-3">
                          <Select
                            value={component.name}
                            onValueChange={(value) => handleUpdateComponent(component.id, "name", value)}
                            disabled={isProcessing}
                          >
                                <SelectTrigger className="h-9 text-sm">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {FEE_COMPONENT_OPTIONS.map((opt) => (
                                <SelectItem key={opt} value={opt}>{opt}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <div className="relative">
                                <span className="absolute left-3 top-2.5 text-muted-foreground text-sm">₹</span>
                            <Input
                              type="number"
                                  className="pl-8 h-9 text-sm"
                              value={component.amount}
                              onChange={(e) => handleUpdateComponent(component.id, "amount", parseFloat(e.target.value) || 0)}
                              placeholder="0"
                              disabled={isProcessing}
                            />
                          </div>
                        </div>
                            <div className="space-y-2">
                              <Label className="text-xs text-muted-foreground flex items-center gap-1.5">
                                <CalendarDays className="w-3.5 h-3.5" /> Due Date
                          </Label>
                          <DatePicker
                            value={component.dueDate}
                            onChange={(date) => handleUpdateComponent(component.id, "dueDate", date || new Date())}
                            placeholder="Select due date"
                            disabled={isProcessing}
                            className="[&_button]:h-9 [&_button]:text-sm"
                          />
                        </div>
                      </div>
                    ))}
                        <div className="pt-3 border-t">
                      <div className="flex justify-between items-center">
                            <span className="text-sm font-semibold">Total</span>
                            <span className="text-lg font-bold text-primary">
                          {formatINR(calculateTotal(formComponents))}
                        </span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
            </div>
          
            {!successMessage && (
              <div className="p-4 border-t">
              <Button 
                  className="w-full" 
                onClick={handleSaveStructure}
                disabled={isProcessing || !formName.trim() || !formGrade || formComponents.length === 0}
              >
                {isProcessing ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    {editingStructure ? "Updating..." : "Creating..."}
                  </>
                ) : (
                  editingStructure ? "Update Structure" : "Create Structure"
                )}
              </Button>
              </div>
            )}
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}