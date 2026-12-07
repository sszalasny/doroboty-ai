import { describe, expect, it } from "vitest";
import replacements from "./data/production-copy.json";
import { initialState, transition } from "./model";
import { ANNA_APPLICATION_ID, annaDemoProject } from "./anna-demo";
import { parseState, readState, serializeState, STORAGE_KEY } from "./storage";
import { candidateProjectSchema } from "./candidate-project";

describe("production copy and removed measurement-basis field", () => {
  it("updates exact old Anna copy without resetting stage, source ownership or private notes", () => {
    let state = transition(initialState(), { type: "select_person", id: "employer-brightlabs" });
    state = transition(state, {
      type: "stage",
      applicationId: ANNA_APPLICATION_ID,
      stage: "reviewed",
      note: "My private note stays intact.",
    });
    const anna = state.applications.find((application) => application.id === ANNA_APPLICATION_ID)!;
    const oldName = replacements.find(({ after }) => after === annaDemoProject.name)!;
    anna.project!.name = oldName.before;
    anna.project!.measurement = "Private legacy measurement text remains preserved.";
    anna.project!.others = "My own edited responsibility description.";
    const raw = serializeState(state);
    const next = readState({
      getItem: () => raw,
      setItem: () => {
        throw new Error("must not write");
      },
    }).state;
    const updated = next.applications.find(
      (application) => application.id === ANNA_APPLICATION_ID,
    )!;
    expect(updated.project!.name).toBe(annaDemoProject.name);
    expect(updated.stage).toBe("reviewed");
    expect(updated.events).toEqual(anna.events);
    expect(updated.project!.measurement).toBe(anna.project!.measurement);
    expect(updated.project!.others).toBe(anna.project!.others);
    expect(next.applications[0]).toEqual(state.applications[0]);
    expect(parseState(serializeState(next))).toEqual(next);
    expect(STORAGE_KEY).toBe("doroboty.prototype.v1");
  });
  it("cleans old company copy and leaves custom descriptions unchanged", () => {
    const state = initialState();
    const pixel = state.companies.find((company) => company.slug === "pixel-forge")!;
    pixel.description = replacements.find(({ after }) => after === pixel.description)!.before;
    state.companies[0].description = "Our custom company description.";
    const loaded = parseState(serializeState(state));
    expect(
      loaded.companies.find((company) => company.slug === "pixel-forge")!.description,
    ).not.toContain("Przykładowe");
    expect(loaded.companies[0].description).toBe(state.companies[0].description);
  });
  it("accepts numeric results without a hidden field and preserves old measurement values", () => {
    const project: Partial<typeof annaDemoProject> = { ...annaDemoProject };
    delete project.measurement;
    const parsed = candidateProjectSchema.parse({
      ...project,
      measurementUnknown: false,
      change: "20%",
    });
    expect(parsed.measurement).toBe("");
    expect(
      candidateProjectSchema.parse({ ...parsed, measurement: "An older saved explanation." })
        .measurement,
    ).toBe("An older saved explanation.");
  });
});
