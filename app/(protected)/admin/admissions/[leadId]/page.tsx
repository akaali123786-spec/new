"use client";

import React, { useState, useCallback, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { getAdmissionLeadById } from "@/features/admin/admissions/queries/get-admission-lead-by-id";
import { updateAdmissionLead, updateLeadStep, deleteAdmissionLead } from "@/features/admin/admissions/mutations/update-admission-lead";
import { createFollowUp, deleteFollowUp } from "@/features/admin/admissions/mutations/manage-follow-ups";
import { saveTestMarks } from "@/features/admin/admissions/mutations/manage-test-marks";
import { getAdmissionCoordinators, getAdmissionProcessSteps } from "@/features/admin/admissions/queries/get-admission-settings";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  Phone,
  Mail,
  Calendar,
  MapPin,
  User,
  Plus,
  Edit,
  Trash2,
  Save,
  X,
  ClipboardCheck,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Input } from "@/components/ui/input";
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
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { format } from "date-fns";

// Types
interface WorkflowStep {
  id: string;
  name: string;
  color: string;
  order: number;
  isTerminal: boolean;
  isPositive: boolean;
}

interface FollowUp {
  id: string;
  followUpDate: Date;
  notes: string;
  coordinator: {
    id: string;
    name: string;
  } | null;
}

interface TestMark {
  id: string;
  testDate: Date;
  subjectName: string;
  maxMarks: number;
  obtainedMarks: number | null;
}

interface LeadDetails {
  id: string;
  studentName: string;
  fatherName: string | null;
  motherName: string | null;
  mobileNumber: string;
  alternateMobile: string | null;
  email: string | null;
  classAppliedFor: string;
  enquiryDate: Date;
  currentStep: WorkflowStep | null;
  coordinator: { id: string; name: string } | null;
  address: string | null;
  source: string | null;
  dateOfBirth: Date | null;
  gender: string | null;
  previousSchool: string | null;
  followUps: FollowUp[];
  testMarks: TestMark[];
  createdAt: Date;
}

interface Coordinator {
  id: string;
  name: string;
}

// Constants
const GENDER_OPTIONS = ["Male", "Female", "Other"] as const;

const DEFAULT_SUBJECTS = [
  { name: "English", maxMarks: 25 },
  { name: "Mathematics", maxMarks: 25 },
  { name: "General Knowledge", maxMarks: 25 },
  { name: "Drawing", maxMarks: 25 },
];

// Components
interface InfoRowProps {
  icon: React.ElementType;
  label: string;
  value: string;
  isEditing: boolean;
  editComponent?: React.ReactNode;
}

const InfoRow: React.FC<InfoRowProps> = ({ icon: Icon, label, value, isEditing, editComponent }) => (
  <div className="flex items-start py-3 border-b last:border-b-0">
    <div className="flex items-center gap-2 w-40 shrink-0">
      <Icon className="h-4 w-4 text-muted-foreground" />
      <span className="text-sm text-muted-foreground">{label}</span>
    </div>
    <div className="flex-1">
      {isEditing && editComponent ? editComponent : (
        <span className="text-sm font-medium">{value || "-"}</span>
      )}
    </div>
  </div>
);

interface SectionHeaderProps {
  title: string;
  action?: React.ReactNode;
}

const SectionHeader: React.FC<SectionHeaderProps> = ({ title, action }) => (
  <div className="px-4 py-3 border-b bg-muted/30 flex items-center justify-between">
    <h2 className="font-semibold text-sm">{title}</h2>
    {action}
  </div>
);

