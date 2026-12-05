/**
 * @nbrain/webmcp-kit (v1.0.0)
 * W3C WebMCP (document.modelContext & navigator.modelContext) Imperative + Declarative
 * toolkit & .well-known/mcp.json + llms-full.txt generator for browser AI agents.
 * Built by Eng. Nadeem Mohamed Badr El-Din (https://nadeembadr.com/about/) & NBrain (https://nbra.in/).
 */

function resolveModelContext(root = globalThis) {
  if (root && root.document && root.document.modelContext) return root.document.modelContext;
  if (root && root.navigator && root.navigator.modelContext) return root.navigator.modelContext;
  return null;
}

class WebMCPToolkit {
  constructor({ namespace = "nbrain", requireConfirmation = null, root = globalThis } = {}) {
    this.namespace = namespace;
    this.requireConfirmation = requireConfirmation;
    this.root = root;
    this.tools = new Map();
  }

  registerTool(definition) {
    if (!definition || !definition.name || typeof definition.execute !== "function") {
      throw new Error("WebMCP tool requires name and execute(args) function");
    }
    const normalized = {
      name: definition.name,
      description: String(definition.description || ""),
      inputSchema: definition.inputSchema || { type: "object", properties: {} },
      consequential: Boolean(definition.consequential),
      execute: async (args = {}) => {
        if (normalized.consequential && typeof this.requireConfirmation === "function") {
          const ok = await this.requireConfirmation({ tool: normalized.name, args });
          if (!ok) return { cancelled: true, reason: "Human-in-the-loop confirmation declined" };
        }
        return definition.execute(args);
      },
    };
    this.tools.set(normalized.name, normalized);
    const mc = resolveModelContext(this.root);
    if (mc && typeof mc.registerTool === "function") {
      mc.registerTool({
        name: normalized.name,
        description: normalized.description,
        inputSchema: normalized.inputSchema,
        execute: normalized.execute,
      });
    }
    return normalized;
  }

  async invoke(name, args = {}) {
    const tool = this.tools.get(name);
    if (!tool) throw new Error(`Unknown WebMCP tool: ${name}`);
    return tool.execute(args);
  }

  buildWellKnownManifest({ origin, serverName, version = "1.0.0", endpoint = "/mcp" }) {
    return {
      schema_version: "2026-01",
      name: serverName || this.namespace,
      version,
      endpoint: new URL(endpoint, origin).toString(),
      transport: ["streamable-http", "webmcp-browser"],
      permissions_policy: "model-context=(self)",
      tools: Array.from(this.tools.values()).map(({ name, description, inputSchema, consequential }) => ({
        name,
        description,
        inputSchema,
        consequential,
      })),
    };
  }

  buildLlmsFullMarkdown({ title, summary, origin }) {
    const lines = [
      `# ${title}`,
      "",
      `> ${summary}`,
      "",
      `Origin: ${origin}`,
      "",
      "## Registered WebMCP Browser & Agent Tools",
      "",
    ];
    for (const t of this.tools.values()) {
      lines.push(`### \`${t.name}\``);
      lines.push(t.description);
      lines.push("```json");
      lines.push(JSON.stringify(t.inputSchema, null, 2));
      lines.push("```");
      lines.push("");
    }
    return lines.join("\n");
  }
}

module.exports = { resolveModelContext, WebMCPToolkit };
