import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { initialState, transition, type Action, type State } from "./model";
import { parseState, readState, saveState, STORAGE_KEY, type StoragePort } from "./storage";
import { readStateWithAnnaDemo } from "./anna-demo";
import { mergeSharedState, restoreTabPerson, TAB_PERSON_KEY } from "./shared-state";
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
  function commit(next: State, replace = false) {
    latest.current = next;
    setState(next);
    setError("");
    if (protectedSave.current && !replace) return;
    try {
      saveState(browserStorage(), next);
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
  function run(action: Action) {
    try {
      let base = latest.current;
      if (!protectedSave.current && !unsaved.current) {
        const storage = browserStorage();
        const remote = readState(storage);
        if (remote.blocked) {
          protectedSave.current = true;
          setBlocked(true);
          setIssue(remote.issue);
        } else if (!remote.issue && storage?.getItem(STORAGE_KEY))
          base = mergeSharedState(base, remote.state);
      }
      const next = transition(base, action);
      commit(next);
      if (action.type === "select_person") {
        try {
          sessionStorage.setItem(TAB_PERSON_KEY, action.id ?? "none");
        } catch {
          /* Tab storage can be disabled. */
        }
      }
      return true;
    } catch (e) {
      setError(
        e instanceof Error && e.name !== "ZodError"
          ? e.message
          : "Sprawdź poprawność i długość wprowadzonych danych.",
      );
      return false;
    }
  }
  function importState(raw: string) {
    try {
      const next = parseState(raw);
      commit(next, true);
      return true;
    } catch (e) {
      setError((e as Error).message);
      return false;
    }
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
    original: loaded.original,
    run,
    importState,
    clearError: () => setError(""),
    reset: () => commit(initialState(), true),
  };
}
type Store = ReturnType<typeof useStore>;
const Context = createContext<Store | null>(null);
export function PrototypeProvider({ children }: { children: ReactNode }) {
  const store = useStore();
  return <Context.Provider value={store}>{children}</Context.Provider>;
}
export function usePrototype() {
  const store = useContext(Context);
  if (!store) throw new Error("PrototypeProvider is required");
  return store;
}
