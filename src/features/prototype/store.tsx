import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { usePostHog } from "@posthog/react";
import { currentPerson, initialState, transition, type Action, type State } from "./model";
import { parseState, readState, saveState, STORAGE_KEY, type StoragePort } from "./storage";
import { readStateWithAnnaDemo } from "./anna-demo";
import { mergeSharedState, restoreTabPerson, TAB_PERSON_KEY } from "./shared-state";
import { withScenarioWrite } from "./write-queue";
function browserStorage(): StoragePort | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}
function useStore() {
  const [loaded] = useState(() => {
    const storage = browserStorage();
    const loaded = import.meta.env.DEV ? readStateWithAnnaDemo(storage) : readState(storage);
    try {
      return {
        ...loaded,
        state: restoreTabPerson(loaded.state, sessionStorage.getItem(TAB_PERSON_KEY)),
      };
    } catch {
      return loaded;
    }
  });
  const [state, setState] = useState(loaded.state);
  const [issue, setIssue] = useState(loaded.issue);
  const [error, setError] = useState("");
  const [blocked, setBlocked] = useState(loaded.blocked);
  const latest = useRef(state);
  const unsaved = useRef(false);
  const protectedSave = useRef(loaded.blocked);
  const pendingWrites = useRef<Promise<boolean>>(Promise.resolve(true));
  const memoryRevision = useRef(0);
  const [saving, setSaving] = useState(false);
  function commit(next: State, storage: StoragePort | null, replace = false) {
    memoryRevision.current++;
    latest.current = next;
    setState(next);
    setError("");
    if ((protectedSave.current || unsaved.current) && !replace) return;
    try {
      saveState(storage, next);
      unsaved.current = false;
      protectedSave.current = false;
      setIssue("");
      if (replace) {
        setBlocked(false);
        try {
          sessionStorage.setItem(TAB_PERSON_KEY, next.activePersonId ?? "none");
        } catch {
          /* Optional tab storage. */
        }
      }
    } catch (e) {
      unsaved.current = true;
      setIssue((e as Error).message);
    }
  }
  function write(operation: (storage: StoragePort | null) => boolean) {
    setSaving(true);
    const pending: Promise<boolean> = pendingWrites.current.then(async () => {
      const before = memoryRevision.current;
      try {
        return await withScenarioWrite(operation);
      } catch (e) {
        if (memoryRevision.current !== before) {
          unsaved.current = true;
          setIssue(
            "Nie udało się potwierdzić zapisu. Wyeksportuj zmiany przed odświeżeniem strony.",
          );
        }
        setError(
          e instanceof Error && e.name !== "ZodError"
            ? e.message
            : "Sprawdź poprawność i długość wprowadzonych danych.",
        );
        return false;
      } finally {
        if (pendingWrites.current === pending) setSaving(false);
      }
    });
    pendingWrites.current = pending;
    return pending;
  }
  function run(action: Action) {
    const actor = latest.current.activePersonId;
    return write((storage) => {
      let base = { ...latest.current, activePersonId: actor };
      if (!protectedSave.current && !unsaved.current) {
        const remote = readState(storage);
        if (remote.blocked) {
          protectedSave.current = true;
          setBlocked(true);
          setIssue(remote.issue);
        } else if (!remote.issue && storage?.getItem(STORAGE_KEY))
          base = mergeSharedState(base, remote.state);
      }
      const next = transition(base, action);
      commit(next, storage);
      if (action.type === "select_person") {
        try {
          sessionStorage.setItem(TAB_PERSON_KEY, action.id ?? "none");
        } catch {
          /* Tab storage can be disabled. */
        }
      }
      return true;
    });
  }
  function importState(raw: string) {
    return write((storage) => {
      const next = parseState(raw);
      commit(next, storage, true);
      return true;
    });
  }
  useEffect(() => {
    function synchronize() {
      if (unsaved.current || protectedSave.current) return;
      const storage = browserStorage();
      if (!storage) return;
      const incoming = readState(storage);
      if (incoming.blocked) {
        protectedSave.current = true;
        setBlocked(true);
        setIssue(incoming.issue);
        return;
      }
      if (incoming.issue) return;
      const next = mergeSharedState(latest.current, incoming.state);
      latest.current = next;
      setState(next);
    }
    function onStorage(event: StorageEvent) {
      if (event.key === STORAGE_KEY || event.key === null) synchronize();
    }
    function onVisible() {
      if (document.visibilityState === "visible") synchronize();
    }
    window.addEventListener("storage", onStorage);
    window.addEventListener("focus", synchronize);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("focus", synchronize);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);
  useEffect(() => {
    try {
      sessionStorage.setItem(TAB_PERSON_KEY, state.activePersonId ?? "none");
    } catch {
      // Shared data still works when optional tab-local storage is unavailable.
    }
  }, [state.activePersonId]);
  useEffect(() => {
    document.documentElement.classList.remove("dark");
  }, []);
  return {
    state,
    issue,
    error,
    blocked,
    saving,
    original: loaded.original,
    run,
    importState,
    clearError: () => setError(""),
    reset: () =>
      write((storage) => {
        commit(initialState(), storage, true);
        return true;
      }),
  };
}
type Store = ReturnType<typeof useStore>;
const Context = createContext<Store | null>(null);

function PostHogIdentity({ state }: { state: State }) {
  const posthog = usePostHog();
  const person = currentPerson(state);
  const previousPersonId = useRef<string | null | undefined>(undefined);
  const previousPersonProperties = useRef<string | undefined>(undefined);

  useEffect(() => {
    const currentPersonId = person?.id ?? null;
    const currentPersonProperties = person ? JSON.stringify([person.name, person.role]) : undefined;
    const previous = previousPersonId.current;
    if (
      previous === currentPersonId &&
      previousPersonProperties.current === currentPersonProperties
    )
      return;

    try {
      if (previous && previous !== currentPersonId) posthog?.reset();
      if (person) posthog?.identify(person.id, { name: person.name, role: person.role });
    } catch {
      // Analytics must not interrupt restoring or changing the prototype persona.
    }

    previousPersonId.current = currentPersonId;
    previousPersonProperties.current = currentPersonProperties;
  }, [person, posthog]);

  return null;
}

export function PrototypeProvider({ children }: { children: ReactNode }) {
  const store = useStore();
  return (
    <Context.Provider value={store}>
      <PostHogIdentity state={store.state} />
      {children}
    </Context.Provider>
  );
}
export function usePrototype() {
  const store = useContext(Context);
  if (!store) throw new Error("PrototypeProvider is required");
  return store;
}
