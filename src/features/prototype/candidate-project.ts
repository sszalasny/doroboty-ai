import { z } from "zod";
const field = (max = 2500) => z.string().max(max);
export const projectDraftSchema = z.object({
  name: field(120),
  role: field(100),
  problem: field(),
  team: field(),
  own: field(),
  shared: field(),
  others: field(),
  effect: field(),
  before: field(120),
  after: field(120),
  change: field(120),
  measurementUnknown: z.boolean(),
  measurement: field(),
});
export type ProjectDraft = z.infer<typeof projectDraftSchema>;
const required = (max = 2500) => z.string().trim().min(10, "Wpisz co najmniej 10 znaków.").max(max);
export const projectStepSchemas = [
  projectDraftSchema.pick({ name: true, role: true, problem: true, team: true }).extend({
    name: z.string().trim().min(3, "Wpisz nazwę projektu (minimum 3 znaki).").max(120),
    role: z.string().trim().min(2, "Wpisz swoją rolę.").max(100),
    problem: required(),
  }),
  projectDraftSchema.pick({ own: true, shared: true, others: true }).extend({ own: required() }),
  projectDraftSchema
    .pick({
      effect: true,
      before: true,
      after: true,
      change: true,
      measurementUnknown: true,
      measurement: true,
    })
    .extend({ effect: required() })
    .refine(
      (p) =>
        p.measurementUnknown ||
        !(p.before.trim() || p.after.trim() || p.change.trim()) ||
        p.measurement.trim().length >= 10,
      { path: ["measurement"], message: "Opisz podstawę pomiaru lub zaznacz brak pełnych danych." },
    ),
];
export const candidateProjectSchema = projectDraftSchema.superRefine((project, ctx) => {
  for (const schema of projectStepSchemas) {
    const result = schema.safeParse(project);
    if (!result.success)
      for (const issue of result.error.issues)
        ctx.addIssue({ code: "custom", path: issue.path, message: issue.message });
  }
});
export type CandidateProject = z.infer<typeof candidateProjectSchema>;
export const emptyProject = (): ProjectDraft => ({
  name: "",
  role: "",
  problem: "",
  team: "",
  own: "",
  shared: "",
  others: "",
  effect: "",
  before: "",
  after: "",
  change: "",
  measurementUnknown: false,
  measurement: "",
});
