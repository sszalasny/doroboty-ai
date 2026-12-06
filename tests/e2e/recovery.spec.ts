import { test, expect } from "@playwright/test";
import { createServer } from "node:http";
import { cp, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import path from "node:path";
import { tmpdir } from "node:os";
import { STORAGE_KEY } from "../../src/features/prototype/storage";

test("static artifact rollback preserves the scenario and its export restores in isolation", async ({
  page,
  browser,
}) => {
  const folder = await mkdtemp(path.join(tmpdir(), "doroboty-recovery-"));
  if (
    path.dirname(folder) !== path.resolve(tmpdir()) ||
    !path.basename(folder).startsWith("doroboty-recovery-")
  )
    throw new Error("Unsafe temporary directory");
  const good = path.join(folder, "known-working");
  const broken = path.join(folder, "broken-candidate");
  await cp("dist", good, { recursive: true });
  await cp(good, broken, { recursive: true });
  const index = await readFile(path.join(good, "index.html"), "utf8");
  const script = index.match(/src="([^"]+\.js)"/)!;
  expect(script).not.toBeNull();
  await writeFile(
    path.join(broken, "index.html"),
    index.replace(script[1], "./missing-release.js"),
  );
  const hash = (value: string) => createHash("sha256").update(value).digest("hex");
  let active = good;
  const server = createServer(async (request, response) => {
    const file = path.resolve(active, "." + new URL(request.url!, "http://localhost").pathname);
    if (file !== active && !file.startsWith(active + path.sep)) {
      response.writeHead(403).end();
      return;
    }
    try {
      const resolved = file === active ? path.join(active, "index.html") : file;
      const body = await readFile(resolved);
      const mime: Record<string, string> = {
        ".html": "text/html",
        ".js": "text/javascript",
        ".css": "text/css",
        ".svg": "image/svg+xml",
        ".woff2": "font/woff2",
        ".pdf": "application/pdf",
      };
      response.writeHead(200, {
        "Content-Type": mime[path.extname(resolved)] ?? "application/octet-stream",
        "Cache-Control": "no-store",
      });
      response.end(body);
    } catch {
      response.writeHead(404).end();
    }
  });
  const restoredContext = await browser.newContext();
  try {
    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
    const address = server.address();
    if (!address || typeof address === "string") throw new Error("Missing isolated test address");
    const origin = `http://127.0.0.1:${address.port}`;
    await page.goto(origin + "/#/auth/sign-in");
    await page.getByRole("button", { name: "Wejdź jako Anna Kowalska", exact: true }).click();
    await expect(page).toHaveURL(origin + "/#/app");
    await page.goto(origin + "/#/app/profil");
    await page.getByLabel("Imię i nazwisko").fill("Synthetic recovery candidate");
    await page.getByRole("button", { name: "Zapisz profil", exact: true }).click();
    await expect(page.getByRole("status")).toContainText("Profil został zapisany");
    const saved = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)!), STORAGE_KEY);
    active = broken;
    const missing = page.waitForResponse((response) =>
      response.url().endsWith("missing-release.js"),
    );
    await page.reload();
    expect((await missing).status()).toBe(404);
    await expect(page.locator("#root")).toBeEmpty();
    active = good;
    await page.reload();
    await expect(page.getByLabel("Imię i nazwisko")).toHaveValue("Synthetic recovery candidate");
    expect(hash(await (await page.request.get(origin)).text())).toBe(hash(index));
    expect(
      await page.evaluate((key) => JSON.parse(localStorage.getItem(key)!), STORAGE_KEY),
    ).toEqual(saved);
    await page.goto(origin + "/#/app/settings");
    const downloadReady = page.waitForEvent("download");
    await page.getByRole("button", { name: "Eksportuj dane", exact: true }).click();
    const download = await downloadReady;
    const backup = path.join(folder, "scenario.json");
    await download.saveAs(backup);
    const restored = await restoredContext.newPage();
    await restored.goto(origin + "/#/app/settings");
    await restored.getByLabel("Importuj plik scenariusza").setInputFiles(backup);
    await restored.getByRole("button", { name: "Importuj", exact: true }).click();
    // Importing the selected persona changes the shell and remounts Settings.
    // Confirm the restored identity and completed transaction, then test durability.
    await expect(
      restored.getByText("Synthetic recovery candidate", { exact: true }).first(),
    ).toBeVisible();
    await expect(restored.locator("[aria-busy]")).toHaveAttribute("aria-busy", "false");
    await restored.reload();
    expect(
      await restored.evaluate((key) => JSON.parse(localStorage.getItem(key)!), STORAGE_KEY),
    ).toEqual(saved);
  } finally {
    await restoredContext.close();
    server.closeAllConnections();
    await new Promise<void>((resolve, reject) =>
      server.close((error) => (error ? reject(error) : resolve())),
    );
    // Delete only the isolated directory allocated by this test.
    await rm(folder, { recursive: true, force: true });
  }
});
