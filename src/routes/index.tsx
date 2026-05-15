import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/")({
  component: Index,
  head: () => ({
    meta: [
      { title: "LinkBrain AI — your conversational knowledge assistant" },
      { name: "description", content: "Save and recall YouTube videos, GitHub repos, tutorials, docs, and articles through natural conversation." },
    ],
  }),
});

function Index() {
  const navigate = useNavigate();
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      navigate({ to: data.session ? "/chat" : "/login", replace: true });
    });
  }, [navigate]);
  return <main className="min-h-screen flex items-center justify-center text-muted-foreground">Loading…</main>;
}
