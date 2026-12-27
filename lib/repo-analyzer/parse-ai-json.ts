/**
 * Robust extraction of the AI analysis JSON object from model output.
 * Models often wrap JSON in markdown fences or add preamble/trailing text.
 */

export function stripCodeFences(text: string): string {
  let s = text.trim();
  // ```json ... ``` or ``` ... ```
  const fenced = s.match(/^```(?:json|JSON)?\s*\r?\n?([\s\S]*?)\r?\n?```\s*$/);
  if (fenced) return fenced[1].trim();

  // Leading fence without clean close
  s = s.replace(/^```(?:json|JSON)?\s*\r?\n?/, "");
  s = s.replace(/\r?\n?```\s*$/, "");
  return s.trim();
}

/**
 * Find the first top-level `{ ... }` with brace balancing (string-aware).
 */
export function extractBalancedJsonObject(text: string): string | null {
  const s = stripCodeFences(text);
  const start = s.indexOf("{");
  if (start < 0) return null;

  let depth = 0;
  let inString = false;
  let escape = false;

  for (let i = start; i < s.length; i++) {
    const ch = s[i];

    if (inString) {
      if (escape) {
        escape = false;
        continue;
      }
      if (ch === "\\") {
        escape = true;
        continue;
      }
      if (ch === '"') inString = false;
      continue;
    }

    if (ch === '"') {
      inString = true;
      continue;
    }
    if (ch === "{") depth++;
    if (ch === "}") {
      depth--;
      if (depth === 0) {
        return s.slice(start, i + 1);
      }
    }
  }

  return null;
}

export function parseAiAnalysisJson(
  aiContent: string,
): Record<string, unknown> | null {
  if (!aiContent?.trim()) return null;

  const candidates: string[] = [];

  const balanced = extractBalancedJsonObject(aiContent);
  if (balanced) candidates.push(balanced);

  const stripped = stripCodeFences(aiContent);
  if (stripped && stripped !== balanced) candidates.push(stripped);

  // Last resort: greedy (old behavior)
  const greedy = aiContent.match(/\{[\s\S]*\}/);
  if (greedy?.[0]) candidates.push(greedy[0]);

  for (const raw of candidates) {
    try {
      const data = JSON.parse(raw);
      if (data && typeof data === "object" && !Array.isArray(data)) {
        return data as Record<string, unknown>;
      }
    } catch {
      // try next
    }

    // Common model issues: trailing commas
    try {
      const fixed = raw
        .replace(/,\s*([}\]])/g, "$1")
        .replace(/^\uFEFF/, "");
      const data = JSON.parse(fixed);
      if (data && typeof data === "object" && !Array.isArray(data)) {
        return data as Record<string, unknown>;
      }
    } catch {
      // try next
    }
  }

  return null;
}
