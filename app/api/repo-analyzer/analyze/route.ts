import {
  fetchRepoMetadata,
  fetchRepoTree,
  fetchImportantFiles,
  fetchRepoBranches,
  calculateFileStats,
  createCompactTreeString,
} from "@/lib/repo-analyzer/github";
import { isOpenRouterConfigured, streamAnalysisCompletion } from "@/lib/repo-analyzer/openrouter";
import {
  checkBurstRateLimit,
  getAnalyzerClientIp,
  recordAnalysisRequest,
  cleanupOldRequests,
} from "@/lib/repo-analyzer/rate-limit";
import {
  getAnalyzerAccess,
  getTodayAnalysisCount,
} from "@/lib/repo-analyzer/access";
import {
  parseRequestBody,
  validateAndParseUrl,
} from "@/lib/repo-analyzer/request-validators";
import { buildPrompt, prepareFilesContent } from "@/lib/repo-analyzer/prompt-builder";
import {
  createAnalysisStream,
  createCachedAnalysisStream,
  getStreamHeaders,
} from "@/lib/repo-analyzer/stream-handler";
import {
  analyzeCodeMetrics,
  calculateScores,
} from "@/lib/repo-analyzer/code-analyzer";
import { generateAutomations } from "@/lib/repo-analyzer/automation-generator";
import { generateRefactors } from "@/lib/repo-analyzer/refactor-generator";
import { analysisResultCache } from "@/lib/repo-analyzer/server-cache";
import { getAnalyzerTierLimits } from "@/lib/repo-analyzer/tiers";
import { getSession } from "@/lib/session";

const MAX_BODY_SIZE = 10 * 1024;
const inFlightRequests = new Map<string, Promise<void>>();

