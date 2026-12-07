import replacements from "./data/production-copy.json" with { type: "json" };
import type { State } from "./model";
import type { ProjectDraft } from "./candidate-project";

const byText = new Map(replacements.map(({ before, after }) => [before, after]));
const rewrite = (text: string) => byText.get(text) ?? text;

function rewriteProject(project: ProjectDraft): ProjectDraft {
  return {
    ...project,
    name: rewrite(project.name),
    role: rewrite(project.role),
    problem: rewrite(project.problem),
    team: rewrite(project.team),
    own: rewrite(project.own),
    shared: rewrite(project.shared),
    others: rewrite(project.others),
    effect: rewrite(project.effect),
    before: rewrite(project.before),
    after: rewrite(project.after),
    change: rewrite(project.change),
    measurement: rewrite(project.measurement),
  };
}

/** Update only exact authored copy; never rewrite user-authored text or recruiting decisions. */
export function updateProductionCopy(state: State): State {
  return {
    ...state,
    companies: state.companies.map((company) => ({
      ...company,
      description: rewrite(company.description),
    })),
    jobs: state.jobs.map((job) => ({ ...job, description: rewrite(job.description) })),
    people: state.people.map((person) => ({ ...person, headline: rewrite(person.headline) })),
    drafts: state.drafts.map((draft) => ({
      ...draft,
      ...(draft.project ? { project: rewriteProject(draft.project) } : {}),
    })),
    applications: state.applications.map((application) => ({
      ...application,
      answer: rewrite(application.answer),
      ...(application.project ? { project: rewriteProject(application.project) } : {}),
      events: application.events.map((event) => ({
        ...event,
        note: event.note.startsWith("Ocena przygotowanego materiału symulacji")
          ? event.note.replace("Ocena przygotowanego materiału symulacji", "Ocena materiału")
          : event.note,
      })),
    })),
  };
}
