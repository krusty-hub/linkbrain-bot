import { Link, useNavigate, useParams } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { MessageSquarePlus, Trash2, LogOut, Heart, MessageCircle } from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuAction,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { listThreads, createThread, deleteThread } from "@/lib/threads.functions";
import { supabase } from "@/integrations/supabase/client";
import logo from "@/assets/linkbrain-logo.png";
import { ThemeToggle } from "@/components/theme-toggle";

export function AppSidebar() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const params = useParams({ strict: false }) as { threadId?: string };
  const fetchThreads = useServerFn(listThreads);
  const newThread = useServerFn(createThread);
  const removeThread = useServerFn(deleteThread);

  const { data: threads = [] } = useQuery({
    queryKey: ["threads"],
    queryFn: () => fetchThreads(),
  });

  const create = useMutation({
    mutationFn: () => newThread(),
    onSuccess: (t) => {
      qc.invalidateQueries({ queryKey: ["threads"] });
      navigate({ to: "/chat/$threadId", params: { threadId: t.id } });
    },
  });

  const remove = useMutation({
    mutationFn: (id: string) => removeThread({ data: { id } }),
    onSuccess: (_d, id) => {
      qc.invalidateQueries({ queryKey: ["threads"] });
      if (params.threadId === id) navigate({ to: "/chat" });
    },
  });

  return (
    <Sidebar>
      <SidebarHeader>
        <div className="flex items-center justify-between gap-2 px-2 py-1.5">
          <Link to="/chat" className="flex items-center gap-2">
            <img src={logo} alt="LinkBrain AI" className="size-7 rounded-md" />
            <span className="font-semibold tracking-tight">LinkBrain AI</span>
          </Link>
          <ThemeToggle />
        </div>
        <Button
          onClick={() => create.mutate()}
          disabled={create.isPending}
          className="mt-2 w-full justify-start gap-2"
          variant="outline"
        >
          <MessageSquarePlus className="size-4" />
          New conversation
        </Button>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Conversations</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {threads.length === 0 && (
                <p className="px-2 py-4 text-xs text-muted-foreground">
                  No conversations yet.
                </p>
              )}
              {threads.map((t) => (
                <SidebarMenuItem key={t.id}>
                  <SidebarMenuButton
                    asChild
                    isActive={params.threadId === t.id}
                  >
                    <Link
                      to="/chat/$threadId"
                      params={{ threadId: t.id }}
                      className="truncate"
                    >
                      <span className="truncate">{t.title}</span>
                    </Link>
                  </SidebarMenuButton>
                  <SidebarMenuAction
                    onClick={() => remove.mutate(t.id)}
                    aria-label="Delete conversation"
                  >
                    <Trash2 className="size-4" />
                  </SidebarMenuAction>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter>
        <Button asChild variant="ghost" className="justify-start gap-2">
          <Link to="/support">
            <Heart className="size-4" />
            Support the project
          </Link>
        </Button>
        <Button asChild variant="ghost" className="justify-start gap-2">
          <Link to="/feedback">
            <MessageCircle className="size-4" />
            Feedback
          </Link>
        </Button>
        <Button
          variant="ghost"
          className="justify-start gap-2"
          onClick={async () => {
            await supabase.auth.signOut();
            navigate({ to: "/login", replace: true });
          }}
        >
          <LogOut className="size-4" />
          Sign out
        </Button>
      </SidebarFooter>
    </Sidebar>
  );
}