// Main Component
export default function LeadDetailPage() {
  const params = useParams();
  const router = useRouter();
  const leadId = params.leadId as string;

  // State
  const [isLoading, setIsLoading] = useState(true);
  const [lead, setLead] = useState<LeadDetails | null>(null);
  const [coordinators, setCoordinators] = useState<Coordinator[]>([]);
  const [workflowSteps, setWorkflowSteps] = useState<WorkflowStep[]>([]);
  const [isEditing, setIsEditing] = useState(false);
  const [editedLead, setEditedLead] = useState<Partial<LeadDetails>>({});
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [showAddFollowUp, setShowAddFollowUp] = useState(false);
  const [newFollowUp, setNewFollowUp] = useState({ date: "", notes: "" });
  const [isEditingTestMarks, setIsEditingTestMarks] = useState(false);
  const [testMarksForm, setTestMarksForm] = useState<{ date: string; subjects: { name: string; maxMarks: number; obtainedMarks: number | null }[] }>({
    date: "",
    subjects: DEFAULT_SUBJECTS.map(s => ({ ...s, obtainedMarks: null })),
  });

  // Fetch lead details
  useEffect(() => {
    const fetchLead = async () => {
      try {
        const [leadData, coordinatorsData, stepsData] = await Promise.all([
          getAdmissionLeadById(leadId),
          getAdmissionCoordinators(),
          getAdmissionProcessSteps(),
        ]);

        if (leadData) {
          setLead({
            ...leadData,
            enquiryDate: new Date(leadData.enquiryDate),
            dateOfBirth: leadData.dateOfBirth ? new Date(leadData.dateOfBirth) : null,
            createdAt: new Date(leadData.createdAt),
            followUps: leadData.followUps.map((f) => ({
              ...f,
              followUpDate: new Date(f.followUpDate),
            })),
            testMarks: leadData.testMarks.map((t) => ({
              ...t,
              testDate: new Date(t.testDate),
            })),
          });
          
          // Initialize test marks form
          if (leadData.testMarks.length > 0) {
            setTestMarksForm({
              date: format(new Date(leadData.testMarks[0].testDate), "yyyy-MM-dd"),
              subjects: leadData.testMarks.map((t) => ({
                name: t.subjectName,
                maxMarks: t.maxMarks,
                obtainedMarks: t.obtainedMarks,
              })),
            });
          }
        } else {
          router.push("/admin/admissions");
        }

        setCoordinators(coordinatorsData || []);
        setWorkflowSteps(stepsData || []);
      } catch (error) {
        console.error("Error fetching lead:", error);
        router.push("/admin/admissions");
      } finally {
        setIsLoading(false);
      }
    };

    fetchLead();
  }, [leadId, router]);

  // Handlers
  const handleStartEdit = useCallback(() => {
    if (lead) {
      setEditedLead(lead);
      setIsEditing(true);
    }
  }, [lead]);

  const handleCancelEdit = useCallback(() => {
    setEditedLead({});
    setIsEditing(false);
  }, []);

  const handleSaveEdit = useCallback(async () => {
    if (!lead) return;

    try {
      await updateAdmissionLead({
        id: leadId,
        studentName: editedLead.studentName,
        dateOfBirth: editedLead.dateOfBirth,
        gender: editedLead.gender,
        previousSchool: editedLead.previousSchool,
        classAppliedFor: editedLead.classAppliedFor,
        fatherName: editedLead.fatherName,
        motherName: editedLead.motherName,
        mobileNumber: editedLead.mobileNumber,
        alternateMobile: editedLead.alternateMobile,
        email: editedLead.email,
        address: editedLead.address,
        source: editedLead.source,
      });

      setLead(prev => prev ? { ...prev, ...editedLead } : null);
      setIsEditing(false);
    } catch (error) {
      console.error("Error updating lead:", error);
    }
  }, [editedLead, lead, leadId]);

  const handleDelete = useCallback(async () => {
    try {
      await deleteAdmissionLead(leadId);
      router.push("/admin/admissions");
    } catch (error) {
      console.error("Error deleting lead:", error);
    }
  }, [leadId, router]);

  const handleStepChange = useCallback(async (stepId: string) => {
    try {
      const result = await updateLeadStep(leadId, stepId);
      if (result.currentStep) {
        setLead(prev => prev ? { ...prev, currentStep: result.currentStep } : null);
      }
    } catch (error) {
      console.error("Error updating step:", error);
    }
  }, [leadId]);

  const handleAddFollowUp = useCallback(async () => {
    if (!newFollowUp.date || !newFollowUp.notes.trim()) return;

    try {
      const followUp = await createFollowUp({
        leadId,
        followUpDate: new Date(newFollowUp.date),
        notes: newFollowUp.notes.trim(),
      });

      setLead(prev => prev ? {
        ...prev,
        followUps: [...prev.followUps, { ...followUp, followUpDate: new Date(followUp.followUpDate) }],
      } : null);
      setNewFollowUp({ date: "", notes: "" });
      setShowAddFollowUp(false);
    } catch (error) {
      console.error("Error adding follow-up:", error);
    }
  }, [newFollowUp, leadId]);

  const handleDeleteFollowUp = useCallback(async (followUpId: string) => {
    try {
      await deleteFollowUp(followUpId, leadId);
      setLead(prev => prev ? {
        ...prev,
        followUps: prev.followUps.filter(f => f.id !== followUpId),
      } : null);
    } catch (error) {
      console.error("Error deleting follow-up:", error);
    }
  }, [leadId]);

  const handleSaveTestMarks = useCallback(async () => {
    if (!testMarksForm.date) return;

    try {
      await saveTestMarks({
        leadId,
        testDate: new Date(testMarksForm.date),
        subjects: testMarksForm.subjects.map(s => ({
          subjectName: s.name,
          maxMarks: s.maxMarks,
          obtainedMarks: s.obtainedMarks,
        })),
      });

      // Refresh lead data
      const leadData = await getAdmissionLeadById(leadId);
      if (leadData) {
        setLead(prev => prev ? {
          ...prev,
          testMarks: leadData.testMarks.map((t) => ({
            ...t,
            testDate: new Date(t.testDate),
          })),
        } : null);
      }
      setIsEditingTestMarks(false);
    } catch (error) {
      console.error("Error saving test marks:", error);
    }
  }, [testMarksForm, leadId]);

  const updateEditedLead = useCallback((updates: Partial<LeadDetails>) => {
    setEditedLead(prev => ({ ...prev, ...updates }));
  }, []);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!lead) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <p className="text-muted-foreground">Lead not found</p>
      </div>
    );
  }

  const totalMaxMarks = testMarksForm.subjects.reduce((sum, s) => sum + s.maxMarks, 0);
  const totalObtainedMarks = testMarksForm.subjects.reduce((sum, s) => sum + (s.obtainedMarks || 0), 0);
  const hasMarks = lead.testMarks.some(t => t.obtainedMarks !== null);

  return (
    <div className="min-h-screen bg-background">
      <div className="p-6 md:p-8 max-w-[1200px] mx-auto space-y-6">
        {/* Header */}
        <motion.header
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center justify-between"
        >
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => router.push("/admin/admissions")}
              className="gap-2"
            >
              <ArrowLeft className="h-4 w-4" />
              Back
            </Button>
            <Separator orientation="vertical" className="h-6" />
            <div>
              <div className="flex items-center gap-3">
                <h1 className="text-2xl font-bold tracking-tight">{lead.studentName}</h1>
                {lead.currentStep && (
                  <Badge
                    variant="outline"
                    style={{
                      borderColor: lead.currentStep.color,
                      color: lead.currentStep.color,
                      backgroundColor: `${lead.currentStep.color}10`,
                    }}
                  >
                    {lead.currentStep.name}
                  </Badge>
                )}
              </div>
              <p className="text-sm text-muted-foreground mt-0.5">
                Enquiry #{lead.id.slice(-6)} • {format(lead.enquiryDate, "dd MMM yyyy")} • Class {lead.classAppliedFor}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {isEditing ? (
              <>
                <Button variant="outline" size="sm" onClick={handleCancelEdit}>
                  <X className="h-4 w-4 mr-2" />
                  Cancel
                </Button>
                <Button size="sm" onClick={handleSaveEdit}>
                  <Save className="h-4 w-4 mr-2" />
                  Save
                </Button>
              </>
            ) : (
              <>
                <Button variant="outline" size="sm" onClick={handleStartEdit}>
                  <Edit className="h-4 w-4 mr-2" />
                  Edit
                </Button>
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={() => setShowDeleteDialog(true)}
                >
                  <Trash2 className="h-4 w-4 mr-2" />
                  Delete
                </Button>
              </>
            )}
          </div>
        </motion.header>

        {/* Status Selector */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
          className="flex items-center gap-3"
        >
          <span className="text-sm text-muted-foreground">Stage:</span>
          <Select value={lead.currentStep?.id || ""} onValueChange={handleStepChange}>
            <SelectTrigger className="w-48 h-9">
              <SelectValue placeholder="Select stage" />
            </SelectTrigger>
            <SelectContent>
              {workflowSteps.map(step => (
                <SelectItem key={step.id} value={step.id}>
                  <div className="flex items-center gap-2">
                    <div
                      className="w-2 h-2 rounded-full"
                      style={{ backgroundColor: step.color }}
                    />
                    {step.name}
                    {step.isTerminal && (
                      <span className="text-xs text-muted-foreground ml-1">
                        ({step.isPositive ? "Final" : "Lost"})
                      </span>
                    )}
                  </div>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </motion.div>

        {/* Information Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Student Information */}
          <motion.section
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="rounded-md border"
          >
            <SectionHeader title="Student Information" />
            <div className="p-4">
              <InfoRow
                icon={User}
                label="Student Name"
                value={lead.studentName}
                isEditing={isEditing}
                editComponent={
                  <Input
                    value={editedLead.studentName || ""}
                    onChange={e => updateEditedLead({ studentName: e.target.value })}
                    className="h-8"
                  />
                }
              />
              <InfoRow
                icon={Calendar}
                label="Date of Birth"
                value={lead.dateOfBirth ? format(lead.dateOfBirth, "dd MMM yyyy") : "-"}
                isEditing={isEditing}
                editComponent={
                  <Input
                    type="date"
                    value={editedLead.dateOfBirth ? format(new Date(editedLead.dateOfBirth), "yyyy-MM-dd") : ""}
                    onChange={e => updateEditedLead({ dateOfBirth: e.target.value ? new Date(e.target.value) : null })}
                    className="h-8 w-40"
                  />
                }
              />
              <InfoRow
                icon={User}
                label="Gender"
                value={lead.gender || "-"}
                isEditing={isEditing}
                editComponent={
                  <Select
                    value={editedLead.gender || ""}
                    onValueChange={value => updateEditedLead({ gender: value })}
                  >
                    <SelectTrigger className="h-8 w-32">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {GENDER_OPTIONS.map(g => (
                        <SelectItem key={g} value={g}>{g}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                }
              />
              <InfoRow
                icon={ClipboardCheck}
                label="Previous School"
                value={lead.previousSchool || "-"}
                isEditing={isEditing}
                editComponent={
                  <Input
                    value={editedLead.previousSchool || ""}
                    onChange={e => updateEditedLead({ previousSchool: e.target.value })}
                    className="h-8"
                    placeholder="Enter previous school"
                  />
                }
              />
            </div>
          </motion.section>

          {/* Contact Information */}
          <motion.section
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
            className="rounded-md border"
          >
            <SectionHeader title="Contact Information" />
            <div className="p-4">
              <InfoRow
                icon={User}
                label="Father's Name"
                value={lead.fatherName || "-"}
                isEditing={isEditing}
                editComponent={
                  <Input
                    value={editedLead.fatherName || ""}
                    onChange={e => updateEditedLead({ fatherName: e.target.value })}
                    className="h-8"
                  />
                }
              />
              <InfoRow
                icon={User}
                label="Mother's Name"
                value={lead.motherName || "-"}
                isEditing={isEditing}
                editComponent={
                  <Input
                    value={editedLead.motherName || ""}
                    onChange={e => updateEditedLead({ motherName: e.target.value })}
                    className="h-8"
                  />
                }
              />
              <InfoRow
                icon={Phone}
                label="Mobile"
                value={lead.mobileNumber}
                isEditing={isEditing}
                editComponent={
                  <Input
                    value={editedLead.mobileNumber || ""}
                    onChange={e => updateEditedLead({ mobileNumber: e.target.value })}
                    className="h-8 w-40"
                  />
                }
              />
              <InfoRow
                icon={Mail}
                label="Email"
                value={lead.email || "-"}
                isEditing={isEditing}
                editComponent={
                  <Input
                    type="email"
                    value={editedLead.email || ""}
                    onChange={e => updateEditedLead({ email: e.target.value })}
                    className="h-8"
                  />
                }
              />
              <InfoRow
                icon={MapPin}
                label="Address"
                value={lead.address || "-"}
                isEditing={isEditing}
                editComponent={
                  <Textarea
                    value={editedLead.address || ""}
                    onChange={e => updateEditedLead({ address: e.target.value })}
                    rows={2}
                    className="text-sm"
                  />
                }
              />
            </div>
          </motion.section>
        </div>

        {/* Follow-ups Section */}
        <motion.section
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="rounded-md border"
        >
          <SectionHeader
            title="Follow-ups"
            action={
              <Button
                size="sm"
                variant="outline"
                onClick={() => setShowAddFollowUp(true)}
                className="h-8"
              >
                <Plus className="h-4 w-4 mr-1" />
                Add
              </Button>
            }
          />

          {/* Add Follow-up Form */}
          {showAddFollowUp && (
            <div className="p-4 border-b">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="space-y-1.5">
                  <Label className="text-xs">Date</Label>
                  <Input
                    type="date"
                    value={newFollowUp.date}
                    onChange={e => setNewFollowUp(prev => ({ ...prev, date: e.target.value }))}
                    className="h-9"
                  />
                </div>
                <div className="md:col-span-2 space-y-1.5">
                  <Label className="text-xs">Notes</Label>
                  <Input
                    placeholder="Enter follow-up notes..."
                    value={newFollowUp.notes}
                    onChange={e => setNewFollowUp(prev => ({ ...prev, notes: e.target.value }))}
                    className="h-9"
                  />
                </div>
                <div className="flex items-end gap-2">
                  <Button size="sm" onClick={handleAddFollowUp} className="h-9">
                    Save
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setShowAddFollowUp(false);
                      setNewFollowUp({ date: "", notes: "" });
                    }}
                    className="h-9"
                  >
                    Cancel
                  </Button>
                </div>
              </div>
            </div>
          )}

          {/* Follow-ups Table */}
          {lead.followUps.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[120px]">Date</TableHead>
                  <TableHead>Notes</TableHead>
                  <TableHead className="w-[60px]" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {lead.followUps.map(followUp => (
                  <TableRow key={followUp.id}>
                    <TableCell className="text-sm">{format(followUp.followUpDate, "dd MMM yyyy")}</TableCell>
                    <TableCell className="text-sm">{followUp.notes}</TableCell>
                    <TableCell>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDeleteFollowUp(followUp.id)}
                        className="h-7 w-7 p-0 text-muted-foreground hover:text-destructive"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <div className="p-8 text-center text-muted-foreground text-sm">
              No follow-ups recorded yet. Click &quot;Add&quot; to create one.
            </div>
          )}
        </motion.section>

        {/* Admission Test Marks */}
        <motion.section
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25 }}
          className="rounded-md border"
        >
          <SectionHeader
            title="Admission Test Marks"
            action={
              !isEditingTestMarks && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setIsEditingTestMarks(true)}
                  className="h-8"
                >
                  <Edit className="h-4 w-4 mr-1" />
                  {hasMarks ? "Edit" : "Enter Marks"}
                </Button>
              )
            }
          />

          {isEditingTestMarks ? (
            <div className="p-4 space-y-4">
              {/* Test Date */}
              <div className="flex flex-wrap items-center gap-6">
                <div className="space-y-1.5">
                  <Label className="text-xs">Test Date</Label>
                  <Input
                    type="date"
                    value={testMarksForm.date}
                    onChange={e => setTestMarksForm(prev => ({ ...prev, date: e.target.value }))}
                    className="h-9 w-40"
                  />
                </div>
              </div>

              {/* Marks Table */}
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Subject</TableHead>
                    <TableHead className="w-[100px] text-center">Max</TableHead>
                    <TableHead className="w-[120px] text-center">Obtained</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {testMarksForm.subjects.map((subject, index) => (
                    <TableRow key={subject.name}>
                      <TableCell className="text-sm">{subject.name}</TableCell>
                      <TableCell className="text-center text-sm text-muted-foreground">
                        {subject.maxMarks}
                      </TableCell>
                      <TableCell className="text-center">
                        <Input
                          type="number"
                          min="0"
                          max={subject.maxMarks}
                          value={subject.obtainedMarks ?? ""}
                          onChange={e => {
                            const value = e.target.value;
                            setTestMarksForm(prev => ({
                              ...prev,
                              subjects: prev.subjects.map((s, i) =>
                                i === index
                                  ? { ...s, obtainedMarks: value === "" ? null : Math.min(parseInt(value, 10), s.maxMarks) }
                                  : s
                              ),
                            }));
                          }}
                          className="w-20 h-8 text-center mx-auto"
                        />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>

              {/* Actions */}
              <div className="flex justify-end gap-2 pt-2">
                <Button variant="outline" size="sm" onClick={() => setIsEditingTestMarks(false)}>
                  Cancel
                </Button>
                <Button size="sm" onClick={handleSaveTestMarks}>
                  Save Marks
                </Button>
              </div>
            </div>
          ) : hasMarks ? (
            <div>
              {/* Test Date Display */}
              {lead.testMarks[0]?.testDate && (
                <div className="px-4 py-2 border-b text-sm">
                  <span className="text-muted-foreground">Test Date: </span>
                  <span className="font-medium">{format(lead.testMarks[0].testDate, "dd MMM yyyy")}</span>
                </div>
              )}

              {/* Marks Table */}
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Subject</TableHead>
                    <TableHead className="w-[100px] text-center">Max</TableHead>
                    <TableHead className="w-[100px] text-center">Obtained</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {lead.testMarks.map(mark => (
                    <TableRow key={mark.id}>
                      <TableCell className="text-sm">{mark.subjectName}</TableCell>
                      <TableCell className="text-center text-sm text-muted-foreground">
                        {mark.maxMarks}
                      </TableCell>
                      <TableCell className="text-center text-sm font-medium">
                        {mark.obtainedMarks ?? "-"}
                      </TableCell>
                    </TableRow>
                  ))}
                  <TableRow className="bg-muted/30">
                    <TableCell className="text-sm font-medium">Total</TableCell>
                    <TableCell className="text-center text-sm font-medium">
                      {lead.testMarks.reduce((sum, m) => sum + m.maxMarks, 0)}
                    </TableCell>
                    <TableCell className="text-center text-sm font-bold">
                      {lead.testMarks.reduce((sum, m) => sum + (m.obtainedMarks || 0), 0)}
                    </TableCell>
                  </TableRow>
                </TableBody>
              </Table>

              {/* Result Footer */}
              <div className="px-4 py-3 border-t">
                <span className="text-sm">
                  <span className="text-muted-foreground">Percentage: </span>
                  <span className="font-medium">
                    {((lead.testMarks.reduce((sum, m) => sum + (m.obtainedMarks || 0), 0) / 
                       lead.testMarks.reduce((sum, m) => sum + m.maxMarks, 0)) * 100).toFixed(1)}%
                  </span>
                </span>
              </div>
            </div>
          ) : (
            <div className="p-8 text-center text-muted-foreground text-sm">
              No test scheduled yet. Click &quot;Enter Marks&quot; to schedule and add results.
            </div>
          )}
        </motion.section>
      </div>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Lead</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this lead? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
