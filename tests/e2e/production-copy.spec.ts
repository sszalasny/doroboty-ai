import { expect, test, type Page } from "@playwright/test";
import { ANNA_APPLICATION_ID } from "../../src/features/prototype/anna-demo";

const removedLabels =
  /fikcyjn|demonstracyjn|symulacj|w prototypie|ustawienia prototypu|prywatność prototypu|prototyp ·/i;
async function choose(page: Page, name: string) {
  await page.goto("/#/auth/sign-in");
  await page.getByRole("button", { name: `Wejdź jako ${name}`, exact: true }).click();
  await expect(page).toHaveURL(/#\/app/);
  await expect(page.locator("[aria-busy]")).toHaveAttribute("aria-busy", "false");
}
for (const width of [1280, 390]) {
  test(`production pages omit old presentation labels and measurement basis at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    for (const route of [
      "/",
      "/oferty",
      "/auth/sign-in",
      "/polityka-prywatnosci",
      "/firmy/pixel-forge",
      "/oferty/ai-gameplay-engineer",
    ]) {
      await page.goto(`/#${route}`);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await expect(page.locator('meta[name="description"]')).not.toHaveAttribute(
        "content",
        /prototyp/i,
      );
      await expect(page.locator("body")).not.toContainText(removedLabels);
    }
    await choose(page, "Karolina Wiśniewska");
    await page.goto("/#/app/settings");
    await expect(
      page.getByRole("heading", { level: 1, name: "Ustawienia", exact: true }),
    ).toBeVisible();
    await expect(page.locator("body")).not.toContainText(removedLabels);
    await page.goto(`/#/app/kandydaci/${ANNA_APPLICATION_ID}`);
    await expect(page.getByRole("heading", { level: 1, name: "Anna Kowalska" })).toBeVisible();
    await expect(page.locator("body")).not.toContainText(removedLabels);
    await expect(page.locator("body")).not.toContainText("Podstawa pomiaru i brakujące informacje");
    await page.screenshot({
      path: `artifacts/clean-production-employer-${width}.png`,
      fullPage: true,
    });
    await choose(page, "Anna Kowalska");
    await page.goto(`/#/app/aplikacje/${ANNA_APPLICATION_ID}`);
    await page.getByRole("tab", { name: "Wkład w projekt", exact: true }).click();
    await expect(page.locator("body")).not.toContainText(removedLabels);
    await expect(page.locator("body")).not.toContainText("Nie podano podstawy pomiaru");
  });
}

test("numeric project result submits without the removed measurement-basis input", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 900 });
  await choose(page, "Anna Kowalska");
  await page.goto("/#/aplikuj/ai-operations-specialist");
  await page.getByLabel("Nazwa projektu", { exact: true }).fill("Usprawnienie obsługi zgłoszeń");
  await page.getByLabel("Twoja rola", { exact: true }).fill("Product Owner");
  await page
    .getByLabel("Jaki problem rozwiązywaliście?", { exact: true })
    .fill("Zgłoszenia wymagały zbyt wielu ręcznych kroków.");
  await page.getByRole("button", { name: "Dalej: mój wkład", exact: true }).click();
  await page
    .getByLabel("Samodzielnie", { exact: true })
    .fill("Przeprowadziłam analizę procesu i przygotowałam kryteria odbioru.");
  await page.getByRole("button", { name: "Dalej: efekt", exact: true }).click();
  await page
    .getByLabel("Efekt projektu", { exact: true })
    .fill("Zespół potrzebuje mniej czasu na przygotowanie odpowiedzi.");
  await page.getByLabel("Wartość przed projektem", { exact: true }).fill("10 minut");
  await page.getByLabel("Wartość po projekcie", { exact: true }).fill("8 minut");
  await page.getByLabel("Deklarowana zmiana", { exact: true }).fill("20%");
  await expect(
    page.getByRole("checkbox", { name: "Nie mam pełnych danych pomiarowych" }),
  ).not.toBeChecked();
  await expect(page.locator("#project-measurement")).toHaveCount(0);
  await page.getByRole("button", { name: "Dalej: sprawdź aplikację", exact: true }).click();
  await page
    .getByLabel("Dlaczego pasujesz do tej roli?", { exact: true })
    .fill("Mam doświadczenie w analizowaniu procesów i wdrażaniu usprawnień.");
  await page
    .getByRole("checkbox", { name: "Zatwierdzam treść i przesłanie aplikacji", exact: true })
    .check();
  await page.getByRole("button", { name: "Wyślij aplikację", exact: true }).click();
  await expect(page).toHaveURL(/#\/app\/aplikacje\?wyslano=1$/);
  await expect(page.locator("body")).not.toContainText(removedLabels);
});
