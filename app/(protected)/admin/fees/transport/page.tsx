"use client";

import React, { useState, useMemo, useEffect } from "react";
import { 
  Plus, Bus, MapPin, Users, Phone, Search, Settings, 
  LayoutDashboard, MoreVertical, Fuel, Calendar, X, Loader2, CheckCircle2, Edit, Trash2, Clock, UserPlus, ArrowLeft, CreditCard, School, ArrowRight, ArrowLeftRight, ArrowUp, ArrowDown
} from "lucide-react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetFooter } from "@/components/ui/sheet";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { getTransportRoutes } from "@/features/admin/transport/queries/get-transport-routes";
import { getAllActiveStudents } from "@/features/admin/students/queries/get-all-active-students";
import { getDrivers, getAttendants } from "@/features/admin/transport/queries/get-staff";
import { createTransportRoute } from "@/features/admin/transport/mutations/create-transport-route";
import { updateTransportRoute } from "@/features/admin/transport/mutations/update-transport-route";
import { assignStudentToRoute } from "@/features/admin/transport/mutations/assign-student-to-route";
import { removeStudentFromRoute } from "@/features/admin/transport/mutations/remove-student-from-route";
import { deleteTransportRoute, toggleTransportRouteStatus } from "@/features/admin/transport/mutations/delete-transport-route";
import { LocationPicker } from "@/components/transport/location-picker";

const formatINR = (value: number) => 
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(value);

interface Stop {
  name: string;
  fee: number;
}

interface StopLocation {
  latitude: number;
  longitude: number;
  address: string;
  name?: string; 
  placeId?: string;
}

interface StopFormData {
  id?: string; // Existing stop ID (for updates)
  stopNumber: number;
  stopName: string;
  time: string; // HH:MM format - for single direction routes
  morningTime: string; // HH:MM format - for BOTH direction routes (to school)
  afternoonTime: string; // HH:MM format - for BOTH direction routes (from school)
  fee: number;
  location?: StopLocation;
  isSchoolStop: boolean;
}

type RouteDirection = "TO_SCHOOL" | "FROM_SCHOOL" | "BOTH";

interface Student {
  id: string;
  name: string;
  grade: string;
  rollNumber?: string;
  email: string;
  phone: string;
  avatar: string;
  stopName?: string; // Assigned stop name
}

interface StopDetail {
  id: string;
  name: string;
  stopNumber: number;
  time?: string; // Time at this stop (for single direction routes)
  morningTime?: string; // Morning time (for BOTH direction routes)
  afternoonTime?: string; // Afternoon time (for BOTH direction routes)
  fee: number;
  latitude?: number;
  longitude?: number;
  address?: string;
  placeName?: string; // Place name (e.g., "BMR towers")
  placeId?: string;
  isSchoolStop?: boolean;
}

interface SchoolStopInfo {
  id: string;
  name: string;
  latitude?: number;
  longitude?: number;
  address?: string;
}

interface Route {
  id: string;
  name: string;
  routeNumber?: string;
  driver: string;
  driverPhone?: string;
  driverId?: string;
  attendant?: string;
  attendantPhone?: string;
  attendantId?: string;
  phone: string; // For backward compatibility
  plate: string;
  vehicleType?: string;
  vehicleModel?: string;
  fee: number; // Base fee or total if using stop-based pricing
  baseFee?: number; // Base fee from database
  capacity: number;
  availableSeats?: number;
  occupiedSeats?: number;
  enrolled: number;
  status: "Active" | "Inactive";
  routeDirection?: RouteDirection; // TO_SCHOOL, FROM_SCHOOL, or BOTH
  schoolStop?: SchoolStopInfo; // The school pickup/dropoff point
  stops?: string[];
  stopDetails?: StopDetail[]; // Detailed stop information with times
  stopFees?: Stop[]; // Fee per stop (for backward compatibility)
  chargeByStop?: boolean; // Whether to charge by stop or use flat fee
  isStopBased?: boolean; // Whether pricing is stop-based (from database)
  students?: Student[]; // Enrolled students
}


