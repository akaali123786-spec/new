"use client";

import React, { useState } from "react";
import { Copy, Calendar as CalendarIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Checkbox } from "@/components/ui/checkbox";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Separator } from "@/components/ui/separator";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ThemeToggle } from "@/components/theme-toggle";

export default function RegisterStudentPage() {
  // Student Details
  const [studentPhoto, setStudentPhoto] = useState<File | null>(null);
  const [studentPhotoPreview, setStudentPhotoPreview] = useState<string | null>(null);
  const [firstName, setFirstName] = useState("");
  const [middleName, setMiddleName] = useState("");
  const [lastName, setLastName] = useState("");
  const [admissionClass, setAdmissionClass] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState<Date | undefined>(undefined);
  const [placeOfBirth, setPlaceOfBirth] = useState("");
  const [identificationMarks, setIdentificationMarks] = useState("");
  const [caste, setCaste] = useState("");
  const [motherTongue, setMotherTongue] = useState("");
  const [secondLanguage, setSecondLanguage] = useState("");
  const [thirdLanguage, setThirdLanguage] = useState("");
  const [bloodGroup, setBloodGroup] = useState("");
  const [religion, setReligion] = useState("");
  const [gender, setGender] = useState("");
  const [category, setCategory] = useState("");
  const [nationality, setNationality] = useState("");
  const [mobileNumber, setMobileNumber] = useState("");
  const [email, setEmail] = useState("");
  const [aadhaarNumber, setAadhaarNumber] = useState("");
  const [parentStatus, setParentStatus] = useState("Both");
  const [requiresTransport, setRequiresTransport] = useState("");
  const [admissionReason, setAdmissionReason] = useState("");

  // Address Details
  const [residentialAddress, setResidentialAddress] = useState("");
  const [residentialPinCode, setResidentialPinCode] = useState("");
  const [residentialPhone, setResidentialPhone] = useState("");
  const [permanentAddress, setPermanentAddress] = useState("");
  const [permanentPinCode, setPermanentPinCode] = useState("");
  const [permanentPhone, setPermanentPhone] = useState("");

  // Father Details
  const [fatherPhoto, setFatherPhoto] = useState<File | null>(null);
  const [fatherPhotoPreview, setFatherPhotoPreview] = useState<string | null>(null);
  const [fatherTitle, setFatherTitle] = useState("");
  const [fatherName, setFatherName] = useState("");
  const [fatherDateOfBirth, setFatherDateOfBirth] = useState<Date | undefined>(undefined);
  const [fatherAadhaar, setFatherAadhaar] = useState("");
  const [fatherEmail, setFatherEmail] = useState("");
  const [fatherPhone, setFatherPhone] = useState("");
  const [fatherQualification, setFatherQualification] = useState("");
  const [fatherOccupation, setFatherOccupation] = useState("");
  const [fatherOfficeNo, setFatherOfficeNo] = useState("");
  const [fatherOrganization, setFatherOrganization] = useState("");
  const [fatherOrgAddress, setFatherOrgAddress] = useState("");

  // Mother Details
  const [motherPhoto, setMotherPhoto] = useState<File | null>(null);
  const [motherPhotoPreview, setMotherPhotoPreview] = useState<string | null>(null);
  const [motherTitle, setMotherTitle] = useState("");
  const [motherName, setMotherName] = useState("");
  const [motherDateOfBirth, setMotherDateOfBirth] = useState<Date | undefined>(undefined);
  const [motherAadhaar, setMotherAadhaar] = useState("");
  const [motherEmail, setMotherEmail] = useState("");
  const [motherPhone, setMotherPhone] = useState("");
  const [motherQualification, setMotherQualification] = useState("");
  const [motherOccupation, setMotherOccupation] = useState("");
  const [motherOfficeNo, setMotherOfficeNo] = useState("");
  const [motherOrganization, setMotherOrganization] = useState("");
  const [motherOrgAddress, setMotherOrgAddress] = useState("");

  // Guardian Details
  const [guardianName, setGuardianName] = useState("");
  const [guardianPhone, setGuardianPhone] = useState("");
  const [guardianRelation, setGuardianRelation] = useState("");

  // Previous School Details
  const [previousSchoolName, setPreviousSchoolName] = useState("");
  const [previousSchoolStandard, setPreviousSchoolStandard] = useState("");
  const [previousSchoolTcNumber, setPreviousSchoolTcNumber] = useState("");
  const [previousSchoolMedium, setPreviousSchoolMedium] = useState("");
  const [previousSchoolReason, setPreviousSchoolReason] = useState("");
  const [previousSchoolAddress, setPreviousSchoolAddress] = useState("");
  const [previousSchoolRollNumber, setPreviousSchoolRollNumber] = useState("");
  const [proficiency, setProficiency] = useState("");
  const [academicAchievement, setAcademicAchievement] = useState("");

  // Sibling Information
  const [siblingInSchool, setSiblingInSchool] = useState("No");
  const [siblingInOtherSchool, setSiblingInOtherSchool] = useState("No");

  // Documents
  const [documents, setDocuments] = useState<Record<string, File | null>>({
    birthCertificate: null,
    childAadhaar: null,
    fatherAadhaar: null,
    motherAadhaar: null,
    addressProof: null,
    immunizationReport: null,
    transferCertificate: null,
    previousReportCard: null,
  });

  // Declaration
  const [agreed, setAgreed] = useState(false);
  const [captcha, setCaptcha] = useState("");

  const handlePhotoUpload = (
    file: File | null,
    setFile: (file: File | null) => void,
    setPreview: (preview: string | null) => void
  ) => {
    if (file) {
      if (file.size > 20 * 1024) {
        alert("File size should be less than 20KB");
        return;
      }
      setFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleDocumentUpload = (docType: string, file: File | null) => {
    if (file && file.size > 200 * 1024) {
      alert("Document size should be less than 200KB");
      return;
    }
    setDocuments((prev) => ({ ...prev, [docType]: file }));
  };

  const copyResidentialToPermanent = () => {
    setPermanentAddress(residentialAddress);
    setPermanentPinCode(residentialPinCode);
    setPermanentPhone(residentialPhone);
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header with Theme Toggle */}
      <div className="sticky top-0 z-50 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container mx-auto flex h-16 items-center justify-between px-6">
          <h1 className="text-xl font-semibold text-foreground">Student Registration</h1>
          <ThemeToggle />
        </div>
      </div>

      <div className="flex items-center justify-center p-10">
        <form className="w-full max-w-6xl">
        {/* Student Details */}
        <div className="grid grid-cols-1 gap-10 md:grid-cols-3">
          <div>
            <h2 className="font-semibold text-foreground dark:text-foreground">
              Student Details
            </h2>
            <p className="mt-1 text-sm leading-6 text-muted-foreground dark:text-muted-foreground">
              Enter the student's personal information and admission details.
            </p>
          </div>
          <div className="sm:max-w-3xl md:col-span-2">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-6">
              {/* Student Photo */}
              <div className="col-span-full">
                <Label className="text-sm font-medium text-foreground dark:text-foreground">
                  Student's Photo
                </Label>
                <div className="mt-2 flex items-center gap-4">
                  <Avatar className="h-24 w-24">
                    <AvatarImage src={studentPhotoPreview || undefined} />
                    <AvatarFallback>
                      <span className="text-2xl">👤</span>
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1">
                    <Input
                      type="file"
                      accept="image/*"
                      onChange={(e) =>
                        handlePhotoUpload(
                          e.target.files?.[0] || null,
                          setStudentPhoto,
                          setStudentPhotoPreview
                        )
                      }
                      className="cursor-pointer"
                    />
                    <p className="mt-1 text-xs text-muted-foreground dark:text-muted-foreground">
                      Max size: 20KB
                    </p>
                  </div>
                </div>
              </div>

              <div className="col-span-full sm:col-span-3">
                <Label
                  htmlFor="first-name"
                  className="text-sm font-medium text-foreground dark:text-foreground"
                >
                  First name <span className="text-destructive">*</span>
                </Label>
                <Input
                  type="text"
                  id="first-name"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  placeholder="Enter first name"
                  className="mt-2"
                />
              </div>

              <div className="col-span-full sm:col-span-3">
                <Label
                  htmlFor="middle-name"
                  className="text-sm font-medium text-foreground dark:text-foreground"
                >
                  Middle name
                </Label>
                <Input
                  type="text"
                  id="middle-name"
                  value={middleName}
                  onChange={(e) => setMiddleName(e.target.value)}
                  placeholder="Enter middle name"
                  className="mt-2"
                />
              </div>

              <div className="col-span-full sm:col-span-3">
                <Label
                  htmlFor="last-name"
                  className="text-sm font-medium text-foreground dark:text-foreground"
                >
                  Last name
                </Label>
                <Input
                  type="text"
                  id="last-name"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  placeholder="Enter last name"
                  className="mt-2"
                />
              </div>

              <div className="col-span-full sm:col-span-3">
                <Label
                  htmlFor="admission-class"
                  className="text-sm font-medium text-foreground dark:text-foreground"
                >
                  Class to which admission sought <span className="text-destructive">*</span>
                </Label>
                <Select value={admissionClass} onValueChange={setAdmissionClass}>
                  <SelectTrigger id="admission-class" className="mt-2">
                    <SelectValue placeholder="Select class" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="nursery">Nursery</SelectItem>
                    <SelectItem value="lkg">LKG</SelectItem>
                    <SelectItem value="ukg">UKG</SelectItem>
                    <SelectItem value="1">Class 1</SelectItem>
                    <SelectItem value="2">Class 2</SelectItem>
                    <SelectItem value="3">Class 3</SelectItem>
                    <SelectItem value="4">Class 4</SelectItem>
                    <SelectItem value="5">Class 5</SelectItem>
                    <SelectItem value="6">Class 6</SelectItem>
                    <SelectItem value="7">Class 7</SelectItem>
                    <SelectItem value="8">Class 8</SelectItem>
                    <SelectItem value="9">Class 9</SelectItem>
                    <SelectItem value="10">Class 10</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="col-span-full sm:col-span-3">
                <Label
                  htmlFor="date-of-birth"
                  className="text-sm font-medium text-foreground dark:text-foreground"
                >
                  Date of Birth <span className="text-destructive">*</span>
                </Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      id="date-of-birth"
                      variant="outline"
                      className={cn(
                        "mt-2 w-full justify-start text-left font-normal",
                        !dateOfBirth && "text-muted-foreground"
                      )}
                    >
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {dateOfBirth ? format(dateOfBirth, "PPP") : "Pick a date"}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0">
                    <Calendar
                      mode="single"
                      selected={dateOfBirth}
                      onSelect={setDateOfBirth}
                      initialFocus
                    />
                  </PopoverContent>
                </Popover>
              </div>

              <div className="col-span-full sm:col-span-3">
                <Label
                  htmlFor="place-of-birth"
                  className="text-sm font-medium text-foreground dark:text-foreground"
                >
                  Place of Birth
                </Label>
                <Input
                  type="text"
                  id="place-of-birth"
                  value={placeOfBirth}
                  onChange={(e) => setPlaceOfBirth(e.target.value)}
                  placeholder="Enter place of birth"
                  className="mt-2"
                />
              </div>

              <div className="col-span-full sm:col-span-3">
                <Label
                  htmlFor="gender"
                  className="text-sm font-medium text-foreground dark:text-foreground"
                >
                  Gender <span className="text-destructive">*</span>
                </Label>
                <Select value={gender} onValueChange={setGender}>
                  <SelectTrigger id="gender" className="mt-2">
                    <SelectValue placeholder="Select gender" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="male">Male</SelectItem>
                    <SelectItem value="female">Female</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="col-span-full sm:col-span-3">
                <Label
                  htmlFor="blood-group"
                  className="text-sm font-medium text-foreground dark:text-foreground"
                >
                  Blood Group
                </Label>
                <Select value={bloodGroup} onValueChange={setBloodGroup}>
                  <SelectTrigger id="blood-group" className="mt-2">
                    <SelectValue placeholder="Select blood group" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="A+">A+</SelectItem>
                    <SelectItem value="A-">A-</SelectItem>
                    <SelectItem value="B+">B+</SelectItem>
                    <SelectItem value="B-">B-</SelectItem>
                    <SelectItem value="AB+">AB+</SelectItem>
                    <SelectItem value="AB-">AB-</SelectItem>
                    <SelectItem value="O+">O+</SelectItem>
                    <SelectItem value="O-">O-</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="col-span-full sm:col-span-3">
                <Label
                  htmlFor="religion"
                  className="text-sm font-medium text-foreground dark:text-foreground"
                >
                  Religion
                </Label>
                <Select value={religion} onValueChange={setReligion}>
                  <SelectTrigger id="religion" className="mt-2">
                    <SelectValue placeholder="Select religion" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="hinduism">Hinduism</SelectItem>
                    <SelectItem value="islam">Islam</SelectItem>
                    <SelectItem value="christianity">Christianity</SelectItem>
                    <SelectItem value="sikhism">Sikhism</SelectItem>
                    <SelectItem value="buddhism">Buddhism</SelectItem>
                    <SelectItem value="jainism">Jainism</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="col-span-full sm:col-span-3">
                <Label
                  htmlFor="category"
                  className="text-sm font-medium text-foreground dark:text-foreground"
                >
                  Category
                </Label>
                <Select value={category} onValueChange={setCategory}>
                  <SelectTrigger id="category" className="mt-2">
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="OC">OC</SelectItem>
                    <SelectItem value="OBC">OBC</SelectItem>
                    <SelectItem value="OBC-II">OBC-II</SelectItem>
                    <SelectItem value="SC-MALA">SC-MALA</SelectItem>
                    <SelectItem value="ST">ST</SelectItem>
                    <SelectItem value="BC">BC</SelectItem>
                    <SelectItem value="BC (IB)">BC (IB)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="col-span-full sm:col-span-3">
                <Label
                  htmlFor="caste"
                  className="text-sm font-medium text-foreground dark:text-foreground"
                >
                  Caste
                </Label>
                <Input
                  type="text"
                  id="caste"
                  value={caste}
                  onChange={(e) => setCaste(e.target.value)}
                  placeholder="Enter caste"
                  className="mt-2"
                />
              </div>

              <div className="col-span-full sm:col-span-3">
                <Label
                  htmlFor="mother-tongue"
                  className="text-sm font-medium text-foreground dark:text-foreground"
                >
                  Mother Tongue
                </Label>
                <Select value={motherTongue} onValueChange={setMotherTongue}>
                  <SelectTrigger id="mother-tongue" className="mt-2">
                    <SelectValue placeholder="Select mother tongue" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="hindi">Hindi</SelectItem>
                    <SelectItem value="english">English</SelectItem>
                    <SelectItem value="telugu">Telugu</SelectItem>
                    <SelectItem value="tamil">Tamil</SelectItem>
                    <SelectItem value="kannada">Kannada</SelectItem>
                    <SelectItem value="marathi">Marathi</SelectItem>
                    <SelectItem value="gujarati">Gujarati</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="col-span-full sm:col-span-3">
                <Label
                  htmlFor="second-language"
                  className="text-sm font-medium text-foreground dark:text-foreground"
                >
                  Second Language
                </Label>
                <Select value={secondLanguage} onValueChange={setSecondLanguage}>
                  <SelectTrigger id="second-language" className="mt-2">
                    <SelectValue placeholder="Select second language" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="hindi">Hindi</SelectItem>
                    <SelectItem value="english">English</SelectItem>
                    <SelectItem value="telugu">Telugu</SelectItem>
                    <SelectItem value="tamil">Tamil</SelectItem>
                    <SelectItem value="kannada">Kannada</SelectItem>
                    <SelectItem value="french">French</SelectItem>
                    <SelectItem value="german">German</SelectItem>
                    <SelectItem value="sanskrit">Sanskrit</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="col-span-full sm:col-span-3">
                <Label
                  htmlFor="third-language"
                  className="text-sm font-medium text-foreground dark:text-foreground"
                >
                  Third Language
                </Label>
                <Select value={thirdLanguage} onValueChange={setThirdLanguage}>
                  <SelectTrigger id="third-language" className="mt-2">
                    <SelectValue placeholder="Select third language" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="hindi">Hindi</SelectItem>
                    <SelectItem value="english">English</SelectItem>
                    <SelectItem value="telugu">Telugu</SelectItem>
                    <SelectItem value="tamil">Tamil</SelectItem>
                    <SelectItem value="kannada">Kannada</SelectItem>
                    <SelectItem value="french">French</SelectItem>
                    <SelectItem value="german">German</SelectItem>
                    <SelectItem value="sanskrit">Sanskrit</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="col-span-full sm:col-span-3">
                <Label
                  htmlFor="nationality"
                  className="text-sm font-medium text-foreground dark:text-foreground"
                >
                  Nationality
                </Label>
                <Select value={nationality} onValueChange={setNationality}>
                  <SelectTrigger id="nationality" className="mt-2">
                    <SelectValue placeholder="Select nationality" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="indian">Indian</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="col-span-full sm:col-span-3">
                <Label
                  htmlFor="mobile-number"
                  className="text-sm font-medium text-foreground dark:text-foreground"
                >
                  Mobile No. For SMS Correspondence <span className="text-destructive">*</span>
                </Label>
                <Input
                  type="tel"
                  id="mobile-number"
                  value={mobileNumber}
                  onChange={(e) => setMobileNumber(e.target.value)}
                  placeholder="Enter mobile number"
                  className="mt-2"
                />
              </div>

              <div className="col-span-full sm:col-span-3">
                <Label
                  htmlFor="email"
                  className="text-sm font-medium text-foreground dark:text-foreground"
                >
                  Email
                </Label>
                <Input
                  type="email"
                  id="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter email address"
                  className="mt-2"
                />
              </div>

              <div className="col-span-full sm:col-span-3">
                <Label
                  htmlFor="aadhaar"
                  className="text-sm font-medium text-foreground dark:text-foreground"
                >
                  Aadhaar No. of Child
                </Label>
                <Input
                  type="text"
                  id="aadhaar"
                  value={aadhaarNumber}
                  onChange={(e) => setAadhaarNumber(e.target.value)}
                  placeholder="Enter Aadhaar number"
                  maxLength={12}
                  className="mt-2"
                />
              </div>

              <div className="col-span-full sm:col-span-3">
                <Label
                  htmlFor="parent-status"
                  className="text-sm font-medium text-foreground dark:text-foreground"
                >
                  Parent Status
                </Label>
                <Select value={parentStatus} onValueChange={setParentStatus}>
                  <SelectTrigger id="parent-status" className="mt-2">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Both">Both</SelectItem>
                    <SelectItem value="Father">Father</SelectItem>
                    <SelectItem value="Mother">Mother</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="col-span-full sm:col-span-3">
                <Label
                  htmlFor="identification-marks"
                  className="text-sm font-medium text-foreground dark:text-foreground"
                >
                  Identification Marks
                </Label>
                <Input
                  type="text"
                  id="identification-marks"
                  value={identificationMarks}
                  onChange={(e) => setIdentificationMarks(e.target.value)}
                  placeholder="Enter identification marks"
                  className="mt-2"
                />
              </div>

              <div className="col-span-full">
                <fieldset>
                  <legend className="text-sm font-medium text-foreground dark:text-foreground">
                    Would you require school transport?
                  </legend>
                  <RadioGroup
                    value={requiresTransport}
                    onValueChange={setRequiresTransport}
                    className="mt-4"
                  >
                    <div className="flex items-center gap-x-3">
                      <RadioGroupItem value="yes" id="transport-yes" />
                      <Label
                        htmlFor="transport-yes"
                        className="text-sm font-medium text-foreground dark:text-foreground cursor-pointer"
                      >
                        Yes
                      </Label>
                    </div>
                    <div className="flex items-center gap-x-3">
                      <RadioGroupItem value="no" id="transport-no" />
                      <Label
                        htmlFor="transport-no"
                        className="text-sm font-medium text-foreground dark:text-foreground cursor-pointer"
                      >
                        No
                      </Label>
                    </div>
                  </RadioGroup>
                </fieldset>
              </div>

              <div className="col-span-full">
                <Label
                  htmlFor="admission-reason"
                  className="text-sm font-medium text-foreground dark:text-foreground"
                >
                  Why do you want to admit your child in this school?
                </Label>
                <Textarea
                  id="admission-reason"
                  value={admissionReason}
                  onChange={(e) => setAdmissionReason(e.target.value)}
                  placeholder="Enter your reason"
                  className="mt-2"
                  rows={3}
                />
              </div>
            </div>
          </div>
        </div>

        <Separator className="my-8" />

        {/* Address Details */}
        <div className="grid grid-cols-1 gap-10 md:grid-cols-3">
          <div>
            <h2 className="font-semibold text-foreground dark:text-foreground">
              Address Details
            </h2>
            <p className="mt-1 text-sm leading-6 text-muted-foreground dark:text-muted-foreground">
              Enter residential and permanent address information.
            </p>
          </div>
          <div className="sm:max-w-3xl md:col-span-2">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-6">
              <div className="col-span-full">
                <h3 className="text-sm font-medium text-foreground dark:text-foreground">
                  Residential Address
                </h3>
              </div>

              <div className="col-span-full">
                <Label
                  htmlFor="residential-address"
                  className="text-sm font-medium text-foreground dark:text-foreground"
                >
                  Residential Address <span className="text-destructive">*</span>
                </Label>
                <Textarea
                  id="residential-address"
                  value={residentialAddress}
                  onChange={(e) => setResidentialAddress(e.target.value)}
                  placeholder="Enter residential address"
                  className="mt-2"
                  rows={3}
                />
              </div>

              <div className="col-span-full sm:col-span-3">
                <Label
                  htmlFor="residential-pincode"
                  className="text-sm font-medium text-foreground dark:text-foreground"
                >
                  Pin Code
                </Label>
                <Input
                  type="text"
                  id="residential-pincode"
                  value={residentialPinCode}
                  onChange={(e) => setResidentialPinCode(e.target.value)}
                  placeholder="Enter pin code"
                  maxLength={10}
                  className="mt-2"
                />
              </div>

              <div className="col-span-full sm:col-span-3">
                <Label
                  htmlFor="residential-phone"
                  className="text-sm font-medium text-foreground dark:text-foreground"
                >
                  Phone No.
                </Label>
                <Input
                  type="tel"
                  id="residential-phone"
                  value={residentialPhone}
                  onChange={(e) => setResidentialPhone(e.target.value)}
                  placeholder="Enter phone number"
                  className="mt-2"
                />
              </div>

              <div className="col-span-full">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-medium text-foreground dark:text-foreground">
                    Permanent Address
                  </h3>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={copyResidentialToPermanent}
                    className="gap-2"
                  >
                    <Copy className="h-4 w-4" />
                    Copy from Residential
                  </Button>
                </div>
              </div>

              <div className="col-span-full">
                <Label
                  htmlFor="permanent-address"
                  className="text-sm font-medium text-foreground dark:text-foreground"
                >
                  Permanent Address <span className="text-destructive">*</span>
                </Label>
                <Textarea
                  id="permanent-address"
                  value={permanentAddress}
                  onChange={(e) => setPermanentAddress(e.target.value)}
                  placeholder="Enter permanent address"
                  className="mt-2"
                  rows={3}
                />
              </div>

              <div className="col-span-full sm:col-span-3">
                <Label
                  htmlFor="permanent-pincode"
                  className="text-sm font-medium text-foreground dark:text-foreground"
                >
                  Pin Code
                </Label>
                <Input
                  type="text"
                  id="permanent-pincode"
                  value={permanentPinCode}
                  onChange={(e) => setPermanentPinCode(e.target.value)}
                  placeholder="Enter pin code"
                  maxLength={10}
                  className="mt-2"
                />
              </div>

              <div className="col-span-full sm:col-span-3">
                <Label
                  htmlFor="permanent-phone"
                  className="text-sm font-medium text-foreground dark:text-foreground"
                >
                  Phone No.
                </Label>
                <Input
                  type="tel"
                  id="permanent-phone"
                  value={permanentPhone}
                  onChange={(e) => setPermanentPhone(e.target.value)}
                  placeholder="Enter phone number"
                  className="mt-2"
                />
              </div>
            </div>
          </div>
        </div>

        <Separator className="my-8" />

        {/* Father Details */}
        <div className="grid grid-cols-1 gap-10 md:grid-cols-3">
          <div>
            <h2 className="font-semibold text-foreground dark:text-foreground">
              Father Details
            </h2>
            <p className="mt-1 text-sm leading-6 text-muted-foreground dark:text-muted-foreground">
              Enter father's personal and professional information.
            </p>
          </div>
          <div className="sm:max-w-3xl md:col-span-2">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-6">
              <div className="col-span-full">
                <Label className="text-sm font-medium text-foreground dark:text-foreground">
                  Father's Photo
                </Label>
                <div className="mt-2 flex items-center gap-4">
                  <Avatar className="h-24 w-24">
                    <AvatarImage src={fatherPhotoPreview || undefined} />
                    <AvatarFallback>
                      <span className="text-2xl">👨</span>
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1">
                    <Input
                      type="file"
                      accept="image/*"
                      onChange={(e) =>
                        handlePhotoUpload(
                          e.target.files?.[0] || null,
                          setFatherPhoto,
                          setFatherPhotoPreview
                        )
                      }
                      className="cursor-pointer"
                    />
                    <p className="mt-1 text-xs text-muted-foreground dark:text-muted-foreground">
                      Max size: 20KB
                    </p>
                  </div>
                </div>
              </div>

              <div className="col-span-full sm:col-span-3">
                <Label
                  htmlFor="father-title"
                  className="text-sm font-medium text-foreground dark:text-foreground"
                >
                  Title
                </Label>
                <Select value={fatherTitle} onValueChange={setFatherTitle}>
                  <SelectTrigger id="father-title" className="mt-2">
                    <SelectValue placeholder="Select title" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Mr">Mr.</SelectItem>
                    <SelectItem value="Dr">Dr.</SelectItem>
                    <SelectItem value="Prof">Prof.</SelectItem>
                    <SelectItem value="Mrs">Mrs.</SelectItem>
                    <SelectItem value="Ms">Ms.</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="col-span-full sm:col-span-3">
                <Label
                  htmlFor="father-name"
                  className="text-sm font-medium text-foreground dark:text-foreground"
                >
                  Father Name <span className="text-destructive">*</span>
                </Label>
                <Input
                  type="text"
                  id="father-name"
                  value={fatherName}
                  onChange={(e) => setFatherName(e.target.value)}
                  placeholder="Enter father's name"
                  className="mt-2"
                />
              </div>

              <div className="col-span-full sm:col-span-3">
                <Label
                  htmlFor="father-dob"
                  className="text-sm font-medium text-foreground dark:text-foreground"
                >
                  Date of Birth
                </Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      id="father-dob"
                      variant="outline"
                      className={cn(
                        "mt-2 w-full justify-start text-left font-normal",
                        !fatherDateOfBirth && "text-muted-foreground"
                      )}
                    >
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {fatherDateOfBirth ? format(fatherDateOfBirth, "PPP") : "Pick a date"}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0">
                    <Calendar
                      mode="single"
                      selected={fatherDateOfBirth}
                      onSelect={setFatherDateOfBirth}
                      initialFocus
                    />
                  </PopoverContent>
                </Popover>
              </div>

              <div className="col-span-full sm:col-span-3">
                <Label
                  htmlFor="father-aadhaar"
                  className="text-sm font-medium text-foreground dark:text-foreground"
                >
                  Aadhar No.
                </Label>
                <Input
                  type="text"
                  id="father-aadhaar"
                  value={fatherAadhaar}
                  onChange={(e) => setFatherAadhaar(e.target.value)}
                  placeholder="Enter Aadhaar number"
                  maxLength={12}
                  className="mt-2"
                />
              </div>

              <div className="col-span-full sm:col-span-3">
                <Label
                  htmlFor="father-office-no"
                  className="text-sm font-medium text-foreground dark:text-foreground"
                >
                  Father Office No. <span className="text-destructive">*</span>
                </Label>
                <Input
                  type="tel"
                  id="father-office-no"
                  value={fatherOfficeNo}
                  onChange={(e) => setFatherOfficeNo(e.target.value)}
                  placeholder="Enter office number"
                  className="mt-2"
                />
              </div>

              <div className="col-span-full sm:col-span-3">
                <Label
                  htmlFor="father-organization"
                  className="text-sm font-medium text-foreground dark:text-foreground"
                >
                  Organization
                </Label>
                <Input
                  type="text"
                  id="father-organization"
                  value={fatherOrganization}
                  onChange={(e) => setFatherOrganization(e.target.value)}
                  placeholder="Enter organization name"
                  className="mt-2"
                />
              </div>

              <div className="col-span-full">
                <Label
                  htmlFor="father-org-address"
                  className="text-sm font-medium text-foreground dark:text-foreground"
                >
                  Organization Address
                </Label>
                <Textarea
                  id="father-org-address"
                  value={fatherOrgAddress}
                  onChange={(e) => setFatherOrgAddress(e.target.value)}
                  placeholder="Enter organization address"
                  className="mt-2"
                  rows={2}
                />
              </div>

              <div className="col-span-full sm:col-span-3">
                <Label
                  htmlFor="father-email"
                  className="text-sm font-medium text-foreground dark:text-foreground"
                >
                  Email Id <span className="text-destructive">*</span>
                </Label>
                <Input
                  type="email"
                  id="father-email"
                  value={fatherEmail}
                  onChange={(e) => setFatherEmail(e.target.value)}
                  placeholder="Enter email address"
                  className="mt-2"
                />
              </div>

              <div className="col-span-full sm:col-span-3">
                <Label
                  htmlFor="father-phone"
                  className="text-sm font-medium text-foreground dark:text-foreground"
                >
                  Mobile No. <span className="text-destructive">*</span>
                </Label>
                <Input
                  type="tel"
                  id="father-phone"
                  value={fatherPhone}
                  onChange={(e) => setFatherPhone(e.target.value)}
                  placeholder="Enter mobile number"
                  className="mt-2"
                />
              </div>

              <div className="col-span-full sm:col-span-3">
                <Label
                  htmlFor="father-qualification"
                  className="text-sm font-medium text-foreground dark:text-foreground"
                >
                  Qualification
                </Label>
                <Select value={fatherQualification} onValueChange={setFatherQualification}>
                  <SelectTrigger id="father-qualification" className="mt-2">
                    <SelectValue placeholder="Select qualification" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Undergraduate">Undergraduate</SelectItem>
                    <SelectItem value="Graduate">Graduate</SelectItem>
                    <SelectItem value="Postgraduate">Postgraduate</SelectItem>
                    <SelectItem value="Diploma">Diploma</SelectItem>
                    <SelectItem value="Professional">Professional</SelectItem>
                    <SelectItem value="Doctorate">Doctorate</SelectItem>
                    <SelectItem value="Other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="col-span-full sm:col-span-3">
                <Label
                  htmlFor="father-occupation"
                  className="text-sm font-medium text-foreground dark:text-foreground"
                >
                  Occupation
                </Label>
                <Select value={fatherOccupation} onValueChange={setFatherOccupation}>
                  <SelectTrigger id="father-occupation" className="mt-2">
                    <SelectValue placeholder="Select occupation" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Business">Business</SelectItem>
                    <SelectItem value="Service">Service</SelectItem>
                    <SelectItem value="Teaching">Teaching</SelectItem>
                    <SelectItem value="Self-employed">Self-employed</SelectItem>
                    <SelectItem value="Homemaker">Homemaker</SelectItem>
                    <SelectItem value="Retired">Retired</SelectItem>
                    <SelectItem value="Other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
        </div>

        <Separator className="my-8" />

        {/* Mother Details */}
        <div className="grid grid-cols-1 gap-10 md:grid-cols-3">
          <div>
            <h2 className="font-semibold text-foreground dark:text-foreground">
              Mother Details
            </h2>
            <p className="mt-1 text-sm leading-6 text-muted-foreground dark:text-muted-foreground">
              Enter mother's personal and professional information.
            </p>
          </div>
          <div className="sm:max-w-3xl md:col-span-2">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-6">
              <div className="col-span-full">
                <Label className="text-sm font-medium text-foreground dark:text-foreground">
                  Mother's Photo
                </Label>
                <div className="mt-2 flex items-center gap-4">
                  <Avatar className="h-24 w-24">
                    <AvatarImage src={motherPhotoPreview || undefined} />
                    <AvatarFallback>
                      <span className="text-2xl">👩</span>
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1">
                    <Input
                      type="file"
                      accept="image/*"
                      onChange={(e) =>
                        handlePhotoUpload(
                          e.target.files?.[0] || null,
                          setMotherPhoto,
                          setMotherPhotoPreview
                        )
                      }
                      className="cursor-pointer"
                    />
                    <p className="mt-1 text-xs text-muted-foreground dark:text-muted-foreground">
                      Max size: 20KB
                    </p>
                  </div>
                </div>
              </div>

              <div className="col-span-full sm:col-span-3">
                <Label
                  htmlFor="mother-title"
                  className="text-sm font-medium text-foreground dark:text-foreground"
                >
                  Title
                </Label>
                <Select value={motherTitle} onValueChange={setMotherTitle}>
                  <SelectTrigger id="mother-title" className="mt-2">
                    <SelectValue placeholder="Select title" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Mrs">Mrs.</SelectItem>
                    <SelectItem value="Ms">Ms.</SelectItem>
                    <SelectItem value="Dr">Dr.</SelectItem>
                    <SelectItem value="Prof">Prof.</SelectItem>
                    <SelectItem value="Mr">Mr.</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="col-span-full sm:col-span-3">
                <Label
                  htmlFor="mother-name"
                  className="text-sm font-medium text-foreground dark:text-foreground"
                >
                  Mother Name <span className="text-destructive">*</span>
                </Label>
                <Input
                  type="text"
                  id="mother-name"
                  value={motherName}
                  onChange={(e) => setMotherName(e.target.value)}
                  placeholder="Enter mother's name"
                  className="mt-2"
                />
              </div>

              <div className="col-span-full sm:col-span-3">
                <Label
                  htmlFor="mother-dob"
                  className="text-sm font-medium text-foreground dark:text-foreground"
                >
                  Date of Birth
                </Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      id="mother-dob"
                      variant="outline"
                      className={cn(
                        "mt-2 w-full justify-start text-left font-normal",
                        !motherDateOfBirth && "text-muted-foreground"
                      )}
                    >
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {motherDateOfBirth ? format(motherDateOfBirth, "PPP") : "Pick a date"}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0">
                    <Calendar
                      mode="single"
                      selected={motherDateOfBirth}
                      onSelect={setMotherDateOfBirth}
                      initialFocus
                    />
                  </PopoverContent>
                </Popover>
              </div>

              <div className="col-span-full sm:col-span-3">
                <Label
                  htmlFor="mother-aadhaar"
                  className="text-sm font-medium text-foreground dark:text-foreground"
                >
                  Aadhar No.
                </Label>
                <Input
                  type="text"
                  id="mother-aadhaar"
                  value={motherAadhaar}
                  onChange={(e) => setMotherAadhaar(e.target.value)}
                  placeholder="Enter Aadhaar number"
                  maxLength={12}
                  className="mt-2"
                />
              </div>

              <div className="col-span-full sm:col-span-3">
                <Label
                  htmlFor="mother-office-no"
                  className="text-sm font-medium text-foreground dark:text-foreground"
                >
                  Mother Office No. <span className="text-destructive">*</span>
                </Label>
                <Input
                  type="tel"
                  id="mother-office-no"
                  value={motherOfficeNo}
                  onChange={(e) => setMotherOfficeNo(e.target.value)}
                  placeholder="Enter office number"
                  className="mt-2"
                />
              </div>

              <div className="col-span-full sm:col-span-3">
                <Label
                  htmlFor="mother-organization"
                  className="text-sm font-medium text-foreground dark:text-foreground"
                >
                  Organization
                </Label>
                <Input
                  type="text"
                  id="mother-organization"
                  value={motherOrganization}
                  onChange={(e) => setMotherOrganization(e.target.value)}
                  placeholder="Enter organization name"
                  className="mt-2"
                />
              </div>

              <div className="col-span-full">
                <Label
                  htmlFor="mother-org-address"
                  className="text-sm font-medium text-foreground dark:text-foreground"
                >
                  Organization Address
                </Label>
                <Textarea
                  id="mother-org-address"
                  value={motherOrgAddress}
                  onChange={(e) => setMotherOrgAddress(e.target.value)}
                  placeholder="Enter organization address"
                  className="mt-2"
                  rows={2}
                />
              </div>

              <div className="col-span-full sm:col-span-3">
                <Label
                  htmlFor="mother-email"
                  className="text-sm font-medium text-foreground dark:text-foreground"
                >
                  Email Id
                </Label>
                <Input
                  type="email"
                  id="mother-email"
                  value={motherEmail}
                  onChange={(e) => setMotherEmail(e.target.value)}
                  placeholder="Enter email address"
                  className="mt-2"
                />
              </div>

              <div className="col-span-full sm:col-span-3">
                <Label
                  htmlFor="mother-phone"
                  className="text-sm font-medium text-foreground dark:text-foreground"
                >
                  Mobile No.
                </Label>
                <Input
                  type="tel"
                  id="mother-phone"
                  value={motherPhone}
                  onChange={(e) => setMotherPhone(e.target.value)}
                  placeholder="Enter mobile number"
                  className="mt-2"
                />
              </div>

              <div className="col-span-full sm:col-span-3">
                <Label
                  htmlFor="mother-qualification"
                  className="text-sm font-medium text-foreground dark:text-foreground"
                >
                  Qualification
                </Label>
                <Select value={motherQualification} onValueChange={setMotherQualification}>
                  <SelectTrigger id="mother-qualification" className="mt-2">
                    <SelectValue placeholder="Select qualification" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Undergraduate">Undergraduate</SelectItem>
                    <SelectItem value="Graduate">Graduate</SelectItem>
                    <SelectItem value="Postgraduate">Postgraduate</SelectItem>
                    <SelectItem value="Diploma">Diploma</SelectItem>
                    <SelectItem value="Professional">Professional</SelectItem>
                    <SelectItem value="Doctorate">Doctorate</SelectItem>
                    <SelectItem value="Other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="col-span-full sm:col-span-3">
                <Label
                  htmlFor="mother-occupation"
                  className="text-sm font-medium text-foreground dark:text-foreground"
                >
                  Occupation
                </Label>
                <Select value={motherOccupation} onValueChange={setMotherOccupation}>
                  <SelectTrigger id="mother-occupation" className="mt-2">
                    <SelectValue placeholder="Select occupation" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Business">Business</SelectItem>
                    <SelectItem value="Service">Service</SelectItem>
                    <SelectItem value="Teaching">Teaching</SelectItem>
                    <SelectItem value="Self-employed">Self-employed</SelectItem>
                    <SelectItem value="Homemaker">Homemaker</SelectItem>
                    <SelectItem value="Retired">Retired</SelectItem>
                    <SelectItem value="Other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
        </div>

        <Separator className="my-8" />

        {/* Guardian Details */}
        <div className="grid grid-cols-1 gap-10 md:grid-cols-3">
          <div>
            <h2 className="font-semibold text-foreground dark:text-foreground">
              Guardian Details
            </h2>
            <p className="mt-1 text-sm leading-6 text-muted-foreground dark:text-muted-foreground">
              Enter local guardian information if applicable.
            </p>
          </div>
          <div className="sm:max-w-3xl md:col-span-2">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-6">
              <div className="col-span-full sm:col-span-2">
                <Label
                  htmlFor="guardian-name"
                  className="text-sm font-medium text-foreground dark:text-foreground"
                >
                  Name of the Local Guardian (If any)
                </Label>
                <Input
                  type="text"
                  id="guardian-name"
                  value={guardianName}
                  onChange={(e) => setGuardianName(e.target.value)}
                  placeholder="Enter guardian name"
                  className="mt-2"
                />
              </div>

              <div className="col-span-full sm:col-span-2">
                <Label
                  htmlFor="guardian-phone"
                  className="text-sm font-medium text-foreground dark:text-foreground"
                >
                  Mobile No.
                </Label>
                <Input
                  type="tel"
                  id="guardian-phone"
                  value={guardianPhone}
                  onChange={(e) => setGuardianPhone(e.target.value)}
                  placeholder="Enter mobile number"
                  className="mt-2"
                />
              </div>

              <div className="col-span-full sm:col-span-2">
                <Label
                  htmlFor="guardian-relation"
                  className="text-sm font-medium text-foreground dark:text-foreground"
                >
                  Relation With Child
                </Label>
                <Input
                  type="text"
                  id="guardian-relation"
                  value={guardianRelation}
                  onChange={(e) => setGuardianRelation(e.target.value)}
                  placeholder="Enter relation"
                  className="mt-2"
                />
              </div>
            </div>
          </div>
        </div>

        <Separator className="my-8" />

        {/* Previous School Details */}
        <div className="grid grid-cols-1 gap-10 md:grid-cols-3">
          <div>
            <h2 className="font-semibold text-foreground dark:text-foreground">
              Previous School Details
            </h2>
            <p className="mt-1 text-sm leading-6 text-muted-foreground dark:text-muted-foreground">
              Enter information about the student's previous school.
            </p>
          </div>
          <div className="sm:max-w-3xl md:col-span-2">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-6">
              <div className="col-span-full sm:col-span-3">
                <Label
                  htmlFor="previous-school-name"
                  className="text-sm font-medium text-foreground dark:text-foreground"
                >
                  School Name
                </Label>
                <Input
                  type="text"
                  id="previous-school-name"
                  value={previousSchoolName}
                  onChange={(e) => setPreviousSchoolName(e.target.value)}
                  placeholder="Enter school name"
                  className="mt-2"
                />
              </div>

              <div className="col-span-full sm:col-span-3">
                <Label
                  htmlFor="previous-school-standard"
                  className="text-sm font-medium text-foreground dark:text-foreground"
                >
                  Standard passed out
                </Label>
                <Input
                  type="text"
                  id="previous-school-standard"
                  value={previousSchoolStandard}
                  onChange={(e) => setPreviousSchoolStandard(e.target.value)}
                  placeholder="Enter standard"
                  className="mt-2"
                />
              </div>

              <div className="col-span-full sm:col-span-3">
                <Label
                  htmlFor="previous-school-tc"
                  className="text-sm font-medium text-foreground dark:text-foreground"
                >
                  TC No.
                </Label>
                <Input
                  type="text"
                  id="previous-school-tc"
                  value={previousSchoolTcNumber}
                  onChange={(e) => setPreviousSchoolTcNumber(e.target.value)}
                  placeholder="Enter TC number"
                  className="mt-2"
                />
              </div>

              <div className="col-span-full sm:col-span-3">
                <Label
                  htmlFor="previous-school-medium"
                  className="text-sm font-medium text-foreground dark:text-foreground"
                >
                  Medium Of Instruction
                </Label>
                <Input
                  type="text"
                  id="previous-school-medium"
                  value={previousSchoolMedium}
                  onChange={(e) => setPreviousSchoolMedium(e.target.value)}
                  placeholder="Enter medium of instruction"
                  className="mt-2"
                />
              </div>

              <div className="col-span-full sm:col-span-3">
                <Label
                  htmlFor="previous-school-reason"
                  className="text-sm font-medium text-foreground dark:text-foreground"
                >
                  Reason For Leaving
                </Label>
                <Input
                  type="text"
                  id="previous-school-reason"
                  value={previousSchoolReason}
                  onChange={(e) => setPreviousSchoolReason(e.target.value)}
                  placeholder="Enter reason for leaving"
                  className="mt-2"
                />
              </div>

              <div className="col-span-full sm:col-span-3">
                <Label
                  htmlFor="previous-school-roll"
                  className="text-sm font-medium text-foreground dark:text-foreground"
                >
                  Roll No.
                </Label>
                <Input
                  type="text"
                  id="previous-school-roll"
                  value={previousSchoolRollNumber}
                  onChange={(e) => setPreviousSchoolRollNumber(e.target.value)}
                  placeholder="Enter roll number"
                  className="mt-2"
                />
              </div>

              <div className="col-span-full">
                <Label
                  htmlFor="previous-school-address"
                  className="text-sm font-medium text-foreground dark:text-foreground"
                >
                  Address
                </Label>
                <Textarea
                  id="previous-school-address"
                  value={previousSchoolAddress}
                  onChange={(e) => setPreviousSchoolAddress(e.target.value)}
                  placeholder="Enter school address"
                  className="mt-2"
                  rows={2}
                />
              </div>

              <div className="col-span-full sm:col-span-3">
                <Label
                  htmlFor="proficiency"
                  className="text-sm font-medium text-foreground dark:text-foreground"
                >
                  Proficiency in (if Any): Sports/Music/Arts/Other
                </Label>
                <Input
                  type="text"
                  id="proficiency"
                  value={proficiency}
                  onChange={(e) => setProficiency(e.target.value)}
                  placeholder="Enter proficiency"
                  className="mt-2"
                />
              </div>

              <div className="col-span-full">
                <Label
                  htmlFor="academic-achievement"
                  className="text-sm font-medium text-foreground dark:text-foreground"
                >
                  Academic Achievement
                </Label>
                <Textarea
                  id="academic-achievement"
                  value={academicAchievement}
                  onChange={(e) => setAcademicAchievement(e.target.value)}
                  placeholder="Enter academic achievements"
                  className="mt-2"
                  rows={3}
                />
              </div>
            </div>
          </div>
        </div>

        <Separator className="my-8" />

        {/* Sibling Information */}
        <div className="grid grid-cols-1 gap-10 md:grid-cols-3">
          <div>
            <h2 className="font-semibold text-foreground dark:text-foreground">
              Sibling Information
            </h2>
            <p className="mt-1 text-sm leading-6 text-muted-foreground dark:text-muted-foreground">
              Provide information about siblings if applicable.
            </p>
          </div>
          <div className="sm:max-w-3xl md:col-span-2">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-6">
              <div className="col-span-full sm:col-span-3">
                <fieldset>
                  <legend className="text-sm font-medium text-foreground dark:text-foreground">
                    Any Sibling in this School? (Real brother/sister)
                  </legend>
                  <RadioGroup
                    value={siblingInSchool}
                    onValueChange={setSiblingInSchool}
                    className="mt-4"
                  >
                    <div className="flex items-center gap-x-3">
                      <RadioGroupItem value="yes" id="sibling-school-yes" />
                      <Label
                        htmlFor="sibling-school-yes"
                        className="text-sm font-medium text-foreground dark:text-foreground cursor-pointer"
                      >
                        Yes
                      </Label>
                    </div>
                    <div className="flex items-center gap-x-3">
                      <RadioGroupItem value="no" id="sibling-school-no" />
                      <Label
                        htmlFor="sibling-school-no"
                        className="text-sm font-medium text-foreground dark:text-foreground cursor-pointer"
                      >
                        No
                      </Label>
                    </div>
                  </RadioGroup>
                </fieldset>
              </div>

              <div className="col-span-full sm:col-span-3">
                <fieldset>
                  <legend className="text-sm font-medium text-foreground dark:text-foreground">
                    Any Sibling in Other School? (Real brother/sister)
                  </legend>
                  <RadioGroup
                    value={siblingInOtherSchool}
                    onValueChange={setSiblingInOtherSchool}
                    className="mt-4"
                  >
                    <div className="flex items-center gap-x-3">
                      <RadioGroupItem value="yes" id="sibling-other-yes" />
                      <Label
                        htmlFor="sibling-other-yes"
                        className="text-sm font-medium text-foreground dark:text-foreground cursor-pointer"
                      >
                        Yes
                      </Label>
                    </div>
                    <div className="flex items-center gap-x-3">
                      <RadioGroupItem value="no" id="sibling-other-no" />
                      <Label
                        htmlFor="sibling-other-no"
                        className="text-sm font-medium text-foreground dark:text-foreground cursor-pointer"
                      >
                        No
                      </Label>
                    </div>
                  </RadioGroup>
                </fieldset>
              </div>
            </div>
          </div>
        </div>

        <Separator className="my-8" />

        {/* Documents Upload */}
        <div className="grid grid-cols-1 gap-10 md:grid-cols-3">
          <div>
            <h2 className="font-semibold text-foreground dark:text-foreground">
              Documents Upload
            </h2>
            <p className="mt-1 text-sm leading-6 text-muted-foreground dark:text-muted-foreground">
              Upload required documents in PDF/JPEG format. Document size should be less than 200
              KB.
            </p>
          </div>
          <div className="sm:max-w-3xl md:col-span-2">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-6">
              {[
                { key: "birthCertificate", label: "Birth Certificate", required: true },
                { key: "childAadhaar", label: "Aadhar Card of the Child", required: true },
                { key: "fatherAadhaar", label: "Aadhar Card of the Father", required: true },
                { key: "motherAadhaar", label: "Aadhar Card of the Mother", required: true },
                { key: "addressProof", label: "Address Proof", required: false },
                {
                  key: "immunizationReport",
                  label: "Immunization Report (Applicable only for Nursery - PPII)",
                  required: false,
                },
                { key: "transferCertificate", label: "Transfer Certificate", required: false },
                {
                  key: "previousReportCard",
                  label: "Previous class report card",
                  required: false,
                },
              ].map((doc) => (
                <div key={doc.key} className="col-span-full">
                  <Label
                    htmlFor={doc.key}
                    className="text-sm font-medium text-foreground dark:text-foreground"
                  >
                    {doc.label}
                    {doc.required && <span className="text-destructive">*</span>}
                  </Label>
                  <Input
                    type="file"
                    id={doc.key}
                    accept=".pdf,.jpg,.jpeg"
                    onChange={(e) =>
                      handleDocumentUpload(doc.key, e.target.files?.[0] || null)
                    }
                    className="mt-2 cursor-pointer"
                  />
                  {documents[doc.key] && (
                    <p className="mt-1 text-xs text-muted-foreground dark:text-muted-foreground">
                      {documents[doc.key]?.name}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>

        <Separator className="my-8" />

        {/* Declaration */}
        <div className="grid grid-cols-1 gap-10 md:grid-cols-3">
          <div>
            <h2 className="font-semibold text-foreground dark:text-foreground">Declaration</h2>
            <p className="mt-1 text-sm leading-6 text-muted-foreground dark:text-muted-foreground">
              Please read and accept the terms and conditions.
            </p>
          </div>
          <div className="sm:max-w-3xl md:col-span-2">
            <div className="space-y-4">
              <div className="space-y-2 text-sm text-muted-foreground dark:text-muted-foreground">
                <p>
                  1. I hereby declare that the information provided by me in this form is true and
                  correct to the best of my knowledge.
                </p>
                <p>
                  2. I understand that if any information provided is found to be false, my
                  application will be rejected and I will be liable for legal action.
                </p>
                <p>
                  3. I understand that submission of this form does not guarantee admission and
                  admission is subject to availability of seats and fulfillment of admission
                  criteria.
                </p>
                <p>
                  4. I agree to abide by the rules and regulations of the school and accept the
                  admission process as per the school's policy.
                </p>
              </div>

              <div className="flex items-center space-x-2">
                <Checkbox
                  id="agreement"
                  checked={agreed}
                  onCheckedChange={(checked) => setAgreed(checked === true)}
                />
                <Label
                  htmlFor="agreement"
                  className="text-sm font-medium text-foreground dark:text-foreground cursor-pointer"
                >
                  I Agree
                </Label>
              </div>

              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2 rounded-md border bg-muted p-3">
                  <div className="flex h-12 w-32 items-center justify-center rounded bg-primary/10 text-lg font-bold text-primary">
                    {captcha || "CAPTCHA"}
                  </div>
                </div>
                <div className="flex-1">
                  <Label
                    htmlFor="captcha"
                    className="text-sm font-medium text-foreground dark:text-foreground"
                  >
                    Enter Captcha Code
                  </Label>
                  <Input
                    type="text"
                    id="captcha"
                    value={captcha}
                    onChange={(e) => setCaptcha(e.target.value)}
                    placeholder="Enter captcha code"
                    className="mt-2"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="mt-8 flex items-center justify-end space-x-4">
          <Button type="button" variant="outline" className="whitespace-nowrap">
            Close
          </Button>
          <Button type="button" variant="outline" className="whitespace-nowrap">
            Print Form
          </Button>
          <Button type="button" variant="outline" className="whitespace-nowrap">
            Ack Receipt
          </Button>
          <Button type="submit" className="whitespace-nowrap">
            Submit
          </Button>
        </div>
        </form>
      </div>
    </div>
  );
}
