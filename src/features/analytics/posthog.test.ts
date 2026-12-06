import { beforeEach, describe, expect, it, vi } from "vitest";
import type { PostHogConfig } from "posthog-js";
import { installBrowserAnalytics, sanitizeAnalyticsProperties } from "./posthog";
import { ANALYTICS_ROUTE_CHANGE } from "./route-events";

const sdk = vi.hoisted(() => ({ init: vi.fn(), capture: vi.fn() }));
vi.mock("posthog-js", () => ({ default: sdk }));

function browser() {
  return Object.assign(new EventTarget(), {
    location: { href: "https://example.test/?tracking=private#/oferty?q=private" },
  }) as unknown as Window;
}

describe("browser analytics boundaries", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    sdk.init.mockImplementation((_key: string, config: PostHogConfig) =>
      config.loaded?.(sdk as never),
    );
  });

  it("does not initialize without both the public key and host", () => {
    installBrowserAnalytics(browser(), "", "https://eu.i.posthog.com")();
    installBrowserAnalytics(browser(), "phc_test", "")();
    expect(sdk.init).not.toHaveBeenCalled();
    expect(sdk.capture).not.toHaveBeenCalled();
  });

  it("captures initial and changed hash screens once, strips queries and removes its listener", () => {
    const target = browser();
    const stop = installBrowserAnalytics(target, "phc_test", "https://eu.i.posthog.com");
    expect(sdk.capture).toHaveBeenLastCalledWith("$pageview", {
      $current_url: "https://example.test/#/oferty",
    });
    target.dispatchEvent(new Event("hashchange"));
    target.location.href = "https://example.test/#/oferty?q=another-private-search";
    target.dispatchEvent(new Event("hashchange"));
    expect(sdk.capture).toHaveBeenCalledTimes(1);
    target.location.href = "https://example.test/#/app/profil";
    target.dispatchEvent(new Event(ANALYTICS_ROUTE_CHANGE));
    target.dispatchEvent(new Event("hashchange"));
    expect(sdk.capture).toHaveBeenCalledTimes(2);
    expect(sdk.capture).toHaveBeenLastCalledWith("$pageview", {
      $current_url: "https://example.test/#/app/profil",
    });
    stop();
    target.location.href = "https://example.test/#/app";
    target.dispatchEvent(new Event("hashchange"));
    target.dispatchEvent(new Event(ANALYTICS_ROUTE_CHANGE));
    expect(sdk.capture).toHaveBeenCalledTimes(2);
    const config = sdk.init.mock.calls[0][1];
    expect(config).toMatchObject({
      capture_pageview: false,
      mask_all_text: true,
      mask_all_element_attributes: true,
      disable_session_recording: true,
      capture_exceptions: false,
      person_profiles: "never",
      persistence: "memory",
    });
  });

  it("scrubs current, initial and nested referrer URL queries before sending", () => {
    const result = sanitizeAnalyticsProperties({
      $current_url: "https://example.test/?secret=one#/oferty?q=two",
      $set_once: { $initial_referrer: "https://search.test/?q=three" },
      $pathname: "/oferty?q=four",
      $browser: "Chrome",
    });
    expect(result).toEqual({
      $current_url: "https://example.test/#/oferty",
      $set_once: { $initial_referrer: "https://search.test/" },
      $pathname: "/oferty",
      $browser: "Chrome",
    });
  });

  it("keeps SDK failures outside application navigation", () => {
    sdk.init.mockImplementationOnce(() => {
      throw new Error("offline");
    });
    expect(() =>
      installBrowserAnalytics(browser(), "phc_test", "https://eu.i.posthog.com")(),
    ).not.toThrow();
    sdk.capture.mockImplementation(() => {
      throw new Error("blocked");
    });
    const target = browser();
    const stop = installBrowserAnalytics(target, "phc_test", "https://eu.i.posthog.com");
    expect(() => target.dispatchEvent(new Event("hashchange"))).not.toThrow();
    stop();
  });
});
