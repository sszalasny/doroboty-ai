import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import posthog from "posthog-js";
import { PostHogErrorBoundary, PostHogProvider } from "@posthog/react";
import { App } from "./features/prototype/app";
import { installDiagnostics } from "./features/prototype/diagnostics";
import { PrototypeErrorBoundary } from "./features/prototype/error-boundary";
import "./app/globals.css";

const posthogToken = import.meta.env.VITE_PUBLIC_POSTHOG_PROJECT_TOKEN?.trim();

if (posthogToken) {
  posthog.init(posthogToken, {
    api_host: import.meta.env.VITE_PUBLIC_POSTHOG_HOST,
    defaults: "2026-08-30",
    logs: {
      serviceName: "doroboty-ai-case-web",
      environment: import.meta.env.MODE,
    },
  });
} else if (import.meta.env.DEV) {
  console.error(
    "VITE_PUBLIC_POSTHOG_PROJECT_TOKEN variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once VITE_PUBLIC_POSTHOG_PROJECT_TOKEN is configured",
  );
}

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
    {posthogToken ? (
      <PostHogProvider client={posthog}>
        <PostHogErrorBoundary>{app}</PostHogErrorBoundary>
      </PostHogProvider>
    ) : (
      app
    )}
  </StrictMode>,
);
