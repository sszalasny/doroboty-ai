import { describe, expect, it } from "vitest";
import { ANNA_APPLICATION_ID, ANNA_APPLICATION_AT, annaDemoProject } from "./anna-demo";
import { initialState, transition, includeAnnaExample, type State } from "./model";
import { parseState, readState, serializeState, STORAGE_KEY, type StoragePort } from "./storage";
import { scenarioWithoutAnna } from "../../../tests/fixtures/scenario";

function legacy() {
  const state = scenarioWithoutAnna();
  delete state.annaExampleVersion;
  return state;
}
function memory(state?: State) {
  const values = new Map(state ? [[STORAGE_KEY, serializeState(state)]] : []);
  const storage: StoragePort = {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => {
      values.set(key, value);
    },
  };
  return { values, storage };
}

describe("production Anna example", () => {
  it("ships a deterministic complete snapshot without changing the selected persona or writing on read", () => {
    const { values, storage } = memory();
    const state = readState(storage).state;
    expect(values.size).toBe(0);
    expect(state.activePersonId).toBeNull();
    expect(state.applications).toHaveLength(2);
    const anna = state.applications.find((item) => item.id === ANNA_APPLICATION_ID)!;
    expect(anna).toMatchObject({
      candidateId: "candidate-anna",
      candidateName: "Anna Kowalska",
      stage: "submitted",
      project: annaDemoProject,
      events: [{ stage: "submitted", at: ANNA_APPLICATION_AT, note: "" }],
    });
    expect(anna.cv).toBe(state.people.find((person) => person.id === "candidate-anna")!.cv);
    expect(initialState()).toEqual(state);
    expect(parseState(serializeState(state))).toEqual(state);
  });
  it("upgrades old saves once while preserving unrelated records and their selected persona", () => {
    const original = legacy();
    original.activePersonId = "employer-northstar";
    original.applications[0].answer = "Unrelated saved answer stays intact.";
    const { values, storage } = memory(original);
    const raw = values.get(STORAGE_KEY);
    const added = readState(storage).state;
    expect(values.get(STORAGE_KEY)).toBe(raw);
    expect(added.applications[0]).toEqual(original.applications[0]);
    expect(added.activePersonId).toBe(original.activePersonId);
    expect(added.people).toEqual(original.people);
    expect(added.applications).toHaveLength(2);
    expect(includeAnnaExample(added)).toBe(added);
    const cleared = { ...added, applications: [added.applications[0]] };
    expect(parseState(serializeState(cleared))).toEqual(cleared);
  });
  it("retains existing IDs, project, decisions and feedback instead of resetting Anna", () => {
    let state = transition(initialState(), { type: "select_person", id: "employer-brightlabs" });
    for (const stage of [
      "reviewed",
      "interview_invited",
      "first_conversation_held",
      "hired",
    ] as const)
      state = transition(state, {
        type: "stage",
        applicationId: ANNA_APPLICATION_ID,
        stage,
        note: "Existing private note",
        feedback: "Existing interview feedback",
      });
    const anna = state.applications.find((item) => item.id === ANNA_APPLICATION_ID)!;
    anna.id = "older-local-anna-id";
    delete state.annaExampleVersion;
    const loaded = parseState(serializeState(state));
    expect(loaded.applications).toEqual(state.applications);
    expect(loaded.applications.find((item) => item.candidateId === "candidate-anna")!.stage).toBe(
      "hired",
    );
  });
  it("preserves an in-progress Anna draft and records that this scenario was considered", () => {
    let state = legacy();
    state = transition(state, { type: "select_person", id: "candidate-anna" });
    state = transition(state, {
      type: "draft",
      jobId: state.jobs[0].id,
      notes: "Draft notes",
      generated: "",
      answer: "Unsubmitted work",
    });
    const next = parseState(serializeState(state));
    expect(next.applications).toEqual(state.applications);
    expect(next.drafts).toEqual(state.drafts);
    expect(next.annaExampleVersion).toBe(1);
  });
  it("skips conflicting IDs and unavailable targets instead of creating invalid records", () => {
    const conflict = legacy();
    conflict.applications[0].id = ANNA_APPLICATION_ID;
    expect(includeAnnaExample(conflict).applications).toEqual(conflict.applications);
    const unavailable = legacy();
    unavailable.jobs[0].publicationStatus = "hidden";
    expect(includeAnnaExample(unavailable).applications).toEqual(unavailable.applications);
  });
  it("protects corrupt saves and works in memory when writing is unavailable", () => {
    const denied: StoragePort = {
      getItem: () => null,
      setItem: () => {
        throw new Error("denied");
      },
    };
    expect(
      readState(denied).state.applications.some((item) => item.id === ANNA_APPLICATION_ID),
    ).toBe(true);
    const corrupt = { ...denied, getItem: () => "broken json" };
    expect(readState(corrupt)).toMatchObject({ blocked: true, original: "broken json" });
    expect(readState(null).state.applications).toHaveLength(2);
  });
});
