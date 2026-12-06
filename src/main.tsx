import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./features/prototype/app";
import { installDiagnostics } from "./features/prototype/diagnostics";
import { PrototypeErrorBoundary } from "./features/prototype/error-boundary";
import "./app/globals.css";
const stopDiagnostics = installDiagnostics(window);
let stopAnalytics = () => {};
let disposed = false;
if (import.meta.env.VITE_POSTHOG_KEY && import.meta.env.VITE_POSTHOG_HOST) {
  void import("./features/analytics/posthog")
    .then(({ installBrowserAnalytics }) => {
      if (!disposed) stopAnalytics = installBrowserAnalytics(window);
    })
    .catch(() => {
      // Analytics loading failures must not block the application.
    });
}
if (import.meta.hot)
  import.meta.hot.dispose(() => {
    disposed = true;
    stopDiagnostics();
    stopAnalytics();
  });
createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <PrototypeErrorBoundary>
      <App />
    </PrototypeErrorBoundary>
  </StrictMode>,
);
