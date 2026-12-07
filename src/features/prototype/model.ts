import { z } from "zod";
import {
  candidateProjectSchema,
  projectDraftSchema,
  type ProjectDraft,
  type CandidateProject,
} from "./candidate-project";
import { contributionIds, projectContributionPoints } from "./contribution-map-data";
import { evidenceIds, hasDecisionSimulation, simulationSteps } from "./decision-simulation";
import { currentRecruitmentHistory, recruiterNoteLabel } from "./recruitment-history";
import marketplace from "./data/marketplace.json" with { type: "json" };
import people from "./data/people.json" with { type: "json" };
import {
  ANNA_APPLICATION_ID,
  ANNA_APPLICATION_AT,
  annaDemoAnswer,
  annaDemoProject,
} from "./anna-demo";
import type { JobWithCompany } from "@/features/jobs/types";

const id = z
  .string()
  .min(1)
  .max(100)
  .regex(/^[a-zA-Z0-9][a-zA-Z0-9_-]*$/);
const shortText = z.string().trim().min(1).max(200);
const text = z.string().trim().max(12000);
export const MIN_APPLICATION_ANSWER_LENGTH = 20;
const companySchema = z.object({
  id,
  slug: id,
  name: shortText,
  summary: text,
  description: text,
  websiteUrl: z.string().max(500),
  location: shortText,
  sizeLabel: shortText,
  logoUrl: z
    .string()
    .regex(/^\/(?!\/)/)
    .optional(),
});
export const jobSchema = z
  .object({
    id,
    slug: id,
    companyId: id,
    title: shortText,
    summary: text.min(10),
    description: text.min(30),
    category: z.enum(["build", "apply", "lead"]),
    function: z.enum(["product", "engineering", "data", "design", "marketing", "operations"]),
    remoteStatus: z.enum(["onsite", "hybrid", "remote"]),
    locations: z.array(shortText).min(1).max(10),
    coordinates: z
      .object({ latitude: z.number().min(-90).max(90), longitude: z.number().min(-180).max(180) })
      .optional(),
    seniority: z.enum(["junior", "mid", "senior", "lead"]),
    contract: z.enum(["employment", "b2b", "mandate"]),
    salaryMin: z.number().nonnegative().optional(),
    salaryMax: z.number().nonnegative().optional(),
    salaryCurrency: z.enum(["PLN", "EUR"]).optional(),
    salaryPeriod: z.enum(["month", "year"]).optional(),
    salaryKind: z.enum(["gross", "net"]).optional(),
    publicationStatus: z.enum(["draft", "review", "published", "hidden", "expired", "archived"]),
    publishedAt: z.iso.datetime(),
    expiryAt: z.iso.datetime(),
    verificationStatus: z.enum(["unverified", "editorial", "employer_verified"]),
    sourceBrief: text.optional(),
    generatedDescription: text.optional(),
  })
  .refine(
    (job) =>
      job.salaryMin === undefined || job.salaryMax === undefined || job.salaryMin <= job.salaryMax,
    { path: ["salaryMax"], message: "Salary maximum must not be below minimum" },
  );