export default function TransportPage() {
  const router = useRouter();
  const [routes, setRoutes] = useState<Route[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [allStudents, setAllStudents] = useState<Student[]>([]);
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const [isDetailsSheetOpen, setIsDetailsSheetOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [editingRoute, setEditingRoute] = useState<Route | null>(null);
  const [selectedRoute, setSelectedRoute] = useState<Route | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");
  const [isStudentsSheetOpen, setIsStudentsSheetOpen] = useState(false);
  const [isAddStudentsSheetOpen, setIsAddStudentsSheetOpen] = useState(false);
  const [studentSearchQuery, setStudentSearchQuery] = useState("");
  const [selectedStopForStudent, setSelectedStopForStudent] = useState<string>("");

  // Fetch transport routes, students, drivers, and attendants from database
  useEffect(() => {
    const fetchData = async () => {
      try {
        setIsLoading(true);
        const [routesData, studentsData, driversData, attendantsData] = await Promise.all([
          getTransportRoutes(),
          getAllActiveStudents(),
          getDrivers(),
          getAttendants(),
        ]);
        setRoutes(routesData as Route[]);
        // Map students to the Student interface format
        setAllStudents(
          studentsData.map((s) => ({
            id: s.id,
            name: s.name,
            grade: s.grade,
            email: s.email || "",
            phone: s.phone || "",
            avatar: `https://i.pravatar.cc/150?u=${s.id}`,
          }))
        );
        setDrivers(driversData);
        setAttendants(attendantsData);
      } catch (error) {
        console.error("Error fetching data:", error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, []);

  // Staff data
  const [drivers, setDrivers] = useState<Array<{ id: string; name: string; phone: string; email: string }>>([]);
  const [attendants, setAttendants] = useState<Array<{ id: string; name: string; phone: string; email: string }>>([]);
  const [driverSearchQuery, setDriverSearchQuery] = useState("");
  const [attendantSearchQuery, setAttendantSearchQuery] = useState("");

  // Form state
  const [formName, setFormName] = useState("");
  const [formRouteNumber, setFormRouteNumber] = useState("");
  const [formDriverId, setFormDriverId] = useState("");
  const [formAttendantId, setFormAttendantId] = useState("");
  const [formVehicleNumber, setFormVehicleNumber] = useState("");
  const [formVehicleType, setFormVehicleType] = useState("");
  const [formVehicleModel, setFormVehicleModel] = useState("");
  const [formCapacity, setFormCapacity] = useState("");
  const [formStatus, setFormStatus] = useState<"Active" | "Inactive">("Active");
  const [chargeByStop, setChargeByStop] = useState(false);
  const [formBaseFee, setFormBaseFee] = useState("");
  const [formStops, setFormStops] = useState<StopFormData[]>([]);
  const [formRouteDirection, setFormRouteDirection] = useState<RouteDirection>("BOTH");

  // Filter routes based on search
  const filteredRoutes = useMemo(() => {
    if (!searchQuery) return routes;
    const query = searchQuery.toLowerCase();
    return routes.filter(r => 
      r.name.toLowerCase().includes(query) ||
      r.driver.toLowerCase().includes(query) ||
      r.plate.toLowerCase().includes(query) ||
      (r.phone && r.phone.includes(query)) ||
      (r.driverPhone && r.driverPhone.includes(query)) ||
      (r.routeNumber && r.routeNumber.toLowerCase().includes(query))
    );
  }, [routes, searchQuery]);

  // Filter drivers and attendants based on search
  const filteredDrivers = useMemo(() => {
    if (!driverSearchQuery) return drivers;
    const query = driverSearchQuery.toLowerCase();
    return drivers.filter(d => 
      d.name.toLowerCase().includes(query) ||
      d.phone.includes(query) ||
      d.email.toLowerCase().includes(query)
    );
  }, [drivers, driverSearchQuery]);

  const filteredAttendants = useMemo(() => {
    if (!attendantSearchQuery) return attendants;
    const query = attendantSearchQuery.toLowerCase();
    return attendants.filter(a => 
      a.name.toLowerCase().includes(query) ||
      a.phone.includes(query) ||
      a.email.toLowerCase().includes(query)
    );
  }, [attendants, attendantSearchQuery]);

  // Open sheet for create/edit
  const handleOpenSheet = (route?: Route) => {
    if (route) {
      setEditingRoute(route);
      setFormName(route.name);
      setFormRouteNumber(route.routeNumber || "");
      setFormDriverId(route.driverId || "");
      setFormAttendantId(route.attendantId || "");
      setFormVehicleNumber(route.plate);
      setFormVehicleType(route.vehicleType || "");
      setFormVehicleModel(route.vehicleModel || "");
      setFormCapacity(route.capacity.toString());
      setFormStatus(route.status);
      setChargeByStop(route.isStopBased || false);
      setFormBaseFee(route.baseFee?.toString() || "");
      setFormRouteDirection(route.routeDirection || "BOTH");
      
      // Load stops from route when editing
      if (route.stopDetails && route.stopDetails.length > 0) {
        setFormStops(route.stopDetails.map(stop => ({
          id: stop.id,
          stopNumber: stop.stopNumber,
          stopName: stop.name,
          time: stop.time || "",
          morningTime: stop.morningTime || "",
          afternoonTime: stop.afternoonTime || "",
          fee: stop.fee,
          location: stop.latitude && stop.longitude ? {
            latitude: stop.latitude,
            longitude: stop.longitude,
            address: stop.address || "",
            name: stop.placeName,
            placeId: stop.placeId,
          } : undefined,
          isSchoolStop: stop.isSchoolStop || false,
        })));
      } else {
        setFormStops([]);
      }
    } else {
      setEditingRoute(null);
      setFormName("");
      setFormRouteNumber("");
      setFormDriverId("");
      setFormAttendantId("");
      setFormVehicleNumber("");
      setFormVehicleType("");
      setFormVehicleModel("");
      setFormCapacity("");
      setFormStatus("Active");
      setChargeByStop(false);
      setFormBaseFee("");
      setFormStops([]);
      setFormRouteDirection("BOTH");
    }
    setDriverSearchQuery("");
    setAttendantSearchQuery("");
    setSuccessMessage("");
    setIsSheetOpen(true);
  };

  // Add new stop
  const handleAddStop = () => {
    const nextStopNumber = formStops.length > 0 
      ? Math.max(...formStops.map(s => s.stopNumber)) + 1 
      : 1;
    setFormStops([...formStops, {
      stopNumber: nextStopNumber,
      stopName: "",
      time: "",
      morningTime: "",
      afternoonTime: "",
      fee: 0,
      location: undefined,
      isSchoolStop: false,
    }]);
  };

  // Update stop
  const handleUpdateStop = (index: number, field: keyof StopFormData, value: string | number | boolean | StopLocation | undefined) => {
    setFormStops(stops => stops.map((stop, i) => {
      if (i !== index) {
        // If we're setting a school stop, unset it from other stops
        if (field === "isSchoolStop" && value === true) {
          return { ...stop, isSchoolStop: false };
        }
        return stop;
      }
      // If marking as school stop and chargeByStop is enabled, set fee to 0
      if (field === "isSchoolStop" && value === true && chargeByStop) {
        return { ...stop, [field]: value, fee: 0 };
      }
      return { ...stop, [field]: value };
    }));
  };

  // Remove stop
  const handleRemoveStop = (index: number) => {
    setFormStops(stops => stops.filter((_, i) => i !== index));
  };

  // Move stop up (earlier in route)
  const handleMoveStopUp = (index: number) => {
    if (index === 0) return;
    setFormStops(stops => {
      const newStops = [...stops];
      [newStops[index - 1], newStops[index]] = [newStops[index], newStops[index - 1]];
      // Update stop numbers to reflect new order
      return newStops.map((stop, i) => ({ ...stop, stopNumber: i + 1 }));
    });
  };

  // Move stop down (later in route)
  const handleMoveStopDown = (index: number) => {
    setFormStops(stops => {
      if (index === stops.length - 1) return stops;
      const newStops = [...stops];
      [newStops[index], newStops[index + 1]] = [newStops[index + 1], newStops[index]];
      // Update stop numbers to reflect new order
      return newStops.map((stop, i) => ({ ...stop, stopNumber: i + 1 }));
    });
  };

  // Save route
  const handleSaveRoute = async () => {
    // Validation
    if (!formName.trim() || !formRouteNumber.trim()) {
      alert("Route name and route number are required");
      return;
    }
    if (!formDriverId || !formAttendantId) {
      alert("Please select both driver and attendant");
      return;
    }
    if (!formVehicleNumber.trim() || !formVehicleType.trim() || !formVehicleModel.trim()) {
      alert("All vehicle details are required");
      return;
    }
    if (!formCapacity || parseInt(formCapacity) <= 0) {
      alert("Valid vehicle capacity is required");
      return;
    }
    if (formStops.length === 0) {
      alert("At least one stop is required");
      return;
    }
    if (!chargeByStop && (!formBaseFee || parseFloat(formBaseFee) <= 0)) {
      alert("Base fee is required when not using stop-based pricing");
      return;
    }
    // Validate stops
    for (const stop of formStops) {
      if (!stop.stopName.trim()) {
        alert(`Stop #${stop.stopNumber} must have a name`);
        return;
      }
      // School stops don't need fees when using stop-based pricing
      if (chargeByStop && !stop.isSchoolStop && stop.fee <= 0) {
        alert(`Stop #${stop.stopNumber} must have a fee when using stop-based pricing`);
        return;
      }
    }
    
    // Validate at least one school stop exists
    const schoolStops = formStops.filter(s => s.isSchoolStop);
    if (schoolStops.length === 0) {
      alert("Please mark one stop as the School Stop. This is required for route direction to work correctly.");
      return;
    }
    if (schoolStops.length > 1) {
      alert("Only one stop can be marked as the School Stop");
      return;
    }

    setIsProcessing(true);
    try {
      if (editingRoute) {
        // Update existing route
        await updateTransportRoute({
          id: editingRoute.id,
          name: formName.trim(),
          routeNumber: formRouteNumber.trim(),
          driverId: formDriverId,
          attendantId: formAttendantId,
          vehicleNumber: formVehicleNumber.trim(),
          vehicleType: formVehicleType.trim(),
          vehicleModel: formVehicleModel.trim(),
          vehicleCapacity: parseInt(formCapacity),
          status: formStatus === "Active" ? "ACTIVE" : "INACTIVE",
          isStopBased: chargeByStop,
          baseFee: chargeByStop ? 0 : parseInt(formBaseFee),
          routeDirection: formRouteDirection,
          stops: formStops.map(stop => ({
            id: (stop as any).id, // Include stop ID if it exists (for updating)
            stopNumber: stop.stopNumber,
            stopName: stop.stopName.trim(),
            pickupTime: formRouteDirection === "BOTH" ? (stop.morningTime || undefined) : (stop.time || undefined),
            dropoffTime: formRouteDirection === "BOTH" ? (stop.afternoonTime || undefined) : undefined,
            fee: stop.fee,
            latitude: stop.location?.latitude,
            longitude: stop.location?.longitude,
            address: stop.location?.address,
            placeName: stop.location?.name,
            placeId: stop.location?.placeId,
            isSchoolStop: stop.isSchoolStop,
          })),
        });

        // Refresh routes
        const routesData = await getTransportRoutes();
        setRoutes(routesData as Route[]);

        setSuccessMessage("Route updated successfully!");
        
        setTimeout(() => {
          setIsSheetOpen(false);
          setEditingRoute(null);
          setFormName("");
          setFormRouteNumber("");
          setFormDriverId("");
          setFormAttendantId("");
          setFormVehicleNumber("");
          setFormVehicleType("");
          setFormVehicleModel("");
          setFormCapacity("");
          setFormStatus("Active");
          setChargeByStop(false);
          setFormBaseFee("");
          setFormStops([]);
          setFormRouteDirection("BOTH");
          setSuccessMessage("");
        }, 1500);
      } else {
        // Create new route
        const result = await createTransportRoute({
          name: formName.trim(),
          routeNumber: formRouteNumber.trim(),
          driverId: formDriverId,
          attendantId: formAttendantId,
          vehicleNumber: formVehicleNumber.trim(),
          vehicleType: formVehicleType.trim(),
          vehicleModel: formVehicleModel.trim(),
          vehicleCapacity: parseInt(formCapacity),
          status: formStatus === "Active" ? "ACTIVE" : "INACTIVE",
          isStopBased: chargeByStop,
          baseFee: chargeByStop ? 0 : parseInt(formBaseFee),
          routeDirection: formRouteDirection,
          stops: formStops.map(stop => ({
            stopNumber: stop.stopNumber,
            stopName: stop.stopName.trim(),
            // For BOTH routes: pickupTime = morning, dropoffTime = afternoon
            // For single direction: pickupTime = time
            pickupTime: formRouteDirection === "BOTH" ? (stop.morningTime || undefined) : (stop.time || undefined),
            dropoffTime: formRouteDirection === "BOTH" ? (stop.afternoonTime || undefined) : undefined,
            fee: stop.fee,
            latitude: stop.location?.latitude,
            longitude: stop.location?.longitude,
            address: stop.location?.address,
            placeName: stop.location?.name,
            placeId: stop.location?.placeId,
            isSchoolStop: stop.isSchoolStop,
          })),
        });

        // Refresh routes
        const routesData = await getTransportRoutes();
        setRoutes(routesData as Route[]);

        setSuccessMessage("Route created successfully!");
        
        setTimeout(() => {
          setIsSheetOpen(false);
          setEditingRoute(null);
          setFormName("");
          setFormRouteNumber("");
          setFormDriverId("");
          setFormAttendantId("");
          setFormVehicleNumber("");
          setFormVehicleType("");
          setFormVehicleModel("");
          setFormCapacity("");
          setFormStatus("Active");
          setChargeByStop(false);
          setFormBaseFee("");
          setFormStops([]);
          setFormRouteDirection("BOTH");
          setSuccessMessage("");
        }, 1500);
      }
    } catch (error: any) {
      console.error("Error saving route:", error);
      alert(error.message || "Failed to save route");
    } finally {
      setIsProcessing(false);
    }
  };

  // Delete route
  const handleDelete = async (id: string) => {
    // Find the route to check if it has students
    const route = routes.find(r => r.id === id);
    const studentCount = route?.students?.length || 0;
    
    let confirmMessage = "Are you sure you want to delete this route?";
    let forceDelete = false;
    
    if (studentCount > 0) {
      const confirmed = confirm(
        `This route has ${studentCount} student(s) assigned. Do you want to remove all students and delete the route?`
      );
      if (!confirmed) return;
      forceDelete = true;
    } else {
      if (!confirm(confirmMessage)) return;
    }
    
    setIsProcessing(true);
    try {
      await deleteTransportRoute({ routeId: id, force: forceDelete });
      
      // Refresh routes
      const routesData = await getTransportRoutes();
      setRoutes(routesData as Route[]);
      
      alert("Route deleted successfully!");
    } catch (error: any) {
      console.error("Error deleting route:", error);
      alert(error.message || "Failed to delete route");
    } finally {
      setIsProcessing(false);
    }
  };

  // Toggle route status
  const handleToggleStatus = async (id: string) => {
    setIsProcessing(true);
    try {
      const result = await toggleTransportRouteStatus(id);
      
      // Update local state
      setRoutes(routes =>
        routes.map(r =>
          r.id === id
            ? { ...r, status: result.status as "Active" | "Inactive" }
            : r
        )
      );
    } catch (error: any) {
      console.error("Error toggling route status:", error);
      alert(error.message || "Failed to update route status");
    } finally {
      setIsProcessing(false);
    }
  };

  // View route details
  const handleViewDetails = (route: Route) => {
    setSelectedRoute(route);
    setIsDetailsSheetOpen(true);
  };

  // View students for a route
  const handleViewStudents = (route: Route) => {
    setSelectedRoute(route);
    setIsStudentsSheetOpen(true);
  };

  // Open add students sheet
  const handleAddStudents = (route: Route) => {
    setSelectedRoute(route);
    setStudentSearchQuery("");
    setSelectedStopForStudent(route.stopDetails?.[0]?.name || "");
    setIsAddStudentsSheetOpen(true);
  };

  // Get available students (not already enrolled in any route)
  const getAvailableStudents = useMemo(() => {
    const enrolledStudentIds = new Set(
      routes.flatMap(r => r.students?.map(s => s.id) || [])
    );
    return allStudents.filter(s => !enrolledStudentIds.has(s.id));
  }, [routes, allStudents]);

  // Get search results for students
  const studentSearchResults = useMemo(() => {
    if (!studentSearchQuery) return getAvailableStudents;
    const query = studentSearchQuery.toLowerCase();
    return getAvailableStudents.filter(s => 
      s.name.toLowerCase().includes(query) ||
      s.id.toLowerCase().includes(query) ||
      s.grade.toLowerCase().includes(query)
    );
  }, [studentSearchQuery, getAvailableStudents]);

  // Add student to route
  const handleAddStudentToRoute = async (student: Student, stopName?: string) => {
    if (!selectedRoute) return;
    
    // Check if route is full
    if (selectedRoute.enrolled >= selectedRoute.capacity) {
      alert("Route is at full capacity!");
      return;
    }

    // Check if student is already enrolled
    if (selectedRoute.students?.find(s => s.id === student.id)) {
      alert("Student is already enrolled in this route!");
      return;
    }

    // Find the stop ID from stop name
    const stopDetail = selectedRoute.stopDetails?.find(s => s.name === stopName);
    if (!stopDetail && stopName) {
      alert("Selected stop not found!");
      return;
    }

    // If no stop selected, use the first stop
    const targetStop = stopDetail || selectedRoute.stopDetails?.[0];
    if (!targetStop) {
      alert("No stops available in this route!");
      return;
    }

    try {
      setIsProcessing(true);
      
      // Call server action to assign student and create fee
      const result = await assignStudentToRoute({
        studentId: student.id,
        routeId: selectedRoute.id,
        stopId: targetStop.id,
      });

      // Refresh routes to get updated data
      const routesData = await getTransportRoutes();
      setRoutes(routesData as Route[]);

      // Update selected route if it's still the same route
      const updatedRoute = routesData.find(r => r.id === selectedRoute.id);
      if (updatedRoute) {
        setSelectedRoute(updatedRoute as Route);
      }

      // Refresh students list
      const studentsData = await getAllActiveStudents();
      setAllStudents(
        studentsData.map((s) => ({
          id: s.id,
          name: s.name,
          grade: s.grade,
          email: s.email || "",
          phone: s.phone || "",
          avatar: `https://i.pravatar.cc/150?u=${s.id}`,
        }))
      );

      alert(`Student added successfully! Transport fee of ₹${result.amount.toLocaleString('en-IN')} has been created.`);
      setStudentSearchQuery("");
    } catch (error: any) {
      console.error("Error adding student to route:", error);
      alert(error.message || "Failed to add student to route");
    } finally {
      setIsProcessing(false);
    }
  };

  // Remove student from route
  const handleRemoveStudentFromRoute = async (studentId: string) => {
    if (!selectedRoute) return;
    
    const confirmMessage = "Are you sure you want to remove this student from the route? This will also cancel their pending transport fee.";
    if (!confirm(confirmMessage)) return;
    
    setIsProcessing(true);
    try {
      const result = await removeStudentFromRoute({
        studentId,
        routeId: selectedRoute.id,
        cancelFee: true,
      });
      
      // Refresh routes to get updated data
      const routesData = await getTransportRoutes();
      setRoutes(routesData as Route[]);
      
      // Update selected route from refreshed data
      const updatedRoute = routesData.find(r => r.id === selectedRoute.id);
      if (updatedRoute) {
        setSelectedRoute(updatedRoute as Route);
      }
      
      // Refresh students list to make removed student available again
      const studentsData = await getAllActiveStudents();
      setAllStudents(
        studentsData.map((s) => ({
          id: s.id,
          name: s.name,
          grade: s.grade,
          email: s.email || "",
          phone: s.phone || "",
          avatar: `https://i.pravatar.cc/150?u=${s.id}`,
        }))
      );
      
      // Show success message
      const feeMessage = result.cancelledFee 
        ? ` Transport fee of ₹${result.cancelledFee.refundAmount.toLocaleString('en-IN')} has been cancelled.`
        : '';
      alert(`${result.studentName} has been removed from ${result.routeName}.${feeMessage}`);
    } catch (error: any) {
      console.error("Error removing student from route:", error);
      alert(error.message || "Failed to remove student from route");
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="min-h-screen bg-zinc-50/50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 font-sans transition-colors duration-300">
      {/* Navigation Header */}
      <div className="sticky top-0 z-30 bg-background backdrop-blur-md border-b border-zinc-200 dark:border-zinc-800 px-6 py-4">
        <div className="max-w-[1600px] mx-auto flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-2">
             <h1 className="text-xl font-bold tracking-tight">Transport Management</h1>
          </div>
          <Button onClick={() => handleOpenSheet()}>
            <Plus className="w-4 h-4 mr-2" /> Add Route
          </Button>
        </div>
      </div>

      <div className="max-w-[1600px] mx-auto p-6">
        {/* Filter */}
        <div className="flex gap-4 mb-6">
           <div className="relative w-full max-w-md">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-zinc-400" />
              <Input 
                placeholder="Search routes or drivers..." 
                className="pl-9" 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
           </div>
        </div>

        {/* Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {isLoading ? (
            <div className="col-span-full text-center py-12 text-muted-foreground">
              <div className="flex items-center justify-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin" />
                Loading routes...
              </div>
            </div>
          ) : filteredRoutes.length === 0 ? (
            <div className="col-span-full text-center py-12 text-muted-foreground">
              No routes found
            </div>
          ) : (
            filteredRoutes.map(route => {
            const occupancy = Math.round((route.enrolled / route.capacity) * 100);
            const isFull = occupancy >= 90;
            const isInactive = route.status === "Inactive";

            return (
              <div key={route.id} className={`group border rounded-sm bg-background overflow-hidden transition-all ${isInactive ? 'opacity-70' : ''}`}>
                <div className="p-5">
                   <div className="flex justify-between items-start mb-4">
                      <div className="flex items-center gap-3">
                         <div className="h-12 w-12 bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400 rounded-sm flex items-center justify-center">
                           <Bus className="w-6 h-6" />
                         </div>
                         <div>
                           <h3 className="font-semibold text-base">{route.name}</h3>
                           <p className="text-xs text-muted-foreground font-mono bg-muted/30 px-1.5 py-0.5 rounded inline-block mt-1">{route.plate}</p>
                         </div>
                      </div>
                      <Badge variant="outline" className={route.status === 'Active' ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/20 dark:text-emerald-400' : 'bg-muted text-muted-foreground'}>
                        {route.status}
                      </Badge>
                   </div>
                   
                   <div className="space-y-3 mt-6">
                      <div className="flex justify-between text-sm border-b border-dashed pb-2">
                         <span className="text-muted-foreground flex items-center gap-2"><Users className="w-3.5 h-3.5" /> Driver</span>
                         <span className="font-medium">{route.driver}</span>
                      </div>
                      <div className="flex justify-between text-sm border-b border-dashed pb-2">
                         <span className="text-muted-foreground flex items-center gap-2"><Phone className="w-3.5 h-3.5" /> Contact</span>
                         <span className="font-medium">{route.phone}</span>
                      </div>
                      <div className="flex justify-between text-sm pb-1">
                         <span className="text-muted-foreground flex items-center gap-2">
                           <Fuel className="w-3.5 h-3.5" /> 
                           {route.chargeByStop ? "Fee (by stop)" : "Annual Fee"}
                         </span>
                         <span className="font-semibold text-rose-600 dark:text-rose-400 font-mono">{formatINR(route.fee)}</span>
                      </div>
                      {route.chargeByStop && route.stopFees && route.stopFees.length > 0 && (
                        <div className="text-xs text-muted-foreground mt-1">
                          {route.stopFees.length} stop{route.stopFees.length > 1 ? 's' : ''} configured
                        </div>
                      )}
                   </div>

                   <div className="mt-5 bg-muted/30 p-3 rounded-sm">
                      <div className="flex justify-between text-xs mb-2">
                        <span className="text-muted-foreground font-medium">Capacity</span>
                        <span className={isFull ? "text-destructive font-bold" : "text-emerald-600 dark:text-emerald-400 font-bold"}>{occupancy}% Full</span>
                      </div>
                      <div className="h-2.5 w-full bg-muted rounded-full overflow-hidden">
                        <div className={`h-full rounded-full ${isFull ? 'bg-destructive' : 'bg-emerald-500'}`} style={{width: `${occupancy}%`}} />
                      </div>
                      <p className="text-xs text-muted-foreground mt-2 text-center">
                        {route.enrolled} students enrolled out of {route.capacity}
                      </p>
                   </div>
                </div>
                <div className="px-5 py-3 border-t flex justify-between items-center bg-muted/30">
                  <div className="flex gap-2">
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      className="h-8 text-xs text-muted-foreground hover:text-foreground"
                      onClick={() => handleViewDetails(route)}
                    >
                       <MapPin className="w-3 h-3 mr-1.5" /> Stops
                    </Button>
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      className="h-8 text-xs text-muted-foreground hover:text-foreground"
                      onClick={() => handleViewStudents(route)}
                    >
                       <Users className="w-3 h-3 mr-1.5" /> Students ({route.enrolled})
                    </Button>
                  </div>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-foreground">
                        <MoreVertical className="w-4 h-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => handleAddStudents(route)}>
                        <UserPlus className="w-4 h-4 mr-2" /> Add Students
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => handleOpenSheet(route)}>
                        <Edit className="w-4 h-4 mr-2" /> Edit
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => handleToggleStatus(route.id)}>
                        {route.status === "Active" ? (
                          <>Inactivate</>
                        ) : (
                          <>Activate</>
                        )}
                      </DropdownMenuItem>
                      <DropdownMenuItem 
                        className="text-destructive" 
                        onClick={() => handleDelete(route.id)}
                      >
                        <Trash2 className="w-4 h-4 mr-2" /> Delete
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </div>
            );
          }))}
        </div>
      </div>

      {/* Create/Edit Route Sheet */}
      <Sheet open={isSheetOpen} onOpenChange={(open) => {
        if (!open) {
          setIsSheetOpen(false);
          setEditingRoute(null);
          setFormName("");
          setFormRouteNumber("");
          setFormDriverId("");
          setFormAttendantId("");
          setFormVehicleNumber("");
          setFormVehicleType("");
          setFormVehicleModel("");
          setFormCapacity("");
          setFormStatus("Active");
          setChargeByStop(false);
          setFormBaseFee("");
          setFormStops([]);
          setFormRouteDirection("BOTH");
          setDriverSearchQuery("");
          setAttendantSearchQuery("");
          setSuccessMessage("");
        } else {
          setIsSheetOpen(true);
        }
      }}>
        <SheetContent className="w-full sm:max-w-lg overflow-y-auto p-0">
          <SheetHeader className="p-6 border-b">
            <SheetTitle className="text-xl font-semibold">
              {editingRoute ? "Edit Bus Route" : "Add Bus Route"}
            </SheetTitle>
          </SheetHeader>
          
          {successMessage ? (
            <div className="flex flex-col items-center justify-center py-20 px-6 text-center space-y-4">
              <div className="h-16 w-16 bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400 rounded-full flex items-center justify-center">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-zinc-900 dark:text-white">{successMessage}</h3>
              </div>
            </div>
          ) : (
            <div className="space-y-4 p-6">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-zinc-700 dark:text-zinc-300">Route Name</Label>
                  <Input 
                    placeholder="e.g. Route A - Downtown" 
                    className="dark:bg-zinc-900 dark:border-zinc-700" 
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    disabled={isProcessing}
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-zinc-700 dark:text-zinc-300">Route Number</Label>
                  <Input 
                    placeholder="e.g. RT-001" 
                    className="dark:bg-zinc-900 dark:border-zinc-700" 
                    value={formRouteNumber}
                    onChange={(e) => setFormRouteNumber(e.target.value)}
                    disabled={isProcessing}
                  />
                </div>
              </div>
              
              <div className="space-y-2">
                <Label className="text-zinc-700 dark:text-zinc-300">Driver</Label>
                <Select 
                  value={formDriverId} 
                  onValueChange={(value) => {
                    setFormDriverId(value);
                    setDriverSearchQuery("");
                  }}
                  onOpenChange={(open) => {
                    if (!open) setDriverSearchQuery("");
                  }}
                  disabled={isProcessing}
                >
                  <SelectTrigger className="dark:bg-zinc-900 dark:border-zinc-700">
                    <SelectValue placeholder="Search and select driver...">
                      {formDriverId ? drivers.find(d => d.id === formDriverId)?.name || "Select driver" : "Search and select driver..."}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <div className="p-2 border-b border-zinc-200 dark:border-zinc-700">
                      <Input
                        placeholder="Search by name, phone, or email..."
                        className="h-8 dark:bg-zinc-900 dark:border-zinc-700"
                        value={driverSearchQuery}
                        onChange={(e) => setDriverSearchQuery(e.target.value)}
                        onClick={(e) => e.stopPropagation()}
                        onKeyDown={(e) => e.stopPropagation()}
                      />
                    </div>
                    <div className="max-h-[200px] overflow-y-auto">
                      {filteredDrivers.length === 0 ? (
                        <div className="px-2 py-1.5 text-sm text-zinc-500">No drivers found</div>
                      ) : (
                        filteredDrivers.map((driver) => (
                          <SelectItem key={driver.id} value={driver.id}>
                            {driver.name} - {driver.phone}
                          </SelectItem>
                        ))
                      )}
                    </div>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label className="text-zinc-700 dark:text-zinc-300">Attendant</Label>
                <Select 
                  value={formAttendantId} 
                  onValueChange={(value) => {
                    setFormAttendantId(value);
                    setAttendantSearchQuery("");
                  }}
                  onOpenChange={(open) => {
                    if (!open) setAttendantSearchQuery("");
                  }}
                  disabled={isProcessing}
                >
                  <SelectTrigger className="dark:bg-zinc-900 dark:border-zinc-700">
                    <SelectValue placeholder="Search and select attendant...">
                      {formAttendantId ? attendants.find(a => a.id === formAttendantId)?.name || "Select attendant" : "Search and select attendant..."}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <div className="p-2 border-b border-zinc-200 dark:border-zinc-700">
                      <Input
                        placeholder="Search by name, phone, or email..."
                        className="h-8 dark:bg-zinc-900 dark:border-zinc-700"
                        value={attendantSearchQuery}
                        onChange={(e) => setAttendantSearchQuery(e.target.value)}
                        onClick={(e) => e.stopPropagation()}
                        onKeyDown={(e) => e.stopPropagation()}
                      />
                    </div>
                    <div className="max-h-[200px] overflow-y-auto">
                      {filteredAttendants.length === 0 ? (
                        <div className="px-2 py-1.5 text-sm text-zinc-500">No attendants found</div>
                      ) : (
                        filteredAttendants.map((attendant) => (
                          <SelectItem key={attendant.id} value={attendant.id}>
                            {attendant.name} - {attendant.phone}
                          </SelectItem>
                        ))
                      )}
                    </div>
                  </SelectContent>
                </Select>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label className="text-zinc-700 dark:text-zinc-300">Vehicle Number</Label>
                  <Input 
                    placeholder="MH-12-AB-1234" 
                    className="dark:bg-zinc-900 dark:border-zinc-700" 
                    value={formVehicleNumber}
                    onChange={(e) => setFormVehicleNumber(e.target.value)}
                    disabled={isProcessing}
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-zinc-700 dark:text-zinc-300">Vehicle Type</Label>
                  <Input 
                    placeholder="Bus" 
                    className="dark:bg-zinc-900 dark:border-zinc-700" 
                    value={formVehicleType}
                    onChange={(e) => setFormVehicleType(e.target.value)}
                    disabled={isProcessing}
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-zinc-700 dark:text-zinc-300">Vehicle Model</Label>
                  <Input 
                    placeholder="2024" 
                    className="dark:bg-zinc-900 dark:border-zinc-700" 
                    value={formVehicleModel}
                    onChange={(e) => setFormVehicleModel(e.target.value)}
                    disabled={isProcessing}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-zinc-700 dark:text-zinc-300">Capacity</Label>
                  <Input 
                    type="number"
                    placeholder="40" 
                    className="dark:bg-zinc-900 dark:border-zinc-700" 
                    value={formCapacity}
                    onChange={(e) => setFormCapacity(e.target.value)}
                    disabled={isProcessing}
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-zinc-700 dark:text-zinc-300">Status</Label>
                  <Select value={formStatus} onValueChange={(value: "Active" | "Inactive") => setFormStatus(value)} disabled={isProcessing}>
                    <SelectTrigger className="dark:bg-zinc-900 dark:border-zinc-700">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Active">Active</SelectItem>
                      <SelectItem value="Inactive">Inactive</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-2">
                <Label className="text-zinc-700 dark:text-zinc-300">Route Direction</Label>
                <Select value={formRouteDirection} onValueChange={(value: RouteDirection) => setFormRouteDirection(value)} disabled={isProcessing}>
                  <SelectTrigger className="dark:bg-zinc-900 dark:border-zinc-700">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="TO_SCHOOL">
                      <div className="flex items-center gap-2">
                        <ArrowRight className="w-4 h-4 text-green-600" />
                        <span>To School</span>
                      </div>
                    </SelectItem>
                    <SelectItem value="FROM_SCHOOL">
                      <div className="flex items-center gap-2">
                        <ArrowLeft className="w-4 h-4 text-amber-600" />
                        <span>From School</span>
                      </div>
                    </SelectItem>
                    <SelectItem value="BOTH">
                      <div className="flex items-center gap-2">
                        <ArrowLeftRight className="w-4 h-4 text-blue-600" />
                        <span>Both Directions</span>
                      </div>
                    </SelectItem>
                  </SelectContent>
                </Select>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  {formRouteDirection === "TO_SCHOOL" && "Students are picked up from stops and dropped at school."}
                  {formRouteDirection === "FROM_SCHOOL" && "Students are picked up from school and dropped at stops."}
                  {formRouteDirection === "BOTH" && "Same route used for both directions (to school and from school)."}
                </p>
              </div>

              <div className="pt-2 border-t border-zinc-200 dark:border-zinc-800">
                <div className="flex items-center gap-3 mb-4">
                  <input
                    type="checkbox"
                    id="chargeByStop"
                    checked={chargeByStop}
                    onChange={(e) => {
                      setChargeByStop(e.target.checked);
                    }}
                    disabled={isProcessing}
                    className="w-4 h-4 rounded border-zinc-300 dark:border-zinc-700 text-indigo-600 focus:ring-indigo-500"
                  />
                  <Label htmlFor="chargeByStop" className="text-zinc-700 dark:text-zinc-300 font-medium cursor-pointer">
                    Charge by Stop
                  </Label>
                </div>

                {!chargeByStop ? (
                  <div className="space-y-2">
                    <Label className="text-zinc-700 dark:text-zinc-300">Base Fee (₹)</Label>
                    <div className="relative">
                      <span className="absolute left-3 top-2.5 text-zinc-500 text-sm">₹</span>
                      <Input 
                        type="number"
                        placeholder="45000" 
                        className="pl-7 dark:bg-zinc-900 dark:border-zinc-700" 
                        value={formBaseFee}
                        onChange={(e) => setFormBaseFee(e.target.value)}
                        disabled={isProcessing}
                      />
                    </div>
                  </div>
                ) : null}
              </div>

              <div className="space-y-3">
                <Label className="text-zinc-700 dark:text-zinc-300 font-semibold">Stops</Label>
                
                {formRouteDirection === "BOTH" && (
                  <div className="p-3 bg-blue-50 dark:bg-blue-900/10 border border-blue-200 dark:border-blue-800 rounded-sm text-sm text-blue-700 dark:text-blue-400">
                    <p className="font-medium mb-1">📋 How it works:</p>
                    <p className="text-xs">
                      <strong>To School:</strong> Stops 1 → 2 → 3 → ... → School<br/>
                      <strong>From School:</strong> School → ... → 3 → 2 → 1 (reverse order)
                    </p>
                  </div>
                )}
                
                {formStops.length === 0 ? (
                  <div className="p-3 border border-dashed rounded-sm bg-muted/30 text-center text-sm text-muted-foreground">
                    No stops added. Click "Add Stop" below to add stops.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {formStops.map((stop, index) => (
                      <div key={index} className={`p-4 border rounded-sm space-y-3 ${stop.isSchoolStop ? 'border-amber-200 dark:border-amber-800 bg-amber-50/50 dark:bg-amber-950/20' : 'border bg-background'}`}>
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <div className="flex items-center gap-1">
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-6 w-6 text-zinc-500 hover:text-zinc-700"
                                onClick={() => handleMoveStopUp(index)}
                                disabled={isProcessing || index === 0}
                                title="Move earlier in route"
                              >
                                <ArrowUp className="w-3 h-3" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-6 w-6 text-zinc-500 hover:text-zinc-700"
                                onClick={() => handleMoveStopDown(index)}
                                disabled={isProcessing || index === formStops.length - 1}
                                title="Move later in route"
                              >
                                <ArrowDown className="w-3 h-3" />
                              </Button>
                            </div>
                            <Label className="text-sm font-semibold text-zinc-700 dark:text-zinc-300">
                              Stop #{stop.stopNumber}
                            </Label>
                            {stop.isSchoolStop && (
                              <Badge variant="outline" className="bg-amber-100 text-amber-700 border-amber-300 dark:bg-amber-500/10 dark:text-amber-400 dark:border-amber-700 text-xs">
                                <School className="w-3 h-3 mr-1" />
                                School
                              </Badge>
                            )}
                          </div>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-6 w-6 text-red-500 hover:text-red-600"
                            onClick={() => handleRemoveStop(index)}
                            disabled={isProcessing}
                          >
                            <X className="w-3 h-3" />
                          </Button>
                        </div>
                        <div className="space-y-3">
                          <div className="flex items-center gap-4">
                            <div className="flex-1">
                              <Label className="text-xs text-zinc-500 dark:text-zinc-400">Stop Name</Label>
                              <Input
                                placeholder="e.g. Downtown Hub"
                                className="h-8 text-sm dark:bg-zinc-900 dark:border-zinc-700"
                                value={stop.stopName}
                                onChange={(e) => handleUpdateStop(index, "stopName", e.target.value)}
                                disabled={isProcessing}
                              />
                            </div>
                            <div className="flex items-center gap-2 pt-5">
                              <input
                                type="checkbox"
                                id={`isSchoolStop-${index}`}
                                checked={stop.isSchoolStop}
                                onChange={(e) => handleUpdateStop(index, "isSchoolStop", e.target.checked)}
                                disabled={isProcessing}
                                className="w-4 h-4 rounded border-amber-300 dark:border-amber-700 text-amber-600 focus:ring-amber-500"
                              />
                              <Label htmlFor={`isSchoolStop-${index}`} className="text-xs text-zinc-600 dark:text-zinc-400 cursor-pointer whitespace-nowrap">
                                School Stop
                              </Label>
                            </div>
                          </div>
                          
                          {/* Location Picker */}
                          <LocationPicker
                            value={stop.location}
                            onChange={(location) => handleUpdateStop(index, "location", location)}
                            placeholder="Search for stop location..."
                            disabled={isProcessing}
                          />
                          
                          {/* Time Fields - different based on route direction */}
                          {formRouteDirection === "BOTH" ? (
                            <div className="grid grid-cols-2 gap-2">
                              <div>
                                <Label className="text-xs text-zinc-500 dark:text-zinc-400">
                                  {stop.isSchoolStop ? "Arrival Time" : "Pickup Time"}
                                </Label>
                                <Input
                                  type="time"
                                  className="h-8 text-sm dark:bg-zinc-900 dark:border-zinc-700"
                                  value={stop.morningTime}
                                  onChange={(e) => handleUpdateStop(index, "morningTime", e.target.value)}
                                  disabled={isProcessing}
                                />
                              </div>
                              <div>
                                <Label className="text-xs text-zinc-500 dark:text-zinc-400">
                                  {stop.isSchoolStop ? "Departure Time" : "Dropoff Time"}
                                </Label>
                                <Input
                                  type="time"
                                  className="h-8 text-sm dark:bg-zinc-900 dark:border-zinc-700"
                                  value={stop.afternoonTime}
                                  onChange={(e) => handleUpdateStop(index, "afternoonTime", e.target.value)}
                                  disabled={isProcessing}
                                />
                              </div>
                            </div>
                          ) : (
                            <div className="grid grid-cols-2 gap-2">
                              <div>
                                <Label className="text-xs text-zinc-500 dark:text-zinc-400">
                                  {formRouteDirection === "TO_SCHOOL" 
                                    ? (stop.isSchoolStop ? "Arrival Time" : "Pickup Time")
                                    : (stop.isSchoolStop ? "Departure Time" : "Dropoff Time")}
                                </Label>
                                <Input
                                  type="time"
                                  className="h-8 text-sm dark:bg-zinc-900 dark:border-zinc-700"
                                  value={stop.time}
                                  onChange={(e) => handleUpdateStop(index, "time", e.target.value)}
                                  disabled={isProcessing}
                                />
                              </div>
                            </div>
                          )}
                          {chargeByStop && !stop.isSchoolStop && (
                            <div>
                              <Label className="text-xs text-zinc-500 dark:text-zinc-400">Fee (₹)</Label>
                              <div className="relative">
                                <span className="absolute left-2 top-2 text-zinc-500 text-xs">₹</span>
                                <Input
                                  type="number"
                                  className="pl-6 h-8 text-sm dark:bg-zinc-900 dark:border-zinc-700"
                                  value={stop.fee}
                                  onChange={(e) => handleUpdateStop(index, "fee", parseFloat(e.target.value) || 0)}
                                  placeholder="0"
                                  disabled={isProcessing}
                                />
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleAddStop}
                  disabled={isProcessing}
                  className="w-full text-xs"
                >
                  <Plus className="w-3 h-3 mr-1" /> Add Stop
                </Button>
              </div>
          
              <SheetFooter className="sticky bottom-0 left-0 w-full px-6 py-4 border-t bg-background">
              <Button 
                  className="w-full" 
                onClick={handleSaveRoute}
                disabled={isProcessing || !formName.trim() || !formRouteNumber.trim() || !formDriverId || !formAttendantId || !formVehicleNumber.trim() || !formCapacity || formStops.length === 0 || (!chargeByStop && !formBaseFee)}
              >
                {isProcessing ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    {editingRoute ? "Updating..." : "Creating..."}
                  </>
                ) : (
                  editingRoute ? "Update Route" : "Create Route"
                )}
              </Button>
          </SheetFooter>
            </div>
          )}
        </SheetContent>
      </Sheet>

      {/* Route Details Sheet */}
      <Sheet open={isDetailsSheetOpen} onOpenChange={setIsDetailsSheetOpen}>
        <SheetContent className="w-full sm:max-w-lg overflow-y-auto p-0">
          {selectedRoute && (
            <>
              <SheetHeader className="p-6 border-b">
                <SheetTitle className="text-xl font-semibold">{selectedRoute.name}</SheetTitle>
              </SheetHeader>
              <div className="space-y-6 p-6">
                <div className="p-4 rounded-sm border bg-background">
                  <div className="flex items-center justify-between mb-4">
                    <Badge variant="outline" className={selectedRoute.status === 'Active' ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/20 dark:text-emerald-400' : 'bg-muted text-muted-foreground'}>
                      {selectedRoute.status}
                    </Badge>
                    <span className="text-xs font-mono bg-muted/30 px-2 py-1 rounded">{selectedRoute.plate}</span>
                  </div>
                  
                  <div className="space-y-3">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground flex items-center gap-2">
                        <Users className="w-4 h-4" /> Driver
                      </span>
                      <span className="font-medium">{selectedRoute.driver}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground flex items-center gap-2">
                        <Phone className="w-4 h-4" /> Contact
                      </span>
                      <span className="font-medium">{selectedRoute.phone}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground flex items-center gap-2">
                        <Fuel className="w-4 h-4" /> Annual Fee
                      </span>
                      <span className="font-semibold text-rose-600 dark:text-rose-400 font-mono">{formatINR(selectedRoute.fee)}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground flex items-center gap-2">
                        <Users className="w-4 h-4" /> Capacity
                      </span>
                      <span className="font-medium">{selectedRoute.enrolled} / {selectedRoute.capacity}</span>
                    </div>
                    {selectedRoute.routeDirection && (
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground flex items-center gap-2">
                          {selectedRoute.routeDirection === "TO_SCHOOL" && <ArrowRight className="w-4 h-4 text-emerald-600" />}
                          {selectedRoute.routeDirection === "FROM_SCHOOL" && <ArrowLeft className="w-4 h-4 text-amber-600" />}
                          {selectedRoute.routeDirection === "BOTH" && <ArrowLeftRight className="w-4 h-4 text-blue-600" />}
                          Direction
                        </span>
                        <span className="font-medium">
                          {selectedRoute.routeDirection === "TO_SCHOOL" && "To School"}
                          {selectedRoute.routeDirection === "FROM_SCHOOL" && "From School"}
                          {selectedRoute.routeDirection === "BOTH" && "Both Directions"}
                        </span>
                      </div>
                    )}
                    {selectedRoute.schoolStop && (
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground flex items-center gap-2">
                          <School className="w-4 h-4 text-amber-600" /> School Stop
                        </span>
                        <span className="font-medium">{selectedRoute.schoolStop.name}</span>
                      </div>
                    )}
                  </div>
                </div>

                {selectedRoute.stopDetails && selectedRoute.stopDetails.length > 0 && (
                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <h4 className="font-semibold flex items-center gap-2">
                        <MapPin className="w-4 h-4 text-muted-foreground" /> Stops
                      </h4>
                      <Badge variant="secondary">
                        {selectedRoute.stopDetails.length} {selectedRoute.stopDetails.length === 1 ? 'Stop' : 'Stops'}
                      </Badge>
                    </div>
                    <div className="space-y-3">
                      {selectedRoute.stopDetails.map((stop, index) => {
                        const stopFee = selectedRoute.stopFees?.find(sf => sf.name === stop.name);
                        return (
                          <div key={stop.id || index} className="border rounded-sm overflow-hidden bg-background">
                            <div className="flex justify-between items-start p-4 hover:bg-muted/50 transition-colors group">
                              <div className="flex-1">
                                <div className="flex items-center gap-2 mb-1">
                                  <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-semibold ${stop.isSchoolStop ? 'bg-amber-100 dark:bg-amber-500/20 text-amber-600 dark:text-amber-400' : 'bg-blue-100 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400'}`}>
                                    {stop.isSchoolStop ? <School className="w-3.5 h-3.5" /> : stop.stopNumber}
                                  </span>
                                  <p className="text-sm font-semibold">{stop.name}</p>
                                  {stop.isSchoolStop && (
                                    <Badge variant="outline" className="bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/20 dark:text-amber-400 text-xs">
                                      School
                                    </Badge>
                                  )}
                                </div>
                                {(stop.placeName || stop.address) && (
                                  <div className="ml-8 mb-2 text-xs text-muted-foreground">
                                    {stop.placeName && (
                                      <p className="font-medium mb-1">{stop.placeName}</p>
                                    )}
                                    {stop.address && (
                                      <div className="flex items-start gap-1">
                                        <MapPin className="w-3 h-3 mt-0.5 flex-shrink-0" />
                                        <span className="line-clamp-2">{stop.address}</span>
                                      </div>
                                    )}
                                  </div>
                                )}
                                <div className="ml-8 flex items-center gap-2 mt-1">
                                {selectedRoute.routeDirection === "BOTH" ? (
                                    <>
                                    {stop.morningTime && (
                                        <span className="text-xs text-muted-foreground flex items-center gap-1">
                                        <Clock className="w-3 h-3" />
                                        Pickup: {stop.morningTime}
                                      </span>
                                    )}
                                    {stop.afternoonTime && (
                                        <>
                                          {stop.morningTime && <span className="w-1 h-1 bg-muted-foreground rounded-full" />}
                                          <span className="text-xs text-muted-foreground flex items-center gap-1">
                                        <Clock className="w-3 h-3" />
                                        Dropoff: {stop.afternoonTime}
                                      </span>
                                        </>
                                    )}
                                    </>
                                ) : stop.time && (
                                    <span className="text-xs text-muted-foreground flex items-center gap-1">
                                    <Clock className="w-3 h-3" />
                                      Time: {stop.time}
                                    </span>
                                )}
                                </div>
                              </div>
                              {selectedRoute.chargeByStop && stopFee && !stop.isSchoolStop && (
                                <div className="text-right ml-4">
                                  <span className="block text-sm font-semibold text-rose-600 dark:text-rose-400">{formatINR(stopFee.fee)}</span>
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                    {selectedRoute.chargeByStop && selectedRoute.stopFees && selectedRoute.stopFees.length > 0 && (
                      <div className="mt-4 pt-4 border-t">
                        <div className="flex justify-between items-center">
                          <span className="text-sm font-semibold">Total Fee</span>
                          <span className="text-lg font-semibold text-rose-600 dark:text-rose-400 font-mono">
                            {formatINR(selectedRoute.stopFees.reduce((sum, sf) => sum + sf.fee, 0))}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                )}
          </div>
            </>
          )}
        </SheetContent>
      </Sheet>

      {/* View Students Sheet */}
      <Sheet open={isStudentsSheetOpen} onOpenChange={setIsStudentsSheetOpen}>
        <SheetContent className="w-full sm:max-w-lg overflow-y-auto p-0">
          {selectedRoute && (
            <>
              <SheetHeader className="p-6 border-b">
                <div className="flex items-center justify-between">
                  <div>
                    <SheetTitle className="text-xl font-semibold">{selectedRoute.name} - Students</SheetTitle>
                    <p className="text-sm text-muted-foreground mt-1">
                      {selectedRoute.enrolled} of {selectedRoute.capacity} students enrolled
                    </p>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setIsStudentsSheetOpen(false);
                      handleAddStudents(selectedRoute);
                    }}
                    disabled={selectedRoute.enrolled >= selectedRoute.capacity}
                  >
                    <UserPlus className="w-4 h-4 mr-2" /> Add
                  </Button>
                </div>
              </SheetHeader>
              
              <div className="p-6">
                {selectedRoute.students && selectedRoute.students.length > 0 ? (
                  <div className="space-y-3">
                    {selectedRoute.students.map(student => {
                      // Clean up grade display - remove "Unknown-" prefix if grade is unknown
                      const gradeDisplay = student.grade?.replace(/^Unknown-?$/, "N/A").replace(/^Unknown-/, "") || "N/A";
                      const rollNumber = student.rollNumber || "";
                      
                      return (
                        <div key={student.id} className="p-4 rounded-sm border bg-muted/30 flex items-center justify-between group hover:bg-muted/50 transition-colors">
                          <div className="flex items-center gap-3 flex-1 min-w-0">
                            <Avatar className="h-10 w-10 flex-shrink-0">
                            <AvatarImage src={student.avatar} />
                              <AvatarFallback className="text-xs bg-primary/10 text-primary">{student.name[0]}</AvatarFallback>
                          </Avatar>
                          <div className="flex-1 min-w-0">
                              <p className="font-medium text-sm truncate">{student.name}</p>
                              <div className="flex items-center gap-2 mt-1 flex-wrap">
                                {rollNumber && (
                                  <>
                                    <p className="text-xs text-muted-foreground font-medium">Roll: {rollNumber}</p>
                                    <span className="text-muted-foreground">•</span>
                                </>
                              )}
                                {gradeDisplay !== "N/A" && (
                                  <>
                                    <p className="text-xs text-muted-foreground">{gradeDisplay}</p>
                                    {student.stopName && <span className="text-muted-foreground">•</span>}
                                  </>
                                )}
                                {student.stopName && (
                                  <p className="text-xs text-blue-600 dark:text-blue-400 font-medium truncate">{student.stopName}</p>
                                )}
                            </div>
                          </div>
                        </div>
                        <Button
                          variant="ghost"
                          size="icon"
                            className="h-8 w-8 opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-destructive flex-shrink-0"
                          onClick={() => handleRemoveStudentFromRoute(student.id)}
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="text-center py-12">
                    <Users className="w-12 h-12 text-zinc-300 dark:text-zinc-700 mx-auto mb-4" />
                    <p className="text-sm text-muted-foreground mb-4">No students enrolled yet</p>
                    <Button
                      variant="outline"
                      onClick={() => {
                        setIsStudentsSheetOpen(false);
                        handleAddStudents(selectedRoute);
                      }}
                      disabled={selectedRoute.enrolled >= selectedRoute.capacity}
                    >
                      <UserPlus className="w-4 h-4 mr-2" /> Add Students
                    </Button>
                  </div>
                )}
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>

      {/* Add Students Sheet */}
      <Sheet open={isAddStudentsSheetOpen} onOpenChange={setIsAddStudentsSheetOpen}>
        <SheetContent className="w-full sm:max-w-lg overflow-y-auto p-0">
          {selectedRoute && (
            <>
              <SheetHeader className="p-6 border-b">
                <SheetTitle className="text-xl font-semibold">Add Students to {selectedRoute.name}</SheetTitle>
                <p className="text-sm text-muted-foreground mt-1">
                  {selectedRoute.capacity - selectedRoute.enrolled} seats available
                </p>
              </SheetHeader>
              
              <div className="p-6">
                {selectedRoute.stopDetails && selectedRoute.stopDetails.length > 0 && (
                  <div className="mb-4 space-y-2">
                    <Label className="text-zinc-700 dark:text-zinc-300">Select Stop</Label>
                    <Select value={selectedStopForStudent} onValueChange={setSelectedStopForStudent}>
                      <SelectTrigger className="dark:bg-zinc-900 dark:border-zinc-700">
                        <SelectValue placeholder="Select stop" />
                      </SelectTrigger>
                      <SelectContent>
                        {selectedRoute.stopDetails.map(stop => (
                          <SelectItem key={stop.id} value={stop.name}>
                            {stop.name}
                            {selectedRoute.routeDirection === "BOTH" 
                              ? (stop.morningTime && ` (Pickup: ${stop.morningTime})`) 
                              : (stop.time && ` (${stop.time})`)}
                            {selectedRoute.chargeByStop && !stop.isSchoolStop && ` - ${formatINR(stop.fee)}`}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}

                <div className="relative mb-4">
                  <Search className="absolute left-3 top-3 h-4 w-4 text-zinc-400" />
                  <Input 
                    autoFocus
                    placeholder="Search students..." 
                    className="pl-10 dark:bg-zinc-900 dark:border-zinc-700" 
                    value={studentSearchQuery}
                    onChange={(e) => setStudentSearchQuery(e.target.value)}
                  />
                </div>

                {studentSearchResults.length > 0 ? (
                  <div className="space-y-2">
                    <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wide mb-2">
                      Available Students ({studentSearchResults.length})
                    </p>
                    <div className="space-y-2 max-h-[500px] overflow-y-auto">
                      {studentSearchResults.map(student => (
                        <div 
                          key={student.id} 
                          onClick={() => {
                            if (!isProcessing) {
                              handleAddStudentToRoute(student, selectedStopForStudent || undefined);
                            }
                          }} 
                          className="flex items-center gap-4 p-3 rounded-xl hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer border border-transparent hover:border-zinc-200 dark:hover:border-zinc-700 transition-colors"
                        >
                          <Avatar className="h-10 w-10 border dark:border-zinc-700">
                            <AvatarImage src={student.avatar} />
                            <AvatarFallback>{student.name[0]}</AvatarFallback>
                          </Avatar>
                          <div className="flex-1 min-w-0">
                            <p className="font-medium text-zinc-900 dark:text-white truncate">{student.name}</p>
                            <div className="flex items-center gap-2 mt-1">
                              {student.rollNumber && (
                                <>
                                  <p className="text-xs text-zinc-600 dark:text-zinc-400 font-medium">Roll: {student.rollNumber}</p>
                                  <span className="text-zinc-400">•</span>
                                </>
                              )}
                              <p className="text-xs text-zinc-600 dark:text-zinc-400">
                                {student.grade?.replace(/^Unknown-?$/, "N/A").replace(/^Unknown-/, "") || "N/A"}
                              </p>
                            </div>
                          </div>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-muted-foreground hover:text-foreground"
                          >
                            <UserPlus className="w-4 h-4 mr-1" /> Add
                          </Button>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-12">
                    <Users className="w-12 h-12 text-zinc-300 dark:text-zinc-700 mx-auto mb-4" />
                    <p className="text-sm text-muted-foreground">
                      {studentSearchQuery ? "No students found" : "All students are already enrolled in routes"}
                    </p>
                  </div>
                )}
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}