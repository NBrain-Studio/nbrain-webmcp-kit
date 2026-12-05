export interface WebMCPToolDefinition {
  name: string;
  description: string;
  inputSchema?: Record<string, unknown>;
  consequential?: boolean;
  execute: (args?: Record<string, unknown>) => Promise<unknown> | unknown;
}
export declare function resolveModelContext(root?: unknown): { registerTool: (def: WebMCPToolDefinition) => void } | null;
export declare class WebMCPToolkit {
  constructor(opts?: { namespace?: string; requireConfirmation?: (ctx: { tool: string; args: Record<string, unknown> }) => Promise<boolean> | boolean; root?: unknown });
  registerTool(definition: WebMCPToolDefinition): WebMCPToolDefinition;
  invoke(name: string, args?: Record<string, unknown>): Promise<unknown>;
  buildWellKnownManifest(opts: { origin: string; serverName?: string; version?: string; endpoint?: string }): Record<string, unknown>;
  buildLlmsFullMarkdown(opts: { title: string; summary: string; origin: string }): string;
}
