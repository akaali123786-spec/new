"use client"

import * as React from "react"
import {
  Settings2,
  LayoutDashboard,
  Users,
  CreditCard,
  Megaphone,
  Briefcase,
  BookOpen,
  CalendarClock,
  HelpingHand,
  Sun,
  GraduationCap,
  Ticket,
  FileText,
  BarChart3,
  Moon,
  Monitor,
  PanelLeftClose,
  Check,
  LogOut,
  ClipboardCheck,
  Bus,
} from "lucide-react"

import { NavMain } from "@/components/nav-main"
import { NavShortcuts } from "@/components/nav-shortcuts"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarRail,
  SidebarSeparator,
  useSidebar,
} from "@/components/ui/sidebar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { LOGO, SCHOOL_NAME } from "@/lib/school_constants"
import { useTheme } from "next-themes"
import { signOut } from "@/features/auth/actions/sign-out"
import { getCurrentUser } from "@/features/auth/queries/get-current-user"

// Admin management data
const data = {
  user: {
    name: "Admin User",
    email: "admin@school.edu",
    avatar: "/avatars/admin.jpg",
  },
  teams: [
    {
      name: SCHOOL_NAME,
      logo: GraduationCap,
      plan: "Administrator",
    },
  ],
  navMain: [
    {
      title: "Dashboard",
      url: "/admin",
      icon: LayoutDashboard,
    },
    {
      title: "Student Management",
      url: "/admin/students",
      icon: Users,
    },
    {
      title: "Staff Management",
      url: "/admin/staff",
      icon: Briefcase,
    },
    {
      title: "Admissions",
      url: "/admin/admissions",
      icon: ClipboardCheck,
      items: [
        {
          title: "Applications",
          url: "/admin/admissions",
        },
        {
          title: "New Leads",
          url: "/admin/admissions/new",
        },
        {
          title: "Admission Settings",
          url: "/admin/admissions/settings",
        },
      ],
    },
    {
      title: "Academic",
      url: "/admin/grades",
      icon: BookOpen,
      items: [
        {
          title: "Grade Management",
          url: "/admin/grades",
        },
        {
          title: "LMS Portal",
          url: "/admin/lms",
        },
      ],
    },
    {
      title: "Management",
      url: "/admin/fees",
      icon: Settings2,
      items: [
        {
          title: "Fee Management",
          url: "/admin/fees",
        },
        {
          title: "Transport Management",
          url: "/admin/fees/transport",
        },
      ],
    },
    {
      title: "Communication",
      url: "/admin/notice",
      icon: Megaphone,
      items: [
        {
          title: "Notice Board",
          url: "/admin/notice",
        },
        {
          title: "Events",
          url: "/admin/events",
        },
      ],
    },
    {
      title: "Help Desk",
      url: "/admin/tickets/kanban",
      icon: HelpingHand,
    },
    {
      title: "Audit Logs",
      url: "/admin/audit-logs",
      icon: FileText,
    },
    {
      title: "Reports",
      url: "/admin/reports",
      icon: BarChart3,
    },
    {
      title: "Settings",
      url: "/admin/settings",
      icon: Settings2,
    },
  ],
  shortcuts: [
    {
      name: "Admin Dashboard",
      url: "/admin",
      icon: LayoutDashboard,
    },
    {
      name: "Fee Management",
      url: "/admin/fees",
      icon: CreditCard,
    }
  ],
}

