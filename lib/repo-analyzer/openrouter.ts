/**
 * OpenRouter streaming for Repo Analyzer.
 * Follows OSSium Ossistant conventions (raw fetch, no AI SDK).
 */

import { ANALYZE_MODEL, ANALYZE_MODEL_FALLBACKS } from "./constants";

const OPENROUTER_API_URL = "https://openrouter.ai/api/v1/chat/completions";

function getApiKey(): string {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) {
    throw new Error("OPENROUTER_API_KEY is not configured");
  }
  return apiKey;
}

function getHeaders(apiKey: string): HeadersInit {
  return {
    "Content-Type": "application/json",
    Authorization: `Bearer ${apiKey}`,
    "HTTP-Referer": process.env.NEXT_PUBLIC_APP_URL || "https://ossium.in",
    "X-Title": "ossium - Repo Analyzer",
  };
}

export function isOpenRouterConfigured(): boolean {
  return !!process.env.OPENROUTER_API_KEY;
}

/**
 * Stream analysis completion tokens from OpenRouter.
 * Tries primary model then fallbacks if the first fails before any tokens.
 */
export async function* streamAnalysisCompletion(
  prompt: string,
  options?: { temperature?: number; maxTokens?: number },
): AsyncGenerator<string, void, unknown> {
  const apiKey = getApiKey();
  const temperature = options?.temperature ?? 0.3;
  const maxTokens = options?.maxTokens ?? 8000;
  const models = [
    ANALYZE_MODEL,
    ...ANALYZE_MODEL_FALLBACKS.filter((m) => m !== ANALYZE_MODEL),
  ];
  const errors: string[] = [];

  for (const model of models) {
    let yielded = false;
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 120_000);

      let response: Response;
      try {
        response = await fetch(OPENROUTER_API_URL, {
          method: "POST",
          headers: getHeaders(apiKey),
          body: JSON.stringify({
            model,
            messages: [{ role: "user", content: prompt }],
            max_tokens: maxTokens,
            temperature,
            stream: true,
          }),
          signal: controller.signal,
        });
      } finally {
        clearTimeout(timeout);
      }

      if (!response.ok) {
        const errorBody = await response.text();
        throw new Error(`OpenRouter API error (${response.status}): ${errorBody.slice(0, 300)}`);
      }

      const reader = response.body?.getReader();
      if (!reader) throw new Error("No response body");

      // Total stream deadline (headers already returned)
      const streamDeadline = Date.now() + 180_000;
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        if (Date.now() > streamDeadline) {
          try {
            await reader.cancel();
          } catch {
            /* ignore */
          }
          throw new Error("OpenRouter stream timed out");
        }

        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";

        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed.startsWith("data: ")) continue;
          const jsonStr = trimmed.slice(6);
          if (jsonStr === "[DONE]") continue;
          try {
            const chunk = JSON.parse(jsonStr) as {
              choices?: { delta?: { content?: string } }[];
            };
            const content = chunk.choices?.[0]?.delta?.content;
            if (content) {
              if (!yielded) {
                console.info(`[RepoAnalyzer] Using model: ${model}`);
              }
              yielded = true;
              yield content;
            }
          } catch {
            // skip malformed SSE frames
          }
        }
      }

      if (!yielded) {
        throw new Error("Empty response from model");
      }
      return;
    } catch (err) {
      if (yielded) {
        throw err instanceof Error ? err : new Error("Stream interrupted");
      }
      const msg = err instanceof Error ? err.message : "Unknown error";
      errors.push(`${model}: ${msg}`);
      console.warn(`[RepoAnalyzer] Model ${model} failed: ${msg.slice(0, 200)}`);
    }
  }

  throw new Error(`All models failed:\n${errors.join("\n")}`);
}
