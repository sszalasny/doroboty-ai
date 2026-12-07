import { scenarioWithoutAnna as initialState } from "../../../tests/fixtures/scenario";
import { describe, expect, it } from "vitest";
import { transition, decisionRevisionTargets, type Stage, type State } from "./model";
import { parseState, readState, serializeState, STORAGE_KEY, type StoragePort } from "./storage";
import { ANNA_RESTART_KEY, applyRequestedAnnaRestart } from "./anna-restart";
import { annaDemoProject } from "./anna-demo";

const applicationId = "application-example";
function employer() {
  return transition(initialState(), { type: "select_person", id: "employer-brightlabs" });
}
function stage(state: State, stage: Stage) {
  return transition(state, { type: "stage", applicationId, stage, note: "" });
}
function interviewed() {
  return ["reviewed", "interview_invited", "first_conversation_held"].reduce(
    (state, next) => stage(state, next as Stage),
    employer(),
  );
}
function revise(state: State, stage: Stage, reason = "Korekta po ponownym przeglądzie.") {
  return transition(state, { type: "revise_decision", applicationId, stage, reason });
}
function memory(state?: State) {
  const values = new Map<string, string>(state ? [[STORAGE_KEY, serializeState(state)]] : []);
  const storage: StoragePort = {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => {
      values.set(key, value);
    },
  };
  return { values, storage };
}
describe("reasoned recruitment corrections", () => {
  it("allows hiring and rejection immediately after the first conversation", () => {
    for (const outcome of ["hired", "rejected"] as const) {
      const result = parseState(serializeState(stage(interviewed(), outcome)));
      expect(result.applications[0].stage).toBe(outcome);
      expect(result.applications[0].events.some((event) => event.stage === "continued")).toBe(
        false,
      );
    }
    expect(() => stage(employer(), "hired")).toThrow();
  });
  it("changes either closed decision without replacing previous events or feedback", () => {
    let before = transition(interviewed(), {
      type: "interview_feedback",
      applicationId,
      feedback: "Prywatna obserwacja po rozmowie.",
    });
    before = stage(before, "hired");
    const changed = revise(before, "rejected");
    expect(changed.applications[0].events.slice(0, -1)).toEqual(before.applications[0].events);
    expect(changed.applications[0].events.at(-1)).toMatchObject({
      stage: "rejected",
      kind: "revision",
    });
    expect(changed.applications[0].events.at(-1)?.note).toContain(
      before.applications[0].interviewFeedback,
    );
    expect(revise(changed, "hired").applications[0].stage).toBe("hired");
    expect(parseState(serializeState(changed))).toEqual(changed);
  });
  it("restarts the process while preserving source/reviews and requiring a new conversation", () => {
    const before = stage(interviewed(), "hired");
    before.applications[0].project = annaDemoProject;
    const restarted = revise(before, "submitted");
    const record = restarted.applications[0];
    expect(record.stage).toBe("submitted");
    expect(record.project).toEqual(annaDemoProject);
    expect(record.events.slice(0, -1)).toEqual(before.applications[0].events);
    expect(record.events.at(-1)?.kind).toBe("restart");
    const rejected = stage(restarted, "rejected");
    expect(decisionRevisionTargets(rejected.applications[0])).not.toContain("hired");
    expect(() => revise(rejected, "hired")).toThrow();
    expect(() => revise(rejected, "first_conversation_held")).toThrow();
  });
  it("requires ownership and a reason and leaves candidate withdrawal protected", () => {
    const rejected = stage(interviewed(), "rejected");
    for (const id of ["candidate-marek", "employer-northstar"]) {
      const other = transition(rejected, { type: "select_person", id });
      expect(() => revise(other, "submitted")).toThrow();
      expect(() =>
        transition(other, { type: "restart_application", applicationId, reason: "Powrót." }),
      ).toThrow();
    }
    expect(() => revise(rejected, "hired", " ")).toThrow();
    expect(() => revise(rejected, "hired", "x".repeat(1001))).toThrow();
    expect(() => revise(interviewed(), "submitted")).toThrow();
    const candidate = transition(employer(), { type: "select_person", id: "candidate-marek" });
    const withdrawn = transition(transition(candidate, { type: "withdraw", applicationId }), {
      type: "select_person",
      id: "employer-brightlabs",
    });
    expect(() => revise(withdrawn, "submitted")).toThrow();
    expect(() =>
      transition(withdrawn, { type: "restart_application", applicationId, reason: "Powrót." }),
    ).toThrow();
  });
  it("rejects unmarked, unreasoned and premature correction histories on import", () => {
    const corrected = revise(stage(interviewed(), "hired"), "submitted");
    const unmarked = structuredClone(corrected);
    delete unmarked.applications[0].events.at(-1)!.kind;
    expect(() => parseState(serializeState(unmarked))).toThrow();
    const unreasoned = structuredClone(corrected);
    unreasoned.applications[0].events.at(-1)!.note = "";
    expect(() => parseState(serializeState(unreasoned))).toThrow();
    const early = stage(employer(), "rejected");
    early.applications[0].events.push({
      stage: "hired",
      kind: "revision",
      at: new Date().toISOString(),
      note: "Próba pominięcia rozmowy.",
    });
    early.applications[0].stage = "hired";
    expect(() => parseState(serializeState(early))).toThrow();
  });
});

