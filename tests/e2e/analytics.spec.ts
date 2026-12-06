import { test, expect } from "@playwright/test";
import { gunzipSync } from "node:zlib";

// PostHog deliberately excludes headless browser/bot user agents.
test.use({
  userAgent:
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
});

test("configured PostHog captures hash navigation and masks browser interaction payloads", async ({
  page,
}) => {
  test.skip(
    !process.env.VITE_POSTHOG_KEY && !process.env.VITE_PUBLIC_POSTHOG_PROJECT_TOKEN,
    "Requires a build with PostHog configured.",
  );
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "webdriver", { get: () => false });
    // Linux headless Chromium also advertises its bot identity through Client Hints.
    Object.defineProperty(navigator, "userAgentData", { get: () => undefined });
  });
  const events: { event: string; properties: Record<string, unknown> }[] = [];
  await page.route(
    (url) => url.hostname.endsWith(".posthog.com"),
    async (route) => {
      const request = route.request();
      const url = new URL(request.url());
      if (request.method() === "POST" && /\/e\/?$/.test(url.pathname)) {
        let payload = request.postDataBuffer()!;
        if (url.searchParams.get("compression") === "gzip-js") payload = gunzipSync(payload);
        const parsed = JSON.parse(payload.toString());
        events.push(...(parsed.batch ?? (Array.isArray(parsed) ? parsed : [parsed])));
      }
      await route.fulfill({
        contentType: "application/json",
        body: JSON.stringify(
          url.pathname.endsWith("/config") ? { autocapture_opt_out: false } : { status: 1 },
        ),
      });
    },
  );
  await page.goto("/#/oferty?q=private-search-marker");
  await expect.poll(() => events.filter((event) => event.event === "$pageview").length).toBe(1);
  await page.evaluate(() => {
    const button = document.createElement("button");
    button.id = "analytics-test";
    button.textContent = "private-button-marker";
    button.setAttribute("data-private", "private-attribute-marker");
    document.body.append(button);
  });
  await page.locator("#analytics-test").click();
  await expect.poll(() => events.some((event) => event.event === "$autocapture")).toBe(true);
  await page.evaluate(() => {
    window.location.hash = "/metodologia";
  });
  await expect.poll(() => events.filter((event) => event.event === "$pageview").length).toBe(2);
  const views = events.filter((event) => event.event === "$pageview");
  const origin = new URL(page.url()).origin;
  expect(views[0].properties.$current_url).toBe(`${origin}/#/oferty`);
  expect(views[1].properties.$current_url).toBe(`${origin}/#/metodologia`);

  // The merged wizard's React hooks share this client, without identifying personas.
  await page.goto("/#/auth/sign-in");
  await page.getByRole("button", { name: "Wejdź jako Anna Kowalska", exact: true }).click();
  await expect(page).toHaveURL(/#\/app$/);
  await expect
    .poll(() =>
      events.some(
        (event) =>
          event.event === "$pageview" && event.properties.$current_url === `${origin}/#/app`,
      ),
    )
    .toBe(true);
  expect(events.some((event) => event.event === "$identify")).toBe(false);
  expect(JSON.stringify(events)).not.toMatch(
    /private-search-marker|private-button-marker|private-attribute-marker|Anna Kowalska/,
  );
});
