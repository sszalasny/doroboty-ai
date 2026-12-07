import { useState, type ChangeEvent } from "react";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { usePrototype } from "./store";
import { serializeState, MAX_IMPORT_BYTES } from "./storage";
import { PageTitle } from "./shell";
import { downloadDiagnostics } from "./diagnostics";

export function downloadText(name: string, text: string, type = "application/json") {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export function SettingsPage() {
  const { state, reset, importState, original, saving } = usePrototype();
  const [pending, setPending] = useState<"reset" | "import" | null>(null);
  const [raw, setRaw] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  async function readFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    setError("");
    if (!file) return;
    if (file.size > MAX_IMPORT_BYTES) {
      setError("Plik jest za duży (maksymalnie 2 MB).");
      return;
    }
    try {
      setRaw(await file.text());
      setPending("import");
    } catch {
      setError("Nie udało się odczytać pliku.");
    }
  }
  async function confirm() {
    if (pending === "reset") {
      if (await reset()) setMessage("Przywrócono dane początkowe.");
    } else if (await importState(raw)) {
      setMessage("Dane zostały zaimportowane.");
    }
    setPending(null);
  }
  return (
    <>
      <PageTitle>Ustawienia</PageTitle>
      <section className="prototype-panel prototype-form">
        <h2>Dane lokalne</h2>
        <p>
          Zmiany są zapisane tylko w tej przeglądarce. Wysłanie linku innej osobie nie przenosi
          Twoich danych. Eksport pozwala przekazać dane lub zachować kopię przed resetem.
        </p>
        <div className="flex flex-wrap gap-3">
          <Button
            variant="outline"
            onClick={() => downloadText("doroboty-dane.json", serializeState(state))}
          >
            Eksportuj dane
          </Button>
          <Button variant="outline" render={<label />}>
            Importuj dane
            <input
              className="sr-only"
              type="file"
              accept="application/json,.json"
              aria-label="Importuj plik danych"
              onChange={readFile}
            />
          </Button>
          {original !== null && (
            <Button
              variant="outline"
              onClick={() =>
                downloadText("doroboty-zapis-do-odzyskania.txt", original, "text/plain")
              }
            >
              Pobierz poprzedni zapis
            </Button>
          )}
        </div>
        <Button variant="destructive" onClick={() => setPending("reset")}>
          Resetuj dane
        </Button>
        {error && (
          <p className="error-message" role="alert">
            {error}
          </p>
        )}
        {message && <p role="status">{message}</p>}
      </section>
      <section className="prototype-panel prototype-form mt-6">
        <h2>Zgłoś problem</h2>
        <p>
          Przekaż zespołowi wsparcia opis kroków, urządzenia i widocznego problemu. Nie przesyłaj
          CV, treści formularzy ani eksportu danych.
        </p>
        <p>
          Diagnostyka zawiera wyłącznie kategorie, kody i czas ostatnich 20 zdarzeń z tej karty.
          Pozostaje w pamięci do odświeżenia strony. Pobranie pliku niczego nie wysyła.
        </p>
        <Button variant="outline" onClick={downloadDiagnostics}>
          Pobierz diagnostykę
        </Button>
      </section>
      <ConfirmDialog
        open={pending !== null}
        onOpenChange={(v) => {
          if (!v) setPending(null);
        }}
        title={pending === "reset" ? "Zresetować dane?" : "Zastąpić dane?"}
        description="Ta operacja zastąpi lokalne zmiany. Możesz najpierw wyeksportować dane."
        label={pending === "reset" ? "Resetuj" : "Importuj"}
        pending={saving}
        onConfirm={confirm}
      />
    </>
  );
}
export function PrivacyPage() {
  return (
    <section className="prototype-section max-w-4xl">
      <h1>Prywatność</h1>
      <div className="mt-6 space-y-5">
        <p>
          Profile, aplikacje i ustawienia pozostają w pamięci tej przeglądarki. Plik eksportu
          zawiera wszystkie lokalne dane, w tym notatki.
        </p>
        <p>
          W wersji z włączonym PostHogiem zbieramy odsłony ekranów oraz zdarzenia kliknięć i obsługi
          formularzy. Teksty i atrybuty elementów są maskowane, a parametry wyszukiwania usuwane z
          adresów. Nie wysyłamy treści profili, CV, odpowiedzi ani notatek. Nagrywanie sesji jest
          wyłączone. Identyfikator analityczny jest przechowywany tylko w pamięci strony i zmienia
          się po jej ponownym załadowaniu.
        </p>
        <p>
          Możesz usunąć zmiany przyciskiem „Resetuj dane” w ustawieniach lub wyczyścić dane witryny
          w przeglądarce. Hosting może prowadzić własne logi dostępu.
        </p>
      </div>
    </section>
  );
}
