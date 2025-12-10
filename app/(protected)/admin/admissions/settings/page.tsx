"use client";

import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { getActiveAcademicYear } from "@/features/admin/academic-year/queries/get-active-academic-year";
import {
  getAdmissionCoordinators,
  getAdmissionProcessSteps,
  getLeadSources,
  getAdmissionClasses,
  getCurrentAdmissionYear,
  updateCurrentAdmissionYear,
} from "@/features/admin/admissions/queries/get-admission-settings";
import {
  createCoordinator,
  updateCoordinator,
  deleteCoordinator,
  createProcessStep,
  updateProcessStep,
  deleteProcessStep,
  reorderProcessSteps,
  createLeadSource,
  updateLeadSource,
  deleteLeadSource,
  createAdmissionClass,
  updateAdmissionClass,
  deleteAdmissionClass,
} from "@/features/admin/admissions/mutations/manage-settings";
import { format } from "date-fns";
import {
  GripVertical,
  Plus,
  Trash2,
  Save,
  Loader2,
  ArrowUp,
  ArrowDown,
  Users,
  Globe,
  X,
} from "lucide-react";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

interface AcademicYear {
  id: string;
  year: string;
  startDate: Date;
  endDate: Date;
  isActive: boolean;
}

interface ProcessStep {
  id: string;
  name: string;
  description: string | null;
  color: string;
  order: number;
  isTerminal: boolean;
  isPositive: boolean;
}

interface Coordinator {
  id: string;
  name: string;
}

interface AdmissionClass {
  id: string;
  name: string;
}

interface LeadSource {
  id: string;
  name: string;
}

// Section Header Component
const SectionHeader = ({ title }: { title: string }) => (
  <div className="px-5 py-3 border-b bg-muted/30">
    <h2 className="font-semibold text-sm">{title}</h2>
  </div>
);

