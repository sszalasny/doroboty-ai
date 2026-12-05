import { describe, expect, it } from "vitest";
import { initialState, transition, type ContributionReview, type RecruiterReview } from "./model";
import { parseState, serializeState } from "./storage";
const time = "2026-12-04T12:00:00.000Z";
const review: ContributionReview = {
  references: ["research", "impact"],
  observations: "Marek deklaruje prowadzenie badań. Efekt dotyczy całego projektu.",
  questions: "Jak mierzono efekt i które decyzje należały wyłącznie do Ciebie?",
};
const oldReview: RecruiterReview = {
  references: ["logs"],
  observations: "Poprzednia notatka dotycząca logów, nie projektu.",
  questions: "Dawne pytanie o test wyszukiwarki dokumentów.",
};
function employer() {
  return transition(initialState(), { type: "select_person", id: "employer-brightlabs" });
}
function save() {
  return transition(
    employer(),
    { type: "contribution_review", applicationId: "application-example", review },
    time,
  );
}
describe("project contribution review", () => {
  it("round-trips the new review and still reads legacy v1 records", () => {
    expect(
      parseState(serializeState(initialState())).applications[0].contributionReview,
    ).toBeUndefined();
    const saved = save();
    expect(parseState(serializeState(saved)).applications[0].contributionReview).toEqual(review);
    expect(saved.applications[0].events).toEqual(initialState().applications[0].events);
    expect(saved.applications[0].score).toBe(initialState().applications[0].score);
  });
  it("archives task notes separately instead of treating them as project evidence", () => {
    const legacy = transition(
      employer(),
      { type: "review", applicationId: "application-example", review: oldReview },
      time,
    );
    const migrated = parseState(serializeState(legacy));
    const decided = transition(
      migrated,
      {
        type: "stage",
        applicationId: "application-example",
        stage: "reviewed",
        note: "Chcę doprecyzować zakres.",
        contributionReview: review,
        context: "contribution",
      },
      time,
    );
    expect(decided.applications[0].recruiterReview).toEqual(oldReview);
    expect(decided.applications[0].contributionReview).toEqual(review);
    const note = decided.applications[0].events[1].note;
    expect(note).toContain("Badania i określenie potrzeb");
    expect(note).toContain(review.observations);
    expect(note).not.toContain(oldReview.observations);
  });
  it("preserves each historical decision when project observations change", () => {
    const decided = transition(
      save(),
      {
        type: "stage",
        applicationId: "application-example",
        stage: "reviewed",
        context: "contribution",
        note: "Przegląd materiału.",
      },
      time,
    );
    const previous = decided.applications[0].events[1].note;
    const changed = {
      ...review,
      observations: "Zmiana obserwacji po porównaniu podziału odpowiedzialności.",
    };
    const next = transition(
      decided,
      {
        type: "stage",
        applicationId: "application-example",
        stage: "interview_invited",
        contributionReview: changed,
        note: "Zaproszenie z pytaniami.",
      },
      "2026-12-04T13:00:00.000Z",
    );
    expect(next.applications[0].events[1].note).toBe(previous);
    expect(next.applications[0].events[2].note).toContain(changed.observations);
  });
  it("rejects task references and unrelated application reviews", () => {
    expect(() =>
      transition(
        employer(),
        {
          type: "contribution_review",
          applicationId: "application-example",
          review: {
            ...review,
            references: ["logs"] as unknown as ContributionReview["references"],
          },
        },
        time,
      ),
    ).toThrow();
    const state = save();
    state.applications[0].id = "unrelated";
    expect(() => parseState(serializeState(state))).toThrow();
  });
  it("rejects edits by candidates, another company or after closing the process", () => {
    for (const id of ["candidate-marek", "employer-northstar"]) {
      const state = transition(initialState(), { type: "select_person", id });
      expect(() =>
        transition(
          state,
          { type: "contribution_review", applicationId: "application-example", review },
          time,
        ),
      ).toThrow();
    }
    const closed = transition(
      employer(),
      {
        type: "stage",
        applicationId: "application-example",
        stage: "rejected",
        note: "Koniec procesu.",
      },
      time,
    );
    expect(() =>
      transition(
        closed,
        { type: "contribution_review", applicationId: "application-example", review },
        time,
      ),
    ).toThrow();
  });
});
