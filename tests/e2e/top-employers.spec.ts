import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { initialState } from "../../src/features/prototype/model";
import { STORAGE_KEY } from "../../src/features/prototype/storage";

for (const width of [1280, 390, 320]) {
  test(`employer discovery, scrolling and company links at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/#/");
    const section = page.getByRole("region", { name: "Top Pracodawcy", exact: true });
    const viewport = section.getByRole("group", { name: "Top Pracodawcy", exact: true });
    await section.scrollIntoViewIfNeeded();
    await expect(section.getByRole("article")).toHaveCount(4);
    const offers = page.locator(".sw-home-list");
    expect(await offers.evaluate((el) => el.getBoundingClientRect().bottom + scrollY)).toBeLessThan(
      await section.evaluate((el) => el.getBoundingClientRect().top + scrollY),
    );
    for (const image of await section.locator("img").all()) {
      await image.scrollIntoViewIfNeeded();
      await expect
        .poll(() => image.evaluate((img: HTMLImageElement) => img.naturalWidth))
        .toBeGreaterThan(0);
    }
    await viewport.focus();
    await page.keyboard.press("Home");
    await expect(section.getByRole("button", { name: "Poprzedni pracodawcy" })).toBeDisabled();
    await section.getByRole("button", { name: "Następni pracodawcy" }).click();
    await expect.poll(() => viewport.evaluate((el) => el.scrollLeft)).toBeGreaterThan(0);
    await viewport.focus();
    await page.keyboard.press("End");
    await expect(section.getByRole("button", { name: "Następni pracodawcy" })).toBeDisabled();
    await page.keyboard.press("Home");
    await expect(section.getByRole("button", { name: "Poprzedni pracodawcy" })).toBeDisabled();
    await page.keyboard.press("ArrowRight");
    await expect.poll(() => viewport.evaluate((el) => el.scrollLeft)).toBeGreaterThan(0);
    await expect(page.locator("body")).toHaveJSProperty("scrollWidth", width);
    const accessibility = await new AxeBuilder({ page }).include(".top-employers").analyze();
    expect(accessibility.violations).toEqual([]);
    await viewport.focus();
    await page.keyboard.press("Home");
    await section.getByRole("heading", { name: "Top Pracodawcy", exact: true }).click();
    await page.screenshot({ path: `artifacts/top-employers-${width}.png`, fullPage: true });
    await page
      .locator(".top-employers")
      .screenshot({ path: `artifacts/top-employers-detail-${width}.png` });

    for (const [name, slug] of [
      ["BrightLabs", "brightlabs"],
      ["Northstar Health", "northstar-health"],
      ["Plain Sight", "plain-sight"],
      ["Pixel Forge", "pixel-forge"],
    ]) {
      await page.goto("/#/");
      await page.getByRole("link", { name: `Otwarte rekrutacje — ${name}`, exact: true }).click();
      await expect(page).toHaveURL(new RegExp(`#/firmy/${slug}$`));
      await expect(page.getByRole("heading", { level: 1, name, exact: true })).toBeVisible();
      await expect(page.locator(".pp-job-card")).toHaveCount(2);
    }
  });
}

test("hides employers without published recruitments without changing scenario data", async ({
  page,
}) => {
  const scenario = initialState();
  scenario.jobs.forEach((job) => {
    job.publicationStatus = "hidden";
  });
  await page.addInitScript(({ key, raw }) => localStorage.setItem(key, raw), {
    key: STORAGE_KEY,
    raw: JSON.stringify(scenario),
  });
  await page.goto("/#/");
  await expect(page.getByRole("heading", { name: "Oferty pracy z AI." })).toBeVisible();
  await expect(page.getByRole("region", { name: "Top Pracodawcy", exact: true })).toHaveCount(0);
});

test("Pixel Forge jobs expose complete details and the application entry", async ({ page }) => {
  await page.goto("/#/firmy/pixel-forge");
  await expect(page.getByRole("heading", { level: 1, name: "Pixel Forge" })).toBeVisible();
  for (const [title, slug] of [
    ["AI Gameplay Engineer", "ai-gameplay-engineer"],
    ["AI Content Designer", "ai-content-designer-games"],
  ]) {
    await page.goto(`/#/oferty/${slug}`);
    await expect(page.getByRole("heading", { level: 1, name: title, exact: true })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Rekrutacja", exact: true })).toBeVisible();
    const apply = page.locator(".pp-offer-actions a").first();
    expect(decodeURIComponent((await apply.getAttribute("href"))!)).toContain(`/aplikuj/${slug}`);
    await apply.click();
    if (page.url().includes("auth/sign-in")) {
      await page.getByRole("button", { name: "Wejdź jako Anna Kowalska", exact: true }).click();
    }
    await expect(page).toHaveURL(new RegExp(`#/aplikuj/${slug}$`));
  }
});
