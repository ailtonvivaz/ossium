import type { FileNode, BranchInfo } from "./types";
import type { CodeMetrics } from "./code-analyzer";
import type { GeneratedAutomation } from "./automation-generator";
import type { GeneratedRefactor } from "./refactor-generator";
import type { AnalyzerTier } from "./tiers";
import type { CachedAnalysisResult } from "./server-cache";
import type { RepoMetadata } from "./github";
import { redactAiContentJson } from "./redact";

export type FileStats = {
  totalFiles: number;
  totalDirectories: number;
  languages: Record<string, number>;
};

export interface StreamEventMetadata {
  type: "metadata";
  data: {
    metadata: RepoMetadata;
    fileTree: FileNode[];
    fileStats: FileStats;
    branch: string;
    availableBranches: BranchInfo[];
  };
}

export interface StreamEventContent {
  type: "content";
  data: string;
}

export interface StreamEventError {
  type: "error";
  data: string;
}

export interface StreamEventDone {
  type: "done";
  success?: boolean;
}

export interface StreamEventScores {
  type: "scores";
  data: {
    overall: number;
    codeQuality: number;
    documentation: number;
    security: number;
    maintainability: number;
    testCoverage: number;
    dependencies: number;
    breakdown: Record<string, { score: number; factors: string[] }>;
  };
}

export interface StreamEventAutomations {
  type: "automations";
  data: GeneratedAutomation[];
}

export interface StreamEventRefactors {
  type: "refactors";
  data: GeneratedRefactor[];
}

export interface StreamEventTier {
  type: "tier";
  data: string;
}

export type StreamEvent =
  | StreamEventMetadata
  | StreamEventContent
  | StreamEventError
  | StreamEventDone
  | StreamEventScores
  | StreamEventAutomations
  | StreamEventRefactors
  | StreamEventTier;

const encoder = new TextEncoder();

export function encodeStreamEvent(event: StreamEvent): Uint8Array {
  return encoder.encode(`data: ${JSON.stringify(event)}\n\n`);
}

export function getStreamHeaders(rateLimitRemaining: number): HeadersInit {
  return {
    "Content-Type": "text/event-stream",
    "Cache-Control": "no-cache, no-store, must-revalidate",
    Connection: "keep-alive",
    "X-Content-Type-Options": "nosniff",
    "X-RateLimit-Remaining": String(rateLimitRemaining),
  };
}

interface PreComputedData {
  scores: StreamEventScores["data"];
  automations: GeneratedAutomation[];
  refactors: GeneratedRefactor[];
  metrics: CodeMetrics;
}

export type StreamCompleteResult = {
  success: boolean;
  aiContent: string;
};

/**
 * Live analysis stream.
 * - Free tier: buffers AI output and sends redacted JSON only (no premium field leakage).
 * - Premium: streams chunks as they arrive.
 * - onComplete only called when success is true.
 */
export function createAnalysisStream(
  metadata: RepoMetadata,
  fileTree: FileNode[],
  fileStats: FileStats,
  branch: string,
  availableBranches: BranchInfo[],
  textStream: AsyncIterable<string>,
  preComputed: PreComputedData,
  tier: AnalyzerTier = "free",
  onComplete?: (result: StreamCompleteResult) => void,
): ReadableStream {
  return new ReadableStream({
    async start(controller) {
      controller.enqueue(encodeStreamEvent({ type: "tier", data: tier }));

      controller.enqueue(
        encodeStreamEvent({
          type: "metadata",
          data: { metadata, fileTree, fileStats, branch, availableBranches },
        }),
      );

      controller.enqueue(
        encodeStreamEvent({ type: "scores", data: preComputed.scores }),
      );

      controller.enqueue(
        encodeStreamEvent({
          type: "automations",
          data: preComputed.automations,
        }),
      );

      controller.enqueue(
        encodeStreamEvent({
          type: "refactors",
          data: preComputed.refactors,
        }),
      );

      let success = false;
      const aiChunks: string[] = [];

      try {
        // Premium: stream tokens live.
        // Free: buffer only — send one redacted JSON at the end (no premium field leak).
        for await (const chunk of textStream) {
          aiChunks.push(chunk);
          if (tier === "premium") {
            controller.enqueue(
              encodeStreamEvent({ type: "content", data: chunk }),
            );
          }
        }

        const rawAi = aiChunks.join("");
        if (!rawAi.trim()) {
          throw new Error("Empty AI analysis content");
        }

        if (tier === "free") {
          // Single full payload, redacted at the server boundary
          controller.enqueue(
            encodeStreamEvent({
              type: "content",
              data: redactAiContentJson(rawAi, "free"),
            }),
          );
        }

        success = true;
      } catch (error) {
        console.error("Stream error:", error);
        controller.enqueue(
          encodeStreamEvent({
            type: "error",
            data:
              error instanceof Error ? error.message : "Stream interrupted",
          }),
        );
      }

      const rawAi = aiChunks.join("");

      controller.enqueue(encodeStreamEvent({ type: "done", success }));
      controller.close();

      if (success && rawAi.trim()) {
        // Always cache full AI for quality; free is redacted on serve
        onComplete?.({ success: true, aiContent: rawAi });
      } else {
        onComplete?.({ success: false, aiContent: "" });
      }
    },
  });
}

/**
 * Serve cached analysis. Always re-redact for free tier.
 */
export function createCachedAnalysisStream(
  cached: CachedAnalysisResult,
  tier: AnalyzerTier = "free",
): ReadableStream {
  return new ReadableStream({
    start(controller) {
      const send = (event: StreamEvent) =>
        controller.enqueue(encodeStreamEvent(event));

      send({ type: "tier", data: tier });
      send({
        type: "metadata",
        data: {
          metadata: cached.metadata,
          fileTree: cached.fileTree,
          fileStats: cached.fileStats,
          branch: cached.branch,
          availableBranches: cached.availableBranches,
        },
      });
      send({ type: "scores", data: cached.scores });
      send({ type: "automations", data: cached.automations });
      send({ type: "refactors", data: cached.refactors });

      if (cached.aiContent) {
        send({
          type: "content",
          data: redactAiContentJson(cached.aiContent, tier),
        });
      }

      send({ type: "done", success: true });
      controller.close();
    },
  });
}
