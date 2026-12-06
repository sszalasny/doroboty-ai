export type DiagnosticKind = "runtime" | "promise" | "render" | "storage";
const MAX_EVENTS = 20;
const events: { code: string; kind: DiagnosticKind; at: string }[] = [];
let sequence = 0;

// Deliberately accept no Error, URL, stack, form value or scenario data.
export function recordDiagnostic(kind: DiagnosticKind) {
  const code = `${kind.toUpperCase()}-${++sequence}`;
  events.push({ code, kind, at: new Date().toISOString() });
  if (events.length > MAX_EVENTS) events.shift();
  return code;
}

export function diagnosticsSnapshot() {
  return {
    app: "doroboty-ai-prototype",
    formatVersion: 1,
    events: events.map((event) => ({ ...event })),
  };
}

export function installDiagnostics(target: EventTarget) {
  const runtime = () => recordDiagnostic("runtime");
  const promise = () => recordDiagnostic("promise");
  target.addEventListener("error", runtime);
  target.addEventListener("unhandledrejection", promise);
  return () => {
    target.removeEventListener("error", runtime);
    target.removeEventListener("unhandledrejection", promise);
  };
}

export function downloadDiagnostics() {
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(diagnosticsSnapshot(), null, 2)], { type: "application/json" }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = "doroboty-diagnostyka.json";
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