export async function POST(request: Request) {
  const session = await getSession();
  if (!session?.user) {
    return Response.json({ error: "Authentication required" }, { status: 401 });
  }

  if (!isOpenRouterConfigured()) {
    return Response.json(
      { error: "Server is not properly configured (OPENROUTER_API_KEY)." },
      { status: 503 },
    );
  }

  const clientIP = getAnalyzerClientIp(request);

  const burst = checkBurstRateLimit(clientIP);
  if (!burst.allowed) {
    return Response.json(
      { error: "Too many requests. Please try again later." },
      { status: 429, headers: { "Retry-After": "60" } },
    );
  }

  let access: Awaited<ReturnType<typeof getAnalyzerAccess>>;
  try {
    access = await getAnalyzerAccess(request);
  } catch (err) {
    const isPrem = false;
    const tier = "premium" as const; // Legacy full-feature processing mode.
    const limits = getAnalyzerTierLimits(tier);
    access = {
      userId: session.user.id ?? null,
      isAuthenticated: true,
      isPremium: isPrem,
      tier,
      remaining: 0,
      limit: limits.dailyAnalyses,
      allowed: false,
      features: limits.features,
    };
    if (!access.allowed) {
      return Response.json(
        {
          error:
            "Unable to verify daily usage. Please try again in a moment.",
          code: "USAGE_CHECK_FAILED",
        },
        { status: 503 },
      );
    }
  }

  if (!access.allowed) {
    const upgradeMsg = "Daily analysis limit reached.";
    return Response.json(
      {
        error: upgradeMsg,
        code: "DAILY_LIMIT_REACHED",
        limit: access.limit,
        remaining: 0,
        tier: access.tier,
      },
      { status: 429 },
    );
  }

  try {
    const contentLength = request.headers.get("content-length");
    if (contentLength && parseInt(contentLength) > MAX_BODY_SIZE) {
      return Response.json({ error: "Request body too large" }, { status: 413 });
    }

    const rawBody = await request.text();
    if (rawBody.length > MAX_BODY_SIZE) {
      return Response.json({ error: "Request body too large" }, { status: 413 });
    }

    let body: unknown;
    try {
      body = JSON.parse(rawBody);
    } catch {
      return Response.json(
        { error: "Invalid JSON in request body" },
        { status: 400 },
      );
    }

    const parsedBody = parseRequestBody(body);
    const { owner, repo } = validateAndParseUrl(parsedBody.url);
    const repoUrl = `https://github.com/${owner}/${repo}`;

    // Reserve daily quota at accept (before GitHub/AI work) to prevent concurrent
    // free-tier TOCTOU and abort-before-record evasion.
    const reserved = await recordAnalysisRequest(
      clientIP,
      repoUrl,
      access.userId,
    );
    if (!reserved) {
      return Response.json(
        { error: "Unable to record analysis usage. Please try again in a moment.", code: "USAGE_RECORD_FAILED" },
        { status: 503 },
      );
    } else {
      // After insert, reject free-tier races that pushed past the daily cap.
      // (e.g. remaining was 1, two concurrent inserts → count can be limit+1)
      const { count: usedAfter, ok } = await getTodayAnalysisCount(
        access.userId,
        clientIP,
      );
      if (ok && usedAfter > access.limit) {
        return Response.json(
          {
            error:
              "Daily analysis limit reached.",
            code: "DAILY_LIMIT_REACHED",
            limit: access.limit,
            remaining: 0,
            tier: access.tier,
          },
          { status: 429 },
        );
      }
    }

    const metadata = await fetchRepoMetadata(owner, repo);
    const targetBranch = parsedBody.branch || metadata.defaultBranch;
    const analysisCacheKey = `${owner}/${repo}:${targetBranch}`;

    const cachedResult = analysisResultCache.get(analysisCacheKey);
    if (cachedResult) {
      const cachedStream = createCachedAnalysisStream(
        cachedResult,
        access.tier,
      );
      return new Response(cachedStream, {
        headers: getStreamHeaders(burst.remaining),
      });
    }

    const inFlight = inFlightRequests.get(analysisCacheKey);
    if (inFlight) {
      try {
        await inFlight;
        const afterWait = analysisResultCache.get(analysisCacheKey);
        if (afterWait) {
          const cachedStream = createCachedAnalysisStream(
            afterWait,
            access.tier,
          );
          return new Response(cachedStream, {
            headers: getStreamHeaders(burst.remaining),
          });
        }
      } catch {
        // First request failed — proceed with our own analysis
      }
    }

    const [tree, branches] = await Promise.all([
      fetchRepoTree(owner, repo, targetBranch),
      fetchRepoBranches(owner, repo, metadata.defaultBranch),
    ]);

    const importantFiles = await fetchImportantFiles(
      owner,
      repo,
      targetBranch,
      tree,
    );

    const codeMetrics = analyzeCodeMetrics(tree, importantFiles);
    const calculatedScores = calculateScores(codeMetrics);

    const generatedAutomations = generateAutomations(codeMetrics);
    const generatedRefactors = generateRefactors(codeMetrics);

    const fileStats = calculateFileStats(tree);
    const compactTree = createCompactTreeString(tree, 80);
    const filesContent = prepareFilesContent(importantFiles, 18, 5000);

    const prompt = buildPrompt(
      {
        metadata,
        fileStats,
        compactTree,
        filesContent,
        branch: targetBranch,
        importantFiles,
        tree,
      },
      codeMetrics,
      calculatedScores,
    );

    const aiContentChunks: string[] = [];
    let resolveInFlight: () => void;
    let rejectInFlight: (err: Error) => void;
    const inFlightPromise = new Promise<void>((resolve, reject) => {
      resolveInFlight = resolve;
      rejectInFlight = reject;
    });
    inFlightRequests.set(analysisCacheKey, inFlightPromise);

    const cachingTextStream = (async function* () {
      try {
        for await (const chunk of streamAnalysisCompletion(prompt)) {
          aiContentChunks.push(chunk);
          yield chunk;
        }
      } catch (err) {
        rejectInFlight!(err instanceof Error ? err : new Error(String(err)));
        inFlightRequests.delete(analysisCacheKey);
        throw err;
      }
    })();

    const stream = createAnalysisStream(
      metadata,
      tree,
      fileStats,
      targetBranch,
      branches,
      cachingTextStream,
      {
        scores: calculatedScores,
        automations: generatedAutomations,
        refactors: generatedRefactors,
        metrics: codeMetrics,
      },
      access.tier,
      (result) => {
        if (!result.success) {
          rejectInFlight!(new Error("Analysis stream failed"));
          inFlightRequests.delete(analysisCacheKey);
          return;
        }

        // Quota already reserved at accept; only cache full AI on success
        analysisResultCache.set(analysisCacheKey, {
          metadata,
          fileTree: tree,
          fileStats,
          branch: targetBranch,
          availableBranches: branches,
          scores: calculatedScores,
          automations: generatedAutomations,
          refactors: generatedRefactors,
          aiContent: result.aiContent || aiContentChunks.join(""),
          tier: "full",
        });

        if (Math.random() < 0.01) {
          cleanupOldRequests().catch((err) =>
            console.error("Failed to cleanup old requests:", err),
          );
        }

        resolveInFlight!();
        inFlightRequests.delete(analysisCacheKey);
      },
    );

    return new Response(stream, {
      headers: getStreamHeaders(burst.remaining),
    });
  } catch (error) {
    console.error("Analysis error:", error);
    const isOperational =
      error instanceof Error &&
      (error.message.includes("not found") ||
        error.message.includes("rate limit") ||
        error.message.includes("Invalid") ||
        error.message.includes("Authentication"));

    const message =
      isOperational && error instanceof Error
        ? error.message
        : "Analysis failed. Please try again.";

    return Response.json({ error: message }, { status: 500 });
  }
}

export async function GET() {
  return Response.json({
    status: "ok",
    timestamp: new Date().toISOString(),
  });
}
