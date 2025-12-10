"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { createAdmissionLead } from "@/features/admin/admissions/mutations/create-admission-lead";
import { getAdmissionCoordinators, getLeadSources, getAdmissionClasses, getCurrentAdmissionYear, getAdmissionProcessSteps } from "@/features/admin/admissions/queries/get-admission-settings";
import { motion } from "framer-motion";
import { Save, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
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
import { DatePicker } from "@/components/ui/date-picker";
import { BirthDatePicker } from "@/components/ui/birth-date-picker";

// Constants
const GENDER_OPTIONS = ["Male", "Female", "Other"] as const;

interface Coordinator {
  id: string;
  name: string;
}

interface LeadSource {
  id: string;
  name: string;
}

interface AdmissionClass {
  id: string;
  name: string;
}

interface WorkflowStep {
  id: string;
  name: string;
  color: string;
  order: number;
}

// Section Header Component
const SectionHeader = ({ title }: { title: string }) => (
  <div className="px-5 py-3 border-b bg-muted/30">
    <h2 className="font-semibold text-sm">{title}</h2>
  </div>
);

interface LeadFormData {
  studentName: string;
  fatherName: string;
  motherName: string;
  mobileNo: string;
  alternateMobile: string;
  email: string;
  classAppliedFor: string;
  enquiryDate: Date | undefined;
  admissionYear: string;
  coordinatorId: string;
  currentStepId: string;
  address: string;
  source: string;
  dateOfBirth: Date | undefined;
  gender: string;
  previousSchool: string;
}

/**
 * Generate admission year options (current year + next 2 years)
 */
function generateAdmissionYearOptions(): string[] {
  const currentYear = new Date().getFullYear();
  const options: string[] = [];
  
  // Previous year (for late entries)
  options.push(`${currentYear - 1}-${currentYear}`);
  // Current year
  options.push(`${currentYear}-${currentYear + 1}`);
  // Next year
  options.push(`${currentYear + 1}-${currentYear + 2}`);
  // Year after next
  options.push(`${currentYear + 2}-${currentYear + 3}`);
  
  return options;
}

export default function NewLeadPage() {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [coordinators, setCoordinators] = useState<Coordinator[]>([]);
  const [leadSources, setLeadSources] = useState<LeadSource[]>([]);
  const [admissionClasses, setAdmissionClasses] = useState<AdmissionClass[]>([]);
  const [workflowSteps, setWorkflowSteps] = useState<WorkflowStep[]>([]);
  
  const [formData, setFormData] = useState<LeadFormData>({
    studentName: "",
    fatherName: "",
    motherName: "",
    mobileNo: "",
    alternateMobile: "",
    email: "",
    classAppliedFor: "",
    enquiryDate: new Date(),
    admissionYear: "", // Will be set from settings
    coordinatorId: "",
    currentStepId: "", // Will be set to first step
    address: "",
    source: "",
    dateOfBirth: undefined,
    gender: "",
    previousSchool: "",
  });

  const admissionYearOptions = generateAdmissionYearOptions();

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [coordinatorsData, sourcesData, classesData, currentYear, stepsData] = await Promise.all([
          getAdmissionCoordinators(),
          getLeadSources(),
          getAdmissionClasses(),
          getCurrentAdmissionYear(),
          getAdmissionProcessSteps(),
        ]);

        setCoordinators(coordinatorsData || []);
        setLeadSources(sourcesData || []);
        setAdmissionClasses(classesData || []);
        setWorkflowSteps(stepsData || []);
        
        // Set default admission year from settings
        if (currentYear) {
          setFormData(prev => ({ ...prev, admissionYear: currentYear }));
        }
        
        // Set default to first workflow step
        if (stepsData && stepsData.length > 0) {
          const firstStep = stepsData[0]; // Already sorted by order
          setFormData(prev => ({ ...prev, currentStepId: firstStep.id }));
        }
        
        // Set default source if available
        if (sourcesData && sourcesData.length > 0) {
          const walkIn = sourcesData.find((s: LeadSource) => s.name === "Walk-in");
          if (walkIn) {
            setFormData(prev => ({ ...prev, source: walkIn.name }));
          }
        }
      } catch (error) {
        console.error("Error fetching data:", error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, []);

  const updateField = (field: keyof LeadFormData, value: string | Date | undefined) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.studentName.trim() || !formData.mobileNo.trim() || !formData.classAppliedFor) {
      alert("Please fill in required fields: Student Name, Mobile Number, and Class.");
      return;
    }

    setIsSubmitting(true);

    try {
      await createAdmissionLead({
        studentName: formData.studentName,
        dateOfBirth: formData.dateOfBirth,
        gender: formData.gender || undefined,
        previousSchool: formData.previousSchool || undefined,
        classAppliedFor: formData.classAppliedFor,
        fatherName: formData.fatherName || undefined,
        motherName: formData.motherName || undefined,
        mobileNumber: formData.mobileNo,
        alternateMobile: formData.alternateMobile || undefined,
        email: formData.email || undefined,
        address: formData.address || undefined,
        enquiryDate: formData.enquiryDate || new Date(),
        admissionYear: formData.admissionYear,
        source: formData.source || undefined,
        coordinatorId: formData.coordinatorId || undefined,
        currentStepId: formData.currentStepId || undefined,
      });

      router.push("/admin/admissions");
    } catch (error) {
      console.error("Error creating lead:", error);
      alert("Failed to create lead. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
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
      <div className="p-6 md:p-8 max-w-6xl mx-auto">
        {/* Header */}
        <motion.header
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center justify-between mb-8"
        >
          <div>
            <h1 className="text-2xl md:text-3xl font-medium tracking-tight text-foreground">New Leads</h1>
            <p className="text-sm text-muted-foreground mt-1.5">
              Add a new admission enquiry for {formData.admissionYear}
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              onClick={() => router.back()}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button onClick={handleSubmit} disabled={isSubmitting}>
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Save className="h-4 w-4 mr-2" />
                  Create Lead
                </>
              )}
            </Button>
          </div>
        </motion.header>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Row 1: Student Info + Contact Info Side by Side */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Student Information Card */}
            <motion.section
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="rounded-md border"
            >
            <SectionHeader title="Student Information" />
            <div className="px-5 py-6 space-y-4">
              <div>
                <Label htmlFor="studentName" className="text-sm font-medium mb-2 block">
                  Student Name <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="studentName"
                  value={formData.studentName}
                  onChange={(e) => updateField("studentName", e.target.value)}
                  placeholder="Enter student's full name"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="classAppliedFor" className="text-sm font-medium mb-2 block">
                    Class <span className="text-destructive">*</span>
                  </Label>
                  <Select
                    value={formData.classAppliedFor}
                    onValueChange={(value) => updateField("classAppliedFor", value)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select class" />
                    </SelectTrigger>
                    <SelectContent>
                      {admissionClasses.length > 0 ? (
                        admissionClasses.map((cls) => (
                          <SelectItem key={cls.id} value={cls.name}>
                            {isNaN(Number(cls.name)) ? cls.name : `Class ${cls.name}`}
                          </SelectItem>
                        ))
                      ) : (
                        <>
                          <SelectItem value="Nursery">Nursery</SelectItem>
                          <SelectItem value="LKG">LKG</SelectItem>
                          <SelectItem value="UKG">UKG</SelectItem>
                          {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
                            <SelectItem key={n} value={String(n)}>Class {n}</SelectItem>
                          ))}
                        </>
                      )}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="gender" className="text-sm font-medium mb-2 block">
                    Gender <span className="text-destructive">*</span>
                  </Label>
                  <Select
                    value={formData.gender}
                    onValueChange={(value) => updateField("gender", value)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select gender" />
                    </SelectTrigger>
                    <SelectContent>
                      {GENDER_OPTIONS.map((gender) => (
                        <SelectItem key={gender} value={gender}>
                          {gender}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div>
                <Label htmlFor="dateOfBirth" className="text-sm font-medium mb-2 block">
                  Date of Birth
                </Label>
                <BirthDatePicker
                  value={formData.dateOfBirth}
                  onChange={(date) => updateField("dateOfBirth", date)}
                  placeholder="Select date of birth"
                />
              </div>

              <div>
                <Label htmlFor="previousSchool" className="text-sm font-medium mb-2 block">
                  Previous School
                </Label>
                <Input
                  id="previousSchool"
                  value={formData.previousSchool}
                  onChange={(e) => updateField("previousSchool", e.target.value)}
                  placeholder="Enter previous school name (if any)"
                />
              </div>
            </div>
          </motion.section>

          {/* Parent/Guardian Information Card */}
          <motion.section
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
            className="rounded-md border"
          >
            <SectionHeader title="Contact Information" />
            <div className="px-5 py-6 space-y-4">
              <div>
                <Label htmlFor="fatherName" className="text-sm font-medium mb-2 block">
                  Father&apos;s Name <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="fatherName"
                  value={formData.fatherName}
                  onChange={(e) => updateField("fatherName", e.target.value)}
                  placeholder="Enter name"
                  required
                />
              </div>

              <div>
                <Label htmlFor="motherName" className="text-sm font-medium mb-2 block">
                  Mother&apos;s Name <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="motherName"
                  value={formData.motherName}
                  onChange={(e) => updateField("motherName", e.target.value)}
                  placeholder="Enter name"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="mobileNo" className="text-sm font-medium mb-2 block">
                    Mobile Number <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id="mobileNo"
                    type="tel"
                    value={formData.mobileNo}
                    onChange={(e) => updateField("mobileNo", e.target.value)}
                    placeholder="Enter mobile"
                    required
                  />
                </div>

                <div>
                  <Label htmlFor="alternateMobile" className="text-sm font-medium mb-2 block">
                    Alternate Mobile
                  </Label>
                  <Input
                    id="alternateMobile"
                    type="tel"
                    value={formData.alternateMobile}
                    onChange={(e) => updateField("alternateMobile", e.target.value)}
                    placeholder="Enter alternate"
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="email" className="text-sm font-medium mb-2 block">
                  Email Address
                </Label>
                <Input
                  id="email"
                  type="email"
                  value={formData.email}
                  onChange={(e) => updateField("email", e.target.value)}
                  placeholder="Enter email address"
                />
              </div>

              <div>
                <Label htmlFor="address" className="text-sm font-medium mb-2 block">
                  Address
                </Label>
                <Textarea
                  id="address"
                  value={formData.address}
                  onChange={(e) => updateField("address", e.target.value)}
                  placeholder="Enter complete residential address"
                  className="resize-none"
                  rows={3}
                />
              </div>
            </div>
          </motion.section>
          </div>

          {/* Row 2: Enquiry Details + Additional Info */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Enquiry Details Card */}
            <motion.section
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="rounded-md border"
            >
              <SectionHeader title="Enquiry Details" />
              <div className="px-5 py-6 space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="enquiryDate" className="text-sm font-medium mb-2 block">
                      Enquiry Date <span className="text-destructive">*</span>
                    </Label>
                    <DatePicker
                      value={formData.enquiryDate}
                      onChange={(date) => updateField("enquiryDate", date)}
                      placeholder="Select date"
                    />
                  </div>

                  <div>
                    <Label htmlFor="admissionYear" className="text-sm font-medium mb-2 block">
                      Admission Year <span className="text-destructive">*</span>
                    </Label>
                    <Select
                      value={formData.admissionYear}
                      onValueChange={(value) => updateField("admissionYear", value)}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select year" />
                      </SelectTrigger>
                      <SelectContent>
                        {admissionYearOptions.map((year) => (
                          <SelectItem key={year} value={year}>
                            {year}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div>
                  <Label htmlFor="source" className="text-sm font-medium mb-2 block">
                    Lead Source <span className="text-destructive">*</span>
                  </Label>
                  <Select
                    value={formData.source}
                    onValueChange={(value) => updateField("source", value)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select source" />
                    </SelectTrigger>
                    <SelectContent>
                      {leadSources.length > 0 ? (
                        leadSources.map((source) => (
                          <SelectItem key={source.id} value={source.name}>
                            {source.name}
                          </SelectItem>
                        ))
                      ) : (
                        <>
                          <SelectItem value="Website">Website</SelectItem>
                          <SelectItem value="Referral">Referral</SelectItem>
                          <SelectItem value="Walk-in">Walk-in</SelectItem>
                          <SelectItem value="Advertisement">Advertisement</SelectItem>
                          <SelectItem value="Social Media">Social Media</SelectItem>
                        </>
                      )}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </motion.section>

            {/* Stage & Assignment Card */}
            <motion.section
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.25 }}
              className="rounded-md border"
            >
              <SectionHeader title="Stage and Assignment" />
              <div className="px-5 py-6 space-y-4">
                <div>
                  <Label htmlFor="currentStepId" className="text-sm font-medium mb-2 block">
                    Stage
                  </Label>
                  <Select
                    value={formData.currentStepId}
                    onValueChange={(value) => updateField("currentStepId", value)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select stage" />
                    </SelectTrigger>
                    <SelectContent>
                      {workflowSteps.length > 0 ? (
                        workflowSteps.map((step) => (
                          <SelectItem key={step.id} value={step.id}>
                            <div className="flex items-center gap-2">
                              <div
                                className="w-2 h-2 rounded-full flex-shrink-0"
                                style={{ backgroundColor: step.color }}
                              />
                              {step.name}
                            </div>
                          </SelectItem>
                        ))
                      ) : (
                        <SelectItem value="none" disabled>No stages available</SelectItem>
                      )}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="coordinatorId" className="text-sm font-medium mb-2 block">
                    Assigned To <span className="text-destructive">*</span>
                  </Label>
                  <Select
                    value={formData.coordinatorId}
                    onValueChange={(value) => updateField("coordinatorId", value)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select coordinator" />
                    </SelectTrigger>
                    <SelectContent>
                      {coordinators.length > 0 ? (
                        coordinators.map((coordinator) => (
                          <SelectItem key={coordinator.id} value={coordinator.id}>
                            {coordinator.name}
                          </SelectItem>
                        ))
                      ) : (
                        <SelectItem value="none" disabled>No coordinators available</SelectItem>
                      )}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </motion.section>
          </div>
        </form>
      </div>
    </div>
  );
}