export const profileSchema = z.object({
  name: shortText,
  headline: shortText,
  bio: text,
  location: shortText,
});
const personSchema = profileSchema.extend({
  id,
  role: z.enum(["candidate", "employer", "operator"]),
  companyId: id.optional(),
  cv: text,
  exampleScore: z.number().int().min(0).max(100),
  exampleSummary: text,
});
export const stages = [
  "submitted",
  "reviewed",
  "interview_invited",
  "first_conversation_held",
  "continued",
  "rejected",
  "withdrawn",
  "hired",
] as const;
export type Stage = (typeof stages)[number];
export const stageLabels: Record<Stage, string> = {
  submitted: "Aplikacja wysłana",
  reviewed: "W przeglądzie",
  interview_invited: "Zaproszenie na rozmowę",
  first_conversation_held: "Pierwsza rozmowa odbyta",
  continued: "Kolejny etap",
  rejected: "Odrzucenie",
  withdrawn: "Wycofana",
  hired: "Przyjęcie do pracy",
};
export const nextStages: Record<Stage, Stage[]> = {
  submitted: ["reviewed", "rejected"],
  reviewed: ["interview_invited", "rejected"],
  interview_invited: ["first_conversation_held", "rejected"],
  first_conversation_held: ["continued", "hired", "rejected"],
  continued: ["hired", "rejected"],
  rejected: [],
  withdrawn: [],
  hired: [],
};
export function decisionRevisionTargets(application: {
  stage: Stage;
  events: { stage: Stage }[];
}): Stage[] {
  if (application.stage !== "hired" && application.stage !== "rejected") return [];
  const history = currentRecruitmentHistory(application.events);
  const interviewed = history.some((event) => event.stage === "first_conversation_held");
  return [
    "submitted",
    "reviewed",
    "interview_invited",
    ...(interviewed
      ? ["first_conversation_held" as const, "continued" as const, "hired" as const]
      : []),
    "rejected",
  ].filter((stage) => stage !== application.stage) as Stage[];
}
export const recruiterReviewSchema = z.object({
  references: z
    .array(z.enum(evidenceIds))
    .min(1)
    .max(5)
    .refine((items) => new Set(items).size === items.length),
  observations: z.string().trim().min(10).max(2500),
  questions: z.string().trim().min(10).max(2500),
});
export type RecruiterReview = z.infer<typeof recruiterReviewSchema>;
export const contributionReviewSchema = z.object({
  references: z
    .array(z.enum(contributionIds))
    .min(1)
    .max(5)
    .refine((items) => new Set(items).size === items.length),
  observations: z.string().trim().min(10).max(2500),
  questions: z.string().trim().min(10).max(2500),
});
export type ContributionReview = z.infer<typeof contributionReviewSchema>;
export const interviewFeedbackSchema = z.string().trim().max(2500);
export const candidateFeedbackSchema = z.string().trim().min(1).max(2500);
const candidateUpdateSchema = z.object({
  id,
  stage: z.enum(stages),
  at: z.iso.datetime(),
  kind: z.enum(["stage", "feedback"]),
  feedback: candidateFeedbackSchema.optional(),
  readAt: z.iso.datetime().optional(),
});
const applicationSchema = z.object({
  candidateUpdates: z
    .array(candidateUpdateSchema)
    .max(500)
    .refine((items) => new Set(items.map((item) => item.id)).size === items.length)
    .optional(),
  interviewFeedback: interviewFeedbackSchema.optional(),
  project: candidateProjectSchema.optional(),
  contributionReview: contributionReviewSchema.optional(),
  recruiterReview: recruiterReviewSchema.optional(),
  id,
  candidateId: id,
  jobId: id,
  companyId: id,
  jobTitle: shortText,
  candidateName: shortText,
  cv: text.min(20),
  answer: text.min(MIN_APPLICATION_ANSWER_LENGTH),
  sourceNotes: text,
  generatedAnswer: text,
  score: z.number().int().min(0).max(100),
  summary: text,
  stage: z.enum(stages),
  events: z
    .array(
      z.object({
        stage: z.enum(stages),
        at: z.iso.datetime(),
        note: text,
        kind: z.enum(["restart", "revision"]).optional(),
      }),
    )
    .min(1)
    .max(200),
});
const draftSchema = z.object({
  project: projectDraftSchema.optional(),
  projectStep: z.number().int().min(0).max(3).optional(),
  candidateId: id,
  jobId: id,
  notes: text,
  generated: text,
  answer: text,
});
export const stateSchema = z
  .object({
    version: z.literal(1),
    annaExampleVersion: z.literal(1).optional(),
    activePersonId: id.nullable(),
    companies: z.array(companySchema).min(1).max(200),
    jobs: z.array(jobSchema).min(1).max(1000),
    people: z.array(personSchema).min(1).max(100),
    applications: z.array(applicationSchema).max(2000),
    saved: z.array(z.object({ candidateId: id, jobId: id })).max(5000),
    drafts: z.array(draftSchema).max(1000),
  })
  .superRefine((s, ctx) => {
    const problem = (message: string) => ctx.addIssue({ code: "custom", message });
    for (const list of [s.companies, s.jobs, s.people, s.applications]) {
      if (new Set(list.map((x) => x.id)).size !== list.length) problem("Duplicate identifiers");
    }
    if (
      new Set(s.jobs.map((x) => x.slug)).size !== s.jobs.length ||
      new Set(s.companies.map((x) => x.slug)).size !== s.companies.length
    )
      problem("Duplicate slugs");
    const companyIds = new Set(s.companies.map((x) => x.id));
    const jobs = new Map(s.jobs.map((x) => [x.id, x]));
    const candidates = new Set(s.people.filter((x) => x.role === "candidate").map((x) => x.id));
    if (s.activePersonId !== null && !s.people.some((x) => x.id === s.activePersonId))
      problem("Unknown active person");
    for (const p of s.people)
      if (p.role === "employer" && (!p.companyId || !companyIds.has(p.companyId)))
        problem("Unknown employer company");
    for (const j of s.jobs) if (!companyIds.has(j.companyId)) problem("Unknown job company");
    const keys = new Set<string>();
    for (const a of s.applications) {
      if (
        (a.recruiterReview && !hasDecisionSimulation(a)) ||
        (a.contributionReview && !a.project && !hasDecisionSimulation(a))
      )
        problem("Review requires the example simulation record");
      const key = `${a.candidateId}:${a.jobId}`;
      if (
        !candidates.has(a.candidateId) ||
        jobs.get(a.jobId)?.companyId !== a.companyId ||
        keys.has(key)
      )
        problem("Invalid application reference");
      keys.add(key);
      if (a.events[0]?.stage !== "submitted" || a.events.at(-1)?.stage !== a.stage)
        problem("Invalid application history");
      for (let i = 1; i < a.events.length; i++) {
        const before = a.events[i - 1];
        const after = a.events[i];
        const correction =
          after.kind === "restart"
            ? after.stage === "submitted" &&
              before.stage !== "withdrawn" &&
              after.note.trim().length > 0
            : after.kind === "revision"
              ? decisionRevisionTargets({
                  stage: before.stage,
                  events: a.events.slice(0, i),
                }).includes(after.stage) &&
                after.stage !== "submitted" &&
                after.note.trim().length > 0
              : false;
        if (!(
          correction ||
          (!after.kind &&
            (nextStages[before.stage].includes(after.stage) ||
              (after.stage === "withdrawn" &&
                !["hired", "rejected", "withdrawn"].includes(before.stage))))
        ))
          problem("Invalid stage transition");
        if (after.at < before.at) problem("Invalid event order");
      }
    }
    for (const list of [s.saved, s.drafts]) {
      const pairs = new Set<string>();
      for (const item of list) {
        const key = `${item.candidateId}:${item.jobId}`;
        if (!candidates.has(item.candidateId) || !jobs.has(item.jobId) || pairs.has(key))
          problem("Invalid candidate/job reference");
        pairs.add(key);
      }
    }
  });
