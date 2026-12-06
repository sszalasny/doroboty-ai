import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import posthog from "posthog-js";
import { PostHogProvider } from "@posthog/react";
import { App } from "./features/prototype/app";
import { installDiagnostics } from "./features/prototype/diagnostics";
import { PrototypeErrorBoundary } from "./features/prototype/error-boundary";
import "./app/globals.css";

const posthogToken =
  import.meta.env.VITE_POSTHOG_KEY?.trim() ||
  import.meta.env.VITE_PUBLIC_POSTHOG_PROJECT_TOKEN?.trim();
const posthogHost =
  import.meta.env.VITE_POSTHOG_HOST?.trim() || import.meta.env.VITE_PUBLIC_POSTHOG_HOST?.trim();
const analyticsEnabled = Boolean(posthogToken && posthogHost);

const stopDiagnostics = installDiagnostics(window);
let stopAnalytics = () => {};
let disposed = false;
if (analyticsEnabled) {
  void import("./features/analytics/posthog")
    .then(({ installBrowserAnalytics }) => {
      if (!disposed) stopAnalytics = installBrowserAnalytics(window, posthogToken, posthogHost);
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
const app = (
  <PrototypeErrorBoundary>
    <App />
  </PrototypeErrorBoundary>
);

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    {analyticsEnabled ? <PostHogProvider client={posthog}>{app}</PostHogProvider> : app}
  </StrictMode>,
);
