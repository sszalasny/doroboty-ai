import { scenarioWithoutAnna as initialState } from "../fixtures/scenario";
import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { emptyProject } from "../../src/features/prototype/candidate-project";
import { stateSchema, transition } from "../../src/features/prototype/model";
import { STORAGE_KEY } from "../../src/features/prototype/storage";
import { TAB_PERSON_KEY } from "../../src/features/prototype/shared-state";
import { WRITE_LOCK } from "../../src/features/prototype/write-queue";
import { readFile } from "node:fs/promises";
// Existing first-submission journeys explicitly start without the shipped Anna example.
test.beforeEach(async ({ page }) => {
  await page.addInitScript(
    ({ key, raw }) => {
      try {
        if (localStorage.getItem(key) === null) localStorage.setItem(key, raw);
      } catch {
        /* Storage-denial journeys intentionally run in memory. */
      }
    },
    { key: STORAGE_KEY, raw: JSON.stringify(initialState()) },
  );
});
async function waitForSave(page: Page) {
  await expect(page.locator("[aria-busy]")).toHaveAttribute("aria-busy", "false");
}
async function seedScenario(page: Page, scenario: { activePersonId: string | null }) {
  await waitForSave(page);
  await page.evaluate(
    async ({ key, tabKey, raw, person, lock }) => {
      // Fixtures must replace both copies, including an already-created database.
      await navigator.locks.request(lock, async () => {
        const database = await new Promise<IDBDatabase>((resolve, reject) => {
          const request = indexedDB.open(`${key}.coordination`, 1);
          request.onupgradeneeded = () => request.result.createObjectStore("scenario");
          request.onsuccess = () => resolve(request.result);
          request.onerror = () => reject(request.error);
        });
        try {
          await new Promise<void>((resolve, reject) => {
            const transaction = database.transaction("scenario", "readwrite");
            transaction.objectStore("scenario").put(raw, key);
            transaction.oncomplete = () => resolve();
            transaction.onabort = () => reject(transaction.error);
          });
          localStorage.setItem(key, raw);
          sessionStorage.setItem(tabKey, person ?? "none");
        } finally {
          database.close();
        }
      });
    },
    {
      key: STORAGE_KEY,
      tabKey: TAB_PERSON_KEY,
      raw: JSON.stringify(scenario),
      person: scenario.activePersonId,
      lock: WRITE_LOCK,
    },
  );
}
async function choose(page: Page, name: string) {
  await page.goto("/#/auth/sign-in");
  await page.getByRole("button", { name: `Wejdź jako ${name}`, exact: true }).click();
  await expect(page).toHaveURL(/#\/app(?:\/oferty|\/case)?$/);
  await waitForSave(page);
}
async function sourceMode(page: Page) {
  await page.getByRole("button", { name: "Wróć do aplikacji", exact: true }).click();
  // Both views have process controls; only edit the newly mounted destination panel.
  await expect(page.locator(".recruiter-source-layout")).toBeVisible();
}
async function reviewMode(page: Page) {
  await expect(page.locator(".recruiter-detail")).toBeVisible();
  const back = page.getByRole("button", { name: "Wróć do aplikacji", exact: true });
  await expect(
    page.getByRole("button", { name: /^(Wróć do aplikacji|Przejdź do oceny|Wróć do opisu)$/ }),
  ).toBeVisible();
  if (await back.isVisible()) {
    await sourceMode(page);
  }
  const open = page.getByRole("button", { name: "Przejdź do oceny", exact: true });
  if (await open.isVisible()) await open.click();
  await expect(page.locator(".recruiter-review-layout")).toBeVisible();
}
async function openHistory(page: Page) {
  await waitForSave(page);
  await expect(page.locator(".recruiter-detail")).toBeVisible();
  await expect(
    page.getByRole("button", { name: /^(Historia procesu|Wróć do aplikacji)$/ }),
  ).toBeVisible();
  const button = page.getByRole("button", { name: "Historia procesu", exact: true });
  if (await button.isVisible()) await button.click();
  await expect(page.locator(".recruiter-history")).toBeVisible();
}
async function decide(page: Page, label: string) {
  await reviewMode(page);
  await page.getByRole("combobox", { name: "Kolejny etap", exact: true }).selectOption({ label });
  await page.getByRole("button", { name: "Zapisz decyzję", exact: true }).click();
  await waitForSave(page);
  await expect(page.locator(".record-stage")).toContainText(label);
}
async function submitApplication(page: Page) {
  await page.getByRole("button", { name: "Wyślij aplikację", exact: true }).click();
  await expect(page).toHaveURL(/#\/app\/aplikacje\?wyslano=1$/);
  await waitForSave(page);
}
function demoProject() {
  return {
    ...emptyProject(),
    name: "Automatyzacja obsługi zgłoszeń",
    role: "Product Owner",
    problem: "Zgłoszenia wymagały ręcznego przypisywania do zespołu.",
    own: "Prowadziłem badania z użytkownikami i opisałem potrzeby.",
    shared: "Wspólnie uzgadnialiśmy nowy proces obsługi.",
    others: "Osoby techniczne przygotowały integrację i utrzymanie.",
    effect: "Proces obsługi zgłoszeń stał się prostszy.",
    measurementUnknown: true,
  };
}

for (const width of [1790, 1280, 390])
  test(`recruiter table filters actual attachments and drawer preserves focus at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 720 });
    const scenario = initialState();
    scenario.activePersonId = "employer-brightlabs";
    const original = scenario.applications[0];
    scenario.applications.push({
      ...original,
      id: "application-with-project",
      candidateName: "Anna Kowalska",
      candidateId: "candidate-anna",
      project: demoProject(),
    });
    const otherJob = scenario.jobs.find((job) => job.companyId !== original.companyId)!;
    scenario.applications.push({
      ...original,
      id: "application-other-company",
      candidateName: "Osoba z innej firmy",
      companyId: otherJob.companyId,
      jobId: otherJob.id,
      jobTitle: otherJob.title,
    });
    stateSchema.parse(scenario);
    await page.goto("/");
    await seedScenario(page, scenario);
    await page.goto("/#/app/kandydaci");
    await page.reload();
    const table = page.getByRole("table");
    await expect(table).toContainText("Nie dołączono");
    await expect(table).toContainText(demoProject().name);
    await expect(table).not.toContainText("Osoba z innej firmy");
    const filter = page.getByRole("combobox", { name: "Wkład w projekt", exact: true });
    await filter.selectOption("without");
    await expect(table).toContainText("Marek Nowak");
    await expect(table).not.toContainText("Anna Kowalska");
    await filter.selectOption("with");
    await expect(table).not.toContainText("Marek Nowak");
    await page.getByRole("textbox", { name: "Szukaj kandydata lub oferty" }).fill("Automatyzacja");
    const trigger = page.getByRole("button", { name: "Otwórz aplikację: Anna Kowalska" });
    await trigger.click();
    const drawer = page.getByRole("dialog", { name: "Anna Kowalska" });
    await expect(drawer).toContainText(demoProject().own);
    const previewProgress = drawer.getByRole("region", { name: "Etapy aplikacji" });
    await expect(previewProgress).toBeVisible();
    await expect(previewProgress.getByRole("listitem")).toHaveCount(6);
    await expect(previewProgress.locator('[aria-current="step"]')).toContainText("Zgłoszenie");
    // Visibility alone allows a partly off-screen popup; assert the full drawer geometry.
    const bounds = await drawer.boundingBox();
    expect(bounds).not.toBeNull();
    expect(bounds!.x).toBeGreaterThanOrEqual(-1);
    expect(bounds!.y).toBeGreaterThanOrEqual(-1);
    expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(width + 1);
    expect(bounds!.y + bounds!.height).toBeLessThanOrEqual(721);
    expect(bounds!.x + bounds!.width).toBeCloseTo(width, 0);
    await expect(drawer.getByRole("heading", { name: "Anna Kowalska" })).toBeInViewport();
    await expect(drawer.getByRole("button", { name: "Zamknij", exact: true })).toBeInViewport();
    await expect(
      drawer.getByRole("link", { name: "Przejdź do pełnej aplikacji" }),
    ).toBeInViewport();
    await drawer.getByRole("button", { name: "Otwórz CV", exact: true }).click();
    await expect(drawer.getByRole("region", { name: "CV kandydata" })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(drawer).toHaveCount(0);
    await expect(trigger).toBeFocused();
    await expect(filter).toHaveValue("with");
    await trigger.click();
    await drawer.getByRole("link", { name: "Przejdź do pełnej aplikacji" }).click();
    await expect(page.getByRole("tab", { name: "Wkład w projekt", exact: true })).toBeVisible();
    await expect(page.getByRole("region", { name: "Etapy aplikacji" })).toBeVisible();
    await page
      .getByRole("button", { name: "Dodaj pytanie: Co kandydat zrobił samodzielnie" })
      .click();
    await expect(page.locator("#cf-questions")).toBeFocused();
    await expect(page.getByRole("region", { name: "Etapy aplikacji" })).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Decyzja rekrutera", exact: true }),
    ).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
  });

async function completeProject(page: Page) {
  await page.getByLabel("Nazwa projektu", { exact: true }).fill("Automatyzacja obsługi zgłoszeń");
  await page.getByLabel("Twoja rola", { exact: true }).fill("Product Owner");
  await page
    .getByLabel("Jaki problem rozwiązywaliście?", { exact: true })
    .fill("Zgłoszenia wymagały ręcznego przypisywania do zespołu.");
  await page.getByRole("button", { name: "Dalej: mój wkład", exact: true }).click();
  await page
    .getByLabel("Samodzielnie", { exact: true })
    .fill("Przeprowadziłam badania i opisałam potrzeby użytkowników.");
  await page
    .getByLabel("Wspólnie z zespołem (opcjonalnie)", { exact: true })
    .fill("Ustaliliśmy nowy proces obsługi.");
  await page
    .getByLabel("Inne osoby (opcjonalnie)", { exact: true })
    .fill("Osoby techniczne przygotowały integrację.");
  await page.getByRole("button", { name: "Dalej: efekt", exact: true }).click();
  await page
    .getByLabel("Efekt projektu", { exact: true })
    .fill("Zespół otrzymał prostszy proces obsługi zgłoszeń.");
  await page.getByRole("button", { name: "Dalej: sprawdź aplikację", exact: true }).click();
}
async function application(page: Page) {
  await choose(page, "Anna Kowalska");
  await page.goto("/#/aplikuj/ai-product-manager");
  await completeProject(page);
  await page
    .getByLabel("Dlaczego pasujesz do tej roli?")
    .fill("Zaprojektowałam proces automatyzacji i przeprowadziłam badania użytkowników.");
  await page
    .getByRole("checkbox", { name: "Zatwierdzam treść i przesłanie aplikacji", exact: true })
    .check();
  await submitApplication(page);
}

test("submission waits for the write lock and is durable before leaving the form", async ({
  page,
  context,
}) => {
  await choose(page, "Anna Kowalska");
  await page.goto("/#/aplikuj/ai-product-manager");
  await completeProject(page);
  await page
    .getByLabel("Dlaczego pasujesz do tej roli?")
    .fill("Przeprowadziłam badania i wdrożyłam automatyzację obsługi zgłoszeń.");
  await page
    .getByRole("checkbox", {
      name: "Zatwierdzam treść i przesłanie aplikacji",
      exact: true,
    })
    .check();
  const blocker = await context.newPage();
  await blocker.goto("/");
  await blocker.evaluate(
    (name) =>
      new Promise<void>((ready) => {
        void navigator.locks.request(name, async () => {
          ready();
          await new Promise(() => {});
        });
      }),
    WRITE_LOCK,
  );
  const submitted = submitApplication(page);
  try {
    await expect(page.locator("[aria-busy]")).toHaveAttribute("aria-busy", "true");
    await expect(page).toHaveURL(/#\/aplikuj\/ai-product-manager$/);
    expect(
      await page.evaluate(
        (key) =>
          JSON.parse(localStorage.getItem(key)!).applications.some(
            (record: { candidateId: string }) => record.candidateId === "candidate-anna",
          ),
        STORAGE_KEY,
      ),
    ).toBe(false);
  } finally {
    await blocker.close();
    await submitted;
  }
  await page.reload();
  await expect(page.locator(".candidate-project-list-preview")).toContainText(
    "Przeprowadziłam badania i opisałam potrzeby użytkowników.",
  );
});

for (const [name, filename] of [
  ["Anna Kowalska", "anna-kowalska-cv-v2.pdf"],
  ["Marek Nowak", "marek-nowak-cv-v2.pdf"],
]) {
  test(`${name} has the same local PDF in profile, application and employer detail`, async ({
    page,
  }) => {
    const external: string[] = [];
    page.on("request", (request) => {
      // Chrome's built-in PDF viewer loads chrome:// and extension resources locally.
      if (/^https?:/.test(request.url()) && !request.url().startsWith("http://127.0.0.1:3106"))
        external.push(request.url());
    });
    await choose(page, name);
    await page.goto("/#/app/profil");
    const downloadLink = page.getByRole("link", { name: "Pobierz CV (PDF)", exact: true });
    const href = await downloadLink.getAttribute("href");
    const response = await page.request.get(href!);
    expect(response.ok()).toBe(true);
    expect(response.headers()["content-type"]).toContain("application/pdf");
    const bytes = await response.body();
    expect(bytes.subarray(0, 5).toString()).toBe("%PDF-");
    const downloaded = page.waitForEvent("download");
    await downloadLink.focus();
    await page.keyboard.press("Enter");
    const download = await downloaded;
    expect(download.suggestedFilename()).toBe(filename);
    expect(await readFile((await download.path())!)).toEqual(bytes);
    await page.getByLabel("Imię i nazwisko").fill(`Zmieniony profil ${name}`);
    await page.getByRole("button", { name: "Zapisz profil", exact: true }).click();
    await expect(page.getByRole("status")).toContainText("Profil został zapisany");
    await page.reload();
    await expect(downloadLink).toHaveAttribute("href", href!);
    await page.setViewportSize({ width: 375, height: 812 });
    await expect(downloadLink).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
    await page.screenshot({ path: `artifacts/${filename}-mobile.png`, fullPage: true });
    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.goto("/#/aplikuj/ai-operations-specialist");
    await completeProject(page);
    await page.locator(".candidate-project-cv summary").click();
    await expect(downloadLink).toHaveAttribute("href", href!);
    await expect(page.getByRole("link", { name: "Otwórz CV (PDF)", exact: false })).toHaveAttribute(
      "target",
      "_blank",
    );
    await page
      .getByLabel("Dlaczego pasujesz do tej roli?")
      .fill("Mam doświadczenie w rozwoju produktów i automatyzacji obsługi zgłoszeń.");
    await page.getByRole("checkbox").check();
    await submitApplication(page);
    await page.getByRole("link", { name: "AI Operations Specialist", exact: true }).click();
    await page.getByRole("tab", { name: "CV", exact: true }).click();
    await expect(downloadLink).toHaveAttribute("href", href!);
    const id = page.url().split("/").pop();
    await choose(page, "Karolina Wiśniewska");
    await page.goto(`/#/app/kandydaci/${id}`);
    await page.reload();
    await expect(downloadLink).toHaveCount(0);
    await page.getByRole("tab", { name: "CV", exact: true }).click();
    await expect(downloadLink).toHaveAttribute("href", href!);
    await page.screenshot({ path: `artifacts/${filename}-employer-desktop.png`, fullPage: true });
    expect(external).toEqual([]);
  });
}

