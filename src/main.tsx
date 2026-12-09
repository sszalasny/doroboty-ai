import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import posthog from "posthog-js";
import { PostHogErrorBoundary, PostHogProvider } from "@posthog/react";
import { App } from "./features/prototype/app";
import { installDiagnostics } from "./features/prototype/diagnostics";
import { PrototypeErrorBoundary } from "./features/prototype/error-boundary";
import { installBrowserAnalytics } from "./features/analytics/posthog";
import "./app/globals.css";

const posthogToken = import.meta.env.VITE_POSTHOG_KEY?.trim();
const posthogHost = import.meta.env.VITE_POSTHOG_HOST?.trim();
const analyticsEnabled = Boolean(posthogToken && posthogHost);

if (!posthogToken && import.meta.env.DEV) {
  console.error(
    "VITE_POSTHOG_KEY variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once VITE_POSTHOG_KEY is configured",
  );
} else if (!posthogHost && import.meta.env.DEV) {
  console.error(
    "VITE_POSTHOG_HOST variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once VITE_POSTHOG_HOST is configured",
  );
}

const stopDiagnostics = installDiagnostics(window);
const stopAnalytics = analyticsEnabled
  ? installBrowserAnalytics(window, posthogToken, posthogHost)
  : () => {};
if (import.meta.hot)
  import.meta.hot.dispose(() => {
    stopDiagnostics();
    stopAnalytics();
  });
const app = (
  <PrototypeErrorBoundary>
    <App />
  </PrototypeErrorBoundary>
);

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    {analyticsEnabled ? (
      <PostHogProvider client={posthog}>
        <PostHogErrorBoundary>{app}</PostHogErrorBoundary>
      </PostHogProvider>
    ) : (
      app
    )}
  </StrictMode>,
);
