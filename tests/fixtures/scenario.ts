import { initialState } from "../../src/features/prototype/model";
import { ANNA_APPLICATION_ID } from "../../src/features/prototype/anna-demo";

/** Explicit empty-application setup for journeys that exercise Anna's first submission. */
export function scenarioWithoutAnna() {
  const state = initialState();
  state.applications = state.applications.filter(
    (application) => application.id !== ANNA_APPLICATION_ID,
  );
  return state;
}
