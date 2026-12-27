/**
 * WebMCP API types (draft).
 * @see https://webmachinelearning.github.io/webmcp/
 */

interface WebMcpToolAnnotations {
  readOnlyHint?: boolean;
  untrustedContentHint?: boolean;
}

interface WebMcpToolDefinition {
  name: string;
  title?: string;
  description: string;
  inputSchema?: Record<string, unknown>;
  execute: (input: Record<string, unknown>) => Promise<unknown> | unknown;
  annotations?: WebMcpToolAnnotations;
}

interface WebMcpRegisterToolOptions {
  signal?: AbortSignal;
  exposedTo?: string[];
}

interface ModelContext extends EventTarget {
  registerTool(
    tool: WebMcpToolDefinition,
    options?: WebMcpRegisterToolOptions,
  ): Promise<void>;
  /** Atomic replace of the full tool set (Chrome EPP / earlier drafts). */
  provideContext?(context: { tools: WebMcpToolDefinition[] }): Promise<void>;
  unregisterTool?(name: string): void | Promise<void>;
  clearContext?(): void | Promise<void>;
  ontoolchange: ((this: ModelContext, ev: Event) => unknown) | null;
}

interface Document {
  readonly modelContext?: ModelContext;
}

interface Navigator {
  readonly modelContext?: ModelContext;
}
