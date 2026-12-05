import { describe, expect, it } from "vitest";
import { ANNA_DEMO_KEY, annaDemoProject, readStateWithAnnaDemo } from "./anna-demo";
import { initialState, transition } from "./model";
import { parseState, serializeState, STORAGE_KEY, type StoragePort } from "./storage";

function memory(raw?: string) {
  const values = new Map<string, string>(raw ? [[STORAGE_KEY, raw]] : []);
  const storage: StoragePort = {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => {
      values.set(key, value);
    },
  };
  return { values, storage };
}
describe("one-time requested Anna demo", () => {
  it("submits a complete project through the domain and supports the full employer journey", () => {
    const { values, storage } = memory();
    const loaded = readStateWithAnnaDemo(storage);
    let state = parseState(values.get(STORAGE_KEY)!);
    expect(loaded.state).toEqual(state);
    expect(state.activePersonId).toBe("employer-brightlabs");
    expect(state.applications).toHaveLength(2);
    const anna = state.applications.find((item) => item.candidateId === "candidate-anna")!;
    expect(anna).toMatchObject({ stage: "submitted", project: annaDemoProject });
    expect(anna.events).toHaveLength(1);
    expect(anna.contributionReview).toBeUndefined();
    const review = {
      references: ["research" as const, "impact" as const],
      observations: "Kandydatka opisuje własny zakres i odróżnia go od działań zespołu.",
      questions: "Jak ustalono poprawność odpowiedzi i porównywalność prób pilotażu?",
    };
    for (const stage of [
      "reviewed",
      "interview_invited",
      "first_conversation_held",
      "continued",
      "hired",
    ] as const)
      state = transition(state, {
        type: "stage",
        applicationId: anna.id,
        stage,
        note: "",
        contributionReview: review,
        context: "contribution",
      });
    const result = parseState(serializeState(state)).applications.find(
      (item) => item.id === anna.id,
    )!;
    expect(result.stage).toBe("hired");
    expect(result.events).toHaveLength(6);
    expect(result.events.at(-1)?.note).toContain(review.observations);
    expect(result.project).toEqual(annaDemoProject);
  });
  it("preserves unrelated records and runs only once, including after a reset", () => {
    const original = initialState();
    original.applications[0].answer = "Zachowana wcześniejsza aplikacja i odpowiedź.";
    const { values, storage } = memory(serializeState(original));
    const created = readStateWithAnnaDemo(storage).state;
    expect(created.applications[0]).toEqual(original.applications[0]);
    expect(readStateWithAnnaDemo(storage).state).toEqual(created);
    expect(values.get(ANNA_DEMO_KEY)).toBe("created");
    storage.setItem(STORAGE_KEY, serializeState(initialState()));
    expect(readStateWithAnnaDemo(storage).state.applications).toHaveLength(1);
  });
  it("does not replace an existing Anna application, stage or reviewer assessment", () => {
    const { storage } = memory();
    const created = readStateWithAnnaDemo(storage).state;
    const anna = created.applications.find((item) => item.candidateId === "candidate-anna")!;
    const reviewed = transition(created, {
      type: "stage",
      applicationId: anna.id,
      stage: "reviewed",
      note: "Zachowana prywatna notatka rekrutera.",
    });
    const existing = memory(serializeState(reviewed));
    expect(readStateWithAnnaDemo(existing.storage).state).toEqual(reviewed);
    expect(existing.values.get(STORAGE_KEY)).toBe(serializeState(reviewed));
  });
  it("preserves corrupt storage and never replaces an unsavable scenario", () => {
    const corrupt = memory("broken json");
    expect(readStateWithAnnaDemo(corrupt.storage).blocked).toBe(true);
    expect(corrupt.values.get(STORAGE_KEY)).toBe("broken json");
    expect(corrupt.values.has(ANNA_DEMO_KEY)).toBe(false);
    const original = initialState();
    const denied: StoragePort = {
      getItem: (key) => (key === STORAGE_KEY ? serializeState(original) : null),
      setItem: () => {
        throw new Error("denied");
      },
    };
    expect(readStateWithAnnaDemo(denied).state).toEqual(original);
    expect(readStateWithAnnaDemo(null).state.applications).toHaveLength(1);
  });
});
