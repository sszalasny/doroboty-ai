import posthog from "posthog-js";
import type { Properties } from "posthog-js";
import { ANALYTICS_ROUTE_CHANGE } from "./route-events";

// Hash routes identify screens; URL queries can contain private search text.
export function sanitizeAnalyticsUrl(value: string): string {
  try {
    const url = new URL(value);
    url.search = "";
    url.hash = url.hash.split("?")[0];
    return url.toString();
  } catch {
    return value.split("?")[0];
  }
}

// Include nested initial/session properties, not just the current page URL.
export function sanitizeAnalyticsProperties(properties: Properties): Properties {
  return Object.fromEntries(
    Object.entries(properties).map(([key, value]) => {
      if (typeof value === "string" && /url|referrer|pathname|href/i.test(key))
        return [key, sanitizeAnalyticsUrl(value)];
      if (value && typeof value === "object" && !Array.isArray(value))
        return [key, sanitizeAnalyticsProperties(value)];
      return [key, value];
    }),
  );
}

export function installBrowserAnalytics(
  target: Window,
  key = import.meta.env.VITE_POSTHOG_KEY,
  host = import.meta.env.VITE_POSTHOG_HOST,
): () => void {
  if (!key?.trim() || !host?.trim()) return () => {};

  let previousUrl: string | undefined;
  const capturePage = () => {
    const url = sanitizeAnalyticsUrl(target.location.href);
    if (url === previousUrl) return;
    try {
      posthog.capture("$pageview", { $current_url: url });
      previousUrl = url;
    } catch {
      // Analytics must not interrupt navigation or recovery.
    }
  };

  try {
    posthog.init(key.trim(), {
      api_host: host.trim(),
      autocapture: {
        dom_event_allowlist: ["click", "change", "submit"],
        capture_copied_text: false,
      },
      capture_pageview: false,
      capture_pageleave: false,
      mask_all_text: true,
      mask_all_element_attributes: true,
      disable_session_recording: true,
      capture_exceptions: false,
      capture_performance: false,
      capture_heatmaps: false,
      capture_dead_clicks: false,
      save_referrer: false,
      save_campaign_params: false,
      person_profiles: "never",
      persistence: "memory",
      disable_surveys: true,
      advanced_disable_feature_flags: true,
      before_send: (event) => {
        if (event) event.properties = sanitizeAnalyticsProperties(event.properties);
        return event;
      },
      loaded: capturePage,
    });
    target.addEventListener("hashchange", capturePage);
    target.addEventListener(ANALYTICS_ROUTE_CHANGE, capturePage);
    return () => {
      target.removeEventListener("hashchange", capturePage);
      target.removeEventListener(ANALYTICS_ROUTE_CHANGE, capturePage);
    };
  } catch {
    return () => {};
  }
}
