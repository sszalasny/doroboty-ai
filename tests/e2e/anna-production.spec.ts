import { expect, test, type Page } from "@playwright/test";
import { initialState } from "../../src/features/prototype/model";
import { ANNA_APPLICATION_ID, annaDemoProject } from "../../src/features/prototype/anna-demo";
import { STORAGE_KEY } from "../../src/features/prototype/storage";

async function choose(page: Page, name: string) {
  await page.goto("/#/auth/sign-in");
  await page.getByRole("button", { name: `Wejdź jako ${name}`, exact: true }).click();
  await expect(page.locator("[aria-busy]")).toHaveAttribute("aria-busy", "false");
}

for (const width of [1280, 390]) {
  test(`built production default exposes Anna to employer and candidate at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await choose(page, "Karolina Wiśniewska");
    await page.goto("/#/app/kandydaci");
    const table = page.getByRole("table");
    await expect(table).toContainText("Anna Kowalska");
    await expect(table).toContainText("AI Product Manager");
    await page
      .getByRole("button", { name: "Otwórz aplikację: Anna Kowalska", exact: true })
      .click();
    const drawer = page.getByRole("dialog", { name: "Anna Kowalska", exact: true });
    await expect(drawer).toContainText(annaDemoProject.own);
    await page.keyboard.press("Escape");
    await page.goto(`/#/app/kandydaci/${ANNA_APPLICATION_ID}`);
    await expect(page.locator(".recruiter-detail")).toBeVisible();
    const source = page.getByRole("button", { name: "Wróć do aplikacji", exact: true });
    if (await source.isVisible()) await source.click();
    await expect(page.locator(".recruiter-source-layout")).toBeVisible();
    await page
      .getByRole("combobox", { name: "Kolejny etap", exact: true })
      .selectOption("reviewed");
    await page.getByRole("button", { name: "Zapisz etap", exact: true }).click();
    await expect(page.locator(".record-stage")).toContainText("W przeglądzie");
    await page.reload();
    await expect(page.locator(".record-stage")).toContainText("W przeglądzie");
    await page.screenshot({
      path: `artifacts/anna-production-employer-${width}.png`,
      fullPage: true,
    });
    await choose(page, "Anna Kowalska");
    await page.goto(`/#/app/aplikacje/${ANNA_APPLICATION_ID}`);
    await expect(page.locator(".record-stage")).toContainText("W przeglądzie");
    await page.getByRole("tab", { name: "Wkład w projekt", exact: true }).click();
    await expect(page.locator("main")).toContainText(annaDemoProject.own);
    await page.reload();
    await expect(page.locator(".record-stage")).toContainText("W przeglądzie");
    const applications = await page.evaluate(
      (key) => JSON.parse(localStorage.getItem(key)!).applications,
      STORAGE_KEY,
    );
    expect(
      applications.filter(
        (application: { candidateId: string }) => application.candidateId === "candidate-anna",
      ),
    ).toHaveLength(1);
  });
}

test("existing production saves gain Anna without startup writes or dev-marker dependence", async ({
  page,
}) => {
  const legacy = initialState();
  legacy.applications = legacy.applications.filter((item) => item.id !== ANNA_APPLICATION_ID);
  delete legacy.annaExampleVersion;
  legacy.applications[0].answer = "Unrelated saved answer is preserved across deployment.";
  const raw = JSON.stringify(legacy);
  await page.addInitScript(
    ({ key, raw }) => {
      if (localStorage.getItem(key) === null) {
        localStorage.setItem(key, raw);
        localStorage.setItem("doroboty.demo.anna-brightlabs.v1", "created");
      }
    },
    { key: STORAGE_KEY, raw },
  );
  await page.goto("/#/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  expect(await page.evaluate((key) => localStorage.getItem(key), STORAGE_KEY)).toBe(raw);
  await choose(page, "Karolina Wiśniewska");
  await page.goto("/#/app/kandydaci");
  await expect(page.getByRole("table")).toContainText("Anna Kowalska");
  await page.reload();
  const saved = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)!), STORAGE_KEY);
  expect(saved.annaExampleVersion).toBe(1);
  expect(saved.applications).toHaveLength(2);
  expect(saved.applications[0]).toEqual(legacy.applications[0]);
});
