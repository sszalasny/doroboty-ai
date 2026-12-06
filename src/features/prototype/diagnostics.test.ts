import { describe, expect, it, vi } from "vitest";

describe("local privacy-safe diagnostics", () => {
  it("retains a bounded copy of categories and times, never event payloads", async () => {
    vi.resetModules();
    const diagnostics = await import("./diagnostics");
    const target = new EventTarget();
    const stop = diagnostics.installDiagnostics(target);
    const event = new Event("error");
    Object.assign(event, {
      message: "private form text",
      filename: "https://private.invalid/?key=secret",
    });
    target.dispatchEvent(event);
    expect(diagnostics.diagnosticsSnapshot().events[0]).toMatchObject({ kind: "runtime" });
    const snapshot = diagnostics.diagnosticsSnapshot();
    snapshot.events.length = 0;
    expect(diagnostics.diagnosticsSnapshot().events).toHaveLength(1);
    for (let index = 0; index < 30; index++) target.dispatchEvent(new Event("unhandledrejection"));
    const result = diagnostics.diagnosticsSnapshot();
    expect(result.events).toHaveLength(20);
    for (const entry of result.events)
      expect(Object.keys(entry).sort()).toEqual(["at", "code", "kind"]);
    expect(JSON.stringify(result)).not.toMatch(/private|secret|filename|message/);
    stop();
    target.dispatchEvent(new Event("error"));
    expect(diagnostics.diagnosticsSnapshot()).toEqual(result);
  });
});
