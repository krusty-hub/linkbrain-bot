import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport, type UIMessage } from "ai";
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowUp, Sparkles, ExternalLink, Wrench } from "lucide-react";
import {
  Conversation,
  ConversationContent,
  ConversationEmptyState,
  ConversationScrollButton,
} from "@/components/ai-elements/conversation";
import { Message, MessageContent, MessageResponse } from "@/components/ai-elements/message";
import { supabase } from "@/integrations/supabase/client";
import { getThreadMessages } from "@/lib/threads.functions";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";

interface SavedLink {
  id: string;
  url: string;
  title: string;
  summary?: string;
  tags?: string[];
  platform?: string;
}

function renderToolPart(part: { type: string; state?: string; input?: unknown; output?: unknown }) {
  const name = part.type.replace(/^tool-/, "");
  const out = part.output as { ok?: boolean; link?: SavedLink; links?: SavedLink[]; count?: number } | undefined;
  return (
    <div className="rounded-xl border border-border/60 bg-muted/30 p-3 text-xs">
      <div className="mb-2 flex items-center gap-1.5 font-medium text-muted-foreground">
        <Wrench className="size-3.5" />
        <span>{name === "saveLink" ? "Saving link" : name === "searchLinks" ? "Searching library" : name}</span>
        {part.state && <span className="ml-auto opacity-60">{part.state}</span>}
      </div>
      {out?.ok && out.link && <LinkCard link={out.link} />}
      {out?.ok && out.links && (
        <div className="space-y-2">
          {out.links.length === 0 && <p className="text-muted-foreground">No matches found.</p>}
          {out.links.map((l) => <LinkCard key={l.id} link={l} />)}
        </div>
      )}
    </div>
  );
}

function LinkCard({ link }: { link: SavedLink }) {
  return (
    <a
      href={link.url}
      target="_blank"
      rel="noopener noreferrer"
      className="block rounded-lg border border-border/60 bg-background/60 p-2.5 transition hover:bg-background"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm font-medium text-foreground">{link.title}</div>
          {link.summary && <div className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">{link.summary}</div>}
          {link.tags && link.tags.length > 0 && (
            <div className="mt-1.5 flex flex-wrap gap-1">
              {link.tags.slice(0, 5).map((t) => (
                <Badge key={t} variant="secondary" className="h-5 px-1.5 text-[10px] font-normal">{t}</Badge>
              ))}
            </div>
          )}
        </div>
        <ExternalLink className="size-3.5 shrink-0 text-muted-foreground" />
      </div>
    </a>
  );
}

export function ChatWindow({ threadId }: { threadId: string }) {
  const fetchMessages = useServerFn(getThreadMessages);
  const { data: initialJson } = useQuery({
    queryKey: ["thread-messages", threadId],
    queryFn: () => fetchMessages({ data: { threadId } }),
  });
  const initialMessages = useMemo<UIMessage[]>(
    () => (initialJson ? (JSON.parse(initialJson) as UIMessage[]) : []),
    [initialJson],
  );

  return initialJson === undefined ? (
    <div className="flex flex-1 items-center justify-center text-sm text-muted-foreground">Loading…</div>
  ) : (
    <ChatInner key={threadId} threadId={threadId} initialMessages={initialMessages} />
  );
}

function ChatInner({ threadId, initialMessages }: { threadId: string; initialMessages: UIMessage[] }) {
  const transport = useMemo(
    () =>
      new DefaultChatTransport({
        api: "/api/chat",
        body: { threadId },
        headers: async () => {
          const { data } = await supabase.auth.getSession();
          return data.session?.access_token
            ? { Authorization: `Bearer ${data.session.access_token}` }
            : {};
        },
      }),
    [threadId],
  );

  const { messages, sendMessage, status } = useChat({
    id: threadId,
    messages: initialMessages,
    transport,
  });

  const [input, setInput] = useState("");
  const isStreaming = status === "streaming" || status === "submitted";

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const text = input.trim();
    if (!text || isStreaming) return;
    sendMessage({ text });
    setInput("");
  };

  return (
    <div className="flex flex-1 flex-col overflow-hidden">
      <Conversation>
        <ConversationContent className="mx-auto w-full max-w-3xl">
          {messages.length === 0 && (
            <ConversationEmptyState
              icon={<Sparkles className="size-8" />}
              title="What do you want to remember today?"
              description="Paste a YouTube link, GitHub repo, or any URL — or ask me to find something you saved."
            />
          )}
          {messages.map((m) => (
            <Message key={m.id} from={m.role}>
              <MessageContent variant={m.role === "user" ? "contained" : "flat"}>
                {m.parts.map((part, i) => {
                  if (part.type === "text") {
                    return <MessageResponse key={i}>{part.text}</MessageResponse>;
                  }
                  if (part.type.startsWith("tool-") || part.type === "dynamic-tool") {
                    return <div key={i} className="my-2">{renderToolPart(part as never)}</div>;
                  }
                  return null;
                })}
              </MessageContent>
            </Message>
          ))}
        </ConversationContent>
        <ConversationScrollButton />
      </Conversation>
      <form
        onSubmit={onSubmit}
        className="border-t border-border/60 bg-background/60 px-4 py-3 backdrop-blur-md"
      >
        <div className="mx-auto flex w-full max-w-3xl items-end gap-2">
          <Textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                onSubmit(e);
              }
            }}
            placeholder="Paste a link or ask LinkBrain anything…"
            rows={1}
            className="min-h-[44px] resize-none rounded-2xl border-border/60 bg-background/80 px-4 py-3 text-sm shadow-sm focus-visible:ring-1"
          />
          <Button
            type="submit"
            size="icon"
            disabled={!input.trim() || isStreaming}
            className="size-11 shrink-0 rounded-full"
          >
            <ArrowUp className="size-4" />
          </Button>
        </div>
      </form>
    </div>
  );
}