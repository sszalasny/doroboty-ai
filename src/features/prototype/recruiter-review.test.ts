import { describe, expect, it } from "vitest";
import { initialState, transition, type RecruiterReview } from "./model";
import { parseState, serializeState } from "./storage";
import { hasDecisionSimulation } from "./decision-simulation";
const review: RecruiterReview = {
  references: ["logs", "revision"],
  observations: "Zmiana hipotezy odnosi się do wersji dokumentu w logach.",
  questions: "Jak kandydat dobrałby reprezentatywny zestaw zapytań?",
};
const time = "2026-12-04T10:00:00.000Z";
function employer() {
  return transition(initialState(), { type: "select_person", id: "employer-brightlabs" });
}
function save() {
  return transition(
    employer(),
    { type: "review", applicationId: "application-example", review },
    time,
  );
}
describe("recruiter simulation assessment", () => {
  it("loads legacy v1 data without review and round-trips the saved assessment", () => {
    const legacy = parseState(serializeState(initialState()));
    expect(legacy.applications[0].recruiterReview).toBeUndefined();
    const saved = save();
    expect(parseState(serializeState(saved)).applications[0].recruiterReview).toEqual(review);
    expect(saved.applications[0].events).toEqual(legacy.applications[0].events);
    expect(saved.applications[0].score).toBe(legacy.applications[0].score);
  });
  it("keeps decision snapshots immutable when the assessment changes", () => {
    const first = transition(
      save(),
      {
        type: "stage",
        applicationId: "application-example",
        stage: "reviewed",
        note: "Chcę doprecyzować dobór zapytań.",
      },
      time,
    );
    const firstNote = first.applications[0].events[1].note;
    expect(firstNote).toContain(review.observations);
    expect(firstNote).toContain("Sprawdzenie logów indeksowania");
    const changed = {
      ...review,
      observations: "Nowa obserwacja po ponownym przeglądzie materiału.",
    };
    const second = transition(
      first,
      {
        type: "stage",
        applicationId: "application-example",
        stage: "interview_invited",
        note: "Zapraszam, aby omówić ograniczenia.",
        review: changed,
      },
      "2026-12-04T11:00:00.000Z",
    );
    expect(second.applications[0].events[1].note).toBe(firstNote);
    expect(second.applications[0].events[2].note).toContain(changed.observations);
    expect(second.applications[0].recruiterReview).toEqual(changed);
  });
  it("rejects candidates, other companies and terminal record edits", () => {
    for (const person of ["candidate-marek", "employer-northstar"]) {
      const state = transition(initialState(), { type: "select_person", id: person });
      expect(() =>
        transition(state, { type: "review", applicationId: "application-example", review }, time),
      ).toThrow();
    }
    const closed = transition(
      employer(),
      {
        type: "stage",
        applicationId: "application-example",
        stage: "rejected",
        note: "Zamknięcie przykładowego procesu.",
      },
      time,
    );
    expect(() =>
      transition(closed, { type: "review", applicationId: "application-example", review }, time),
    ).toThrow();
  });
  it("rejects empty or fabricated evidence references without mutating state", () => {
    const state = employer();
    for (const invalid of [
      { ...review, references: [] },
      { ...review, references: ["logs", "logs"] },
      { ...review, observations: " " },
      { ...review, references: ["invented"] },
    ]) {
      expect(() =>
        transition(
          state,
          {
            type: "review",
            applicationId: "application-example",
            review: invalid as RecruiterReview,
          },
          time,
        ),
      ).toThrow();
    }
    expect(state.applications[0].recruiterReview).toBeUndefined();
  });
  it("does not assign simulation material or assessments to unrelated applications", () => {
    const state = initialState();
    state.applications[0].id = "unrelated-import";
    expect(hasDecisionSimulation(state.applications[0])).toBe(false);
    state.applications[0].recruiterReview = review;
    expect(() => parseState(serializeState(state))).toThrow();
  });
});
