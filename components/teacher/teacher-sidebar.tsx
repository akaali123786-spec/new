"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "@/features/auth/actions/sign-out";
import { useTheme } from "next-themes";
import {
  Check,
  LogOut,
  Monitor,
  Moon,
  PanelLeftClose,
  Sun,
  Grid3X3,
  BookOpen,
  Calendar,
  FileText,
  Users,
  GraduationCap,
  BarChart3,
  LucideIcon,
  Bot,
} from "lucide-react";
import { SidebarSeparator } from "@/components/ui/sidebar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuItem,
  SidebarRail,
  useSidebar,
} from "@/components/ui/sidebar";
import { getCurrentUser } from "@/features/auth/queries/get-current-user";
import { LOGO, TEACHER_MENU_ITEMS } from "@/lib/constants";

// Types
type User = Awaited<ReturnType<typeof getCurrentUser>>;
type MenuItem = {
  title: string;
  iconName: string;
  href: string;
};

// Icon mapping
const iconMap: Record<string, LucideIcon> = {
  Grid3X3,
  BookOpen,
  Calendar,
  FileText,
  Users,
  GraduationCap,
  BarChart3,
  Bot,
};

// Hooks
function useUser() {
  const [user, setUser] = React.useState<User | null>(null);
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

function useAutoCloseMobile() {
  const pathname = usePathname();
  const { isMobile, setOpenMobile } = useSidebar();

  React.useEffect(() => {
    if (isMobile) {
      setOpenMobile(false);
    }
  }, [isMobile, pathname, setOpenMobile]);
}

// Components
function MenuItemLink({ item, isActive }: { item: MenuItem; isActive: boolean }) {
  const Icon = iconMap[item.iconName];
  
  return (
    <Link 
      href={item.href} 
      data-active={isActive} 
      className={`
        flex items-center w-full py-1.5 px-2 rounded-md transition-colors mb-1
        ${isActive 
          ? 'bg-[#e8e6e3] dark:bg-[#1f1f1f] text-sidebar-foreground dark:text-sidebar-foreground' 
          : 'text-sidebar-foreground/70 hover:text-sidebar-foreground hover:bg-sidebar-accent/50'
        }
        group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-2
      `}
      style={{ 
        fontFamily: isActive ? 'var(--font-9)' : 'var(--font-3)',
        fontSize: '16px',
      }}
    >
      {Icon && (
        <Icon className="h-5 w-5 shrink-0 group-data-[collapsible=icon]:mx-auto" />
      )}
      <span className="group-data-[collapsible=icon]:hidden ml-2">
        {item.title}
      </span>
    </Link>
  );
}

function MenuItems({ items }: { items: MenuItem[] }) {
  const pathname = usePathname();

  const isActive = (item: MenuItem) => {
    // Exact match for most routes
    if (pathname === item.href) {
      return true;
    }
    
    // For routes like /teacher/courses, also match sub-routes like /teacher/courses/[id]
    if (item.href !== '/teacher/dashboard' && pathname.startsWith(item.href + '/')) {
      return true;
    }
    
    return false;
  };

  return (
    <SidebarMenu className="flex w-full min-w-0 flex-col gap-0.5">
      {items.map((item) => (
        <SidebarMenuItem key={item.title}>
          <MenuItemLink item={item} isActive={isActive(item)} />
        </SidebarMenuItem>
      ))}
    </SidebarMenu>
  );
}

function UserLoadingSkeleton() {
  return (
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
  );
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

function UserSection({ user }: { user: User }) {
  const userName = user?.firstName || user?.username || "User";
  const dicebearAvatar = `https://api.dicebear.com/8.x/initials/svg?seed=${encodeURIComponent(userName)}&backgroundType=gradientLinear`;
  const userAvatar = user?.picture || dicebearAvatar;
  const userDisplayRole = user?.email || "Teacher";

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
              // Only set fallback if current src is not already the fallback
              if (target.src !== dicebearAvatar) {
                target.src = dicebearAvatar;
                // Remove onError handler after first failure to prevent infinite loop
                target.onerror = null;
              }
            }}
          />
          <div className="ml-2 flex min-w-0 flex-1 flex-col gap-1 overflow-hidden group-data-[collapsible=icon]:hidden group-data-[collapsible=icon]:ml-0">
            <div className="username cursor-pointer truncate font-medium text-sidebar-foreground" style={{ fontSize: '14px' }}>{userName}</div>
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

// Main Component
export function TeacherSidebar(props: React.ComponentProps<typeof Sidebar>) {
  const { user, isLoading } = useUser();
  useAutoCloseMobile();

  const navItems = React.useMemo(
    () => TEACHER_MENU_ITEMS as unknown as MenuItem[],
    []
  );

  return (
    <Sidebar collapsible="icon" className="w-80 group-data-[collapsible=icon]:w-20" {...props}>
      <SidebarHeader className="px-4 py-6 pb-4">
        <div className="flex items-center gap-3 group-data-[collapsible=icon]:justify-center">
          <div className="flex aspect-square size-8 items-center justify-center rounded-lg bg-orange-500 text-white shrink-0">
            <Sun className="size-5" />
          </div>
          <div className="grid flex-1 text-left leading-tight group-data-[collapsible=icon]:hidden">
            <span className="truncate font-bold text-base text-foreground" style={{ fontFamily: "serif" }}>
              Aurius
            </span>
            <span className="truncate text-xs text-muted-foreground font-normal">
              Enterprise edition
            </span>
          </div>
        </div>
      </SidebarHeader>
      <SidebarSeparator className="mx-0" />
      <SidebarContent className="px-2 py-2 gap-2">
        <MenuItems items={navItems} />
      </SidebarContent>

      <SidebarFooter className="px-4 pb-4 group-data-[collapsible=icon]:px-2">
        <div className="flex flex-col gap-4 overflow-hidden group-data-[collapsible=icon]:items-center">
          <div className="flex flex-col gap-1">
          </div>

          <div className="w-full border-sidebar-border pt-4">
            {isLoading && !user ? (
              <UserLoadingSkeleton />
            ) : user ? (
              <UserSection user={user} />
            ) : null}
          </div>

          <CollapseButton />
        </div>
      </SidebarFooter>

      <SidebarRail />
    </Sidebar>
  );
}