// Hooks
function useUser() {
  const [user, setUser] = React.useState<Awaited<ReturnType<typeof getCurrentUser>> | null>(null);
  const [isLoading, setIsLoading] = React.useState(true);

  React.useEffect(() => {
    let isMounted = true;
    
    const loadUser = async () => {
      setIsLoading(true);
      try {
        const userData = await getCurrentUser();
        if (isMounted) {
          setUser(userData);
        }
      } catch (error) {
        if (isMounted) {
          console.error("Failed to load user:", error);
          setUser(null);
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };
    
    loadUser();

    return () => {
      isMounted = false;
    };
  }, []);

  return { user, isLoading };
}

function ThemeSwitcher() {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  const getThemeIcon = () => {
    if (!mounted) return Sun;
    if (theme === "dark") return Moon;
    if (theme === "system") return Monitor;
    return Sun;
  };

  const ThemeIcon = getThemeIcon();

  if (!mounted) {
    return (
      <button
        className="inline-flex size-8 shrink-0 items-center whitespace-nowrap rounded-sm text-sm font-medium ring-offset-background transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 gap-1 justify-center p-0"
        disabled
      >
        <Sun className="size-4" />
        <span className="sr-only">Switch theme</span>
      </button>
    );
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button className="inline-flex size-8 shrink-0 items-center whitespace-nowrap rounded-sm text-sm font-medium ring-offset-background transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 gap-1 justify-center p-0">
          <ThemeIcon className="size-4" />
          <span className="sr-only">Switch theme</span>
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-32">
        <DropdownMenuItem
          onClick={() => setTheme("light")}
          className="flex items-center justify-between"
        >
          <div className="flex items-center">
            <Sun className="mr-2 h-4 w-4" />
            <span>Light</span>
          </div>
          {theme === "light" && <Check className="h-4 w-4" />}
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={() => setTheme("dark")}
          className="flex items-center justify-between"
        >
          <div className="flex items-center">
            <Moon className="mr-2 h-4 w-4" />
            <span>Dark</span>
          </div>
          {theme === "dark" && <Check className="h-4 w-4" />}
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={() => setTheme("system")}
          className="flex items-center justify-between"
        >
          <div className="flex items-center">
            <Monitor className="mr-2 h-4 w-4" />
            <span>System</span>
          </div>
          {theme === "system" && <Check className="h-4 w-4" />}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function UserSection({ user }: { user: Awaited<ReturnType<typeof getCurrentUser>> | null }) {
  const userName = user?.firstName || user?.lastName || data.user.name;
  const fullName = user?.firstName && user?.lastName 
    ? `${user.firstName} ${user.lastName}` 
    : userName;
  const dicebearAvatar = `https://api.dicebear.com/8.x/initials/svg?seed=${encodeURIComponent(fullName)}&backgroundType=gradientLinear`;
  const userAvatar = data.user.avatar || dicebearAvatar;
  const userDisplayRole = user?.email || data.user.email;

  return (
    <div className="mb-4 flex h-auto min-h-14 w-full cursor-default items-center gap-2 rounded-md border border-sidebar-border py-2 px-2 group-data-[collapsible=icon]:h-auto group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:border-none group-data-[collapsible=icon]:p-0">
      <div className="flex min-w-0 flex-1 items-center justify-start transition-all duration-400 group-data-[collapsible=icon]:flex-none group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:w-full">
        <div className="flex min-w-0 flex-row items-center justify-start group-data-[collapsible=icon]:justify-center">
          <img
            className="h-10 w-10 shrink-0 cursor-pointer rounded-full"
            src={userAvatar}
            alt={userName}
            onError={(e) => {
              const target = e.target as HTMLImageElement;
              if (target.src !== dicebearAvatar) {
                target.src = dicebearAvatar;
                target.onerror = null;
              }
            }}
          />
          <div className="ml-2 flex min-w-0 flex-1 flex-col gap-1 overflow-hidden group-data-[collapsible=icon]:hidden group-data-[collapsible=icon]:ml-0">
            <div className="username cursor-pointer truncate font-medium text-sidebar-foreground" style={{ fontSize: '14px' }}>{fullName}</div>
            <span className="truncate text-xs font-400 text-sidebar-foreground/60" style={{ fontSize: '12px' }}>
              {userDisplayRole}
            </span>
          </div>
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-2 group-data-[collapsible=icon]:hidden">
        <ThemeSwitcher />
        <form action={signOut}>
          <button
            type="submit"
            className="inline-flex h-10 shrink-0 items-center justify-center whitespace-nowrap rounded-md px-3 py-2 text-sm font-medium ring-sidebar-ring transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-sidebar-ring focus-visible:ring-offset-2"
            title="Logout"
            aria-label="Logout"
          >
            <LogOut className="h-5 w-5" />
          </button>
        </form>
      </div>
    </div>
  );
}

function CollapseButton() {
  const { toggleSidebar } = useSidebar();

  return (
    <button
      onClick={toggleSidebar}
      className="mb-4 flex h-9 w-full items-center justify-start gap-2 rounded-md border border-sidebar-border p-2 text-sm font-medium text-sidebar-foreground ring-sidebar-ring transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 group-data-[collapsible=icon]:size-9 group-data-[collapsible=icon]:w-auto group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:border-none"
    >
      <PanelLeftClose className="h-4 w-4 shrink-0" />
      <span className="whitespace-nowrap group-data-[collapsible=icon]:hidden" style={{ fontSize: '14px' }}>
        Collapse
      </span>
    </button>
  );
}

export function AdminSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const school = data.teams[0]
  const { user, isLoading } = useUser();

  return (
    <Sidebar collapsible="icon" className="w-72 group-data-[collapsible=icon]:w-16" {...props}>
      <SidebarHeader className="px-4 py-6 pb-4">
        <div className="flex items-center gap-3 group-data-[collapsible=icon]:justify-center">
          <div className="flex aspect-square size-10 items-center justify-center rounded-lg">
            <img src={LOGO.src} alt={LOGO.alt} className="h-10 w-10" />
          </div>
          <div className="grid flex-1 text-left leading-tight group-data-[collapsible=icon]:hidden">
            <span className="font-bold text-sm text-foreground line-clamp-2" style={{ fontFamily: "serif" }}>
              {LOGO.name}
            </span>
            <span className="truncate text-xs text-muted-foreground font-normal">
              {LOGO.description}
            </span>
          </div>
        </div>
      </SidebarHeader>
      <SidebarSeparator className="mx-0" />
      <SidebarContent className="px-2 py-2 gap-2">
        <NavMain items={data.navMain} />
        {/* <NavShortcuts shortcuts={data.shortcuts} /> */}
      </SidebarContent>
      <SidebarFooter className="px-4 pb-4 group-data-[collapsible=icon]:px-2">
        <div className="flex flex-col gap-4 overflow-hidden group-data-[collapsible=icon]:items-center">
          <div className="w-full border-sidebar-border pt-4">
            {isLoading && !user ? (
              <div className="mb-4 flex h-14 w-full cursor-default items-center rounded-md border border-sidebar-border py-2 px-2">
                <div className="flex flex-1 grow items-center transition-all duration-400">
                  <div className="flex flex-row items-center">
                    <div className="h-10 w-10 shrink-0 animate-pulse rounded-full bg-sidebar-accent"></div>
                    <div className="ml-2 flex flex-col gap-1">
                      <div className="h-4 w-20 animate-pulse rounded bg-sidebar-accent"></div>
                      <div className="h-3 w-16 animate-pulse rounded bg-sidebar-accent"></div>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <UserSection user={user} />
            )}
          </div>
          <CollapseButton />
        </div>
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  )
}