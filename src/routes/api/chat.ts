import "@tanstack/react-start";
import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";
import { convertToModelMessages, streamText, stepCountIs, tool, type UIMessage } from "ai";
import { z } from "zod";
import { createLovableAiGatewayProvider } from "@/lib/ai-gateway";
import { detectPlatform } from "@/lib/platform";

type Body = { messages?: UIMessage[]; threadId?: string };

export const Route = createFileRoute("/api/chat")({
  server: {
    handlers: {
      POST: async ({ request }: { request: Request }) => {
        const auth = request.headers.get("authorization") ?? "";
        const token = auth.startsWith("Bearer ") ? auth.slice(7) : "";
        if (!token) return new Response("Unauthorized", { status: 401 });

        const SUPABASE_URL = process.env.SUPABASE_URL!;
        const SUPABASE_PUBLISHABLE_KEY = process.env.SUPABASE_PUBLISHABLE_KEY!;
        const LOVABLE_API_KEY = process.env.LOVABLE_API_KEY;
        if (!LOVABLE_API_KEY) return new Response("Missing LOVABLE_API_KEY", { status: 500 });

        const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
          global: { headers: { Authorization: `Bearer ${token}` } },
          auth: { persistSession: false, autoRefreshToken: false },
        });
        const { data: claims, error: claimsErr } = await supabase.auth.getClaims(token);
        if (claimsErr || !claims?.claims?.sub) return new Response("Unauthorized", { status: 401 });
        const userId = claims.claims.sub as string;

        const body = (await request.json()) as Body;
        if (!Array.isArray(body.messages) || !body.threadId) return new Response("Bad request", { status: 400 });
        const threadId = body.threadId;

        const { data: thread } = await supabase.from("threads").select("id, title").eq("id", threadId).maybeSingle();
        if (!thread) return new Response("Not found", { status: 404 });

        const lastUser = [...body.messages].reverse().find((m) => m.role === "user");
        if (lastUser) {
          await supabase.from("messages").insert({
            thread_id: threadId, user_id: userId, role: "user",
            parts: lastUser.parts as unknown as object,
          });
          if (thread.title === "New conversation") {
            const text = lastUser.parts.map((p) => (p.type === "text" ? p.text : "")).join(" ").slice(0, 60);
            if (text) await supabase.from("threads").update({ title: text }).eq("id", threadId);
          }
        }

        const gateway = createLovableAiGatewayProvider(LOVABLE_API_KEY);
        const model = gateway("google/gemini-3-flash-preview");

        const tools = {
          saveLink: tool({
            description: "Save a URL to the user's personal knowledge library. Use whenever the user shares or asks to remember any link (YouTube, GitHub, articles, docs, tutorials). Auto-generate concise title, 1-sentence summary, 2-5 lowercase tags.",
            inputSchema: z.object({
              url: z.string().url(), title: z.string().min(1).max(200),
              summary: z.string().min(1).max(400),
              tags: z.array(z.string().min(1).max(30)).min(1).max(8),
              notes: z.string().max(1000).optional(),
            }),
            execute: async ({ url, title, summary, tags, notes }) => {
              const platform = detectPlatform(url);
              const { data, error } = await supabase.from("links").insert({
                user_id: userId, thread_id: threadId, url, title, summary,
                description: summary, tags, notes: notes ?? null, platform,
              }).select("id, url, title, summary, tags, platform, notes").single();
              if (error) return { ok: false, error: error.message };
              return { ok: true, link: data };
            },
          }),
          searchLinks: tool({
            description: "Search the user's saved links. Matches title, summary, notes, tags, URL. Use when the user asks to find/recall/list/show saved resources.",
            inputSchema: z.object({
              query: z.string().min(1).max(200).optional(),
              platform: z.enum(["youtube","youtube-short","github","medium","docs","twitter","stackoverflow","web"]).optional(),
              tag: z.string().optional(),
              limit: z.number().int().min(1).max(50).default(10),
            }),
            execute: async ({ query, platform, tag, limit }) => {
              let q = supabase.from("links")
                .select("id, url, title, summary, tags, platform, notes, created_at")
                .order("created_at", { ascending: false }).limit(limit);
              if (platform) q = q.eq("platform", platform);
              if (tag) q = q.contains("tags", [tag]);
              if (query) {
                const like = `%${query}%`;
                q = q.or(`title.ilike.${like},summary.ilike.${like},notes.ilike.${like},url.ilike.${like}`);
              }
              const { data, error } = await q;
              if (error) return { ok: false, error: error.message, links: [] };
              return { ok: true, count: data?.length ?? 0, links: data ?? [] };
            },
          }),
        };

        const result = streamText({
          model, tools, stopWhen: stepCountIs(50),
          system:
            "You are LinkBrain AI — a friendly personal knowledge assistant that helps the user save and recall useful links (YouTube videos & shorts, GitHub repos, tutorials, docs, articles). " +
            "When the user shares ANY URL or asks to remember/save something, call the saveLink tool. Generate a concise title, 1-sentence summary, and 2-5 lowercase tags (include project context they mention, e.g. 'flask', 'crypto-bot', 'react'). " +
            "When the user asks to find, recall, list, or show saved resources, call searchLinks. Understand typos, slang ('yt short', 'that flask vid'), and paraphrasing. " +
            "Reply in natural conversational language. After a tool call, briefly confirm or summarize. Never invent links.",
          messages: await convertToModelMessages(body.messages),
        });

        return result.toUIMessageStreamResponse({
          originalMessages: body.messages,
          onFinish: async ({ messages }) => {
            const assistant = messages[messages.length - 1];
            if (!assistant || assistant.role !== "assistant") return;
            await supabase.from("messages").insert({
              thread_id: threadId, user_id: userId, role: "assistant",
              parts: assistant.parts as unknown as object,
            });
            await supabase.from("threads").update({ updated_at: new Date().toISOString() }).eq("id", threadId);
          },
        });
      },
    },
  },
});
