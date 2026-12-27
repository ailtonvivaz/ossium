"use client";

import { useState } from "react";
import {
  Copy,
  FileText,
  FileDown,
  Check,
  Loader2,
  Share2,
} from "lucide-react";
import { toast } from "sonner";
import { ctaPrimaryClass, ctaSecondaryClass } from "@/lib/theme/cta-buttons";
import { cn } from "@/lib/utils";
import type { AnalysisResult } from "@/lib/repo-analyzer/types";
import {
  analysisToMarkdown,
  analysisToPlainText,
  copyToClipboard,
} from "@/lib/repo-analyzer/export-markdown";
import {
  AnalyzerTier,
  canAccessAnalyzerFeature,
} from "@/lib/repo-analyzer/tiers";
import { ShareModal } from "@/components/repo-analyzer/ShareModal";

interface ExportActionsProps {
  result: Partial<AnalysisResult>;
  tier: AnalyzerTier;
}

export function ExportActions({ result, tier }: ExportActionsProps) {
  const [busy, setBusy] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const [shareOpen, setShareOpen] = useState(false);

  const canMd = canAccessAnalyzerFeature(tier, "downloadMarkdown");
  const canText = canAccessAnalyzerFeature(tier, "downloadText");
  const canPdf = canAccessAnalyzerFeature(tier, "downloadPdf");
  const canShare = canAccessAnalyzerFeature(tier, "shareCard");

  const flashCopied = (key: string) => {
    setCopied(key);
    setTimeout(() => setCopied(null), 2000);
  };

  const handleCopyMarkdown = async () => {
    if (!canMd) return;
    const ok = await copyToClipboard(analysisToMarkdown(result, tier));
    if (ok) {
      flashCopied("md");
      toast.success("Markdown copied");
    } else toast.error("Copy failed");
  };

  const handleCopyText = async () => {
    if (!canText) return;
    const ok = await copyToClipboard(analysisToPlainText(result, tier));
    if (ok) {
      flashCopied("text");
      toast.success("Plain text copied");
    } else toast.error("Copy failed");
  };

  const handlePdf = async () => {
    if (!canPdf) return;
    setBusy("pdf");
    try {
      const { generatePDFReport } = await import(
        "@/lib/repo-analyzer/pdf-export"
      );
      const { redactAnalysisForTier } = await import(
        "@/lib/repo-analyzer/redact"
      );
      const safe = redactAnalysisForTier(
        result as AnalysisResult,
        tier,
      ) as AnalysisResult;
      const blob = await generatePDFReport(safe);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${result.metadata?.name || "repo"}-analysis.pdf`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success("PDF downloaded");
    } catch (err) {
      console.error(err);
      toast.error("PDF export failed");
    } finally {
      setBusy(null);
    }
  };

  return (
    <>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={handleCopyMarkdown}
          disabled={!canMd}
          className={cn(ctaSecondaryClass, "h-9 text-xs px-3")}
          title="Copy as Markdown"
        >
          {copied === "md" ? (
            <Check className="w-3.5 h-3.5" />
          ) : (
            <Copy className="w-3.5 h-3.5" />
          )}
          Markdown
        </button>
        <button
          type="button"
          onClick={handleCopyText}
          disabled={!canText}
          className={cn(ctaSecondaryClass, "h-9 text-xs px-3")}
        >
          {copied === "text" ? (
            <Check className="w-3.5 h-3.5" />
          ) : (
            <FileText className="w-3.5 h-3.5" />
          )}
          Plain Text
        </button>
        <button
          type="button"
          onClick={() => void handlePdf()}
          disabled={busy === "pdf" || !canPdf}
          className={cn(ctaSecondaryClass, "h-9 text-xs px-3")}
          title="Download PDF"
        >
          {busy === "pdf" ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <FileDown className="w-3.5 h-3.5" />
          )}
          PDF
        </button>
        <button
          type="button"
          onClick={() => setShareOpen(true)}
          disabled={!canShare || !result.metadata}
          className={cn(ctaPrimaryClass, "h-9 text-xs px-3")}
          title="Share card with live preview"
        >
          <Share2 className="w-3.5 h-3.5" />
          Share Card
        </button>
      </div>

      <ShareModal
        open={shareOpen}
        onOpenChange={setShareOpen}
        result={result}
        tier={tier}
      />
    </>
  );
}