export type State = z.infer<typeof stateSchema>;
export type Person = State["people"][number];
export type Application = State["applications"][number];
export type CandidateUpdate = z.infer<typeof candidateUpdateSchema>;
export function candidateUpdatesFor(application: Application): CandidateUpdate[] {
  return (
    application.candidateUpdates ??
    application.events.flatMap((event, index) =>
      index > 0 && event.stage !== "withdrawn"
        ? [
            {
              id: `legacy-stage-${index}`,
              stage: event.stage,
              at: event.at,
              kind: "stage" as const,
            },
          ]
        : [],
    )
  );
}
export type Action =
  | { type: "select_person"; id: string | null }
  | { type: "profile"; value: z.infer<typeof profileSchema> }
  | { type: "toggle_saved"; jobId: string }
  | {
      type: "draft";
      jobId: string;
      notes: string;
      generated: string;
      answer: string;
      project?: ProjectDraft;
      projectStep?: number;
    }
  | {
      type: "submit";
      project?: CandidateProject;
      jobId: string;
      notes: string;
      generated: string;
      answer: string;
      consent: boolean;
    }
  | { type: "review"; applicationId: string; review: RecruiterReview }
  | { type: "contribution_review"; applicationId: string; review: ContributionReview }
  | { type: "interview_feedback"; applicationId: string; feedback: string }
  | { type: "candidate_feedback"; applicationId: string; feedback: string }
  | { type: "read_candidate_updates"; applicationId: string }
  | { type: "restart_application"; applicationId: string; reason: string }
  | {
      type: "revise_decision";
      applicationId: string;
      stage: Stage;
      reason: string;
      candidateFeedback?: string;
    }
  | {
      type: "stage";
      applicationId: string;
      stage: Stage;
      note: string;
      feedback?: string;
      candidateFeedback?: string;
      review?: RecruiterReview;
      contributionReview?: ContributionReview;
      context?: "contribution";
    }
  | { type: "withdraw"; applicationId: string }
  | { type: "publish"; job: z.infer<typeof jobSchema> }
  | { type: "company"; name: string; description: string };

