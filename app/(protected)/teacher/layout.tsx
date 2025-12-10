"use client";
import { TeacherSidebar } from "@/components/teacher/teacher-sidebar";
import { Header } from "@/components/reusable/header";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";

function MainContentWrapper({ children }: { children: React.ReactNode }) {
  return (
    <SidebarInset className="transition-all duration-300 lg:data-[state=open]:ml-80 lg:data-[state=closed]:ml-20">
      <Header />
      <div className="flex flex-1 flex-col gap-4 p-4">
        <div className="mx-auto w-full max-w-7xl">{children}</div>
      </div>
    </SidebarInset>
  );
}

export default function TeacherLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col">
      <SidebarProvider>
        <div className="flex flex-1">
          <TeacherSidebar />
          <MainContentWrapper>{children}</MainContentWrapper>
        </div>
      </SidebarProvider>
    </div>
  );
}




