"use client";

import { useState } from "react";
import { Check, Copy, Terminal } from "lucide-react";
import { toast } from "sonner";
import OssCard from "@/components/ui/OssCard";
import { cn } from "@/lib/utils";

function isComment(line: string): boolean {
  const t = line.trim();
  return t.startsWith("#") || t.startsWith("//") || t.startsWith("/*");
}

function isEmpty(line: string): boolean {
  return !line.trim();
}

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.left = "-9999px";
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand("copy");
      document.body.removeChild(ta);
      return ok;
    } catch {
      return false;
    }
  }
}

function CmdLine({
  line,
  index,
}: {
  line: string;
  index: number;
}) {
  const [copied, setCopied] = useState(false);
  const comment = isComment(line);
  const empty = isEmpty(line);

  const handleCopy = async () => {
    const ok = await copyText(line.trim());
    if (ok) {
      setCopied(true);
      toast.success("Command copied");
      setTimeout(() => setCopied(false), 1500);
    } else {
      toast.error("Copy failed");
    }
  };

  if (empty) {
    return <div className="h-2" aria-hidden />;
  }

  if (comment) {
    return (
      <div className="flex items-start gap-2 px-3 py-1.5 select-text">
        <span className="text-neutral-600 font-mono text-[11px] shrink-0 w-4 text-right tabular-nums opacity-50">
          {index + 1}
        </span>
        <span className="text-[12px] sm:text-[13px] font-mono text-neutral-500 italic leading-relaxed break-all">
          {line}
        </span>
      </div>
    );
  }

  return (
    <div
      className={cn(
        "group flex items-start gap-2 px-3 py-1.5 rounded-md",
        "hover:bg-emerald-500/[0.04] transition-colors",
      )}
    >
      <span className="text-neutral-600 font-mono text-[11px] shrink-0 w-4 text-right tabular-nums pt-0.5 opacity-60">
        {index + 1}
      </span>
      <span className="text-emerald-500/80 font-mono text-[12px] sm:text-[13px] shrink-0 pt-0.5 select-none">
        $
      </span>
      <code className="flex-1 min-w-0 text-[12px] sm:text-[13px] font-mono text-emerald-100/90 leading-relaxed break-all">
        {line}
      </code>
      <button
        type="button"
        onClick={() => void handleCopy()}
        className={cn(
          "shrink-0 p-1.5 rounded-md border border-transparent",
          "text-neutral-500 hover:text-white hover:bg-neutral-800 hover:border-neutral-700/60",
          "opacity-0 group-hover:opacity-100 focus:opacity-100 transition-all",
          "sm:opacity-70 sm:group-hover:opacity-100",
        )}
        title="Copy command"
        aria-label="Copy command"
      >
        {copied ? (
          <Check className="w-3.5 h-3.5 text-emerald-400" />
        ) : (
          <Copy className="w-3.5 h-3.5" />
        )}
      </button>
    </div>
  );
}

export function HowToRun({ steps }: { steps: string[] }) {
  const [copiedAll, setCopiedAll] = useState(false);
  const lines = steps.filter((s) => s != null && String(s).length > 0);

  if (!lines.length) return null;

  const runnable = lines.filter((l) => !isComment(l) && !isEmpty(l));

  const handleCopyAll = async () => {
    const script = runnable.join("\n");
    const ok = await copyText(script);
    if (ok) {
      setCopiedAll(true);
      toast.success("All commands copied");
      setTimeout(() => setCopiedAll(false), 1500);
    } else {
      toast.error("Copy failed");
    }
  };

  return (
    <OssCard className="p-0 overflow-hidden">
      <div className="flex items-center justify-between gap-3 px-4 sm:px-5 py-3 border-b border-neutral-800/80 bg-neutral-900/40">
        <div className="flex items-center gap-2 min-w-0">
          <div className="flex items-center justify-center w-7 h-7 rounded-md bg-emerald-500/10 border border-emerald-500/20">
            <Terminal className="w-3.5 h-3.5 text-emerald-400" />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-white">How to run</h3>
            <p className="text-[11px] text-neutral-500 truncate">
              Install &amp; start from project manifests
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => void handleCopyAll()}
          className={cn(
            "inline-flex items-center gap-1.5 h-8 px-2.5 rounded-md text-[11px] font-medium shrink-0",
            "border border-neutral-700/60 bg-neutral-900/80 text-neutral-300",
            "hover:text-white hover:border-neutral-600 hover:bg-neutral-800 transition-colors",
          )}
        >
          {copiedAll ? (
            <Check className="w-3.5 h-3.5 text-emerald-400" />
          ) : (
            <Copy className="w-3.5 h-3.5" />
          )}
          {copiedAll ? "Copied" : "Copy all"}
        </button>
      </div>

      <div className="px-3 sm:px-4 py-2 border-b border-neutral-800/50 bg-[#0a0a0a]">
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-red-500/70" />
          <span className="w-2.5 h-2.5 rounded-full bg-yellow-500/70" />
          <span className="w-2.5 h-2.5 rounded-full bg-green-500/70" />
          <span className="ml-2 text-[10px] font-mono text-neutral-600 truncate">
            terminal — setup
          </span>
        </div>
      </div>

      <div className="bg-[#070707] py-2 sm:py-2.5 overflow-x-auto scrollbar-custom">
        {lines.map((line, i) => (
          <CmdLine key={`${i}-${line.slice(0, 24)}`} line={line} index={i} />
        ))}
      </div>
    </OssCard>
  );
}
