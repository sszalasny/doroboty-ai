import { describe, expect, it } from "vitest";
import { candidateUpdatesFor, initialState, transition, type Stage, type State } from "./model";
import { parseState, serializeState } from "./storage";
import { mergeSharedState, restoreTabPerson } from "./shared-state";

const applicationId = "application-example";
const publicText =
  "Dziękujemy za zgłoszenie. Na tym etapie wybraliśmy osoby z innym zakresem doświadczenia.";
const privateText = "Wewnętrzna obserwacja rekrutera — nie wysyłać kandydatowi.";
function employer() {
  return transition(initialState(), { type: "select_person", id: "employer-brightlabs" });
}
function step(state: State, stage: Stage) {
  return transition(state, { type: "stage", applicationId, stage, note: privateText });
}
describe("candidate-visible updates", () => {
  it("sends feedback from the first stage without changing the stage or private history", () => {
    const original = transition(employer(), {
      type: "interview_feedback",
      applicationId,
      feedback: privateText,
    });
    const sent = transition(original, {
      type: "candidate_feedback",
      applicationId,
      feedback: publicText,
    });
    expect(sent.applications[0].stage).toBe("submitted");
    expect(sent.applications[0].events).toEqual(original.applications[0].events);
    expect(candidateUpdatesFor(sent.applications[0])[0]).toMatchObject({
      kind: "feedback",
      stage: "submitted",
      feedback: publicText,
    });
    expect(JSON.stringify(candidateUpdatesFor(sent.applications[0]))).not.toContain(privateText);
    expect(parseState(serializeState(sent))).toEqual(sent);
  });
  it("atomically rejects before interview with a visible message and a private note", () => {
    const rejected = transition(employer(), {
      type: "stage",
      applicationId,
      stage: "rejected",
      note: privateText,
      candidateFeedback: publicText,
    });
    expect(rejected.applications[0].events).toHaveLength(2);
    expect(rejected.applications[0].events[1].note).toBe(privateText);
    expect(candidateUpdatesFor(rejected.applications[0])).toHaveLength(1);
    expect(candidateUpdatesFor(rejected.applications[0])[0]).toMatchObject({
      stage: "rejected",
      feedback: publicText,
      kind: "stage",
    });
    expect(JSON.stringify(candidateUpdatesFor(rejected.applications[0]))).not.toContain(
      privateText,
    );
  });
  it("supports public feedback at every stage and after hiring or rejection", () => {
    let state = employer();
    for (const stage of [
      "submitted",
      "reviewed",
      "interview_invited",
      "first_conversation_held",
      "continued",
      "hired",
    ] as const) {
      if (stage !== "submitted") state = step(state, stage);
      const sent = transition(state, {
        type: "candidate_feedback",
        applicationId,
        feedback: publicText,
      });
      expect(candidateUpdatesFor(sent.applications[0]).at(-1)).toMatchObject({
        stage,
        feedback: publicText,
      });
    }
    const rejected = step(employer(), "rejected");
    expect(
      transition(rejected, { type: "candidate_feedback", applicationId, feedback: publicText })
        .applications[0].stage,
    ).toBe("rejected");
  });
  it("acknowledges only the owner's updates and retains message history", () => {
    const sent = transition(employer(), {
      type: "candidate_feedback",
      applicationId,
      feedback: publicText,
    });
    for (const id of ["candidate-anna", "employer-brightlabs"]) {
      expect(() =>
        transition(transition(sent, { type: "select_person", id }), {
          type: "read_candidate_updates",
          applicationId,
        }),
      ).toThrow();
    }
    const candidate = transition(sent, { type: "select_person", id: "candidate-marek" });
    const read = transition(candidate, { type: "read_candidate_updates", applicationId });
    expect(candidateUpdatesFor(read.applications[0])[0].readAt).toBeTruthy();
    expect(candidateUpdatesFor(read.applications[0])[0].feedback).toBe(publicText);
    expect(candidateUpdatesFor(sent.applications[0])[0].readAt).toBeUndefined();
  });
  it("projects legacy status changes without copying private historical reasons", () => {
    const legacy = step(employer(), "rejected");
    delete legacy.applications[0].candidateUpdates;
    const updates = candidateUpdatesFor(parseState(serializeState(legacy)).applications[0]);
    expect(updates[0]).toMatchObject({ stage: "rejected", kind: "stage" });
    expect(JSON.stringify(updates)).not.toContain(privateText);
    const corrected = transition(legacy, {
      type: "revise_decision",
      applicationId,
      stage: "submitted",
      reason: privateText,
      candidateFeedback: publicText,
    });
    expect(candidateUpdatesFor(corrected.applications[0]).at(-1)).toMatchObject({
      stage: "submitted",
      feedback: publicText,
    });
    expect(JSON.stringify(candidateUpdatesFor(corrected.applications[0]))).not.toContain(
      privateText,
    );
  });
  it("enforces company ownership, message limits and atomic failure", () => {
    for (const id of ["candidate-marek", "employer-northstar"]) {
      expect(() =>
        transition(transition(employer(), { type: "select_person", id }), {
          type: "candidate_feedback",
          applicationId,
          feedback: publicText,
        }),
      ).toThrow();
    }
    const original = employer();
    for (const value of ["  ", "x".repeat(2501)])
      expect(() =>
        transition(original, { type: "candidate_feedback", applicationId, feedback: value }),
      ).toThrow();
    expect(() =>
      transition(original, {
        type: "stage",
        applicationId,
        stage: "rejected",
        note: "",
        candidateFeedback: "x".repeat(2501),
      }),
    ).toThrow();
    expect(original.applications[0].stage).toBe("submitted");
    expect(original.applications[0].candidateUpdates).toBeUndefined();
  });
});

describe("shared application state and tab-local personas", () => {
  it("synchronizes hiring into a stale candidate view without switching their persona", () => {
    const stale = transition(employer(), { type: "select_person", id: "candidate-marek" });
    let remote = employer();
    for (const stage of [
      "reviewed",
      "interview_invited",
      "first_conversation_held",
      "hired",
    ] as const)
      remote = step(remote, stage);
    const synced = mergeSharedState(stale, parseState(serializeState(remote)));
    expect(synced.activePersonId).toBe("candidate-marek");
    expect(synced.applications[0].stage).toBe("hired");
    const acknowledged = transition(synced, { type: "read_candidate_updates", applicationId });
    expect(acknowledged.applications[0].stage).toBe("hired");
    expect(candidateUpdatesFor(acknowledged.applications[0]).every((update) => update.readAt)).toBe(
      true,
    );
    expect(mergeSharedState(remote, acknowledged).activePersonId).toBe("employer-brightlabs");
  });
  it("restores an explicit tab persona on reload and clears removed or signed-out identities", () => {
    const state = employer();
    expect(restoreTabPerson(state, "candidate-anna").activePersonId).toBe("candidate-anna");
    expect(restoreTabPerson(state, null)).toBe(state);
    expect(restoreTabPerson(state, "none").activePersonId).toBeNull();
    const imported = structuredClone(state);
    imported.people = imported.people.filter((person) => person.id !== "candidate-anna");
    expect(restoreTabPerson(imported, "candidate-anna").activePersonId).toBeNull();
  });
});