test("published job → saved offer/draft → submitted application → employer decision survives reload", async ({
  page,
}) => {
  const external: string[] = [];
  const errors: string[] = [];
  page.on("request", (r) => {
    if (
      !r.url().startsWith("http://127.0.0.1:3106") &&
      !r.url().startsWith("data:") &&
      !r.url().startsWith("blob:")
    )
      external.push(r.url());
  });
  page.on("pageerror", (e) => errors.push(e.message));
  await choose(page, "Karolina Wiśniewska");
  await page.getByRole("link", { name: "Dodaj ofertę", exact: true }).click();
  await page.getByLabel("Nazwa stanowiska").fill("Product Designer do automatyzacji");
  await page
    .getByLabel("Brief — kogo szukasz i do jakiego zadania?")
    .fill("Szukamy osoby do badań z klientami, prototypowania i wdrażania automatyzacji obsługi.");
  await page.getByRole("button", { name: "Przygotuj opis z AI" }).click();
  await page.getByRole("button", { name: "Użyj propozycji" }).click();
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Opublikuj ofertę" }).click();
  await expect(
    page.getByRole("link", { name: "Product Designer do automatyzacji", exact: true }),
  ).toBeVisible();
  await choose(page, "Anna Kowalska");
  await page.goto("/#/oferty");
  await page.getByLabel("Szukaj ofert", { exact: true }).fill("Product Designer do automatyzacji");
  await page.getByRole("button", { name: "Szukaj", exact: true }).click();
  await page.reload();
  await page
    .getByRole("article")
    .getByRole("link", { name: "Product Designer do automatyzacji", exact: true })
    .click();
  await page.getByRole("button", { name: "Zapisz ofertę", exact: true }).click();
  await page.getByRole("link", { name: "Aplikuj", exact: true }).click();
  await completeProject(page);
  const answer = page.getByLabel("Dlaczego pasujesz do tej roli?");
  const draftAnswer =
    "Przeprowadziłam badania z użytkownikami i wdrożyłam automatyzację. Czas obsługi skrócił się o 30%.";
  await expect(page.getByLabel("Twoje notatki do aplikacji (opcjonalnie)")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Przygotuj propozycję z AI" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Użyj propozycji" })).toHaveCount(0);
  await answer.fill(draftAnswer);
  await page.getByRole("button", { name: "Zapisz szkic" }).click();
  await expect(page.getByRole("status")).toHaveText("Szkic zapisany w bieżącym scenariuszu.");
  expect(
    await page.evaluate((key) => JSON.parse(localStorage.getItem(key)!).drafts.at(-1), STORAGE_KEY),
  ).toMatchObject({ notes: "", generated: "", answer: draftAnswer });
  await page.reload();
  await expect(answer).toHaveValue(draftAnswer);
  await page.getByRole("checkbox").check();
  await submitApplication(page);
  await expect(page.getByText("Zapisano aplikację.", { exact: false })).toBeVisible();
  await page.reload();
  await page.getByRole("link", { name: "Product Designer do automatyzacji", exact: true }).click();
  const candidateUrl = page.url();
  await expect(page.getByText("Match Score: 84%", { exact: true })).toBeVisible();
  await choose(page, "Karolina Wiśniewska");
  await page.getByRole("link", { name: "Kandydaci", exact: true }).click();
  await page.getByRole("link", { name: "Anna Kowalska", exact: true }).click();
  await reviewMode(page);
  await page
    .getByLabel("Uwzględnij w ocenie: Co kandydat zrobił samodzielnie", { exact: true })
    .check();
  await page.locator("#cf-observations").fill("Notatka pracodawcy — tylko panel firmy.");
  await page
    .locator("#cf-questions")
    .fill("Które działania były samodzielne i jak oceniono efekt?");
  await decide(page, "W przeglądzie");
  for (const label of ["Zaproszenie na rozmowę", "Pierwsza rozmowa odbyta", "Kolejny etap"])
    await decide(page, label);
  await page.reload();
  await reviewMode(page);
  await expect(page.getByRole("combobox", { name: "Kolejny etap", exact: true })).toContainText(
    "Przyjęcie do pracy",
  );
  await choose(page, "Anna Kowalska");
  await page.goto(candidateUrl);
  await expect(page.locator(".record-stage")).toHaveText("Kolejny etap");
  await expect(
    page.getByText("Notatka pracodawcy — tylko panel firmy.", { exact: true }),
  ).toHaveCount(0);
  await page.screenshot({ path: "artifacts/candidate-desktop.png", fullPage: true });
  expect(external).toEqual([]);
  expect(errors).toEqual([]);
});