export function initialState(): State {
  const state = stateSchema.parse({
    version: 1,
    activePersonId: null,
    ...marketplace,
    people,
    applications: [],
    saved: [],
    drafts: [],
  });
  const bob = state.people.find((x) => x.id === "candidate-marek")!;
  const job = state.jobs[0];
  state.applications.push({
    id: "application-example",
    candidateId: bob.id,
    jobId: job.id,
    companyId: job.companyId,
    jobTitle: job.title,
    candidateName: bob.name,
    cv: bob.cv,
    answer:
      "Pracowałem nad automatyzacją obsługi zgłoszeń. Poprowadziłem badania z użytkownikami i wdrożenie, które skróciło czas odpowiedzi o 25%. Chętnie opowiem o decyzjach i ograniczeniach tego projektu.",
    sourceNotes: "",
    generatedAnswer: "",
    score: bob.exampleScore,
    summary: bob.exampleSummary,
    stage: "submitted",
    events: [{ stage: "submitted", at: "2026-11-02T09:00:00.000Z", note: "" }],
  });
  return includeAnnaExample(stateSchema.parse(state));
}
/** Ship the requested synthetic example once, preserving existing applications and drafts. */
export function includeAnnaExample(state: State): State {
  if (state.annaExampleVersion === 1) return state;
  const marked: State = { ...state, annaExampleVersion: 1 };
  const company = state.companies.find(
    (item) => item.slug === "brightlabs" && item.id === "10000000-0000-4000-8000-000000000001",
  );
  const job = state.jobs.find(
    (item) =>
      item.slug === "ai-product-manager" &&
      item.id === "20000000-0000-4000-8000-000000000001" &&
      item.companyId === company?.id &&
      item.publicationStatus === "published",
  );
  const anna = state.people.find(
    (item) => item.id === "candidate-anna" && item.role === "candidate",
  );
  if (
    !company ||
    !job ||
    !anna ||
    state.applications.length >= 2000 ||
    state.applications.some(
      (item) =>
        item.id === ANNA_APPLICATION_ID || (item.candidateId === anna.id && item.jobId === job.id),
    ) ||
    state.drafts.some((item) => item.candidateId === anna.id && item.jobId === job.id)
  )
    return marked;
  const seeded = transition(
    { ...marked, activePersonId: anna.id },
    {
      type: "submit",
      jobId: job.id,
      notes: "",
      generated: "",
      answer: annaDemoAnswer,
      project: annaDemoProject,
      consent: true,
    },
    ANNA_APPLICATION_AT,
    ANNA_APPLICATION_ID,
  );
  return { ...seeded, activePersonId: state.activePersonId };
}

