import { scenarioWithoutAnna as initialState } from "../../../tests/fixtures/scenario";
import { describe, expect, it } from "vitest";
import { transition, type State } from "./model";
import { parseState, serializeState } from "./storage";
import { emptyProject, candidateProjectSchema, type CandidateProject } from "./candidate-project";
import { projectContributionPoints } from "./contribution-map-data";
const time = "2026-12-04T17:00:00.000Z";
const project: CandidateProject = {
  ...emptyProject(),
  name: "Projekt Anny",
  role: "Badaczka produktu",
  problem: "Obsługa zgłoszeń wymagała ręcznego przekazywania.",
  own: "Przeprowadziłam analizę potrzeb i opisałam problem.",
  shared: "Wspólnie ustaliliśmy nowy proces obsługi.",
  others: "Inżynierowie przygotowali integrację systemów.",
  effect: "Użytkownicy otrzymali prostszy proces obsługi.",
  measurementUnknown: true,
};
function as(state: State, id: string) {
  return transition(state, { type: "select_person", id });
}
function candidate() {
  return as(initialState(), "candidate-anna");
}
function submit() {
  const state = candidate();
  return transition(
    state,
    {
      type: "submit",
      jobId: state.jobs[0].id,
      notes: "Źródło zachowane",
      generated: "Poprzednia propozycja",
      answer: "Zatwierdzona odpowiedź kandydatki z kontekstem.",
      consent: true,
      project,
    },
    time,
    "anna-project",
  );
}
describe("candidate contribution application", () => {
  it("round-trips an incomplete draft, including the step and legacy fields", () => {
    const state = candidate();
    const draft = transition(state, {
      type: "draft",
      jobId: state.jobs[0].id,
      notes: "Źródło",
      generated: "Propozycja",
      answer: "Odpowiedź robocza",
      project: { ...emptyProject(), name: "Szkic" },
      projectStep: 1,
    });
    expect(parseState(serializeState(draft)).drafts[0]).toMatchObject({
      project: { name: "Szkic", own: "" },
      projectStep: 1,
      notes: "Źródło",
      generated: "Propozycja",
    });
    expect(() =>
      transition(
        draft,
        {
          type: "submit",
          jobId: state.jobs[0].id,
          notes: "",
          generated: "",
          answer: "Odpowiedź zawierająca wymagane minimum znaków.",
          consent: true,
          project: emptyProject(),
        },
        time,
      ),
    ).toThrow();
    expect(draft.applications).toHaveLength(1);
  });
  it("allows qualitative results and preserves honest gaps in numerical claims", () => {
    expect(
      candidateProjectSchema.safeParse({ ...project, measurementUnknown: false }),
    ).toMatchObject({ success: true });
    expect(
      candidateProjectSchema.safeParse({ ...project, change: "25%", measurementUnknown: false })
        .success,
    ).toBe(false);
    expect(
      candidateProjectSchema.safeParse({ ...project, change: "25%", measurementUnknown: true })
        .success,
    ).toBe(true);
    expect(
      candidateProjectSchema.safeParse({
        ...project,
        change: "25%",
        measurementUnknown: false,
        measurement: "Porównanie średnich z dwóch ustalonych okresów.",
      }).success,
    ).toBe(true);
  });
  it("snapshots approved project data without later profile/draft changes rewriting it", () => {
    const state = submit();
    const application = state.applications.find((a) => a.id === "anna-project")!;
    const changed = transition(state, {
      type: "draft",
      jobId: state.jobs[0].id,
      notes: "",
      generated: "",
      answer: "",
      project: { ...project, own: "Inna, późniejsza wersja opisu pracy." },
      projectStep: 1,
    });
    expect(changed.applications.find((a) => a.id === application.id)?.project).toEqual(project);
    expect(application.sourceNotes).toBe("Źródło zachowane");
    expect(application.generatedAnswer).toBe("Poprzednia propozycja");
    expect(
      parseState(serializeState(changed)).applications.find((a) => a.id === application.id)
        ?.project,
    ).toEqual(project);
  });
  it("uses the submitted candidate's own facts in employer review and history", () => {
    const state = as(submit(), "employer-brightlabs");
    const application = state.applications.find((a) => a.id === "anna-project")!;
    const points = projectContributionPoints(application.project);
    expect(points[0].title).toBe("Projekt Anny");
    expect(points.find((p) => p.id === "research")?.summary).toBe(project.own);
    expect(points.find((p) => p.id === "impact")?.detail).not.toContain("25%");
    const review = {
      references: ["research", "impact"] as ("research" | "impact")[],
      observations: "Podział pracy opisano; brak pełnego pomiaru efektu.",
      questions: "Jakie dokumenty mogą zilustrować Twój samodzielny wkład?",
    };
    const saved = transition(
      state,
      { type: "contribution_review", applicationId: application.id, review },
      time,
    );
    const decided = transition(
      saved,
      {
        type: "stage",
        applicationId: application.id,
        stage: "reviewed",
        note: "Chcę doprecyzować zakres.",
        context: "contribution",
      },
      time,
    );
    expect(
      decided.applications.find((a) => a.id === application.id)?.events.at(-1)?.note,
    ).toContain("Samodzielny wkład");
    expect(decided.applications.find((a) => a.id === application.id)?.project).toEqual(project);
    expect(() =>
      transition(
        as(saved, "employer-northstar"),
        { type: "contribution_review", applicationId: application.id, review },
        time,
      ),
    ).toThrow();
  });
  it("requires consent and blocks duplicate submissions with project data", () => {
    const state = candidate();
    const input = {
      type: "submit" as const,
      jobId: state.jobs[0].id,
      notes: "",
      generated: "",
      answer: "Odpowiedź o wymaganej długości i treści.",
      project,
      consent: false,
    };
    expect(() => transition(state, input, time)).toThrow("Zatwierdź");
    expect(() => transition(submit(), { ...input, consent: true }, time)).toThrow("już wysłana");
  });
  it("loads old version-1 applications without inventing project contents", () => {
    const state = parseState(serializeState(initialState()));
    expect(state.version).toBe(1);
    expect(state.applications[0].project).toBeUndefined();
  });
});