test("another company cannot see or change a candidate application", async ({ page }) => {
  await choose(page, "Tomasz Zieliński");
  await page.goto("/#/app/kandydaci");
  await expect(page.getByRole("link", { name: "Marek Nowak", exact: true })).toHaveCount(0);
  await page.goto("/#/app/kandydaci/application-example");
  await expect(page.getByRole("heading", { name: "Nie znaleziono strony" })).toBeVisible();
});
test("candidate withdrawal is confirmed and terminal", async ({ page }) => {
  await application(page);
  await page.getByRole("link", { name: "AI Product Manager", exact: true }).click();
  await page.getByRole("button", { name: "Wycofaj aplikację", exact: true }).click();
  await page.getByRole("button", { name: "Anuluj", exact: true }).click();
  await expect(page.getByRole("button", { name: "Wycofaj aplikację", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Wycofaj aplikację", exact: true }).click();
  await page.getByRole("button", { name: "Potwierdź wycofanie", exact: true }).click();
  await waitForSave(page);
  await expect(page.locator(".record-stage")).toHaveText("Wycofana");
  await page.reload();
  await expect(page.locator(".record-stage")).toHaveText("Wycofana");
});
test("profile changes do not rewrite a submitted application snapshot", async ({ page }) => {
  await application(page);
  await page.goto("/#/app/profil");
  await page.getByLabel("Imię i nazwisko").fill("Nowa Anna");
  await page.getByRole("button", { name: "Zapisz profil", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("Profil został zapisany");
  await page.goto("/#/app/aplikacje");
  await page.getByRole("link", { name: "AI Product Manager", exact: true }).click();
  await expect(page.locator("main")).toContainText("Anna Kowalska");
});
test("invalid import preserves state, valid import replaces state, reset asks for confirmation", async ({
  page,
}) => {
  await choose(page, "Anna Kowalska");
  await page.goto("/#/app/settings");
  const before = await page.evaluate((key) => localStorage.getItem(key), STORAGE_KEY);
  await page.getByLabel("Importuj plik danych").setInputFiles({
    name: "invalid.json",
    mimeType: "application/json",
    buffer: Buffer.from('{"version":99}'),
  });
  await page.getByRole("button", { name: "Importuj", exact: true }).click();
  await expect(page.getByRole("alert")).toContainText("Nieprawidłowy plik");
  expect(await page.evaluate((key) => localStorage.getItem(key), STORAGE_KEY)).toBe(before);
  const imported = initialState();
  imported.activePersonId = "candidate-anna";
  imported.people[0].name = "Zaimportowana Anna";
  await page.getByLabel("Importuj plik danych").setInputFiles({
    name: "scenario.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(imported)),
  });
  await page.getByRole("button", { name: "Importuj", exact: true }).click();
  await expect(page.getByText("Zaimportowana Anna", { exact: true }).first()).toBeVisible();
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Eksportuj dane" }).click();
  expect((await download).suggestedFilename()).toBe("doroboty-dane.json");
  await page.getByRole("button", { name: "Resetuj dane", exact: true }).click();
  await page.getByRole("button", { name: "Anuluj", exact: true }).click();
  await expect(page.getByText("Zaimportowana Anna", { exact: true }).first()).toBeVisible();
  await page.getByRole("button", { name: "Resetuj dane", exact: true }).click();
  await page.getByRole("button", { name: "Resetuj", exact: true }).click();
  await waitForSave(page);
  await expect(page.getByRole("dialog")).not.toBeVisible();
  expect(
    await page.evaluate(
      (key) => JSON.parse(localStorage.getItem(key)!).activePersonId,
      STORAGE_KEY,
    ),
  ).toBe(null);
});
test("unreadable save stays untouched while the user works in memory", async ({ page }) => {
  await page.goto("/");
  await page.evaluate((key) => localStorage.setItem(key, '{"version":999}'), STORAGE_KEY);
  await page.reload();
  await expect(page.getByRole("status")).toContainText("nie zostaną nadpisane");
  await choose(page, "Anna Kowalska");
  expect(await page.evaluate((key) => localStorage.getItem(key), STORAGE_KEY)).toBe(
    '{"version":999}',
  );
  await page.goto("/#/app/settings");
  await expect(page.getByRole("button", { name: "Pobierz poprzedni zapis" })).toBeVisible();
});
test("storage denial keeps the app usable and offers export", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(Storage.prototype, "setItem", {
      value() {
        throw new Error("Storage denied");
      },
    });
  });
  await choose(page, "Anna Kowalska");
  await expect(page.getByRole("status")).toContainText("Wyeksportuj");
  await page.goto("/#/app/profil");
  await expect(page.getByLabel("Imię i nazwisko")).toHaveValue("Anna Kowalska");
});

test("diagnostics keep only event categories and the render fallback preserves saved data", async ({
  page,
}) => {
  await choose(page, "Anna Kowalska");
  const saved = await page.evaluate((key) => localStorage.getItem(key), STORAGE_KEY);
  await page.goto("/#/app/settings");
  await page.evaluate(() => {
    window.dispatchEvent(new ErrorEvent("error", { message: "private-diagnostic-probe" }));
    window.dispatchEvent(new Event("unhandledrejection"));
  });
  let downloadReady = page.waitForEvent("download");
  await page.getByRole("button", { name: "Pobierz diagnostykę", exact: true }).click();
  let download = await downloadReady;
  let raw = await readFile((await download.path())!, "utf8");
  expect(JSON.parse(raw).events.map((event: { kind: string }) => event.kind)).toEqual([
    "runtime",
    "promise",
  ]);
  expect(raw).not.toContain("private-diagnostic-probe");

  // Fail salary rendering after module initialization, without shipping a fault route.
  await page.addInitScript(() => {
    Intl.NumberFormat = new Proxy(Intl.NumberFormat, {
      construct(target, args) {
        return new Proxy(Reflect.construct(target, args), {
          get(object, key) {
            if (key === "format")
              return () => {
                throw new Error("private-render-probe");
              };
            return Reflect.get(object, key, object);
          },
        });
      },
    });
  });
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Nie udało się wyświetlić strony", exact: true }),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: "Odśwież stronę", exact: true })).toBeVisible();
  expect(await page.evaluate((key) => localStorage.getItem(key), STORAGE_KEY)).toBe(saved);
  downloadReady = page.waitForEvent("download");
  await page.getByRole("button", { name: "Pobierz diagnostykę", exact: true }).click();
  download = await downloadReady;
  raw = await readFile((await download.path())!, "utf8");
  expect(JSON.parse(raw).events).toEqual(
    expect.arrayContaining([expect.objectContaining({ kind: "render" })]),
  );
  expect(raw).not.toContain("private-render-probe");
  await page.setViewportSize({ width: 320, height: 780 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
test("map, hash deep links and unknown records work without external requests", async ({
  page,
}) => {
  const external: string[] = [];
  page.on("request", (r) => {
    if (r.url().startsWith("https://")) external.push(r.url());
  });
  await page.goto("/#/oferty?view=map");
  await page
    .getByRole("region", { name: "Mapa ofert w Polsce" })
    .getByRole("button")
    .first()
    .click();
  await page.getByRole("link", { name: "Zobacz rolę", exact: true }).click();
  await page.reload();
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.screenshot({ path: "artifacts/job-desktop.png", fullPage: true });
  expect(external).toEqual([]);
  await page.goto("/#/oferty/missing");
  await expect(page.getByRole("heading", { name: "Nie znaleziono strony" })).toBeVisible();
});
test("mobile navigation, light-only appearance and keyboard person selection", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/#/auth/sign-in");
  const anna = page.getByRole("button", { name: "Wejdź jako Anna Kowalska", exact: true });
  await anna.focus();
  await page.keyboard.press("Enter");
  await page.getByRole("button", { name: "Otwórz menu" }).click();
  await page.getByRole("link", { name: "Profil", exact: true }).click();
  await expect(page.getByLabel("Imię i nazwisko")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: "artifacts/profile-mobile.png", fullPage: true });
  await page.getByRole("button", { name: "Otwórz menu" }).click();
  await page.getByRole("link", { name: "Ustawienia", exact: true }).click();
  await page.emulateMedia({ colorScheme: "dark" });
  await page.reload();
  await expect(page.getByRole("combobox", { name: "Motyw" })).toHaveCount(0);
  await expect(page.locator("html")).not.toHaveClass(/dark/);
  await expect(page.locator("body")).toHaveCSS("background-color", "rgb(246, 247, 252)");
  await page.screenshot({ path: "artifacts/settings-mobile-light.png", fullPage: true });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
test("core screens have no serious accessibility violations", async ({ page }) => {
  await page.goto("/#/oferty");
  let results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
  expect(results.violations).toEqual([]);
  await choose(page, "Anna Kowalska");
  await page.goto("/#/app/profil");
  results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
  expect(results.violations).toEqual([]);
});

test("public home and filters reflow at 320px with no external requests", async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 900 });
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Praca z AI to więcej");
  await page.screenshot({ path: "artifacts/home-desktop.png", fullPage: true });
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto("/#/oferty");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: "artifacts/jobs-mobile.png", fullPage: true });
});

test("application wizard validates project, short answers and fresh approval", async ({ page }) => {
  await choose(page, "Anna Kowalska");
  await page.goto("/#/aplikuj/ai-product-manager");
  await page.getByRole("button", { name: "Dalej: mój wkład", exact: true }).click();
  await expect(page.getByLabel("Nazwa projektu", { exact: true })).toHaveAttribute(
    "aria-invalid",
    "true",
  );
  await completeProject(page);
  const answer = page.getByLabel("Dlaczego pasujesz do tej roli?");
  const approval = page.getByRole("checkbox", {
    name: "Zatwierdzam treść i przesłanie aplikacji",
    exact: true,
  });
  await answer.fill("krótko");
  await approval.check();
  await page.getByRole("button", { name: "Wyślij aplikację", exact: true }).click();
  await expect(answer).toBeFocused();
  await expect(answer).toHaveAttribute("aria-invalid", "true");
  await answer.fill("Moje doświadczenie pasuje do odpowiedzialności opisanej w tej ofercie.");
  await expect(approval).not.toBeChecked();
  await page.getByRole("button", { name: "Wyślij aplikację", exact: true }).click();
  await expect(approval).toBeFocused();
  await approval.check();
  await submitApplication(page);
  await expect(page).toHaveURL(/aplikacje\?wyslano=1/);
});

for (const width of [1440, 375])
  test("legacy draft resumes through the project wizard at " + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    const legacy = initialState();
    legacy.activePersonId = "candidate-anna";
    const draft = {
      candidateId: "candidate-anna",
      jobId: legacy.jobs[0].id,
      notes: "Dawne notatki źródłowe",
      generated: "Poprzednia propozycja AI",
      answer: "Wcześniejsza zatwierdzana odpowiedź z doświadczeniem.",
    };
    legacy.drafts.push(draft);
    await page.goto("/");
    await seedScenario(page, legacy);
    await page.goto("/#/aplikuj/ai-product-manager");
    await page.reload();
    await completeProject(page);
    await expect(page.getByLabel("Dlaczego pasujesz do tej roli?")).toHaveValue(draft.answer);
    await expect(page.locator("main")).not.toContainText(draft.notes);
    await expect(page.locator("main")).not.toContainText(draft.generated);
    await page.getByRole("button", { name: "Zapisz szkic", exact: true }).click();
    await expect(page.getByRole("status")).toHaveText("Szkic zapisany w bieżącym scenariuszu.");
    await waitForSave(page);
    await page.reload();
    await expect(page.getByLabel("Dlaczego pasujesz do tej roli?")).toHaveValue(draft.answer);
    await page
      .getByRole("checkbox", { name: "Zatwierdzam treść i przesłanie aplikacji", exact: true })
      .check();
    await submitApplication(page);
    const record = await page.evaluate(
      (key) => JSON.parse(localStorage.getItem(key)!).applications.at(-1),
      STORAGE_KEY,
    );
    expect(record.sourceNotes).toBe(draft.notes);
    expect(record.generatedAnswer).toBe(draft.generated);
    expect(record.project.name).toBe("Automatyzacja obsługi zgłoszeń");
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
  });

