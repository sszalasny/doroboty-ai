import { STORAGE_KEY, type StoragePort } from "./storage";

export const WRITE_LOCK = `${STORAGE_KEY}.write`;

function transaction(operation: (storage: StoragePort | null) => boolean): Promise<boolean> {
  return new Promise((resolve, reject) => {
    if (!window.indexedDB) {
      reject(
        new Error(
          "Bezpieczna kopia lokalna jest niedostępna. Dotychczasowy zapis pozostaje bez zmian.",
        ),
      );
      return;
    }
    let cancelled = false;
    const request = indexedDB.open(`${STORAGE_KEY}.coordination`, 1);
    request.onupgradeneeded = () => request.result.createObjectStore("scenario");
    request.onerror = () =>
      reject(
        new Error("Nie można otworzyć bezpiecznej kopii lokalnej. Zapis pozostaje bez zmian."),
      );
    request.onblocked = () => {
      cancelled = true;
      reject(
        new Error("Inna karta blokuje lokalny magazyn. Zamknij starą kartę i spróbuj ponownie."),
      );
    };
    request.onsuccess = () => {
      const database = request.result;
      if (cancelled) {
        database.close();
        return;
      }
      database.onversionchange = () => database.close();
      let tx: IDBTransaction;
      try {
        tx = database.transaction("scenario", "readwrite");
      } catch {
        database.close();
        reject(new Error("Nie można otworzyć bezpiecznej kopii lokalnej."));
        return;
      }
      const store = tx.objectStore("scenario");
      const read = store.get(STORAGE_KEY);
      let outcome = false;
      let failure: unknown;
      let mirror: Storage | null = null;
      let original: string | null = null;
      let written: string | undefined;
      tx.oncomplete = () => {
        database.close();
        resolve(outcome);
      };
      tx.onabort = () => {
        // The committed database snapshot wins if its mirror was changed before abort.
        if (mirror && written !== undefined) {
          try {
            if (original === null) mirror.removeItem(STORAGE_KEY);
            else mirror.setItem(STORAGE_KEY, original);
          } catch {
            /* The caller retains memory and offers export. */
          }
        }
        database.close();
        reject(
          failure ??
            new Error(
              "Nie udało się potwierdzić lokalnej kopii. Wyeksportuj zmiany przed odświeżeniem strony.",
            ),
        );
      };
      read.onsuccess = () => {
        try {
          let legacy: string | null = null;
          try {
            mirror = window.localStorage;
            legacy = mirror.getItem(STORAGE_KEY);
          } catch {
            /* Memory recovery remains available. */
          }
          // Read the last committed snapshot, not another renderer's stale storage cache.
          let raw: string | null = typeof read.result === "string" ? read.result : legacy;
          original = raw;
          let changed = false;
          const port: StoragePort | null = mirror
            ? {
                getItem: () => raw,
                setItem: (key, value) => {
                  mirror!.setItem(key, value);
                  written = value;
                  raw = value;
                  changed = true;
                },
              }
            : null;
          outcome = operation(port);
          if (changed) store.put(raw, STORAGE_KEY);
        } catch (error) {
          failure = error;
          tx.abort();
        }
      };
    };
  });
}

export async function withScenarioWrite(operation: (storage: StoragePort | null) => boolean) {
  if (!navigator.locks) {
    throw new Error(
      "Bezpieczny zapis jest niedostępny w tej przeglądarce. Otwórz prototyp przez HTTPS lub lokalny serwer w aktualnej przeglądarce. Dotychczasowy zapis pozostaje bez zmian.",
    );
  }
  try {
    // Every participating tab re-reads and writes while holding the same origin lock.
    return await navigator.locks.request(WRITE_LOCK, { signal: AbortSignal.timeout(5000) }, () =>
      transaction(operation),
    );
  } catch (error) {
    if (error instanceof DOMException && ["TimeoutError", "AbortError"].includes(error.name)) {
      throw new Error(
        "Inna karta nadal zapisuje dane. Ta operacja nie została wykonana. Poczekaj lub zamknij nieaktywną kartę i spróbuj ponownie.",
      );
    }
    throw error;
  }
}
