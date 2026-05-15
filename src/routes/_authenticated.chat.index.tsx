import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Sparkles, MessageSquarePlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { createThread } from "@/lib/threads.functions";

export const Route = createFileRoute("/_authenticated/chat/")({
  component: ChatIndex,
});

function ChatIndex() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const newThread = useServerFn(createThread);
  const create = useMutation({
    mutationFn: () => newThread(),
    onSuccess: (t) => {
      qc.invalidateQueries({ queryKey: ["threads"] });
      navigate({ to: "/chat/$threadId", params: { threadId: t.id } });
    },
  });

  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-6 px-6 text-center">
      <div className="hybrid-card max-w-md">
        <div className="mb-4 inline-flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary">
          <Sparkles className="size-6" />
        </div>
        <h1 className="text-2xl font-semibold tracking-tight">Welcome to LinkBrain AI</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Drop any URL — YouTube videos, GitHub repos, articles, docs — and I'll remember it.
          Ask me to recall anything later in plain English.
        </p>
        <Button
          className="mt-6 w-full gap-2"
          onClick={() => create.mutate()}
          disabled={create.isPending}
        >
          <MessageSquarePlus className="size-4" />
          Start a new conversation
        </Button>
      </div>
    </main>
  );
}