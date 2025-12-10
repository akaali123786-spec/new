"use client"

import * as React from "react"
import {
  BookOpen,
  Calendar,
  CalendarClock,
  CreditCard,
  Library,
  Settings2,
  LayoutDashboard,
  UtensilsCrossed,
  Bus,
  Ticket,
  BookMarked,
  GraduationCap,
} from "lucide-react"

import { NavMain } from "@/components/nav-main"
import { NavShortcuts } from "@/components/nav-shortcuts"
import { NavUser } from "@/components/nav-user"
import { SCHOOL_NAME } from "@/lib/school_constants"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
} from "@/components/ui/sidebar"

// School management data for students
const data = {
  user: {
    name: "John Doe",
    email: "john.doe@school.edu",
    avatar: "/avatars/student.jpg",
  },
  teams: [
    {
      name: SCHOOL_NAME,
      logo: GraduationCap,
      plan: "Student",
    },
  ],
  navMain: [
    {
      title: "Dashboard",
      url: "/dashboard",
      icon: LayoutDashboard,
    },
    {
      title: "Timetable",
      url: "/timetable",
      icon: Calendar,
    },
    {
      title: "Resource Booking",
      url: "/resources",
      icon: BookMarked,
    },
    {
      title: "Events",
      url: "/events",
      icon: CalendarClock,
    },
    {
      title: "Tickets",
      url: "/tickets",
      icon: Ticket,
    },
    {
      title: "Fees",
      url: "/fees",
      icon: CreditCard,
    },
    {
      title: "Library",
      url: "/library",
      icon: Library,
    },
    {
      title: "Dining Menu",
      url: "/dining",
      icon: UtensilsCrossed,
    },
    {
      title: "Shuttle Timings",
      url: "/shuttle",
      icon: Bus,
    },
    {
      title: "Settings",
      url: "/settings",
      icon: Settings2,
    },
  ],
  shortcuts: [
    {
      name: "Quick Access",
      url: "/dashboard",
      icon: LayoutDashboard,
    },
    {
      name: "Today's Schedule",
      url: "/timetable",
      icon: Calendar,
    },
    {
      name: "My Bookings",
      url: "/resources",
      icon: BookMarked,
    },
  ],
}

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const school = data.teams[0]
  
  return (
    <Sidebar collapsible="icon" {...props}>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" className="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground">
              <div className="bg-sidebar-primary text-sidebar-primary-foreground flex aspect-square size-8 items-center justify-center rounded-lg">
                <school.logo className="size-4" />
              </div>
              <div className="grid flex-1 text-left text-sm leading-tight">
                <span className="font-bold text-xs line-clamp-2">{school.name}</span>
                <span className="truncate text-xs">{school.plan}</span>
              </div>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <NavMain items={data.navMain} />
        <NavShortcuts shortcuts={data.shortcuts} />
      </SidebarContent>
      <SidebarFooter>
        <NavUser user={data.user} />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  )
}
