import { transition } from "./model";
import { readState, saveState, type StoragePort } from "./storage";

export const ANNA_RESTART_KEY = "doroboty.demo.anna-restart.2026-12-05.v1";
const restartReason =
  "Na prośbę użytkownika cofnięto aplikację Anny do pierwszego etapu demonstracji. Historia, projekt i notatki pozostają zachowane.";

export function applyRequestedAnnaRestart(
  loaded: ReturnType<typeof readState>,
  storage: StoragePort | null,
) {
  if (!storage || loaded.blocked || loaded.issue) return loaded;
  try {
    if (storage.getItem(ANNA_RESTART_KEY)) return loaded;
    const company = loaded.state.companies.find((item) => item.slug === "brightlabs");
    const job = loaded.state.jobs.find(
      (item) => item.slug === "ai-product-manager" && item.companyId === company?.id,
    );
    const application = loaded.state.applications.find(
      (item) => item.candidateId === "candidate-anna" && item.jobId === job?.id,
    );
    const employer = loaded.state.people.find(
      (item) => item.role === "employer" && item.companyId === company?.id,
    );
    if (!application || !employer) return loaded;
    if (
      application.events.some(
        (event) =>
          event.kind === "restart" &&
          event.note.startsWith("Wznowienie rekrutacji: " + restartReason),
      )
    )
      return loaded;
    if (application.stage === "withdrawn") return loaded;
    if (application.stage === "submitted") {
      storage.setItem(ANNA_RESTART_KEY, "already-at-first-stage");
      return loaded;
    }
    let next = transition(loaded.state, { type: "select_person", id: employer.id });
    next = transition(next, {
      type: "restart_application",
      applicationId: application.id,
      reason: restartReason,
    });
    next = transition(next, { type: "select_person", id: loaded.state.activePersonId });
    saveState(storage, next);
    try {
      storage.setItem(ANNA_RESTART_KEY, "restarted");
    } catch {
      /* The stage is already persisted. */
    }
    return { ...loaded, state: next };
  } catch {
    return loaded;
  }
}
