import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Copy, Check, ArrowLeft, Heart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";

export const Route = createFileRoute("/support")({
  component: SupportPage,
  head: () => ({
    meta: [
      { title: "Support the Project — LinkBrain AI" },
      { name: "description", content: "Support LinkBrain AI development with a crypto donation." },
    ],
  }),
});

const wallets = [
  { label: "EVM (Ethereum, Polygon, BSC, …)", address: "0xc7cf56f7a644b4940200fab9381220d146d79f03" },
  { label: "Solana", address: "7wLFteM1sHYmC1N4TUeDrVFuNTsXk6WHUvkL8CCbrzoD" },
];

function WalletCard({ label, address }: { label: string; address: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(address);
      setCopied(true);
      toast.success("Address copied");
      setTimeout(() => setCopied(false), 1500);
    } catch {
      toast.error("Could not copy");
    }
  };
  return (
    <Card className="hybrid-card">
      <CardHeader>
        <CardTitle className="text-base">{label}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <code className="block break-all rounded-md bg-muted/60 p-3 text-xs sm:text-sm">
          {address}
        </code>
        <Button onClick={copy} variant="outline" className="w-full gap-2">
          {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
          {copied ? "Copied" : "Copy address"}
        </Button>
      </CardContent>
    </Card>
  );
}

function SupportPage() {
  return (
    <main className="min-h-screen px-4 py-10">
      <div className="mx-auto w-full max-w-2xl">
        <Link
          to="/chat"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" /> Back
        </Link>
        <div className="mt-6 mb-8 text-center">
          <div className="mx-auto mb-3 flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary">
            <Heart className="size-6" />
          </div>
          <h1 className="text-3xl font-semibold tracking-tight">Support the Project</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            LinkBrain AI is built with care. Your support helps with development,
            hosting, and continuous improvements. Every contribution matters.
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {wallets.map((w) => (
            <WalletCard key={w.address} {...w} />
          ))}
        </div>
        <p className="mt-8 text-center text-xs text-muted-foreground">
          Thank you for keeping the project alive 💜
        </p>
      </div>
    </main>
  );
}