export type Platform = "youtube" | "youtube-short" | "github" | "medium" | "docs" | "twitter" | "stackoverflow" | "web";

export function detectPlatform(url: string): Platform {
  try {
    const u = new URL(url);
    const host = u.hostname.replace(/^www\./, "");
    if (host.includes("youtube.com") || host === "youtu.be") {
      if (u.pathname.includes("/shorts/")) return "youtube-short";
      return "youtube";
    }
    if (host.includes("github.com")) return "github";
    if (host.includes("medium.com")) return "medium";
    if (host.includes("twitter.com") || host === "x.com") return "twitter";
    if (host.includes("stackoverflow.com")) return "stackoverflow";
    if (host.includes("docs.") || host.endsWith(".dev") || u.pathname.startsWith("/docs")) return "docs";
    return "web";
  } catch {
    return "web";
  }
}

export function platformLabel(p: Platform): string {
  const map: Record<Platform, string> = {
    youtube: "YouTube",
    "youtube-short": "YouTube Short",
    github: "GitHub",
    medium: "Medium",
    docs: "Docs",
    twitter: "Twitter / X",
    stackoverflow: "Stack Overflow",
    web: "Web",
  };
  return map[p];
}