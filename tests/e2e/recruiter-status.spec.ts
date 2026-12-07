import { expect, test, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { initialState, transition, type State } from "../../src/features/prototype/model";
import { ANNA_APPLICATION_ID } from "../../src/features/prototype/anna-demo";
import { STORAGE_KEY } from "../../src/features/prototype/storage";

async function seed(page: Page, state: State) {
  await page.addInitScript(
    ({ key, raw }) => {
      if (!localStorage.getItem(key)) localStorage.setItem(key, raw);
    },
    { key: STORAGE_KEY, raw: JSON.stringify(state) },
  );
}
function recruiter() {
  return transition(initialState(), { type: "select_person", id: "employer-brightlabs" });
}
function closedApplications() {
  let state = recruiter();
  for (const stage of [
    "reviewed",
    "interview_invited",
    "first_conversation_held",
    "hired",
  ] as const)
    state = transition(state, {
      type: "stage",
      applicationId: ANNA_APPLICATION_ID,
      stage,
      note: "",
      feedback: "Zachowana prywatna notatka rekrutera.",
    });
  return transition(state, {
    type: "stage",
    applicationId: "application-example",
    stage: "rejected",
    note: "",
    feedback: "Wewnętrzne uzasadnienie odrzucenia.",
  });
}

test("private field describes application analysis until the conversation actually happens", async ({
  page,
}) => {
  await seed(page, recruiter());
  await page.goto(`/#/app/kandydaci/${ANNA_APPLICATION_ID}`);
  const note = page.getByRole("textbox", { name: "Notatka wewnętrzna", exact: true });
  await expect(note).toBeVisible();
  await expect(
    page.getByRole("textbox", { name: "Feedback po rozmowie", exact: true }),
  ).toHaveCount(0);
  await expect(note).toHaveAttribute("placeholder", /aplikacji/);
  const text = "Prywatne pytanie do sprawdzenia podczas pierwszej rozmowy.";
  await note.fill(text);
  await page.getByRole("button", { name: "Zapisz notatkę", exact: true }).click();
  await expect(page.locator(".recruiter-saved-notice")).toContainText(
    "Zapisano notatkę bez zmiany etapu.",
  );
  await page.reload();
  await expect(note).toHaveValue(text);
  await page
    .locator(".recruiter-process-panel")
    .screenshot({ path: "artifacts/recruiter-internal-note.png" });
  for (const stage of ["reviewed", "interview_invited", "first_conversation_held"]) {
    await page.getByRole("combobox", { name: "Kolejny etap", exact: true }).selectOption(stage);
    await page.getByRole("button", { name: "Zapisz etap", exact: true }).click();
    await expect(page.locator("[aria-busy]")).toHaveAttribute("aria-busy", "false");
    if (stage !== "first_conversation_held") await expect(note).toHaveValue(text);
  }
  const interview = page.getByRole("textbox", { name: "Feedback po rozmowie", exact: true });
  await expect(interview).toHaveValue(text);
  await page.reload();
  await expect(interview).toHaveValue(text);
  await page.goto("/#/auth/sign-in");
  await page.getByRole("button", { name: "Wejdź jako Anna Kowalska", exact: true }).click();
  await expect(page).toHaveURL(/#\/app/);
  await expect(page.locator("[aria-busy]")).toHaveAttribute("aria-busy", "false");
  await page.goto(`/#/app/aplikacje/${ANNA_APPLICATION_ID}`);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.locator("main")).not.toContainText(text);
});

for (const width of [1280, 390]) {
  test(`closed outcomes are distinct in list, drawer and detail and clear after reopening at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await seed(page, closedApplications());
    await page.goto("/#/app/kandydaci");
    const table = page.getByRole("table");
    await expect(table.locator('tr[data-outcome="hired"]')).toContainText("Anna Kowalska");
    await expect(table.locator('tr[data-outcome="rejected"]')).toContainText("Marek Nowak");
    await expect(table.locator('.recruiter-stage-badge[data-outcome="hired"] svg')).toHaveCount(1);
    await expect(table.locator('.recruiter-stage-badge[data-outcome="rejected"] svg')).toHaveCount(
      1,
    );
    await page
      .locator(".recruiter-applications")
      .screenshot({ path: `artifacts/recruiter-outcomes-list-${width}.png` });
    for (const [name, id, outcome, title] of [
      ["Anna Kowalska", ANNA_APPLICATION_ID, "hired", "Zatrudniono"],
      ["Marek Nowak", "application-example", "rejected", "Odrzucono"],
    ]) {
      await page.goto("/#/app/kandydaci");
      await page.getByRole("button", { name: `Otwórz aplikację: ${name}`, exact: true }).click();
      const drawer = page.getByRole("dialog", { name, exact: true });
      await expect(
        drawer.locator(`.recruiter-outcome-banner[data-outcome="${outcome}"] strong`),
      ).toHaveText(title);
      await page.keyboard.press("Escape");
      await page.goto(`/#/app/kandydaci/${id}`);
      const banner = page.locator(".recruiter-outcome-banner");
      await expect(banner).toHaveAttribute("data-outcome", outcome);
      await expect(banner.locator("strong")).toHaveText(title);
      await expect(page.locator(".recruiter-process-panel textarea").first()).toHaveAttribute(
        "readonly",
        "",
      );
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
        true,
      );
      const accessibility = await new AxeBuilder({ page }).include(".recruiter-detail").analyze();
      expect(
        accessibility.violations.filter((violation) =>
          ["serious", "critical"].includes(violation.impact ?? ""),
        ),
      ).toEqual([]);
      await page
        .locator(".recruiter-detail-heading")
        .screenshot({ path: `artifacts/recruiter-${outcome}-${width}.png` });
      await page.getByRole("button", { name: "Zmień decyzję", exact: true }).click();
      await page
        .getByRole("combobox", { name: "Nowa decyzja lub etap", exact: true })
        .selectOption("submitted");
      await page
        .getByRole("textbox", { name: "Powód zmiany", exact: true })
        .fill("Ponowny przegląd aplikacji.");
      await page.getByRole("button", { name: "Zapisz zmianę decyzji", exact: true }).click();
      await expect(page.locator("[aria-busy]")).toHaveAttribute("aria-busy", "false");
      await expect(banner).toHaveCount(0);
      await expect(
        page.getByRole("textbox", { name: "Notatka wewnętrzna", exact: true }),
      ).toBeEditable();
      await page.reload();
      await expect(banner).toHaveCount(0);
    }
  });
}

test("old early-stage feedback captions are presented as internal notes without rewriting history", async ({
  page,
}) => {
  const state = recruiter();
  const application = state.applications.find((item) => item.id === ANNA_APPLICATION_ID)!;
  application.stage = "reviewed";
  const oldNote = "Feedback po rozmowie: Dawna prywatna notatka przed rozmową.";
  application.events.push({ stage: "reviewed", at: "2026-11-04T10:00:00.000Z", note: oldNote });
  await seed(page, state);
  await page.goto(`/#/app/kandydaci/${ANNA_APPLICATION_ID}?view=history`);
  await expect(page.locator(".recruiter-history")).toContainText("Notatka wewnętrzna");
  await expect(page.locator(".recruiter-history")).not.toContainText("Feedback po rozmowie");
  const saved = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)!), STORAGE_KEY);
  expect(
    saved.applications.find((item: { id: string }) => item.id === ANNA_APPLICATION_ID).events[1]
      .note,
  ).toBe(oldNote);
});