// Sortable Step Item Component
function SortableStepItem({
  step,
  index,
  isEditing,
  onEdit,
  onUpdate,
  onDelete,
  onMove,
  canMoveUp,
  canMoveDown,
}: {
  step: ProcessStep;
  index: number;
  isEditing: boolean;
  onEdit: () => void;
  onUpdate: (field: keyof ProcessStep, value: string | boolean) => void;
  onDelete: () => void;
  onMove: (direction: "up" | "down") => void;
  canMoveUp: boolean;
  canMoveDown: boolean;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: step.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        "group rounded-md border transition-colors",
        "hover:bg-muted/30",
        step.isTerminal && "border-l-4",
        step.isTerminal && step.isPositive && "border-l-emerald-500",
        step.isTerminal && !step.isPositive && "border-l-red-500"
      )}
    >
      <div className="flex items-center gap-4 p-4">
        {/* Drag Handle */}
        <div
          {...attributes}
          {...listeners}
          className="flex-shrink-0 cursor-grab active:cursor-grabbing"
        >
          <GripVertical className="h-5 w-5 text-muted-foreground" />
        </div>

        {/* Color Indicator */}
        <div
          className="flex-shrink-0 w-4 h-4 rounded-full border-2 border-background shadow-sm"
          style={{ backgroundColor: step.color }}
        />

        {/* Step Content - Non-editing view */}
        {!isEditing && (
          <div className="flex-1 flex items-center gap-4">
            <div className="min-w-[160px]">
              <p className="text-sm font-medium">{step.name}</p>
              <p className="text-xs text-muted-foreground">{step.description || "-"}</p>
            </div>
            {step.isTerminal && (
              <Badge 
                variant="outline" 
                className={cn(
                  "text-xs",
                  step.isPositive 
                    ? "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/30 dark:text-emerald-400" 
                    : "bg-red-50 text-red-700 border-red-200 dark:bg-red-950/30 dark:text-red-400"
                )}
              >
                {step.isPositive ? "Final (Success)" : "Final (Lost)"}
              </Badge>
            )}
          </div>
        )}

        {/* Actions */}
        <div className="flex items-center gap-1 flex-shrink-0 ml-auto">
          {!isEditing && (
            <>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => onMove("up")}
                disabled={!canMoveUp}
                className="h-8 w-8 p-0"
              >
                <ArrowUp className="h-4 w-4" />
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => onMove("down")}
                disabled={!canMoveDown}
                className="h-8 w-8 p-0"
              >
                <ArrowDown className="h-4 w-4" />
              </Button>
            </>
          )}
          <Button
            size="sm"
            variant="ghost"
            onClick={onEdit}
            className="h-8"
          >
            {isEditing ? "Done" : "Edit"}
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={onDelete}
            className="h-8 text-destructive hover:text-destructive"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Expanded Edit Panel */}
      {isEditing && (
        <div className="px-4 pb-4 pt-0 border-t bg-muted/20">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 pt-4">
            {/* Step Name */}
            <div>
              <Label className="text-xs text-muted-foreground mb-1.5 block">
                Step Name
              </Label>
              <Input
                value={step.name}
                onChange={(e) => onUpdate("name", e.target.value)}
                className="h-9"
                placeholder="Step name"
              />
            </div>

            {/* Description */}
            <div>
              <Label className="text-xs text-muted-foreground mb-1.5 block">
                Description
              </Label>
              <Input
                value={step.description || ""}
                onChange={(e) => onUpdate("description", e.target.value)}
                className="h-9"
                placeholder="Step description"
              />
            </div>

            {/* Color */}
            <div>
              <Label className="text-xs text-muted-foreground mb-1.5 block">
                Color
              </Label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={step.color}
                  onChange={(e) => onUpdate("color", e.target.value)}
                  className="h-9 w-12 rounded border cursor-pointer"
                />
                <Input
                  value={step.color}
                  onChange={(e) => onUpdate("color", e.target.value)}
                  className="h-9 flex-1 font-mono text-xs"
                  placeholder="#000000"
                />
              </div>
            </div>
          </div>

          {/* Terminal & Positive Options */}
          <div className="flex items-center gap-6 mt-4 pt-4 border-t">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={step.isTerminal}
                onChange={(e) => onUpdate("isTerminal", e.target.checked)}
                className="rounded border-gray-300 h-4 w-4"
              />
              <span className="text-sm">Terminal Stage</span>
              <span className="text-xs text-muted-foreground">(Final outcome, no further steps)</span>
            </label>

            {step.isTerminal && (
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={step.isPositive}
                  onChange={(e) => onUpdate("isPositive", e.target.checked)}
                  className="rounded border-gray-300 h-4 w-4"
                />
                <span className="text-sm">Positive Outcome</span>
                <span className="text-xs text-muted-foreground">(Success/Confirmed vs Lost/Rejected)</span>
              </label>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default function AdmissionSettingsPage() {
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [academicYear, setAcademicYear] = useState<AcademicYear | null>(null);
  const [currentAdmissionYear, setCurrentAdmissionYear] = useState<string>("");
  const [steps, setSteps] = useState<ProcessStep[]>([]);
  const [coordinators, setCoordinators] = useState<Coordinator[]>([]);
  const [classes, setClasses] = useState<AdmissionClass[]>([]);
  const [sources, setSources] = useState<LeadSource[]>([]);
  
  const [editingStep, setEditingStep] = useState<string | null>(null);
  const [editingCoordinator, setEditingCoordinator] = useState<string | null>(null);
  const [newCoordinatorName, setNewCoordinatorName] = useState("");
  const [editingClass, setEditingClass] = useState<string | null>(null);
  const [newClassName, setNewClassName] = useState("");
  const [editingSource, setEditingSource] = useState<string | null>(null);
  const [newSourceName, setNewSourceName] = useState("");

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [yearData, coordinatorsData, stepsData, sourcesData, classesData, currentYear] = await Promise.all([
          getActiveAcademicYear().catch(() => null),
          getAdmissionCoordinators(),
          getAdmissionProcessSteps(),
          getLeadSources(),
          getAdmissionClasses(),
          getCurrentAdmissionYear(),
        ]);

        if (yearData) {
          setAcademicYear({
            ...yearData,
            startDate: new Date(yearData.startDate),
            endDate: new Date(yearData.endDate),
          });
        }

        setSteps(stepsData || []);
        setCoordinators(coordinatorsData || []);
        setClasses(classesData || []);
        setSources(sourcesData || []);
        setCurrentAdmissionYear(currentYear || "");
      } catch (error) {
        console.error("Error fetching data:", error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, []);

  const handleAddStep = async () => {
    const newStep: ProcessStep = {
      id: `temp-${Date.now()}`,
      name: "New Step",
      description: "Step description",
      color: "#6b7280",
      order: steps.length,
      isTerminal: false,
      isPositive: true,
    };
    setSteps([...steps, newStep]);
    setEditingStep(newStep.id);
  };

  const handleDeleteStep = async (id: string) => {
    if (steps.length <= 1) {
      alert("You must have at least one step in the process.");
      return;
    }

    try {
      if (!id.startsWith("temp-")) {
        await deleteProcessStep(id);
      }
      setSteps(steps.filter((step) => step.id !== id));
    } catch (error) {
      console.error("Error deleting step:", error);
    }
  };

  const handleUpdateStep = (id: string, field: keyof ProcessStep, value: string | boolean) => {
    setSteps(
      steps.map((step) =>
        step.id === id ? { ...step, [field]: value } : step
      )
    );
  };

  const handleMoveStep = (index: number, direction: "up" | "down") => {
    if (
      (direction === "up" && index === 0) ||
      (direction === "down" && index === steps.length - 1)
    ) {
      return;
    }

    const sortedSteps = [...steps].sort((a, b) => a.order - b.order);
    const targetIndex = direction === "up" ? index - 1 : index + 1;
    const newSteps = arrayMove(sortedSteps, index, targetIndex);

    newSteps.forEach((step, idx) => {
      step.order = idx;
    });

    setSteps(newSteps);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;

    if (over && active.id !== over.id) {
      const sortedSteps = [...steps].sort((a, b) => a.order - b.order);
      const oldIndex = sortedSteps.findIndex((step) => step.id === active.id);
      const newIndex = sortedSteps.findIndex((step) => step.id === over.id);

      const newSteps = arrayMove(sortedSteps, oldIndex, newIndex);

      newSteps.forEach((step, idx) => {
        step.order = idx;
      });

      setSteps(newSteps);
    }
  };

  // Coordinator handlers
  const handleAddCoordinator = async () => {
    if (!newCoordinatorName.trim()) return;
    
    try {
      const newCoordinator = await createCoordinator(newCoordinatorName.trim());
      setCoordinators([...coordinators, newCoordinator]);
      setNewCoordinatorName("");
    } catch (error) {
      console.error("Error adding coordinator:", error);
    }
  };

  const handleUpdateCoordinator = async (id: string, name: string) => {
    try {
      await updateCoordinator(id, name);
      setCoordinators(coordinators.map((c) => (c.id === id ? { ...c, name } : c)));
      setEditingCoordinator(null);
    } catch (error) {
      console.error("Error updating coordinator:", error);
    }
  };

  const handleDeleteCoordinator = async (id: string) => {
    try {
      await deleteCoordinator(id);
      setCoordinators(coordinators.filter((c) => c.id !== id));
    } catch (error) {
      console.error("Error deleting coordinator:", error);
    }
  };

  // Class handlers
  const handleAddClass = async () => {
    if (!newClassName.trim()) return;
    
    try {
      const newClass = await createAdmissionClass(newClassName.trim(), classes.length);
      setClasses([...classes, newClass]);
      setNewClassName("");
    } catch (error) {
      console.error("Error adding class:", error);
    }
  };

  const handleDeleteClass = async (id: string) => {
    try {
      await deleteAdmissionClass(id);
      setClasses(classes.filter((c) => c.id !== id));
    } catch (error) {
      console.error("Error deleting class:", error);
    }
  };

  // Source handlers
  const handleAddSource = async () => {
    if (!newSourceName.trim()) return;
    
    try {
      const newSource = await createLeadSource(newSourceName.trim());
      setSources([...sources, newSource]);
      setNewSourceName("");
    } catch (error) {
      console.error("Error adding source:", error);
    }
  };

  const handleDeleteSource = async (id: string) => {
    try {
      await deleteLeadSource(id);
      setSources(sources.filter((s) => s.id !== id));
    } catch (error) {
      console.error("Error deleting source:", error);
    }
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      // Save all steps
      for (const step of steps) {
        if (step.id.startsWith("temp-")) {
          // Create new step
          const newStep = await createProcessStep({
            name: step.name,
            description: step.description || undefined,
            color: step.color,
            order: step.order,
            isTerminal: step.isTerminal,
            isPositive: step.isPositive,
          });
          setSteps(steps.map(s => s.id === step.id ? { ...s, id: newStep.id } : s));
        } else {
          // Update existing step
          await updateProcessStep(step.id, {
            name: step.name,
            description: step.description || undefined,
            color: step.color,
            order: step.order,
            isTerminal: step.isTerminal,
            isPositive: step.isPositive,
          });
        }
      }

      alert("Admission settings saved successfully!");
    } catch (error) {
      console.error("Error saving settings:", error);
      alert("Failed to save settings. Please try again.");
    } finally {
      setIsSaving(false);
    }
  };

  // Handle changing the admission year
  const handleAdmissionYearChange = async (year: string) => {
    try {
      await updateCurrentAdmissionYear(year);
      setCurrentAdmissionYear(year);
    } catch (error) {
      console.error("Error updating admission year:", error);
    }
  };

  // Generate admission year options
  const getAdmissionYearOptions = () => {
    const currentYear = new Date().getFullYear();
    const options: string[] = [];
    
    // Previous year
    options.push(`${currentYear - 1}-${currentYear}`);
    // Current year
    options.push(`${currentYear}-${currentYear + 1}`);
    // Next year
    options.push(`${currentYear + 1}-${currentYear + 2}`);
    // Year after next
    options.push(`${currentYear + 2}-${currentYear + 3}`);
    
    return options;
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="p-6 md:p-8 space-y-6">
        {/* Header */}
        <motion.header
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center justify-between"
        >
          <div>
            <h1 className="text-2xl md:text-3xl font-medium tracking-tight text-foreground">Admission Settings</h1>
            <p className="text-sm text-muted-foreground mt-1.5">
              Manage admission process workflow and academic year
            </p>
          </div>
          <Button onClick={handleSave} disabled={isSaving}>
            {isSaving ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <Save className="h-4 w-4 mr-2" />
                Save Changes
              </>
            )}
          </Button>
        </motion.header>

        {/* Current Academic Year */}
        <motion.section
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="rounded-md border"
        >
          <SectionHeader title="Current Academic Year" />
          <div className="px-5 py-4">
            {academicYear ? (
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div>
                  <Label className="text-xs text-muted-foreground mb-1 block">Academic Year</Label>
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-medium">{academicYear.year}</p>
                    {academicYear.isActive && (
                      <Badge variant="outline" className="bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950 dark:text-emerald-400 dark:border-emerald-800 text-xs">
                        Active
                      </Badge>
                    )}
                  </div>
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground mb-1 block">Start Date</Label>
                  <p className="text-sm font-medium">
                    {format(academicYear.startDate, "MMM dd, yyyy")}
                  </p>
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground mb-1 block">End Date</Label>
                  <p className="text-sm font-medium">
                    {format(academicYear.endDate, "MMM dd, yyyy")}
                  </p>
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground mb-1 block">Duration</Label>
                  <p className="text-sm font-medium">
                    {Math.ceil(
                      (academicYear.endDate.getTime() - academicYear.startDate.getTime()) /
                        (1000 * 60 * 60 * 24)
                    )}{" "}
                    days
                  </p>
                </div>
              </div>
            ) : (
              <div className="text-center py-6">
                <p className="text-sm text-muted-foreground">No active academic year found</p>
                <p className="text-xs text-muted-foreground mt-1">
                  Please set an active academic year in Settings
                </p>
              </div>
            )}
          </div>
        </motion.section>

        {/* Admission Year Selection */}
        <motion.section
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
          className="rounded-md border"
        >
          <SectionHeader title="Admissions For Year" />
          <div className="px-5 py-4">
            <div className="flex items-center gap-4">
              <div className="flex-1 max-w-xs">
                <Label className="text-xs text-muted-foreground mb-2 block">
                  Select the academic year for which admissions are currently being collected
                </Label>
                <Select value={currentAdmissionYear} onValueChange={handleAdmissionYearChange}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select year" />
                  </SelectTrigger>
                  <SelectContent>
                    {getAdmissionYearOptions().map((year) => (
                      <SelectItem key={year} value={year}>
                        {year}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              {currentAdmissionYear && (
                <div className="pt-5">
                  <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950 dark:text-blue-400 dark:border-blue-800">
                    New leads will be tagged for {currentAdmissionYear}
                  </Badge>
                </div>
              )}
            </div>
          </div>
        </motion.section>

        {/* Admission Process Steps */}
        <motion.section
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="rounded-md border"
        >
          <SectionHeader title="Admission Process Workflow" />
          <div className="px-5 py-4">
            <DndContext
              sensors={sensors}
              collisionDetection={closestCenter}
              onDragEnd={handleDragEnd}
            >
              <SortableContext
                items={steps.map((s) => s.id)}
                strategy={verticalListSortingStrategy}
              >
                <div className="space-y-3">
                  {steps
                    .sort((a, b) => a.order - b.order)
                    .map((step, index) => (
                      <SortableStepItem
                        key={step.id}
                        step={step}
                        index={index}
                        isEditing={editingStep === step.id}
                        onEdit={() =>
                          setEditingStep(editingStep === step.id ? null : step.id)
                        }
                        onUpdate={(field, value) =>
                          handleUpdateStep(step.id, field, value)
                        }
                        onDelete={() => handleDeleteStep(step.id)}
                        onMove={(direction) => handleMoveStep(index, direction)}
                        canMoveUp={index > 0}
                        canMoveDown={index < steps.length - 1}
                      />
                    ))}
                </div>
              </SortableContext>
            </DndContext>

            <Separator className="my-4" />

            <Button
              variant="outline"
              onClick={handleAddStep}
              className="w-full"
            >
              <Plus className="h-4 w-4 mr-2" />
              Add Step
            </Button>
          </div>
        </motion.section>

        {/* Coordinators Management */}
        <motion.section
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="rounded-md border"
        >
          <SectionHeader title="Coordinators" />
          <div className="px-5 py-4">
            {editingCoordinator ? (
              <div className="mb-3">
                <Input
                  defaultValue={
                    coordinators.find((c) => c.id === editingCoordinator)?.name || ""
                  }
                  onBlur={(e) => {
                    if (editingCoordinator) {
                      handleUpdateCoordinator(editingCoordinator, e.target.value);
                    }
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && editingCoordinator) {
                      handleUpdateCoordinator(
                        editingCoordinator,
                        e.currentTarget.value
                      );
                    }
                    if (e.key === "Escape") {
                      setEditingCoordinator(null);
                    }
                  }}
                  className="h-9"
                  autoFocus
                />
              </div>
            ) : null}

            <div className="flex flex-wrap gap-2 mb-4">
              {coordinators.map((coordinator) => (
                <Badge
                  key={coordinator.id}
                  variant="secondary"
                  className="h-8 px-3 py-1 flex items-center gap-2 group cursor-pointer hover:bg-secondary/80"
                  onClick={() => setEditingCoordinator(coordinator.id)}
                >
                  <Users className="h-3 w-3" />
                  <span>{coordinator.name}</span>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDeleteCoordinator(coordinator.id);
                    }}
                    className="ml-1 opacity-0 group-hover:opacity-100 transition-opacity hover:bg-destructive/20 rounded-full p-0.5"
                  >
                    <X className="h-3 w-3 text-destructive" />
                  </button>
                </Badge>
              ))}
            </div>

            <div className="flex gap-2">
              <Input
                value={newCoordinatorName}
                onChange={(e) => setNewCoordinatorName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    handleAddCoordinator();
                  }
                }}
                placeholder="Add coordinator"
                className="h-9"
              />
              <Button
                size="sm"
                variant="outline"
                onClick={handleAddCoordinator}
                disabled={!newCoordinatorName.trim()}
                className="h-9"
              >
                <Plus className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </motion.section>

        {/* Classes Management */}
        <motion.section
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="rounded-md border"
        >
          <SectionHeader title="Admission Classes" />
          <div className="px-5 py-4 space-y-4">
            <div className="flex flex-wrap gap-2 mb-4">
              {classes.map((cls) => (
                <Badge
                  key={cls.id}
                  variant="secondary"
                  className="h-8 px-3 py-1 flex items-center gap-2 group"
                >
                  <span>{cls.name}</span>
                  <button
                    onClick={() => handleDeleteClass(cls.id)}
                    className="ml-1 opacity-0 group-hover:opacity-100 transition-opacity hover:bg-destructive/20 rounded-full p-0.5"
                  >
                    <X className="h-3 w-3 text-destructive" />
                  </button>
                </Badge>
              ))}
            </div>

            <div className="flex gap-2">
              <Input
                value={newClassName}
                onChange={(e) => setNewClassName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    handleAddClass();
                  }
                }}
                placeholder="Add class (e.g., Nursery, LKG, 1, 2...)"
                className="h-9"
              />
              <Button
                size="sm"
                variant="outline"
                onClick={handleAddClass}
                disabled={!newClassName.trim()}
                className="h-9"
              >
                <Plus className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </motion.section>

        {/* Lead Sources Management */}
        <motion.section
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="rounded-md border"
        >
          <SectionHeader title="Lead Sources" />
          <div className="px-5 py-4">
            <div className="flex flex-wrap gap-2 mb-4">
              {sources.map((source) => (
                <Badge
                  key={source.id}
                  variant="secondary"
                  className="h-8 px-3 py-1 flex items-center gap-2 group cursor-pointer hover:bg-secondary/80"
                  onClick={() => setEditingSource(source.id)}
                >
                  <Globe className="h-3 w-3" />
                  <span>{source.name}</span>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDeleteSource(source.id);
                    }}
                    className="ml-1 opacity-0 group-hover:opacity-100 transition-opacity hover:bg-destructive/20 rounded-full p-0.5"
                  >
                    <X className="h-3 w-3 text-destructive" />
                  </button>
                </Badge>
              ))}
            </div>

            <div className="flex gap-2">
              <Input
                value={newSourceName}
                onChange={(e) => setNewSourceName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    handleAddSource();
                  }
                }}
                placeholder="Add lead source"
                className="h-9"
              />
              <Button
                size="sm"
                variant="outline"
                onClick={handleAddSource}
                disabled={!newSourceName.trim()}
                className="h-9"
              >
                <Plus className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </motion.section>
      </div>
    </div>
  );
}
