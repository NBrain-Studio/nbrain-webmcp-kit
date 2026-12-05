import test from "node:test";
import assert from "node:assert/strict";
import { WebMCPToolkit } from "../dist/index.mjs";

test("registers into document.modelContext and enforces human-in-the-loop confirmation", async () => {
  const registered = [];
  const fakeRoot = { document: { modelContext: { registerTool: (t) => registered.push(t.name) } } };
  const kit = new WebMCPToolkit({
    namespace: "nbrain-demo",
    root: fakeRoot,
    requireConfirmation: async () => false,
  });
  kit.registerTool({
    name: "validate_zatca",
    description: "Validate ZATCA QR payload",
    execute: async ({ payload }) => ({ ok: Boolean(payload) }),
  });
  kit.registerTool({
    name: "submit_invoice",
    description: "Submit invoice to authority",
    consequential: true,
    execute: async () => ({ submitted: true }),
  });
  assert.deepEqual(registered, ["validate_zatca", "submit_invoice"]);
  assert.deepEqual(await kit.invoke("validate_zatca", { payload: "AQ==" }), { ok: true });
  assert.equal((await kit.invoke("submit_invoice", {})).cancelled, true);

  const manifest = kit.buildWellKnownManifest({ origin: "https://nbra.in" });
  assert.equal(manifest.tools.length, 2);
  const md = kit.buildLlmsFullMarkdown({ title: "NBrain WebMCP", summary: "Tools", origin: "https://nbra.in" });
  assert.ok(md.includes("validate_zatca"));
});
