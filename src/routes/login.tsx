import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";
import { Button } from "@/components/ui/button";
import logo from "@/assets/linkbrain-logo.png";
import { ThemeToggle } from "@/components/theme-toggle";

export const Route = createFileRoute("/login")({ component: LoginPage });

function LoginPage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) navigate({ to: "/chat" });
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => {
      if (s) navigate({ to: "/chat" });
    });
    return () => sub.subscription.unsubscribe();
  }, [navigate]);

  async function signIn() {
    setLoading(true); setErr(null);
    const r = await lovable.auth.signInWithOAuth("google", { redirect_uri: window.location.origin + "/chat" });
    if (r.error) { setErr(r.error.message ?? "Sign-in failed"); setLoading(false); }
  }

  return (
    <main className="min-h-screen flex items-center justify-center px-6 relative">
      <div className="absolute top-4 right-4">
        <ThemeToggle />
      </div>
      <div className="hybrid-card max-w-md w-full p-10 text-center">
        <img src={logo} alt="LinkBrain AI" width={72} height={72} className="mx-auto mb-6" />
        <h1 className="text-3xl font-semibold tracking-tight">LinkBrain AI</h1>
        <p className="mt-3 text-muted-foreground">
          Your second brain for tutorials, videos, repos, and articles. Save and recall anything through natural conversation.
        </p>
        <Button onClick={signIn} disabled={loading} className="mt-8 w-full h-11 rounded-xl">
          {loading ? "Redirecting…" : "Continue with Google"}
        </Button>
        {err && <p className="mt-4 text-sm text-destructive">{err}</p>}
      </div>
    </main>
  );
}