/** Add the requested demo employer to older scenarios without replacing existing records. */
export function includePixelForge(state: State): State {
  const company = marketplace.companies.find((item) => item.slug === "pixel-forge")!;
  const jobs = marketplace.jobs.filter((item) => item.companyId === company.id);
  if (
    state.companies.some((item) => item.id === company.id || item.slug === company.slug) ||
    state.jobs.some((item) => jobs.some((job) => item.id === job.id || item.slug === job.slug)) ||
    state.companies.length >= 200 ||
    state.jobs.length + jobs.length > 1000
  )
    return state;
  return stateSchema.parse({
    ...state,
    companies: [...state.companies, company],
    jobs: [...state.jobs, ...jobs],
  });
}

export function publishedJobs(state: State): JobWithCompany[] {
  return state.jobs
    .filter((x) => x.publicationStatus === "published")
    .map((job) => ({ ...job, company: state.companies.find((x) => x.id === job.companyId)! }))
    .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
}
export function currentPerson(state: State) {
  return state.people.find((x) => x.id === state.activePersonId);
}
export function transition(
  state: State,
  action: Action,
  now = new Date().toISOString(),
  newId: string = crypto.randomUUID(),
): State {
  const s = structuredClone(state);
  const person = currentPerson(s);
  const fail = (message: string): never => {
    throw new Error(message);
  };
  const candidate = () => {
    if (person?.role !== "candidate") return fail("Wybierz profil kandydata.");
    return person;
  };
  const employer = () => {
    if (person?.role !== "employer") return fail("Wybierz profil pracodawcy.");
    return person;
  };
  function notifyCandidate(
    application: Application,
    kind: "stage" | "feedback",
    feedback?: string,
  ) {
    const message = feedback?.trim() ? candidateFeedbackSchema.parse(feedback) : undefined;
    application.candidateUpdates = [
      ...candidateUpdatesFor(application),
      {
        id: newId,
        stage: application.stage,
        at: now,
        kind,
        ...(message ? { feedback: message } : {}),
      },
    ];
  }
  if (action.type === "select_person") {
    if (action.id !== null && !s.people.some((x) => x.id === action.id))
      fail("Nie znaleziono osoby.");
    s.activePersonId = action.id;
  } else if (action.type === "profile")
    Object.assign(candidate(), profileSchema.parse(action.value));
  else if (action.type === "toggle_saved") {
    const p = candidate();
    if (!s.jobs.some((x) => x.id === action.jobId)) fail("Nie znaleziono oferty.");
    const index = s.saved.findIndex((x) => x.candidateId === p.id && x.jobId === action.jobId);
    if (index >= 0) s.saved.splice(index, 1);
    else s.saved.push({ candidateId: p.id, jobId: action.jobId });
  } else if (action.type === "draft") {
    const p = candidate();
    const draft = draftSchema.parse({ candidateId: p.id, ...action });
    s.drafts = s.drafts.filter((x) => !(x.candidateId === p.id && x.jobId === action.jobId));
    s.drafts.push(draft);
  } else if (action.type === "submit") {
    const p = candidate();
    const job = s.jobs.find((x) => x.id === action.jobId && x.publicationStatus === "published");
    if (!job) return fail("Oferta nie jest dostępna.");
    if (!action.consent) fail("Zatwierdź treść i zgodę na przesłanie aplikacji.");
    if (s.applications.some((x) => x.candidateId === p.id && x.jobId === job.id))
      fail("Aplikacja na tę ofertę została już wysłana.");
    s.applications.push(
      applicationSchema.parse({
        id: newId,
        candidateId: p.id,
        jobId: job.id,
        companyId: job.companyId,
        jobTitle: job.title,
        candidateName: p.name,
        cv: p.cv,
        answer: action.answer,
        project: action.project,
        sourceNotes: action.notes,
        generatedAnswer: action.generated,
        score: p.exampleScore,
        summary: p.exampleSummary,
        stage: "submitted",
        events: [{ stage: "submitted", at: now, note: "" }],
      }),
    );
    s.drafts = s.drafts.filter((x) => !(x.candidateId === p.id && x.jobId === job.id));
  } else if (action.type === "review" || action.type === "contribution_review") {
    const p = employer();
    const application = s.applications.find((x) => x.id === action.applicationId);
    if (
      !application ||
      application.companyId !== p.companyId ||
      !(
        hasDecisionSimulation(application) ||
        (action.type === "contribution_review" && application.project)
      ) ||
      !nextStages[application.stage].length
    )
      fail("Nie można zapisać oceny tego zgłoszenia.");
    if (action.type === "contribution_review")
      application!.contributionReview = contributionReviewSchema.parse(action.review);
    else application!.recruiterReview = recruiterReviewSchema.parse(action.review);
  } else if (action.type === "candidate_feedback") {
    const p = employer();
    const application = s.applications.find((item) => item.id === action.applicationId);
    if (!application || application.companyId !== p.companyId)
      return fail("Wybierz aplikację własnej firmy.");
    notifyCandidate(application, "feedback", candidateFeedbackSchema.parse(action.feedback));
  } else if (action.type === "read_candidate_updates") {
    const p = candidate();
    const application = s.applications.find((item) => item.id === action.applicationId);
    if (!application || application.candidateId !== p.id) return fail("Wybierz własną aplikację.");
    application.candidateUpdates = candidateUpdatesFor(application).map((update) =>
      update.readAt ? update : { ...update, readAt: now },
    );
  } else if (action.type === "restart_application" || action.type === "revise_decision") {
    const p = employer();
    const application = s.applications.find((x) => x.id === action.applicationId);
    if (!application || application.companyId !== p.companyId)
      return fail("Wybierz aplikację własnej firmy.");
    const reason = z.string().trim().min(3).max(1000).parse(action.reason);
    const stage = action.type === "restart_application" ? "submitted" : action.stage;
    if (action.type === "restart_application") {
      if (application.stage === "withdrawn")
        fail("Nie można wznowić aplikacji wycofanej przez kandydata.");
      if (application.stage === "submitted") return stateSchema.parse(s);
    } else if (!decisionRevisionTargets(application).includes(stage))
      fail("Ta zmiana zakończonej decyzji nie jest dostępna.");
    const kind = stage === "submitted" ? "restart" : "revision";
    const note = [
      (kind === "restart" ? "Wznowienie rekrutacji: " : "Zmiana decyzji: ") + reason,
      application.interviewFeedback
        ? recruiterNoteLabel(application.events) + ": " + application.interviewFeedback
        : "",
    ]
      .filter(Boolean)
      .join("\n\n");
    // Materialize legacy public status events before appending the new private history event.
    application.candidateUpdates = candidateUpdatesFor(application);
    application.stage = stage;
    application.events.push({ stage, at: now, note, kind });
    notifyCandidate(
      application,
      "stage",
      action.type === "revise_decision" ? action.candidateFeedback : undefined,
    );
  } else if (action.type === "interview_feedback") {
    const p = employer();
    const application = s.applications.find((x) => x.id === action.applicationId);
    if (!application || application.companyId !== p.companyId)
      fail("Wybierz aplikację własnej firmy.");
    if (!nextStages[application!.stage].length) fail("Proces rekrutacyjny jest zakończony.");
    application!.interviewFeedback = interviewFeedbackSchema.parse(action.feedback);
  } else if (action.type === "stage" || action.type === "withdraw") {
    const application = s.applications.find((x) => x.id === action.applicationId);
    if (!application) return fail("Nie znaleziono aplikacji.");
    const stage = action.type === "withdraw" ? "withdrawn" : action.stage;
    if (action.type === "withdraw") {
      const p = candidate();
      if (
        application.candidateId !== p.id ||
        ["hired", "rejected", "withdrawn"].includes(application.stage)
      )
        fail("Nie można wycofać tej aplikacji.");
    } else {
      const p = employer();
      if (application.companyId !== p.companyId || !nextStages[application.stage].includes(stage))
        fail("Ta zmiana etapu nie jest dostępna.");
    }
    let eventNote = action.type === "stage" ? action.note : "";
    if (action.type === "stage") {
      if (action.feedback !== undefined)
        application.interviewFeedback = interviewFeedbackSchema.parse(action.feedback);
      if (application.interviewFeedback)
        eventNote = [
          recruiterNoteLabel([...application.events, { stage }]) +
            ": " +
            application.interviewFeedback,
          eventNote,
        ]
          .filter(Boolean)
          .join("\n\n");
    }
    if (action.type === "stage" && action.review) {
      if (!hasDecisionSimulation(application)) fail("Brak materiału dla tego zgłoszenia.");
      application.recruiterReview = recruiterReviewSchema.parse(action.review);
    }
    if (action.type === "stage" && action.contributionReview) {
      if (!application.project && !hasDecisionSimulation(application))
        fail("Brak opisu wkładu dla tego zgłoszenia.");
      application.contributionReview = contributionReviewSchema.parse(action.contributionReview);
    }
    if (
      action.type === "stage" &&
      application.contributionReview &&
      (action.context === "contribution" || action.contributionReview)
    ) {
      const review = application.contributionReview;
      const references = review.references
        .map(
          (key) =>
            projectContributionPoints(application.project).find((item) => item.id === key)!.title,
        )
        .join("; ");
      eventNote = [
        "Wkład w projekt — deklaracje, nie weryfikacja autorstwa",
        "Punkty: " + references,
        "Wkład i podział odpowiedzialności: " + review.observations,
        "Pytania i niewiadome: " + review.questions,
        eventNote,
      ]
        .filter(Boolean)
        .join("\n\n");
    }
    if (
      action.type === "stage" &&
      application.recruiterReview &&
      action.context !== "contribution" &&
      !action.contributionReview
    ) {
      const review = application.recruiterReview;
      const references = review.references
        .map((key) => simulationSteps.find((item) => item.id === key)!.title)
        .join("; ");
      eventNote = [
        "Ocena materiału",
        "Fragmenty: " + references,
        "Obserwacje: " + review.observations,
        "Pytania i niewiadome: " + review.questions,
        eventNote,
      ]
        .filter(Boolean)
        .join("\n\n");
    }
    if (action.type === "stage") application.candidateUpdates = candidateUpdatesFor(application);
    application.stage = stage;
    application.events.push({ stage, at: now, note: eventNote });
    if (action.type === "stage") notifyCandidate(application, "stage", action.candidateFeedback);
  } else if (action.type === "publish") {
    const p = employer();
    const job = jobSchema.parse(action.job);
    if (job.companyId !== p.companyId) fail("Wybierz ofertę własnej firmy.");
    const index = s.jobs.findIndex((x) => x.id === job.id);
    if (index >= 0) {
      if (s.jobs[index].companyId !== p.companyId) fail("Nie można zmienić tej oferty.");
      s.jobs[index] = job;
    } else s.jobs.unshift(job);
  } else if (action.type === "company") {
    const p = employer();
    Object.assign(
      s.companies.find((x) => x.id === p.companyId)!,
      { name: shortText.parse(action.name), description: text.parse(action.description) },
    );
  }
  return stateSchema.parse(s);
}