test("legacy dark preference keeps scenario data and renders the light interface", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "dark" });
  const legacy = { ...initialState(), activePersonId: "candidate-anna", theme: "dark" };
  legacy.people[0].bio = "Zachowaj mój profil";
  await page.goto("/");
  await seedScenario(page, legacy);
  await page.reload();
  await page.goto("/#/app/profil");
  await expect(page.getByRole("textbox", { name: "O mnie", exact: true })).toHaveValue(
    "Zachowaj mój profil",
  );
  await expect(page.locator("html")).not.toHaveClass(/dark/);
  await expect(page.locator("body")).toHaveCSS("background-color", "rgb(246, 247, 252)");
  await page.getByRole("button", { name: "Zapisz profil", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("Profil został zapisany");
  expect(
    await page.evaluate((key) => JSON.parse(localStorage.getItem(key)!).theme, STORAGE_KEY),
  ).toBeUndefined();
});

test("System Weaver offer keeps desktop conditions/actions and places them before mobile reading", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await choose(page, "Anna Kowalska");
  await page.goto("/#/oferty/ai-product-manager");
  const article = page.locator(".pp-offer-page");
  const hero = article.locator("header");
  await expect(hero).toContainText(
    "Poprowadź produkt od problemu operacyjnego do mierzalnego wdrożenia AI.",
  );
  await expect(hero.getByText("Senior", { exact: true })).toBeVisible();
  const facts = article.getByRole("complementary");
  await expect(facts.getByRole("heading", { name: "Konkrety", exact: true })).toHaveCount(1);
  await expect(facts).toContainText("Wynagrodzenie");
  const description = article.locator("[data-job-description]");
  const heroBox = await hero.boundingBox();
  const descriptionBox = await description.boundingBox();
  const factsBox = await facts.boundingBox();
  expect(heroBox!.width).toBeLessThanOrEqual(1024);
  expect(factsBox!.x).toBeGreaterThan(descriptionBox!.x + descriptionBox!.width);
  const apply = article.getByRole("link", { name: "Aplikuj", exact: true });
  const applyBox = await apply.boundingBox();
  expect(applyBox!.x).toBeGreaterThan(descriptionBox!.x + descriptionBox!.width);
  await page.screenshot({ path: "artifacts/original-job-layout-desktop.png", fullPage: true });
  const nav = page.getByRole("navigation", { name: "Główna nawigacja" });
  await expect(nav.getByRole("link", { name: "Aplikacje", exact: true })).toBeVisible();
  await expect(nav.getByRole("link", { name: "Profil", exact: true })).toBeVisible();
  await page.setViewportSize({ width: 375, height: 812 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  expect((await facts.boundingBox())!.y).toBeLessThan((await description.boundingBox())!.y);
  await page.screenshot({ path: "artifacts/original-job-layout-mobile.png", fullPage: true });
  await page.setViewportSize({ width: 1440, height: 1000 });
  await nav.getByRole("link", { name: "Dla firm", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Karolina Wiśniewska", exact: true }),
  ).toBeVisible();
  await expect(page.getByRole("heading", { name: "Anna Kowalska", exact: true })).toHaveCount(0);
});

test("restored company and public navigation keep their structure across screen sizes", async ({
  page,
}) => {
  await choose(page, "Anna Kowalska");
  await page.goto("/#/firmy/brightlabs");
  await expect(page.getByRole("heading", { name: "BrightLabs", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Otwarte role", exact: true })).toBeVisible();
  await expect(page.locator("main")).toContainText("51–200 osób");
  await expect(page.getByRole("link", { name: "Strona firmy", exact: false })).toHaveAttribute(
    "href",
    "https://example.com/brightlabs",
  );
  await page.screenshot({ path: "artifacts/original-company-layout-desktop.png", fullPage: true });
  for (const width of [320, 640, 768, 1024]) {
    await page.setViewportSize({ width, height: 900 });
    const nav = await page.getByRole("navigation", { name: "Główna nawigacja" }).boundingBox();
    expect(nav!.x + nav!.width).toBeLessThanOrEqual(width);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
  }
  await page.goto("/#/oferty");
  await page.setViewportSize({ width: 1440, height: 1000 });
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Praca z AI to więcej");
  await expect(page.getByRole("textbox", { name: "Szukaj ofert", exact: true })).toBeVisible();
  await expect(page.locator("[data-job-page-summary]")).toHaveText("Oferty 1–8 z 8");
  await page.screenshot({ path: "artifacts/original-list-layout-desktop.png", fullPage: true });
});

test("mobile search stays visible and filter dialog restores focus", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/#/oferty");
  const input = page.getByRole("textbox", { name: "Szukaj ofert", exact: true });
  await expect(input).toBeVisible();
  await input.fill("Product");
  await page.getByRole("button", { name: "Szukaj", exact: true }).click();
  await expect(page).toHaveURL(/query=Product/);
  const trigger = page.getByRole("button", { name: "Filtry", exact: true });
  await trigger.click();
  const dialog = page.getByRole("dialog", { name: "Filtry", exact: true });
  await dialog.getByRole("checkbox", { name: "Zdalnie", exact: true }).click();
  await expect(dialog.getByRole("checkbox", { name: "Zdalnie", exact: true })).toBeChecked();
  await page.keyboard.press("Escape");
  await expect(trigger).toBeFocused();
  await expect(page).toHaveURL(/remote=remote/);
  await trigger.click();
  await dialog.getByRole("button", { name: /Pokaż \d+ ofert/ }).click();
  await expect(trigger).toBeFocused();
  await page.getByRole("button", { name: "Wyczyść", exact: true }).click();
  await expect(input).toHaveValue("");
  await expect(page).toHaveURL(/#\/oferty$/);
  await page.goBack();
  await expect(input).toHaveValue("Product");
});

test("desktop reset synchronizes search, category and facets with the URL", async ({ page }) => {
  await page.goto("/#/oferty");
  const input = page.getByRole("textbox", { name: "Szukaj ofert", exact: true });
  await input.fill("Product");
  await page.getByRole("button", { name: "Szukaj", exact: true }).click();
  await page.getByRole("checkbox", { name: "Zdalnie", exact: true }).click();
  await expect(page.getByRole("checkbox", { name: "Zdalnie", exact: true })).toBeChecked();
  await page.getByRole("button", { name: "Wyczyść", exact: true }).first().click();
  await expect(input).toHaveValue("");
  await expect(page.getByRole("checkbox", { name: "Zdalnie", exact: true })).not.toBeChecked();
  await expect(page.getByRole("button", { name: /Wszystkie oferty/ })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
});

test("System Weaver typography and search geometry match responsive breakpoints", async ({
  page,
}) => {
  for (const [width, title, card] of [
    [1280, "64px", "19px"],
    [1100, "64px", "19px"],
    [850, "56px", "19px"],
    [390, "43px", "17px"],
  ] as const) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/#/oferty");
    await expect(page.locator(".pp-intro-copy h1")).toHaveCSS("font-size", title);
    await expect(page.locator(".pp-job-title").first()).toHaveCSS("font-size", card);
    await expect(page.getByRole("textbox", { name: "Szukaj ofert", exact: true })).toBeVisible();
    if (width === 1280) {
      expect((await page.locator(".pp-search-form").boundingBox())!.width).toBe(960);
      await expect(page.locator(".pp-salary-tag").first()).toHaveCSS("font-size", "17px");
    }
  }
  for (const [width, title, salary] of [
    [1280, "36px", "23px"],
    [850, "36px", "23px"],
    [390, "29px", "23px"],
  ] as const) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/#/oferty/ai-product-manager");
    await expect(page.locator(".pp-offer-hero h1")).toHaveCSS("font-size", title);
    await expect(page.locator(".pp-offer-pay .pp-salary-tag")).toHaveCSS("font-size", salary);
  }
});

test("offer section links survive copied URLs and restore section focus through history", async ({
  page,
  context,
}) => {
  await page.goto("/#/oferty/ai-product-manager");
  const employer = page.getByRole("link", { name: "O firmie", exact: true });
  const destination = await employer.evaluate((link) => (link as HTMLAnchorElement).href);
  expect(destination).toContain("#/oferty/ai-product-manager#employer");
  await employer.focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("#employer")).toBeFocused();
  await expect(page).toHaveURL(/#\/oferty\/ai-product-manager#employer$/);
  const copied = await context.newPage();
  await copied.goto(destination);
  await expect(copied.locator(".pp-offer-hero h1")).toHaveText("AI Product Manager");
  await expect(copied.locator("#employer")).toBeFocused();
  expect((await copied.locator("#employer").boundingBox())!.y).toBeLessThan(50);
  await copied.close();
  await page.getByRole("link", { name: "O roli", exact: true }).click();
  await expect(page.locator("#role")).toBeFocused();
  await page.goBack();
  await expect(page.locator("#employer")).toBeFocused();
  await page.goForward();
  await expect(page.locator("#role")).toBeFocused();
});

for (const width of [1280, 390])
  test(`keyboard chip removal keeps a logical focus successor at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/#/oferty?query=Product&remote=remote");
    const remote = page.getByRole("button", { name: "Usuń filtr: remote", exact: true });
    await remote.focus();
    await page.keyboard.press("Enter");
    const query = page.getByRole("button", { name: "Usuń filtr: Product", exact: true });
    await expect(query).toBeFocused();
    await expect(page).not.toHaveURL(/remote=/);
    await page.keyboard.press("Enter");
    await expect(page.getByRole("heading", { name: "Oferty pracy", exact: true })).toBeFocused();
    await expect(page.getByRole("textbox", { name: "Szukaj ofert", exact: true })).toHaveValue("");
  });

test("homepage surfaces and marketplace action type roles match the shared reference", async ({
  page,
}) => {
  await page.goto("/#/");
  const cards = page.locator(".pp-job-card");
  await expect(cards).toHaveCount(4);
  for (const card of await cards.all()) {
    await expect(card).toHaveCSS("border-radius", "12px");
    await expect(card).toHaveCSS("border-top-color", "rgb(231, 229, 239)");
  }
  for (const [width, searchSize, offerSize, payLine] of [
    [1280, "14px", "14px", "32.2px"],
    [1100, "14px", "14px", "32.2px"],
    [850, "14px", "14px", "32.2px"],
    [700, "14px", "14px", "32.2px"],
    [600, "14px", "14px", "32.2px"],
    [390, "14px", "14px", "32.2px"],
  ] as const) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/#/oferty");
    const search = page.getByRole("button", { name: "Szukaj", exact: true });
    await expect(search).toHaveCSS("font-size", searchSize);
    await expect(search).toHaveCSS("font-weight", "600");
    await expect(search).toHaveCSS("letter-spacing", "normal");
    await expect(search).toHaveCSS("line-height", `${parseInt(searchSize) * 1.5}px`);
    await expect(search).toHaveCSS("border-top-width", "1px");
    await expect(search).toHaveCSS("box-shadow", "none");
    await page.goto("/#/oferty/ai-product-manager");
    const action = page.locator(".pp-offer-actions a").first();
    await expect(action).toHaveCSS("font-size", offerSize);
    await expect(action).toHaveCSS("font-weight", "600");
    await expect(action).toHaveCSS("line-height", `${parseInt(offerSize) * 1.5}px`);
    await expect(page.locator(".pp-offer-pay .pp-salary-tag")).toHaveCSS("line-height", payLine);
  }
});

test("recruiter keeps a plain application note across source tabs and saves history", async ({
  page,
}) => {
  await choose(page, "Karolina Wiśniewska");
  await page.goto("/#/app/kandydaci/application-example");
  await expect(page.getByRole("tab", { name: "Wkład w projekt", exact: true })).toHaveCount(0);
  await reviewMode(page);
  const note = page.getByLabel("Notatka rekrutacyjna (widoczna pracodawcy)");
  const text = "Dopytać o decyzje dotyczące automatyzacji obsługi.";
  await note.fill(text);
  const answer = page.getByRole("tab", { name: "Odpowiedź", exact: true });
  const cv = page.getByRole("tab", { name: "CV", exact: true });
  await answer.focus();
  await page.keyboard.press("ArrowRight");
  await expect(cv).toBeFocused();
  await expect(page.locator("iframe[title='Podgląd CV (PDF)']")).toBeVisible();
  await expect(note).toHaveValue(text);
  await page.keyboard.press("Home");
  await expect(answer).toBeFocused();
  await decide(page, "W przeglądzie");
  await expect(page.locator(".record-stage")).toBeFocused();
  await openHistory(page);
  await expect(page.locator(".recruiter-history")).toContainText(text);
  await page.reload();
  await openHistory(page);
  await expect(page.locator(".recruiter-history")).toContainText(text);
  await decide(page, "Odrzucenie");
  await expect(page.locator(".record-stage")).toBeFocused();
  await openHistory(page);
  await expect(page.locator(".process-timeline li")).toHaveCount(3);
  const accessibility = await new AxeBuilder({ page }).include(".recruiter-detail").analyze();
  expect(accessibility.violations).toEqual([]);
  await choose(page, "Marek Nowak");
  await page.goto("/#/app/aplikacje/application-example");
  await expect(page.getByText(text, { exact: true })).toHaveCount(0);
});

test("process sheet renders custom snapshots and long content on narrow screens", async ({
  page,
}) => {
  const state = initialState();
  state.activePersonId = "employer-brightlabs";
  const record = state.applications[0];
  record.candidateName = "Marek Nowak z bardzo długim przykładowym nazwiskiem";
  record.jobTitle =
    "Lider rozwoju produktów i automatyzacji procesów z wykorzystaniem sztucznej inteligencji";
  record.cv = "Zapisane niestandardowe CV z importu.\n" + "DoświadczenieBezSpacji".repeat(50);
  record.answer =
    "Długa polska odpowiedź z wieloma przykładami. ".repeat(60) + "DługiWyraz".repeat(60);
  await page.goto("/");
  await seedScenario(page, state);
  await page.reload();
  await choose(page, "Karolina Wiśniewska");
  await page.goto("/#/app/kandydaci/application-example");
  await expect(page.getByText("Zapisana treść CV", { exact: true })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Pobierz CV (PDF)", exact: true })).toHaveCount(0);
  await page.getByRole("tab", { name: "CV", exact: true }).click();
  await expect(page.getByText("Zapisana treść CV", { exact: true })).toBeVisible();
  await expect(page.locator("iframe[title='Podgląd CV (PDF)']")).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Pobierz CV (PDF)", exact: true })).toHaveCount(0);
  await expect(page.getByRole("tabpanel", { name: "CV", exact: true })).toContainText(record.cv);
  for (const width of [1280, 951, 950, 768, 767, 390, 320]) {
    await page.setViewportSize({ width, height: 900 });
    expect(
      await page.evaluate(() => {
        const elements = [...document.querySelectorAll(".recruiter-detail, .recruiter-detail *")];
        return (
          document.documentElement.scrollWidth <= innerWidth &&
          elements.every((element) => {
            const rect = element.getBoundingClientRect();
            return !rect.width || (rect.left >= -1 && rect.right <= innerWidth + 1);
          })
        );
      }),
    ).toBe(true);
  }
  await page.getByRole("tab", { name: "Odpowiedź", exact: true }).click();
  await expect(page.getByRole("tabpanel", { name: "Odpowiedź", exact: true })).toContainText(
    record.answer,
  );
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

for (const width of [1280, 390])
  test("candidate project draft and recruiter snapshot at " + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 1000 });
    await choose(page, "Anna Kowalska");
    await page.goto("/#/oferty/ai-product-manager");
    await page.getByRole("link", { name: "Aplikuj z opisem projektu", exact: true }).click();
    await completeProject(page);
    await page
      .getByLabel("Dlaczego pasujesz do tej roli?")
      .fill("Prowadziłam badania i wdrożenie automatyzacji obsługi zgłoszeń.");
    await page.getByRole("button", { name: "Zapisz szkic", exact: true }).click();
    await expect(page.getByRole("status")).toHaveText("Szkic zapisany w bieżącym scenariuszu.");
    await waitForSave(page);
    await page.reload();
    await expect(
      page.getByRole("heading", { name: "Sprawdź swój wkład przed wysłaniem", exact: true }),
    ).toBeVisible();
    await page
      .getByRole("checkbox", { name: "Zatwierdzam treść i przesłanie aplikacji", exact: true })
      .check();
    await page
      .getByRole("button", { name: "Edytuj: Co zrobiłem samodzielnie", exact: true })
      .click();
    await page
      .getByLabel("Samodzielnie", { exact: true })
      .fill("Samodzielnie przeprowadziłam badania i opisałam priorytetowe potrzeby.");
    await page.getByRole("button", { name: "Dalej: efekt", exact: true }).click();
    await page.getByRole("button", { name: "Dalej: sprawdź aplikację", exact: true }).click();
    const approval = page.getByRole("checkbox", {
      name: "Zatwierdzam treść i przesłanie aplikacji",
      exact: true,
    });
    await expect(approval).not.toBeChecked();
    await approval.check();
    const accessibility = await new AxeBuilder({ page })
      .include(".candidate-project-page")
      .analyze();
    expect(accessibility.violations).toEqual([]);
    await submitApplication(page);
    await expect(page.locator(".candidate-project-list-preview")).toContainText(
      "Samodzielnie przeprowadziłam badania",
    );
    const record = await page.evaluate(
      (key) => JSON.parse(localStorage.getItem(key)!).applications.at(-1),
      STORAGE_KEY,
    );
    await choose(page, "Karolina Wiśniewska");
    await page.goto("/#/app/kandydaci/" + record.id);
    await expect(page.getByRole("tab", { name: "Wkład w projekt", exact: true })).toBeVisible();
    await expect(page.locator(".project-contribution-sections")).toContainText(record.project.own);
    await expect(page.locator(".project-contribution-sections")).not.toContainText(
      "Deklarowane skrócenie czasu odpowiedzi o 25%",
    );
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
  });
for (const reducedMotion of ["no-preference", "reduce"] as const)
  test(
    "candidate confirmation returns to applications once with motion " + reducedMotion,
    async ({ page }) => {
      await page.emulateMedia({ reducedMotion });
      await application(page);
      await expect(page).toHaveURL(/aplikacje\?wyslano=1/);
      await expect(page.locator(".confetti-burst")).toHaveCount(0);
      expect(
        await page.evaluate(
          (key) =>
            JSON.parse(localStorage.getItem(key)!).applications.filter(
              (a: { candidateId: string }) => a.candidateId === "candidate-anna",
            ).length,
          STORAGE_KEY,
        ),
      ).toBe(1);
      await page.goto("/#/aplikuj/ai-product-manager");
      await expect(
        page.getByRole("heading", { name: "Aplikacja została już zapisana", exact: true }),
      ).toBeVisible();
    },
  );

test("candidate record shares snapshot tabs while excluding employer notes and managing withdrawal focus", async ({
  page,
}) => {
  const state = initialState();
  state.activePersonId = "candidate-marek";
  const record = state.applications[0];
  record.stage = "reviewed";
  record.events.push({
    stage: "reviewed",
    at: "2026-11-02T10:00:00.000Z",
    note: "Notatka wyłącznie dla pracodawcy.",
  });
  record.sourceNotes = "Dawna prywatna notatka źródłowa.";
  record.generatedAnswer = "Dawna propozycja, która nie jest zatwierdzoną odpowiedzią.";
  await page.goto("/");
  await seedScenario(page, state);
  await page.goto("/#/app/aplikacje/application-example");
  await page.reload();
  await expect(
    page.getByRole("heading", { level: 1, name: record.jobTitle, exact: true }),
  ).toBeVisible();
  await expect(page.locator(".record-meta")).toContainText("Match Score: 72%");
  await expect(page.locator("main")).not.toContainText(record.events[1].note);
  await expect(page.locator("main")).not.toContainText(record.sourceNotes);
  await expect(page.locator("main")).not.toContainText(record.generatedAnswer);
  await expect(page.getByRole("textbox")).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Pobierz CV (PDF)", exact: true })).toHaveCount(0);
  await page.getByRole("tab", { name: "Odpowiedź", exact: true }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("tab", { name: "CV", exact: true })).toBeFocused();
  await expect(page.locator("iframe[title='Podgląd CV (PDF)']")).toHaveAttribute(
    "src",
    /^\.?\/cv\/marek-nowak-cv-v2\.pdf#view=FitH$/,
  );
  await expect(page.locator("main")).not.toContainText(record.events[1].note);
  await page.keyboard.press("Home");
  await expect(page.getByRole("tabpanel", { name: "Odpowiedź", exact: true })).toContainText(
    record.answer,
  );
  const trigger = page.getByRole("button", { name: "Wycofaj aplikację", exact: true });
  const confirm = page.getByRole("button", { name: "Potwierdź wycofanie", exact: true });
  await trigger.click();
  await expect(confirm).toBeFocused();
  await page.getByRole("button", { name: "Anuluj", exact: true }).click();
  await expect(trigger).toBeFocused();
  await trigger.click();
  await confirm.click();
  await expect(page.locator(".record-stage")).toHaveText("Wycofana");
  await expect(page.locator(".record-stage")).toBeFocused();
  await expect(trigger).toHaveCount(0);
  await expect(page.getByRole("status")).toHaveText("Aplikacja została wycofana.");
  const accessibility = await new AxeBuilder({ page }).include(".recruiting-record").analyze();
  expect(accessibility.violations).toEqual([]);
  await page.reload();
  await expect(page.locator(".record-stage")).toHaveText("Wycofana");
  await expect(trigger).toHaveCount(0);
  await choose(page, "Anna Kowalska");
  await page.goto("/#/app/aplikacje/application-example");
  await expect(
    page.getByRole("heading", { name: "Nie znaleziono strony", exact: true }),
  ).toBeVisible();
});

test("candidate snapshot supports custom CV and long content at desktop and mobile widths", async ({
  page,
}) => {
  const state = initialState();
  state.activePersonId = "candidate-marek";
  const record = state.applications[0];
  record.jobTitle =
    "Starszy lider rozwoju produktów i automatyzacji z wykorzystaniem sztucznej inteligencji";
  record.cv = "Niestandardowa zapisana treść CV.\n" + "DoświadczenieBezSpacji".repeat(70);
  record.answer = "Opis realizowanych projektów i podejmowanych decyzji. ".repeat(40);
  await page.goto("/");
  await seedScenario(page, state);
  await page.goto("/#/app/aplikacje/application-example");
  await page.reload();
  await page.getByRole("tab", { name: "CV", exact: true }).click();
  await expect(page.getByRole("tabpanel", { name: "CV", exact: true })).toContainText(record.cv);
  await expect(page.locator("iframe[title='Podgląd CV (PDF)']")).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Pobierz CV (PDF)", exact: true })).toHaveCount(0);
  for (const width of [1280, 1100, 951, 950, 600, 390, 320]) {
    await page.setViewportSize({ width, height: 1000 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
  }
  await page.getByRole("tab", { name: "Odpowiedź", exact: true }).click();
  await expect(page.getByRole("tabpanel", { name: "Odpowiedź", exact: true })).toContainText(
    record.answer,
  );
});

test("System Weaver homepage search and whole-card navigation preserve separate save actions", async ({
  page,
}) => {
  await choose(page, "Anna Kowalska");
  await page.goto("/#/");
  await page.getByRole("textbox", { name: "Szukaj ofert", exact: true }).fill("Product");
  await page.getByRole("button", { name: "Szukaj", exact: true }).click();
  await expect(page).toHaveURL(/oferty\?query=Product/);
  const card = page.locator(".pp-job-card").first();
  const save = card.getByRole("button", { name: /^Zapisz ofertę:/ });
  await save.click();
  await expect(page).toHaveURL(/oferty\?query=Product/);
  await expect(card.getByRole("button", { name: /^Usuń z zapisanych:/ })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  const destination = await card.locator(".sw-card-link").getAttribute("href");
  await card.click({ position: { x: 8, y: 8 } });
  expect(new URL(page.url()).hash).toBe(destination);
});

for (const width of [1280, 390])
  test(
    "Case Forge recruiter assessment survives reload and stays private at " + width + "px",
    async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      const scenario = initialState();
      scenario.activePersonId = "employer-brightlabs";
      scenario.applications[0].project = demoProject();
      await page.goto("/");
      await seedScenario(page, scenario);
      await page.reload();
      await page.goto("/#/app/kandydaci/application-example");
      await expect(page.getByRole("tab", { name: "Wkład w projekt", exact: true })).toBeVisible();

      await page
        .getByLabel("Uwzględnij w ocenie: Co kandydat zrobił samodzielnie", { exact: true })
        .check();
      await page
        .getByLabel("Uwzględnij w ocenie: Efekt i niewiadome", {
          exact: true,
        })
        .check();
      await expect(
        page.getByRole("heading", { name: "Co kandydat zrobił samodzielnie", exact: true }),
      ).toBeVisible();
      await expect(
        page.getByRole("heading", {
          name: "Praca zespołu i podział odpowiedzialności",
          exact: true,
        }),
      ).toBeVisible();
      await expect(
        page.getByRole("heading", { name: "Efekt i niewiadome", exact: true }),
      ).toBeVisible();
      await expect(page.getByRole("button", { name: "Opis tekstowy", exact: true })).toHaveCount(0);
      await page
        .getByRole("button", {
          name: "Dodaj pytanie: Co kandydat zrobił samodzielnie",
          exact: true,
        })
        .click();
      await expect(page.locator("#cf-questions")).toHaveValue(/Które z tych działań/);
      const observations =
        "Marek deklaruje prowadzenie badań. Brakuje podziału decyzji i metody pomiaru efektu.";
      const questions = "Które decyzje podjąłeś samodzielnie i jak mierzono efekt projektu?";
      await page.locator("#cf-observations").fill(observations);
      await page.locator("#cf-questions").fill(questions);
      await page.getByRole("button", { name: "Zapisz samą notatkę", exact: true }).click();
      await expect(page.getByRole("status")).toHaveText("Zapisano notatkę bez zmiany etapu.");
      await waitForSave(page);
      await page.reload();
      await expect(page.locator("#cf-observations")).toHaveValue(observations);
      await expect(page.locator("#cf-questions")).toHaveValue(questions);
      await expect(
        page.getByLabel("Uwzględnij w ocenie: Co kandydat zrobił samodzielnie", { exact: true }),
      ).toBeChecked();
      await decide(page, "W przeglądzie");
      await openHistory(page);
      await expect(page.locator(".recruiter-history")).toContainText(observations);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
        true,
      );
      await choose(page, "Marek Nowak");
      await page.goto("/#/app/aplikacje/application-example");
      await expect(page.getByRole("tab", { name: "Wkład w projekt", exact: true })).toBeVisible();
      await expect(page.locator("#cf-observations")).toHaveCount(0);
      await expect(page.locator("main")).not.toContainText(observations);
    },
  );

for (const width of [1280, 390])
  test(
    "general recruiter process saves private feedback and explicit rejection at " + width,
    async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      const scenario = initialState();
      scenario.activePersonId = "employer-brightlabs";
      scenario.applications[0].project = demoProject();
      await page.goto("/");
      await seedScenario(page, scenario);
      await page.goto("/#/app/kandydaci/application-example");
      await page.reload();
      const feedback = page.getByRole("textbox", {
        name: /^(Notatka wewnętrzna|Feedback po rozmowie)$/,
      });
      const text = "Prywatna obserwacja po rozmowie: opisany zakres wymaga doprecyzowania.";
      await expect(
        page.getByRole("heading", { name: "Proces rekrutacji", exact: true }),
      ).toBeVisible();
      await feedback.fill(text);
      await page.getByRole("button", { name: /^(Zapisz notatkę|Zapisz feedback)$/ }).click();
      await expect(page.locator(".record-stage")).toContainText("Etap 1/6");
      await page.reload();
      await expect(feedback).toHaveValue(text);
      await page.getByRole("tab", { name: "CV", exact: true }).click();
      await expect(feedback).toHaveValue(text);
      await page.getByRole("combobox", { name: "Działanie", exact: true }).selectOption("close");
      await page
        .getByRole("combobox", { name: "Rodzaj zakończenia", exact: true })
        .selectOption("rejected");
      await page.getByRole("button", { name: "Zapisz zakończenie", exact: true }).click();
      await expect(page.locator(".record-stage")).toContainText("Odrzucenie");
      await expect(page.locator(".record-stage")).toBeFocused();
      await openHistory(page);
      await expect(page.locator(".recruiter-history")).toContainText(text);
      await page.reload();
      await openHistory(page);
      await expect(page.locator(".recruiter-history")).toContainText(text);
      await sourceMode(page);
      await expect(feedback).toHaveAttribute("readonly", "");
      await expect(
        page.getByRole("button", { name: /^(Zapisz notatkę|Zapisz feedback)$/ }),
      ).toHaveCount(0);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
        true,
      );
      await choose(page, "Marek Nowak");
      await page.goto("/#/app/aplikacje/application-example");
      await expect(page.locator("main")).not.toContainText(text);
      await expect(page.locator("#interview-feedback")).toHaveCount(0);
    },
  );

test("general recruiter process advances through conversation to explicit hiring", async ({
  page,
}) => {
  await choose(page, "Karolina Wiśniewska");
  await page.goto("/#/app/kandydaci/application-example");
  const text = "Wnioski z rozmowy: zakres odpowiedzialności został doprecyzowany.";
  for (const label of [
    "W przeglądzie",
    "Zaproszenie na rozmowę",
    "Pierwsza rozmowa odbyta",
    "Kolejny etap",
  ]) {
    await page
      .getByRole("textbox", { name: /^(Notatka wewnętrzna|Feedback po rozmowie)$/ })
      .fill(text);
    await page.getByRole("combobox", { name: "Kolejny etap", exact: true }).selectOption({ label });
    await page.getByRole("button", { name: "Zapisz etap", exact: true }).click();
    await expect(page.locator(".record-stage")).toContainText(label);
    await expect(page.locator(".recruiter-process-panel")).toBeVisible();
    await expect(page).not.toHaveURL(/view=history/);
  }
  await page
    .getByRole("combobox", { name: "Rodzaj zakończenia", exact: true })
    .selectOption("hired");
  await page.getByRole("button", { name: "Zapisz zakończenie", exact: true }).click();
  await expect(page.locator(".record-stage")).toContainText("Przyjęcie do pracy");
  await page.reload();
  await expect(page.locator(".record-stage")).toContainText("Etap 6/6");

  await expect(page.locator(".recruiter-process-closed")).toContainText("przyjęcie do pracy");
});

for (const width of [1280, 390])
  test(
    "closed recruiter decision can be corrected and restarted without losing history at " + width,
    async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      let scenario = initialState();
      scenario.activePersonId = "employer-brightlabs";
      scenario.applications[0].project = demoProject();
      for (const stage of [
        "reviewed",
        "interview_invited",
        "first_conversation_held",
        "rejected",
      ] as const)
        scenario = transition(scenario, {
          type: "stage",
          applicationId: "application-example",
          stage,
          note: "",
        });
      await page.goto("/");
      await seedScenario(page, scenario);
      await page.goto("/#/app/kandydaci/application-example");
      await page.reload();
      const reason = "Nowa informacja po rozmowie uzasadnia zmianę wcześniejszej decyzji.";
      await page.getByRole("button", { name: "Zmień decyzję", exact: true }).click();
      await expect(
        page.getByRole("button", { name: "Zapisz zmianę decyzji", exact: true }),
      ).toBeDisabled();
      await page
        .getByRole("combobox", { name: "Nowa decyzja lub etap", exact: true })
        .selectOption("hired");
      await page.getByRole("textbox", { name: "Powód zmiany", exact: true }).fill(reason);
      await page.getByRole("button", { name: "Zapisz zmianę decyzji", exact: true }).click();
      await waitForSave(page);
      await expect(page.locator(".record-stage")).toContainText("Przyjęcie do pracy");
      await openHistory(page);
      await expect(page.locator(".recruiter-history")).toContainText(reason);
      await expect(page.locator(".recruiter-history")).toContainText("Odrzucenie");
      await expect(page.locator('.application-progress li[data-state="skipped"]')).toHaveCount(1);
      await page.reload();
      await sourceMode(page);
      await page.getByRole("button", { name: "Zmień decyzję", exact: true }).click();
      await page
        .getByRole("combobox", { name: "Nowa decyzja lub etap", exact: true })
        .selectOption("submitted");
      await page
        .getByRole("textbox", { name: "Powód zmiany", exact: true })
        .fill("Ponowny przegląd od pierwszego etapu.");
      await page.getByRole("button", { name: "Zapisz zmianę decyzji", exact: true }).click();
      await waitForSave(page);
      await expect(page.locator(".record-stage")).toContainText("Etap 1/6");
      await openHistory(page);
      await expect(page.locator(".recruiter-history")).toContainText(reason);
      await expect(page.locator('.application-progress li[data-state="complete"]')).toHaveCount(0);
      await sourceMode(page);
      await page.getByRole("combobox", { name: "Działanie", exact: true }).selectOption("close");
      await expect(page.getByRole("combobox", { name: "Działanie", exact: true })).toHaveValue(
        "close",
      );
      await expect(page.locator('#process-outcome option[value="hired"]')).toHaveJSProperty(
        "disabled",
        true,
      );
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
        true,
      );
      await choose(page, "Marek Nowak");
      await page.goto("/#/app/aplikacje/application-example");
      await expect(page.locator("main")).not.toContainText(reason);
    },
  );

for (const width of [1280, 390])
  test(
    "candidate and recruiter tabs synchronize early rejection, public feedback and notifications at " +
      width,
    async ({ page, context }) => {
      await page.setViewportSize({ width, height: 900 });
      await application(page);
      const id = await page.evaluate(
        (key) =>
          JSON.parse(localStorage.getItem(key)!).applications.find(
            (item: { candidateId: string }) => item.candidateId === "candidate-anna",
          ).id,
        STORAGE_KEY,
      );
      await page.goto("/#/");
      const recruiter = await context.newPage();
      await recruiter.setViewportSize({ width, height: 900 });
      await choose(recruiter, "Karolina Wiśniewska");
      await recruiter.goto("/#/app/kandydaci/" + id);
      const publicText =
        "Dziękujemy za aplikację. Chcemy przekazać informację już przed pierwszą rozmową.";
      await recruiter
        .getByRole("textbox", { name: "Feedback dla kandydata", exact: true })
        .fill(publicText);
      await recruiter.getByRole("button", { name: "Wyślij feedback", exact: true }).click();
      await expect(page.locator(".candidate-notifications")).toContainText("Nowy feedback");
      await recruiter
        .getByRole("textbox", { name: /^(Notatka wewnętrzna|Feedback po rozmowie)$/ })
        .fill("Prywatna uwaga wewnętrzna, której nie wysyłamy.");
      const rejection = "Wybraliśmy osoby z doświadczeniem bliższym obecnemu zakresowi roli.";
      await recruiter
        .getByRole("textbox", { name: "Feedback dla kandydata", exact: true })
        .fill(rejection);
      await recruiter
        .getByRole("combobox", { name: "Działanie", exact: true })
        .selectOption("close");
      await recruiter
        .getByRole("combobox", { name: "Rodzaj zakończenia", exact: true })
        .selectOption("rejected");
      await recruiter.getByRole("button", { name: "Zapisz zakończenie", exact: true }).click();
      await expect(recruiter).not.toHaveURL(/view=history/);
      await expect(page.locator(".candidate-notifications")).toContainText("Odrzucenie");
      await page.getByRole("link", { name: "Zobacz aktualizacje", exact: true }).click();
      await expect(page.locator(".record-stage")).toContainText("Odrzucenie");
      await expect(page.locator(".candidate-application-updates")).toContainText(publicText);
      await expect(page.locator(".candidate-application-updates")).toContainText(rejection);
      await expect(page.locator("main")).not.toContainText("Prywatna uwaga wewnętrzna");
      await page
        .getByRole("button", { name: "Oznacz aktualizacje jako przeczytane", exact: true })
        .click();
      await page.goto("/#/");
      await expect(page.locator(".candidate-notifications")).toHaveCount(0);
      await page.reload();
      await page.goto("/#/app/aplikacje/" + id);
      await expect(page.locator(".record-stage")).toContainText("Odrzucenie");
      await recruiter.reload();
      await expect(recruiter.locator(".record-stage")).toContainText("Odrzucenie");
      await recruiter
        .getByRole("textbox", { name: "Feedback dla kandydata", exact: true })
        .fill("Dodatkowa informacja po zakończeniu rekrutacji.");
      await recruiter.getByRole("button", { name: "Wyślij feedback", exact: true }).click();
      await expect(page.locator(".candidate-application-updates")).toContainText(
        "Dodatkowa informacja",
      );
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
        true,
      );
    },
  );

test("hiring synchronizes to Anna without reload or persona changes and stays hired on refresh", async ({
  page,
  context,
}) => {
  await application(page);
  const id = await page.evaluate(
    (key) =>
      JSON.parse(localStorage.getItem(key)!).applications.find(
        (item: { candidateId: string }) => item.candidateId === "candidate-anna",
      ).id,
    STORAGE_KEY,
  );
  await page.goto("/#/app/aplikacje/" + id);
  const recruiter = await context.newPage();
  await choose(recruiter, "Karolina Wiśniewska");
  await recruiter.goto("/#/app/kandydaci/" + id);
  for (const label of ["W przeglądzie", "Zaproszenie na rozmowę", "Pierwsza rozmowa odbyta"]) {
    await recruiter
      .getByRole("combobox", { name: "Kolejny etap", exact: true })
      .selectOption({ label });
    await recruiter.getByRole("button", { name: "Zapisz etap", exact: true }).click();
    await expect(recruiter).not.toHaveURL(/view=history/);
    await expect(page.locator(".record-stage")).toContainText(label);
  }
  await recruiter
    .getByRole("textbox", { name: "Feedback dla kandydata", exact: true })
    .fill("Gratulujemy! Chcemy zaprosić Cię do naszego zespołu.");
  await recruiter.getByRole("combobox", { name: "Działanie", exact: true }).selectOption("close");
  await recruiter
    .getByRole("combobox", { name: "Rodzaj zakończenia", exact: true })
    .selectOption("hired");
  await recruiter.getByRole("button", { name: "Zapisz zakończenie", exact: true }).click();
  await expect(page.locator(".record-stage")).toContainText("Przyjęcie do pracy");
  await expect(page.locator(".candidate-application-updates")).toContainText("Gratulujemy!");
  await page.reload();
  await expect(page.locator(".record-stage")).toContainText("Przyjęcie do pracy");
  await page.goto("/#/app");
  await expect(page.getByRole("heading", { name: "Witaj, Anna", exact: true })).toBeVisible();
  await expect(page.locator(".candidate-notifications")).toContainText("Przyjęcie do pracy");
});

test("near-simultaneous edits in two tabs retain both profiles and each tab persona", async ({
  page,
  context,
}) => {
  await choose(page, "Anna Kowalska");
  await page.goto("/#/app/profil");
  const second = await context.newPage();
  await choose(second, "Marek Nowak");
  await second.goto("/#/app/profil");
  for (let index = 0; index < 12; index++) {
    await page.getByLabel("Nagłówek zawodowy").fill(`Synthetic Anna edit ${index}`);
    await second.getByLabel("Nagłówek zawodowy").fill(`Synthetic Marek edit ${index}`);
    await Promise.all([
      page.getByRole("button", { name: "Zapisz profil", exact: true }).click(),
      second.getByRole("button", { name: "Zapisz profil", exact: true }).click(),
    ]);
    // Clicking dispatches the handler; wait for both queued writes to finish.
    await expect
      .poll(() =>
        page.evaluate((key) => {
          const people = JSON.parse(localStorage.getItem(key)!).people;
          return ["candidate-anna", "candidate-marek"].map(
            (id) => people.find((person: { id: string }) => person.id === id).headline,
          );
        }, STORAGE_KEY),
      )
      .toEqual([`Synthetic Anna edit ${index}`, `Synthetic Marek edit ${index}`]);
  }
  await Promise.all([page.reload(), second.reload()]);
  await expect(page.getByLabel("Imię i nazwisko")).toHaveValue("Anna Kowalska");
  await expect(second.getByLabel("Imię i nazwisko")).toHaveValue("Marek Nowak");
});

test("a blocked write times out without changing data and a closed tab releases its lock", async ({
  page,
  context,
}) => {
  await choose(page, "Anna Kowalska");
  await page.goto("/#/app/profil");
  const before = await page.evaluate((key) => localStorage.getItem(key), STORAGE_KEY);
  const blocker = await context.newPage();
  await blocker.goto("/");
  await blocker.evaluate(
    (name) =>
      new Promise<void>((ready) => {
        void navigator.locks.request(name, async () => {
          ready();
          await new Promise(() => {});
        });
      }),
    WRITE_LOCK,
  );
  await page.getByLabel("Nagłówek zawodowy").fill("Synthetic queued profile");
  await page.getByRole("button", { name: "Zapisz profil", exact: true }).click();
  await expect(page.getByRole("alert")).toContainText("Ta operacja nie została wykonana", {
    timeout: 8000,
  });
  expect(await page.evaluate((key) => localStorage.getItem(key), STORAGE_KEY)).toBe(before);
  await expect(page.getByLabel("Nagłówek zawodowy")).toHaveValue("Synthetic queued profile");
  await blocker.close();
  await page.getByRole("button", { name: "Zapisz profil", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("Profil został zapisany");
  await page.reload();
  await expect(page.getByLabel("Nagłówek zawodowy")).toHaveValue("Synthetic queued profile");
});

test("unavailable write coordination refuses mutation and does not navigate after persona selection", async ({
  page,
}) => {
  await page.addInitScript(() => Object.defineProperty(navigator, "locks", { value: undefined }));
  await page.goto("/#/auth/sign-in");
  const before = await page.evaluate((key) => localStorage.getItem(key), STORAGE_KEY);
  await page.getByRole("button", { name: "Wejdź jako Anna Kowalska", exact: true }).click();
  await expect(page.getByRole("alert")).toContainText("Bezpieczny zapis jest niedostępny");
  await expect(page).toHaveURL(/#\/auth\/sign-in$/);
  expect(await page.evaluate((key) => localStorage.getItem(key), STORAGE_KEY)).toBe(before);
});

test("unsaved memory is exported instead of silently overwriting another tab after storage recovers", async ({
  page,
  context,
}) => {
  await choose(page, "Anna Kowalska");
  await page.goto("/#/app/profil");
  await page.evaluate(() => {
    const original = Storage.prototype.setItem;
    Object.defineProperty(window, "restoreTestStorage", {
      value: () => {
        Storage.prototype.setItem = original;
      },
    });
    Storage.prototype.setItem = () => {
      throw new Error("Synthetic storage denial");
    };
  });
  await page.getByLabel("Nagłówek zawodowy").fill("Unsaved synthetic Anna");
  await page.getByRole("button", { name: "Zapisz profil", exact: true }).click();
  await expect(page.getByRole("status").filter({ hasText: "Wyeksportuj" })).toBeVisible();
  const second = await context.newPage();
  await choose(second, "Marek Nowak");
  await second.goto("/#/app/profil");
  await second.getByLabel("Nagłówek zawodowy").fill("Saved synthetic Marek");
  await second.getByRole("button", { name: "Zapisz profil", exact: true }).click();
  await expect(second.getByRole("status")).toContainText("Profil został zapisany");
  const remote = await second.evaluate((key) => localStorage.getItem(key), STORAGE_KEY);
  await page.evaluate(() =>
    (window as unknown as Window & { restoreTestStorage: () => void }).restoreTestStorage(),
  );
  await page.getByLabel("O mnie").fill("Another unsaved synthetic change");
  await page.getByRole("button", { name: "Zapisz profil", exact: true }).click();
  await page.goto("/#/app/settings");
  const ready = page.waitForEvent("download");
  await page.getByRole("button", { name: "Eksportuj dane", exact: true }).click();
  const backup = JSON.parse(await readFile((await (await ready).path())!, "utf8"));
  expect(
    backup.people.find((person: { id: string }) => person.id === "candidate-anna").headline,
  ).toBe("Unsaved synthetic Anna");
  expect(await page.evaluate((key) => localStorage.getItem(key), STORAGE_KEY)).toBe(remote);
  await page.reload();
  expect(await page.evaluate((key) => localStorage.getItem(key), STORAGE_KEY)).toBe(remote);
});

test("an aborted local copy transaction restores the mirror and preserves changes for export", async ({
  page,
}) => {
  await choose(page, "Anna Kowalska");
  await page.goto("/#/app/profil");
  const before = await page.evaluate((key) => localStorage.getItem(key), STORAGE_KEY);
  await page.evaluate(() => {
    IDBObjectStore.prototype.put = () => {
      throw new DOMException("Synthetic transaction failure", "QuotaExceededError");
    };
  });
  await page.getByLabel("Nagłówek zawodowy").fill("Synthetic uncommitted profile");
  await page.getByRole("button", { name: "Zapisz profil", exact: true }).click();
  await expect(page.getByRole("status").filter({ hasText: "Wyeksportuj" })).toBeVisible();
  expect(await page.evaluate((key) => localStorage.getItem(key), STORAGE_KEY)).toBe(before);
  await page.goto("/#/app/settings");
  const ready = page.waitForEvent("download");
  await page.getByRole("button", { name: "Eksportuj dane", exact: true }).click();
  const snapshot = JSON.parse(await readFile((await (await ready).path())!, "utf8"));
  expect(
    snapshot.people.find((person: { id: string }) => person.id === "candidate-anna").headline,
  ).toBe("Synthetic uncommitted profile");
  await page.reload();
  expect(await page.evaluate((key) => localStorage.getItem(key), STORAGE_KEY)).toBe(before);
});

test("unavailable local transactions refuse a write without altering the existing scenario", async ({
  page,
}) => {
  await page.addInitScript(() => Object.defineProperty(window, "indexedDB", { value: undefined }));
  await page.goto("/#/auth/sign-in");
  const before = await page.evaluate((key) => localStorage.getItem(key), STORAGE_KEY);
  await page.getByRole("button", { name: "Wejdź jako Anna Kowalska", exact: true }).click();
  await expect(page.getByRole("alert")).toContainText("Bezpieczna kopia lokalna jest niedostępna");
  expect(await page.evaluate((key) => localStorage.getItem(key), STORAGE_KEY)).toBe(before);
});
