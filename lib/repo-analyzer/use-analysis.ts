"use client";

import { useCallback, useState, useRef, useEffect } from "react";
import {
  AnalysisResult,
  AnalysisStage,
  StreamingAnalysis,
} from "./types";
import { analysisStorage } from "./storage";
import { AnalyzerTier } from "./tiers";
import { redactAnalysisForTier } from "./redact";
import { parseAiAnalysisJson } from "./parse-ai-json";
import { datasite } from "@/lib/datasite";
import {
  filterFalseAutomations,
  filterFalseDocInsights,
} from "./filter-false-insights";

const GITHUB_URL_REGEX =
  /(?:https?:\/\/)?(?:www\.)?github\.com\/([^/\s?#]+\/[^/\s?#]+)/;
const SIMPLE_REPO_REGEX = /^([^/\s]+\/[^/\s]+)$/;

function extractRepoFullName(url: string): string | null {
  const match = url.match(GITHUB_URL_REGEX);
  if (match) return match[1].replace(/\.git$/, "");
  const simple = url.trim().match(SIMPLE_REPO_REGEX);
  return simple ? simple[1] : null;
}

const LOADING_MESSAGES = [
  "Scanning repository...",
  "Analyzing patterns...",
  "Checking architecture...",
  "Generating insights...",
  "Evaluating code quality...",
  "Building recommendations...",
  "Preparing results...",
  "Finalizing analysis...",
];

function asArray<T>(v: unknown): T[] {
  return Array.isArray(v) ? (v as T[]) : [];
}

function processFinalResult(
  aiContent: string,
  current: Partial<AnalysisResult>,
): Partial<AnalysisResult> {
  const data = parseAiAnalysisJson(aiContent);

  if (data) {
    const tree = current.fileTree;
    const insights = filterFalseDocInsights(
      asArray(data.insights) as AnalysisResult["insights"],
      tree,
    );
    const automations = filterFalseAutomations(
      (current.automations || []) as Parameters<
        typeof filterFalseAutomations
      >[0],
      tree,
    );

    return {
      ...current,
      summary: (data.summary as string) || current.summary || "",
      whatItDoes: (data.whatItDoes as string) || "",
      targetAudience: (data.targetAudience as string) || "",
      techStack: asArray<string>(data.techStack),
      howToRun: asArray<string>(data.howToRun),
      keyFolders: asArray(data.keyFolders),
      insights,
      coreFeatures: asArray(data.coreFeatures),
      keyConcepts: asArray(data.keyConcepts),
      designPatterns: asArray(data.designPatterns),
      architecture: asArray(data.architecture),
      dataFlow: (data.dataFlow as AnalysisResult["dataFlow"]) || {
        nodes: [],
        edges: [],
      },
      dependencyGraph: (data.dependencyGraph as AnalysisResult["dependencyGraph"]) || {
        nodes: [],
        edges: [],
      },
      diagrams: data.diagrams as AnalysisResult["diagrams"],
      scores: current.scores,
      automations,
      refactors: current.refactors,
    };
  }

  // Parse failed — keep scores/automations/refactors already streamed; do not wipe UI
  console.warn(
    "[RepoAnalyzer] Could not parse AI JSON; keeping precomputed fields. Content length:",
    aiContent?.length ?? 0,
  );

  return {
    ...current,
    summary:
      current.summary ||
      (aiContent?.trim()
        ? "AI narrative could not be fully parsed; scores and structure are still available."
        : "Analysis completed with scores and structure only."),
    insights: current.insights || [],
    coreFeatures: current.coreFeatures || [],
    keyConcepts: current.keyConcepts || [],
    designPatterns: current.designPatterns || [],
    architecture: current.architecture || [],
    dataFlow: current.dataFlow || { nodes: [], edges: [] },
    dependencyGraph: current.dependencyGraph || { nodes: [], edges: [] },
    scores: current.scores,
    automations: current.automations,
    refactors: current.refactors,
  };
}

const idleStatus: StreamingAnalysis = {
  stage: "idle",
  progress: 0,
  currentStep: "",
};

/**
 * Analysis stream hook. Server is authoritative for tier (via SSE "tier" event).
 * preferredTier only affects localStorage redaction before first stream event.
 */
export function useAnalysis(options?: {
  preferredTier?: AnalyzerTier;
}) {
  const preferredTier = options?.preferredTier;
  const [status, setStatus] = useState<StreamingAnalysis>(idleStatus);
  const [result, setResult] = useState<Partial<AnalysisResult> | null>(null);
  const [tier, setTier] = useState<AnalyzerTier>(preferredTier ?? "free");
  const [isCached, setIsCached] = useState(false);
  const [currentRepoUrl, setCurrentRepoUrl] = useState<string | null>(null);
  const [currentBranch, setCurrentBranch] = useState<string | undefined>();
  const abortRef = useRef<AbortController | null>(null);

  // Optimistic preferred tier only when idle (no active stream result).
  // Do not overwrite server stream tier after analysis starts.
  useEffect(() => {
    if (status.stage !== "idle" && status.stage !== "error") return;
    if (preferredTier === "premium" || preferredTier === "free") {
      setTier(preferredTier);
    }
  }, [preferredTier, status.stage]);

  const updateResult = useCallback((partial: Partial<AnalysisResult>) => {
    setResult((prev) => ({ ...prev, ...partial }));
  }, []);

  const analyze = useCallback(
    async (url: string, branch?: string, skipCache = false) => {
      const repoFullName = extractRepoFullName(url);
      if (!repoFullName) {
        setStatus({
          stage: "error",
          progress: 0,
          currentStep: "",
          error: "Invalid GitHub URL",
        });
        return;
      }

      abortRef.current?.abort();
      setCurrentRepoUrl(url);
      setCurrentBranch(branch);

      // Optimistic UI only — server SSE "tier" is authoritative for redaction
      const optimisticTier: AnalyzerTier =
        preferredTier === "premium" ? "premium" : "free";

      if (!skipCache) {
        const cached = analysisStorage.get(repoFullName, branch);
        // Drop known-bad cache entries from older parse bugs
        const summary = cached?.summary || "";
        const isBadCache =
          !!cached &&
          (summary === "Analysis completed." ||
            summary.startsWith("Analysis completed.") ||
            (summary.includes("Upgrade to Premium for full AI") &&
              !(cached.techStack && cached.techStack.length > 0)));

        // Premium users must not reuse free-redacted cache (missing insights/etc.)
        const isFreeStubForPremium =
          optimisticTier === "premium" &&
          !!cached &&
          !(cached.insights && cached.insights.length > 0) &&
          !(
            cached.dataFlow?.nodes &&
            cached.dataFlow.nodes.length > 0
          ) &&
          !(
            cached.dependencyGraph?.nodes &&
            cached.dependencyGraph.nodes.length > 0
          );

        if (cached && !isBadCache && !isFreeStubForPremium) {
          // Re-redact for optimistic tier; server will re-assert on live analysis
          setResult(redactAnalysisForTier(cached, optimisticTier));
          setIsCached(true);
          setTier(optimisticTier);
          setStatus({
            stage: "complete",
            progress: 100,
            currentStep: "Loaded from cache",
          });
          return;
        }
        if (cached && isBadCache) {
          analysisStorage.remove(repoFullName, branch);
        }
      }

      setIsCached(false);
      setStatus({
        stage: "fetching",
        progress: 5,
        currentStep: "Connecting...",
      });
      setResult(null);
      abortRef.current = new AbortController();

      try {
        const response = await fetch("/api/repo-analyzer/analyze", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ url, branch }),
          signal: abortRef.current.signal,
        });

        if (!response.ok) {
          const error = await response.json().catch(() => ({}));
          throw new Error(
            (error as { error?: string }).error || "Analysis failed",
          );
        }

        const reader = response.body?.getReader();
        if (!reader) throw new Error("No response body");

        const decoder = new TextDecoder();
        let buffer = "";
        let aiContent = "";
        let currentResult: Partial<AnalysisResult> = {};
        // Server SSE tier is the only source of truth for redaction
        let streamTier: AnalyzerTier = "free";

        setStatus({
          stage: "fetching",
          progress: 15,
          currentStep: "Fetching data...",
        });

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n\n");
          buffer = lines.pop() || "";

          for (const line of lines) {
            if (!line.startsWith("data: ")) continue;
            try {
              const data = JSON.parse(line.slice(6));

              switch (data.type as string) {
                case "tier": {
                  // Server is authoritative — never upgrade free stream to premium
                  // based on client session (prevents skipping re-redaction).
                  streamTier =
                    data.data === "premium" ? "premium" : "free";
                  setTier(streamTier);
                  break;
                }
                case "metadata": {
                  const {
                    metadata,
                    fileTree,
                    fileStats,
                    branch: b,
                    availableBranches,
                  } = data.data;
                  currentResult = {
                    metadata,
                    fileTree,
                    fileStats,
                    branch: b,
                    availableBranches,
                  };
                  setCurrentBranch(b);
                  updateResult(currentResult);
                  setStatus({
                    stage: "analyzing",
                    progress: 20,
                    currentStep: `Analyzing ${b}...`,
                  });
                  break;
                }
                case "scores":
                  currentResult = { ...currentResult, scores: data.data };
                  updateResult(currentResult);
                  setStatus({
                    stage: "analyzing",
                    progress: 30,
                    currentStep: "Scores ready...",
                  });
                  break;
                case "automations":
                  currentResult = {
                    ...currentResult,
                    automations: data.data,
                  };
                  updateResult(currentResult);
                  setStatus({
                    stage: "analyzing",
                    progress: 40,
                    currentStep: "Automations ready...",
                  });
                  break;
                case "refactors":
                  currentResult = {
                    ...currentResult,
                    refactors: data.data,
                  };
                  updateResult(currentResult);
                  setStatus({
                    stage: "analyzing",
                    progress: 50,
                    currentStep: "Refactors ready...",
                  });
                  break;
                case "content": {
                  // Free: server sends one full redacted JSON (replace).
                  // Premium: live token chunks (append).
                  // Always treat as free-replace until tier event says premium
                  // (tier is first event, but be defensive).
                  if (streamTier === "free") {
                    aiContent = data.data;
                  } else {
                    aiContent += data.data;
                  }
                  const len = aiContent.length;
                  const contentProgress = 50 + 48 * (1 - Math.exp(-len / 4000));
                  const msgIdx = Math.min(
                    Math.floor(len / 600),
                    LOADING_MESSAGES.length - 1,
                  );
                  setStatus({
                    stage: "analyzing",
                    progress: Math.min(contentProgress, 98),
                    currentStep: LOADING_MESSAGES[msgIdx],
                  });
                  break;
                }
                case "error":
                  throw new Error(data.data);
                case "done": {
                  if (data.success === false) {
                    throw new Error("Analysis failed");
                  }
                  // Server already redacted free-tier AI JSON; client re-redacts for defense-in-depth
                  const final = redactAnalysisForTier(
                    processFinalResult(aiContent, currentResult),
                    streamTier,
                  );
                  updateResult(final);
                  if (currentResult.metadata?.fullName) {
                    analysisStorage.set(
                      currentResult.metadata.fullName,
                      final as AnalysisResult,
                      currentResult.branch,
                    );
                  }
                  setStatus({
                    stage: "complete",
                    progress: 100,
                    currentStep: "Complete!",
                  });
                  datasite.track("feature_used");
                  break;
                }
              }
            } catch (e) {
              if (
                e instanceof Error &&
                (e.message === "Stream interrupted" || dataIsError(e))
              ) {
                throw e;
              }
            }
          }
        }
      } catch (error) {
        if (error instanceof Error && error.name === "AbortError") return;
        setStatus({
          stage: "error",
          progress: 0,
          currentStep: "",
          error: error instanceof Error ? error.message : "Analysis failed",
        });
      } finally {
        abortRef.current = null;
      }
    },
    [updateResult, preferredTier],
  );

  const analyzeBranch = useCallback(
    async (branch: string) => {
      if (currentRepoUrl) await analyze(currentRepoUrl, branch, true);
    },
    [currentRepoUrl, analyze],
  );

  const refresh = useCallback(async () => {
    if (!currentRepoUrl) return;
    const name = extractRepoFullName(currentRepoUrl);
    if (name) analysisStorage.remove(name, currentBranch);
    setIsCached(false);
    await analyze(currentRepoUrl, currentBranch, true);
  }, [currentRepoUrl, currentBranch, analyze]);

  const reset = useCallback(() => {
    abortRef.current?.abort();
    setStatus(idleStatus);
    setResult(null);
    setIsCached(false);
    setCurrentRepoUrl(null);
    setCurrentBranch(undefined);
  }, []);

  const stage = status.stage as AnalysisStage;
  const isLoading =
    stage === "fetching" || stage === "parsing" || stage === "analyzing";
  const isComplete = stage === "complete";
  const hasError = stage === "error";
  const isIdle = stage === "idle";

  // For FeatureGates: prefer stream-confirmed tier once set; preferred is optimistic only
  // Never elevate free stream data based on preferred alone after a free streamTier.
  const effectiveTier: AnalyzerTier =
    tier === "premium" || tier === "free"
      ? tier
      : preferredTier === "premium"
        ? "premium"
        : "free";

  return {
    analyze,
    analyzeBranch,
    refresh,
    reset,
    status,
    result,
    tier: effectiveTier,
    setTier,
    isLoading,
    isComplete,
    hasError,
    isIdle,
    isCached,
    currentRepoUrl,
    currentBranch,
  };
}

function dataIsError(e: Error): boolean {
  return (
    e.message.includes("limit") ||
    e.message.includes("failed") ||
    e.message.includes("Invalid") ||
    e.message.includes("not found") ||
    e.message.includes("Authentication") ||
    e.message.includes("Daily")
  );
}
