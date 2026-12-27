"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  Check,
  Copy,
  Download,
  FileDown,
  GitBranch,
  Image as ImageIcon,
  Link2,
  Loader2,
  Share2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { ctaPrimaryClass, ctaSecondaryClass } from "@/lib/theme/cta-buttons";
import type { AnalysisResult } from "@/lib/repo-analyzer/types";
import type { AnalyzerTier } from "@/lib/repo-analyzer/tiers";
import {
  createShareData,
  downloadAsImage,
  generateShareUrl,
  copyToClipboard,
  redirectToTwitter,
  redirectToLinkedIn,
} from "@/lib/repo-analyzer/share";
import {
  ShareCard,
  CARD_SCALE,
  CARD_SIZE_LABEL,
} from "@/components/repo-analyzer/share-card";

interface ShareModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  result: Partial<AnalysisResult>;
  tier?: AnalyzerTier;
}

export function ShareModal({
  open,
  onOpenChange,
  result,
  tier = "free",
}: ShareModalProps) {
  const [copied, setCopied] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [downloadSuccess, setDownloadSuccess] = useState(false);
  const [downloadingPDF, setDownloadingPDF] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [mounted, setMounted] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);

  const shareData = useMemo(() => createShareData(result), [result]);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 767px)");
    const update = () => setIsMobile(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onOpenChange(false);
    };
    const prevOverflow = document.body.style.overflow;
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [open, onOpenChange]);

  const handleCopyLink = useCallback(async () => {
    if (!shareData) return;
    const ok = await copyToClipboard(generateShareUrl(shareData));
    if (ok) {
      setCopied(true);
      toast.success("Link copied");
      setTimeout(() => setCopied(false), 2000);
    } else toast.error("Copy failed");
  }, [shareData]);

  const handleDownload = useCallback(async () => {
    if (!cardRef.current || !shareData) return;
    setDownloading(true);
    try {
      const name = `ossium-${shareData.repoName.toLowerCase().replace(/\s+/g, "-")}${
        shareData.branch ? `-${shareData.branch}` : ""
      }`;
      const ok = await downloadAsImage(cardRef.current, name);
      if (ok) {
        setDownloadSuccess(true);
        toast.success("PNG downloaded");
        setTimeout(() => setDownloadSuccess(false), 2500);
      } else {
        toast.error("Image export failed");
      }
    } finally {
      setDownloading(false);
    }
  }, [shareData]);

  const handleDownloadPDF = useCallback(async () => {
    if (!result.metadata) return;
    setDownloadingPDF(true);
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
      a.download = `${result.metadata.name || "repo"}-analysis.pdf`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success("PDF downloaded");
    } catch (err) {
      console.error(err);
      toast.error("PDF export failed");
    } finally {
      setDownloadingPDF(false);
    }
  }, [result, tier]);

  if (!open || !shareData || !mounted) return null;

  const scale = isMobile ? CARD_SCALE.mobile : CARD_SCALE.desktop;

  const modal = (
    <div
      className="fixed inset-0 z-[9999] flex items-end sm:items-center justify-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-modal-title"
    >
      {/* Backdrop — fully covers page so analysis never peeks through */}
      <button
        type="button"
        className="absolute inset-0 bg-black/80 backdrop-blur-[2px]"
        aria-label="Close share modal"
        onClick={() => onOpenChange(false)}
      />

      <div
        className={cn(
          "relative z-10 flex flex-col w-full bg-[#0E0F10] border border-neutral-800 shadow-2xl overflow-hidden",
          // Mobile: bottom sheet, fixed viewport height so nothing spills under analysis
          "max-h-[min(92dvh,100%)] h-auto rounded-t-2xl",
          // Desktop: centered dialog
          "sm:max-h-[min(85vh,900px)] sm:h-[min(85vh,900px)] sm:max-w-3xl lg:max-w-5xl sm:rounded-xl sm:border",
        )}
      >
        {/* Header — always on top */}
        <div className="px-4 sm:px-6 py-3 sm:py-4 border-b border-neutral-800 bg-[#141414] shrink-0 flex items-start gap-3">
          <div className="p-2 rounded-xl bg-[#006239]/20 shrink-0">
            <Share2 className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-400" />
          </div>
          <div className="min-w-0 flex-1">
            <h2
              id="share-modal-title"
              className="text-sm sm:text-lg font-semibold text-white tracking-tight"
            >
              Share Your Analysis
            </h2>
            <div className="flex items-center gap-2 mt-0.5 flex-wrap">
              <p className="text-[11px] sm:text-sm text-neutral-400 truncate max-w-full">
                Card for{" "}
                <span className="font-medium text-neutral-200">
                  {shareData.repoFullName}
                </span>
              </p>
              {shareData.branch && (
                <span className="inline-flex items-center gap-1 text-[10px] px-1.5 h-5 rounded border border-neutral-700 text-neutral-400 shrink-0">
                  <GitBranch className="w-2.5 h-2.5" />
                  {shareData.branch}
                </span>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="p-1.5 rounded-md text-neutral-400 hover:text-white hover:bg-neutral-800 transition-colors shrink-0"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body: one scroll region on mobile; split panes on desktop */}
        <div
          className={cn(
            "flex min-h-0 flex-1 overflow-hidden",
            "flex-col md:flex-row",
          )}
        >
          <div className="flex flex-col min-h-0 md:flex-1 border-b md:border-b-0 md:border-r border-neutral-800 md:min-h-0">
            <div className="px-3 py-2 border-b border-neutral-800 shrink-0 text-center">
              <span className="text-[11px] sm:text-xs text-neutral-500 font-medium">
                Card preview
              </span>
            </div>

            {/* Preview scroll — clips scaled card so it never bleeds under analysis */}
            <div className="flex-1 min-h-[180px] max-h-[42dvh] md:max-h-none overflow-auto scrollbar-custom bg-[#0a0a0a]">
              <div className="flex items-start sm:items-center justify-center p-3 sm:p-6 min-h-full">
                <div
                  className="will-change-transform"
                  style={{
                    transform: `scale(${scale})`,
                    transformOrigin: "top center",
                  }}
                >
                  <ShareCard ref={cardRef} data={shareData} />
                </div>
              </div>
            </div>
          </div>

          {/* Actions — scrollable, always within modal (never behind page) */}
          <div className="w-full md:w-72 lg:w-80 shrink-0 min-h-0 md:h-full overflow-y-auto scrollbar-custom bg-[#0E0F10] border-t md:border-t-0 border-neutral-800">
            <div className="p-4 sm:p-5 space-y-4 sm:space-y-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
              <ActionBlock
                icon={<ImageIcon className="w-4 h-4 text-neutral-400" />}
                title="Download Image"
              >
                <button
                  type="button"
                  onClick={() => void handleDownload()}
                  disabled={downloading}
                  className={cn(
                    ctaPrimaryClass,
                    "w-full h-11",
                    downloadSuccess && "bg-emerald-600 hover:bg-emerald-600",
                  )}
                >
                  {downloading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Generating...
                    </>
                  ) : downloadSuccess ? (
                    <>
                      <Check className="w-4 h-4" />
                      Downloaded!
                    </>
                  ) : (
                    <>
                      <Download className="w-4 h-4" />
                      Download PNG
                    </>
                  )}
                </button>
                <p className="text-[11px] text-neutral-500 mt-2 text-center">
                  High resolution (2x) · PNG format
                </p>
              </ActionBlock>

              <div className="h-px bg-neutral-800" />

              <ActionBlock
                icon={<FileDown className="w-4 h-4 text-neutral-400" />}
                title="Export Report"
              >
                <button
                  type="button"
                  onClick={() => void handleDownloadPDF()}
                  disabled={downloadingPDF}
                  className={cn(ctaSecondaryClass, "w-full h-10")}
                >
                  {downloadingPDF ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Generating PDF...
                    </>
                  ) : (
                    <>
                      <FileDown className="w-4 h-4" />
                      Download PDF Report
                    </>
                  )}
                </button>
              </ActionBlock>

              <div className="h-px bg-neutral-800" />

              <ActionBlock
                icon={<Link2 className="w-4 h-4 text-neutral-400" />}
                title="Share Link"
              >
                <button
                  type="button"
                  onClick={() => void handleCopyLink()}
                  className={cn(
                    ctaSecondaryClass,
                    "w-full h-10",
                    copied && "border border-emerald-500/40 text-emerald-400",
                  )}
                >
                  {copied ? (
                    <>
                      <Check className="w-4 h-4" />
                      Copied!
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4" />
                      Copy Link
                    </>
                  )}
                </button>
              </ActionBlock>

              <div className="h-px bg-neutral-800" />

              <ActionBlock
                icon={<Share2 className="w-4 h-4 text-neutral-400" />}
                title="Share on Social"
              >
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => redirectToTwitter(shareData)}
                    className={cn(ctaSecondaryClass, "h-10 text-xs")}
                  >
                    Twitter / X
                  </button>
                  <button
                    type="button"
                    onClick={() => redirectToLinkedIn(shareData)}
                    className={cn(ctaSecondaryClass, "h-10 text-xs")}
                  >
                    LinkedIn
                  </button>
                </div>
              </ActionBlock>

              <div className="flex items-center justify-between text-[11px] text-neutral-500 pt-1">
                <span>Card size:</span>
                <span className="font-mono px-2 py-0.5 rounded bg-neutral-800 text-neutral-300">
                  {CARD_SIZE_LABEL}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  return createPortal(modal, document.body);
}

function ActionBlock({
  icon,
  title,
  children,
}: {
  icon: React.ReactNode;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <h3 className="flex items-center gap-2 text-sm font-medium text-white mb-3">
        {icon}
        {title}
      </h3>
      {children}
    </div>
  );
}
