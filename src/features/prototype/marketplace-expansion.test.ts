import { describe, expect, it } from "vitest";
import { initialState, includePixelForge, type State } from "./model";
import { parseState, readState, STORAGE_KEY } from "./storage";

function legacyState(): State {
  const state = initialState();
  state.companies = state.companies.filter((item) => item.slug !== "pixel-forge");
  state.jobs = state.jobs.filter(
    (item) => !["ai-gameplay-engineer", "ai-content-designer-games"].includes(item.slug),
  );
  return state;
}

describe("Pixel Forge marketplace expansion", () => {
  it("adds the company and two jobs to a legacy save without writing or changing user work", () => {
    const legacy = legacyState();
    legacy.jobs[0].title = "My edited job";
    legacy.activePersonId = "candidate-anna";
    const raw = JSON.stringify(legacy);
    const loaded = readState({
      getItem: () => raw,
      setItem: () => {
        throw new Error("must not write");
      },
    });
    expect(loaded.blocked).toBe(false);
    expect(loaded.state.companies).toHaveLength(4);
    expect(loaded.state.jobs).toHaveLength(8);
    expect(loaded.state.jobs.slice(0, 6)).toEqual(legacy.jobs);
    expect(loaded.state.applications).toEqual(legacy.applications);
    expect(loaded.state.people).toEqual(legacy.people);
    expect(loaded.state.activePersonId).toBe(legacy.activePersonId);
    expect(parseState(JSON.stringify(loaded.state))).toEqual(loaded.state);
    expect(STORAGE_KEY).toBe("doroboty.prototype.v1");
  });
  it("preserves modified company, hidden jobs and intentionally removed jobs", () => {
    const state = initialState();
    const company = state.companies.find((item) => item.slug === "pixel-forge")!;
    company.name = "My studio";
    state.jobs = state.jobs.filter((item) => item.slug !== "ai-content-designer-games");
    state.jobs.find((item) => item.slug === "ai-gameplay-engineer")!.publicationStatus = "hidden";
    expect(includePixelForge(state)).toBe(state);
    expect(parseState(JSON.stringify(state))).toEqual(state);
  });
  it("leaves a conflicting saved record untouched rather than adding duplicate IDs or slugs", () => {
    const state = legacyState();
    state.jobs[0].slug = "ai-gameplay-engineer";
    expect(includePixelForge(state)).toBe(state);
    const other = legacyState();
    other.companies[0].slug = "pixel-forge";
    expect(includePixelForge(other)).toBe(other);
  });
});
