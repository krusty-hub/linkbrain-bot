import { createFileRoute, Outlet } from "@tanstack/react-router";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/chat/AppSidebar";

export const Route = createFileRoute("/_authenticated/chat")({
  component: ChatLayout,
  head: () => ({
    meta: [
      { title: "LinkBrain AI — Chat" },
      { name: "description", content: "Save and recall your useful links through natural conversation." },
    ],
  }),
});

function ChatLayout() {
  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset className="flex h-screen flex-col bg-background">
        <header className="flex h-12 items-center gap-2 border-b border-border/60 px-3 backdrop-blur-md">
          <SidebarTrigger />
        </header>
        <Outlet />
      </SidebarInset>
    </SidebarProvider>
  );
}