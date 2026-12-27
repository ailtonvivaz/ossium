"use client";

import { useEffect } from "react";
import { createOssiumWebMcpTools } from "@/lib/webmcp-tools";

/**
 * Registers WebMCP tools so browser AI agents can invoke key ossium actions.
 *
 * Supports both:
 * - W3C draft: document.modelContext.registerTool()
 * - Chrome / earlier drafts: navigator.modelContext.registerTool() / provideContext()
 *
 * @see https://webmachinelearning.github.io/webmcp/
 * @see https://isitagentready.com/.well-known/agent-skills/webmcp/SKILL.md
 */
function getModelContext(): ModelContext | null {
  if (typeof document !== "undefined" && document.modelContext) {
    return document.modelContext;
  }
  if (typeof navigator !== "undefined" && navigator.modelContext) {
    return navigator.modelContext;
  }
  return null;
}

async function registerTools(
  ctx: ModelContext,
  signal: AbortSignal,
): Promise<void> {
  const tools = createOssiumWebMcpTools();

  // Prefer atomic provideContext when available (user-goal / Chrome EPP)
  if (typeof ctx.provideContext === "function") {
    if (signal.aborted) return;
    await ctx.provideContext({ tools });
    // Always wire cleanup; also clear immediately if aborted mid-await
    if (typeof ctx.clearContext === "function") {
      if (signal.aborted) {
        await ctx.clearContext();
      } else {
        signal.addEventListener(
          "abort",
          () => {
            void ctx.clearContext?.();
          },
          { once: true },
        );
      }
    }
    return;
  }

  // Spec path: registerTool per tool with AbortSignal
  for (const tool of tools) {
    if (signal.aborted) break;
    try {
      await ctx.registerTool(tool, { signal });
    } catch (err) {
      // Duplicate registration or unsupported — log in dev only
      if (process.env.NODE_ENV === "development") {
        console.warn("[WebMCP] registerTool failed:", tool.name, err);
      }
    }
  }
}

export default function WebMcpProvider() {
  useEffect(() => {
    const ac = new AbortController();
    // Prevent double registration (DOMContentLoaded + retry, or Strict Mode remounts)
    let registrationStarted = false;

    const run = () => {
      if (ac.signal.aborted || registrationStarted) return;
      const ctx = getModelContext();
      if (!ctx) return;
      registrationStarted = true;
      void registerTools(ctx, ac.signal).catch((err) => {
        // Allow the delayed retry if the first attempt failed hard
        registrationStarted = false;
        if (process.env.NODE_ENV === "development") {
          console.warn("[WebMCP] registration failed:", err);
        }
      });
    };

    // Register as early as possible once the document is ready
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", run, { once: true });
    } else {
      run();
    }

    // Some polyfills attach modelContext slightly later
    const retry = window.setTimeout(run, 500);

    return () => {
      ac.abort();
      window.clearTimeout(retry);
    };
  }, []);

  return null;
}