describe("one-time requested Anna restart", () => {
  function annaState() {
    const state = stage(interviewed(), "hired");
    state.applications.push({
      ...state.applications[0],
      id: "anna-demo-restart",
      candidateId: "candidate-anna",
      candidateName: "Anna Kowalska",
      project: annaDemoProject,
      interviewFeedback: "Zachowany feedback z poprzedniego przejścia.",
    });
    return state;
  }
  it("returns only Anna to the first stage, preserves her data/history and never repeats", () => {
    const original = annaState();
    const { values, storage } = memory(original);
    const result = applyRequestedAnnaRestart(readState(storage), storage).state;
    expect(result.applications[0]).toEqual(original.applications[0]);
    const anna = result.applications[1];
    expect(anna.stage).toBe("submitted");
    expect(anna.events.slice(0, -1)).toEqual(original.applications[1].events);
    expect(anna.project).toEqual(original.applications[1].project);
    expect(anna.interviewFeedback).toEqual(original.applications[1].interviewFeedback);
    expect(result.activePersonId).toBe(original.activePersonId);
    expect(values.get(ANNA_RESTART_KEY)).toBe("restarted");
    const advanced = transition(result, {
      type: "stage",
      applicationId: anna.id,
      stage: "reviewed",
      note: "",
    });
    storage.setItem(STORAGE_KEY, serializeState(advanced));
    expect(applyRequestedAnnaRestart(readState(storage), storage).state).toEqual(advanced);
  });
  it("preserves unreadable or unsavable storage and skips absent candidates", () => {
    const corrupt = memory();
    corrupt.values.set(STORAGE_KEY, "broken");
    expect(applyRequestedAnnaRestart(readState(corrupt.storage), corrupt.storage).blocked).toBe(
      true,
    );
    expect(corrupt.values.get(STORAGE_KEY)).toBe("broken");
    const original = annaState();
    const denied: StoragePort = {
      getItem: (key) => (key === STORAGE_KEY ? serializeState(original) : null),
      setItem: () => {
        throw new Error("denied");
      },
    };
    expect(applyRequestedAnnaRestart(readState(denied), denied).state).toEqual(original);
    const absent = memory(initialState());
    expect(applyRequestedAnnaRestart(readState(absent.storage), absent.storage).state).toEqual(
      initialState(),
    );
    expect(absent.values.has(ANNA_RESTART_KEY)).toBe(false);
  });
  it("does not repeat a persisted restart even if its separate marker cannot be saved", () => {
    const data = memory(annaState());
    const storage: StoragePort = {
      getItem: data.storage.getItem,
      setItem: (key, value) => {
        if (key === ANNA_RESTART_KEY) throw new Error("marker denied");
        data.storage.setItem(key, value);
      },
    };
    const restarted = applyRequestedAnnaRestart(readState(storage), storage).state;
    const anna = restarted.applications[1];
    const advanced = transition(restarted, {
      type: "stage",
      applicationId: anna.id,
      stage: "reviewed",
      note: "",
    });
    storage.setItem(STORAGE_KEY, serializeState(advanced));
    expect(applyRequestedAnnaRestart(readState(storage), storage).state).toEqual(advanced);
  });
});
