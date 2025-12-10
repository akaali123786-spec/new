"use server";

import { AdminSidebar } from "@/components/admin-sidebar";
import { Header } from "@/components/reusable/header";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { isAdmin } from "@/features/auth/queries/is-admin";

function MainContentWrapper({ children }: { children: React.ReactNode }) {
  return (
    <SidebarInset className="transition-all duration-300 lg:data-[state=open]:ml-72 lg:data-[state=closed]:ml-20">
      <Header />
      <div className="flex flex-1 flex-col">
        <div className="mx-auto w-full max-w-[74rem]">{children}</div>
      </div>
    </SidebarInset>
  );
}

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Protect all /admin routes so only ADMIN users can access them.
  // - Non-authenticated users are redirected to login.
  // - Non-admin authenticated users (e.g. TEACHER, STUDENT) are redirected to their dashboard.
  await isAdmin();

  return (
    <div className="flex min-h-screen flex-col">
      <SidebarProvider>
        <div className="flex flex-1">
          <AdminSidebar />
          <MainContentWrapper>{children}</MainContentWrapper>
        </div>
      </SidebarProvider>
    </div>
  );
}

