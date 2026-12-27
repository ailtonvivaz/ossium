import type { AnalyzerTier } from "./tiers";
import { canAccessAnalyzerFeature } from "./tiers";
import type { AnalysisResult } from "./types";
import { parseAiAnalysisJson } from "./parse-ai-json";

const PREMIUM_TOP_LEVEL_KEYS = [
  "insights",
  "dataFlow",
  "dependencyGraph",
] as const;

/**
 * Strip Premium-only fields from analysis payloads (server + client defense in depth).
 * Free keep: scores, metadata, file tree, summary, tech stack, howToRun, keyFolders,
 * automations, refactors, architecture components/diagrams (basic).
 * Premium-only: insights, dataFlow, dependencyGraph, diagrams.dataFlow
 */
export function redactAnalysisForTier<T extends Partial<AnalysisResult>>(
  data: T,
  tier: AnalyzerTier,
): T {
  if (tier === "premium") return data;

  const next: Partial<AnalysisResult> = { ...data };

  if (!canAccessAnalyzerFeature(tier, "aiInsights")) {
    next.insights = undefined;
  }
  if (!canAccessAnalyzerFeature(tier, "dataFlow")) {
    next.dataFlow = undefined;
    if (next.diagrams) {
      next.diagrams = {
        ...next.diagrams,
        dataFlow: undefined,
      };
    }
  }
  if (!canAccessAnalyzerFeature(tier, "dependencyGraph")) {
    next.dependencyGraph = undefined;
  }

  return next as T;
}

/**
 * Best-effort strip of premium keys from a raw string when JSON parse fails.
 * Removes `"insights": ...`, `"dataFlow": ...`, `"dependencyGraph": ...` values
 * with a brace-aware walk so free tier never gets full premium objects on the wire.
 */
function stripPremiumKeysFromRawJson(raw: string): string {
  let out = raw;
  for (const key of PREMIUM_TOP_LEVEL_KEYS) {
    out = removeJsonProperty(out, key);
  }
  // diagrams.dataFlow nested key
  out = removeJsonProperty(out, "dataFlow");
  return out;
}

/**
 * Remove `"key": <value>` from a JSON-ish string (brace/bracket aware for value).
 */
function removeJsonProperty(source: string, key: string): string {
  const needle = `"${key}"`;
  let result = source;
  let searchFrom = 0;

  while (searchFrom < result.length) {
    const keyIdx = result.indexOf(needle, searchFrom);
    if (keyIdx < 0) break;

    // Require key to look like a property name: optional whitespace then :
    let i = keyIdx + needle.length;
    while (i < result.length && /\s/.test(result[i])) i++;
    if (result[i] !== ":") {
      searchFrom = keyIdx + 1;
      continue;
    }
    i++; // skip :
    while (i < result.length && /\s/.test(result[i])) i++;

    const valueStart = i;
    const valueEnd = skipJsonValue(result, valueStart);
    if (valueEnd < 0) {
      searchFrom = keyIdx + 1;
      continue;
    }

    // Include trailing comma if present
    let end = valueEnd;
    let j = end;
    while (j < result.length && /\s/.test(result[j])) j++;
    if (result[j] === ",") end = j + 1;

    // Or remove preceding comma if this was last property
    let start = keyIdx;
    let k = keyIdx - 1;
    while (k >= 0 && /\s/.test(result[k])) k--;
    if (result[k] === "," && result[end - 1] !== ",") {
      start = k;
    }

    result = result.slice(0, start) + result.slice(end);
    searchFrom = start;
  }

  return result;
}

function skipJsonValue(s: string, start: number): number {
  if (start >= s.length) return -1;
  const ch = s[start];

  if (ch === '"') {
    let i = start + 1;
    while (i < s.length) {
      if (s[i] === "\\") {
        i += 2;
        continue;
      }
      if (s[i] === '"') return i + 1;
      i++;
    }
    return -1;
  }

  if (ch === "{" || ch === "[") {
    const open = ch;
    const close = ch === "{" ? "}" : "]";
    let depth = 0;
    let inString = false;
    for (let i = start; i < s.length; i++) {
      const c = s[i];
      if (inString) {
        if (c === "\\") {
          i++;
          continue;
        }
        if (c === '"') inString = false;
        continue;
      }
      if (c === '"') {
        inString = true;
        continue;
      }
      if (c === open) depth++;
      else if (c === close) {
        depth--;
        if (depth === 0) return i + 1;
      }
    }
    return -1;
  }

  // number, true, false, null
  let i = start;
  while (i < s.length && /[^\s,}\]]/.test(s[i])) i++;
  return i > start ? i : -1;
}

const FREE_PARSE_FAILURE_STUB = JSON.stringify({
  summary:
    "AI narrative could not be fully parsed for free tier; scores and structure remain available.",
  techStack: [],
  howToRun: [],
  coreFeatures: [],
  keyConcepts: [],
  designPatterns: [],
  architecture: [],
});

/**
 * Redact raw AI JSON string for free tier before client sees it.
 * Fail-closed: never return unredacted content on parse failure.
 */
export function redactAiContentJson(
  aiContent: string,
  tier: AnalyzerTier,
): string {
  if (tier === "premium" || !aiContent?.trim()) return aiContent;

  const data = parseAiAnalysisJson(aiContent);
  if (!data) {
    // Fail closed: strip premium-shaped keys from raw text, then stub if needed
    try {
      const stripped = stripPremiumKeysFromRawJson(aiContent);
      // If still looks like it might contain large unparsed blobs, prefer stub
      const stillHasPremium =
        /"insights"\s*:/i.test(stripped) ||
        /"dependencyGraph"\s*:/i.test(stripped) ||
        /"dataFlow"\s*:/i.test(stripped);
      return stillHasPremium ? FREE_PARSE_FAILURE_STUB : stripped;
    } catch {
      return FREE_PARSE_FAILURE_STUB;
    }
  }

  if (!canAccessAnalyzerFeature(tier, "aiInsights")) {
    delete data.insights;
  }
  if (!canAccessAnalyzerFeature(tier, "dataFlow")) {
    delete data.dataFlow;
    if (data.diagrams && typeof data.diagrams === "object") {
      const d = { ...(data.diagrams as Record<string, unknown>) };
      delete d.dataFlow;
      data.diagrams = d;
    }
  }
  if (!canAccessAnalyzerFeature(tier, "dependencyGraph")) {
    delete data.dependencyGraph;
  }

  try {
    return JSON.stringify(data);
  } catch {
    // Fail closed — never leak raw
    return FREE_PARSE_FAILURE_STUB;
  }
}
