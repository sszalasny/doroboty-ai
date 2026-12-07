import { describe, expect, it } from "vitest";
import { initialState, transition, type State } from "./model";
import { parseState, serializeState } from "./storage";
import { recruiterNoteLabel } from "./recruitment-history";

const applicationId = "application-example";
const first = "Kandydat jasno oddzielił własne działania od pracy zespołu.";
function employer() {
  return transition(initialState(), { type: "select_person", id: "employer-brightlabs" });
}
function feedback(state: State, text = first) {
  return transition(state, { type: "interview_feedback", applicationId, feedback: text });
}
describe("private interview feedback", () => {
  it("uses internal notes until an actual conversation, and resets the label on a new cycle", () => {
    let state = feedback(employer());
    for (const stage of ["reviewed", "interview_invited"] as const) {
      state = transition(state, { type: "stage", applicationId, stage, note: "" });
      expect(recruiterNoteLabel(state.applications[0].events)).toBe("Notatka wewnętrzna");
      expect(state.applications[0].events.at(-1)!.note).toBe("Notatka wewnętrzna: " + first);
    }
    state = transition(state, {
      type: "stage",
      applicationId,
      stage: "first_conversation_held",
      note: "",
    });
    expect(recruiterNoteLabel(state.applications[0].events)).toBe("Feedback po rozmowie");
    expect(state.applications[0].events.at(-1)!.note).toBe("Feedback po rozmowie: " + first);
    state = transition(state, { type: "stage", applicationId, stage: "hired", note: "" });
    state = transition(state, {
      type: "restart_application",
      applicationId,
      reason: "Nowy cykl rekrutacji.",
    });
    expect(recruiterNoteLabel(state.applications[0].events)).toBe("Notatka wewnętrzna");
    expect(state.applications[0].interviewFeedback).toBe(first);
    expect(JSON.stringify(state.applications[0].candidateUpdates)).not.toContain(first);
  });
  it("round-trips optional feedback without changing the stage, history or submitted source", () => {
    const original = employer();
    const saved = parseState(serializeState(feedback(original)));
    expect(saved.applications[0]).toEqual({
      ...original.applications[0],
      interviewFeedback: first,
    });
    expect(original.applications[0].interviewFeedback).toBeUndefined();
    expect(parseState(serializeState(initialState())).version).toBe(1);
  });
  it("atomically saves edited feedback with a stage and preserves earlier snapshots", () => {
    const reviewed = transition(employer(), {
      type: "stage",
      applicationId,
      stage: "reviewed",
      note: "",
      feedback: first,
    });
    const edited = feedback(
      reviewed,
      "Nowa obserwacja po doprecyzowaniu zakresu odpowiedzialności.",
    );
    const invited = transition(edited, {
      type: "stage",
      applicationId,
      stage: "interview_invited",
      note: "",
    });
    expect(invited.applications[0].events[1].note).toBe("Notatka wewnętrzna: " + first);
    expect(invited.applications[0].events[2].note).toContain(
      edited.applications[0].interviewFeedback,
    );
    expect(reviewed.applications[0].events).toHaveLength(2);
  });
  it("supports clearing feedback and rejects oversized input without mutating state", () => {
    const saved = feedback(employer());
    expect(feedback(saved, "   ").applications[0].interviewFeedback).toBe("");
    expect(() => feedback(saved, "x".repeat(2501))).toThrow();
    expect(() =>
      transition(saved, {
        type: "stage",
        applicationId,
        stage: "reviewed",
        note: "",
        feedback: "x".repeat(2501),
      }),
    ).toThrow();
    expect(saved.applications[0].stage).toBe("submitted");
    expect(saved.applications[0].interviewFeedback).toBe(first);
  });
  it("guards ownership, roles, terminal decisions and illegal stage skipping", () => {
    for (const id of ["candidate-marek", "employer-northstar"]) {
      expect(() => feedback(transition(employer(), { type: "select_person", id }))).toThrow();
    }
    expect(() =>
      transition(employer(), {
        type: "stage",
        applicationId,
        stage: "hired",
        note: "",
        feedback: first,
      }),
    ).toThrow();
    const rejected = transition(feedback(employer()), {
      type: "stage",
      applicationId,
      stage: "rejected",
      note: "",
    });
    expect(rejected.applications[0].events.at(-1)?.note).toContain(first);
    expect(() => feedback(rejected)).toThrow();
    let hired = employer();
    for (const stage of [
      "reviewed",
      "interview_invited",
      "first_conversation_held",
      "continued",
      "hired",
    ] as const)
      hired = transition(hired, { type: "stage", applicationId, stage, note: "", feedback: first });
    expect(hired.applications[0].stage).toBe("hired");
    expect(() => feedback(hired)).toThrow();
    const candidate = transition(employer(), { type: "select_person", id: "candidate-marek" });
    const withdrawn = transition(candidate, { type: "withdraw", applicationId });
    expect(() =>
      feedback(transition(withdrawn, { type: "select_person", id: "employer-brightlabs" })),
    ).toThrow();
  });
});
