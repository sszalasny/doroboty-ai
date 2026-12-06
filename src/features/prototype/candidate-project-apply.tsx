import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { Check, ArrowRight, ArrowLeft } from "lucide-react";
import { usePostHog } from "@posthog/react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { BackLink } from "@/components/back-link";
import type { JobWithCompany } from "@/features/jobs/types";
import { usePrototype } from "./store";
import { currentPerson, publishedJobs, type Person } from "./model";
import { NotFound } from "./shell";
import {
  emptyProject,
  projectStepSchemas,
  candidateProjectSchema,
  type ProjectDraft,
} from "./candidate-project";
import { ProjectSummary } from "./project-summary";
import { CvAttachment } from "./cv-attachment";
const steps = ["Projekt", "Wkład", "Efekt", "Podgląd"];

export function ContributionApplyPage() {
  const { slug } = useParams();
  const { state } = usePrototype();
  const person = currentPerson(state);
  const job = publishedJobs(state).find((item) => item.slug === slug);
  if (!job || person?.role !== "candidate") return <NotFound />;
  const application = state.applications.find(
    (item) => item.candidateId === person.id && item.jobId === job.id,
  );
  if (application)
    return (
      <section className="prototype-section">
        <h1>Aplikacja została już zapisana</h1>
        <p className="my-5">Zatwierdzony opis znajdziesz w swojej aplikacji.</p>
        <Link className={buttonVariants()} to={`/app/aplikacje/${application.id}`}>
          Zobacz swoją aplikację
        </Link>
      </section>
    );
  return <CandidateProjectForm key={`${person.id}:${job.id}`} job={job} person={person} />;
}
function CandidateProjectForm({ job, person }: { job: JobWithCompany; person: Person }) {
  const { state, run, saving } = usePrototype();
  const posthog = usePostHog();
  const draft = state.drafts.find(
    (item) => item.candidateId === person.id && item.jobId === job.id,
  );
  const [project, setProject] = useState<ProjectDraft>(draft?.project ?? emptyProject());
  const [step, setStep] = useState(draft?.projectStep ?? 0);
  const [answer, setAnswer] = useState(draft?.answer ?? "");
  const [consent, setConsent] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState("");
  const formRef = useRef<HTMLFormElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const sent = useRef(false);
  const navigate = useNavigate();
  useEffect(() => {
    titleRef.current?.focus();
  }, [step]);
  useEffect(() => {
    if (Object.keys(errors).length)
      formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [errors]);
  function update<K extends keyof ProjectDraft>(key: K, value: ProjectDraft[K]) {
    setProject({ ...project, [key]: value });
    setConsent(false);
    setMessage("");
    setErrors({});
  }
  function go(index: number) {
    setStep(index);
    setConsent(false);
    setErrors({});
    setMessage("");
  }
  async function save(nextStep = step) {
    const saved = await run({
      type: "draft",
      jobId: job.id,
      notes: draft?.notes ?? "",
      generated: draft?.generated ?? "",
      answer,
      project,
      projectStep: nextStep,
    });
    if (saved) {
      posthog?.capture("application_draft_saved", { project_step: nextStep + 1 });
      setMessage("Szkic zapisany w bieżącym scenariuszu.");
    }
    return saved;
  }
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (sent.current) return;
    if (step < 3) {
      const result = projectStepSchemas[step].safeParse(project);
      if (!result.success) {
        setErrors(
          Object.fromEntries(
            result.error.issues.map((issue) => [String(issue.path[0]), issue.message]),
          ),
        );
        return;
      }
      if (await save(step + 1)) go(step + 1);
      return;
    }
    const result = candidateProjectSchema.safeParse(project);
    if (!result.success) {
      const field = String(result.error.issues[0].path[0]);
      const index =
        [0, 1, 2].find((index) => !projectStepSchemas[index].safeParse(project).success) ?? 0;
      setStep(index);
      setErrors({ [field]: result.error.issues[0].message });
      return;
    }
    const nextErrors: Record<string, string> = {};
    if (answer.trim().length < 20) nextErrors.answer = "Wpisz co najmniej 20 znaków odpowiedzi.";
    if (!consent) nextErrors.consent = "Sprawdź i zatwierdź treść zgłoszenia.";
    if (Object.keys(nextErrors).length) {
      setErrors(nextErrors);
      return;
    }
    if (
      await run({
        type: "submit",
        jobId: job.id,
        notes: draft?.notes ?? "",
        generated: draft?.generated ?? "",
        answer,
        consent,
        project: result.data,
      })
    ) {
      const hasMeasurement = !result.data.measurementUnknown;
      posthog?.capture("application_submitted", { has_measurement: hasMeasurement });
      posthog?.logger.info("application submitted", {
        event: "application_submitted",
        has_measurement: hasMeasurement,
      });
      sent.current = true;
      navigate("/app/aplikacje?wyslano=1");
    }
  }
  function field(
    key: Exclude<keyof ProjectDraft, "measurementUnknown">,
    label: string,
    hint = "",
    short = false,
  ) {
    const props = {
      id: `project-${key}`,
      value: project[key],
      maxLength:
        key === "name"
          ? 120
          : key === "role"
            ? 100
            : ["before", "after", "change"].includes(key)
              ? 120
              : 2500,
      "aria-invalid": !!errors[key],
      "aria-describedby": `project-${key}-help`,
      onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
        update(key, event.target.value),
    };
    return (
      <div className="candidate-project-field">
        <label htmlFor={props.id}>{label}</label>
        {short ? <Input {...props} /> : <Textarea {...props} rows={key === "effect" ? 4 : 3} />}
        <p
          id={`project-${key}-help`}
          className={errors[key] ? "error-message" : "candidate-project-help"}
          role={errors[key] ? "alert" : undefined}
        >
          {errors[key] ?? hint}
        </p>
      </div>
    );
  }
  const titles = [
    "Wybierz projekt, o którym chcesz opowiedzieć",
    "Co zrobiłeś Ty, a co zespół?",
    "Co zmieniło się dzięki projektowi?",
    "Sprawdź swój wkład przed wysłaniem",
  ];
  return (
    <section className="candidate-project-page pp-container">
      <BackLink to={`/oferty/${job.slug}`}>Wróć do oferty</BackLink>
      <header className="candidate-project-context">
        <p>Aplikacja na ofertę</p>
        <h1>
          {job.title} · {job.company.name}
        </h1>
        <p>Aplikujesz jako {person.name}. Opowiedz o jednym projekcie ze swojego doświadczenia.</p>
      </header>
      <ol className="candidate-project-steps" aria-label="Uzupełnianie aplikacji">
        {steps.map((label, index) => (
          <li
            key={label}
            data-state={index === step ? "current" : index < step ? "done" : "next"}
            aria-current={index === step ? "step" : undefined}
          >
            <Button
              type="button"
              variant="ghost"
              disabled={saving || index > step}
              onClick={() => go(index)}
            >
              <span aria-hidden="true">{index < step ? <Check /> : index + 1}</span>
              {label}
            </Button>
          </li>
        ))}
      </ol>
      <form
        className="candidate-project-form"
        onSubmit={submit}
        noValidate
        ref={formRef}
        aria-labelledby="candidate-project-form-title"
      >
        <h2 id="candidate-project-form-title" tabIndex={-1} ref={titleRef}>
          {titles[step]}
        </h2>
        {step === 0 && (
          <>
            <p className="candidate-project-lead">
              Wybierz jeden konkretny projekt. Podaj tylko informacje, którymi możesz się podzielić.
            </p>
            {field("name", "Nazwa projektu", "Minimum 3 znaki.", true)}
            {field(
              "role",
              "Twoja rola",
              "Rola w tym projekcie, nie tylko obecne stanowisko.",
              true,
            )}
            {field(
              "problem",
              "Jaki problem rozwiązywaliście?",
              "Opisz kontekst i cel projektu (minimum 10 znaków).",
            )}
            {field(
              "team",
              "Kontekst zespołu (opcjonalnie)",
              "Z kim pracowałeś? Nie podawaj poufnych danych ani nazwisk.",
            )}
          </>
        )}
        {step === 1 && (
          <>
            <p className="candidate-project-lead">
              Projekt: <strong>{project.name}</strong>. Opisz działania, nie tylko nazwę stanowiska.
            </p>
            {field("own", "Samodzielnie", "Za co odpowiadałeś osobiście? Minimum 10 znaków.")}
            {field(
              "shared",
              "Wspólnie z zespołem (opcjonalnie)",
              "Co robiliście wspólnie? Puste pole pozostanie oznaczone jako brak informacji.",
            )}
            {field(
              "others",
              "Inne osoby (opcjonalnie)",
              "Co należało do pozostałych osób? Nie przypisuj sobie ich pracy.",
            )}
          </>
        )}
        {step === 2 && (
          <>
            {field("effect", "Efekt projektu", "Rezultat może być jakościowy. Minimum 10 znaków.")}
            <section className="candidate-project-metrics">
              <h3>Jeśli masz dane, dodaj pomiar</h3>
              <p className="candidate-project-help">
                Te pola są opcjonalne. Wynik dotyczy całego projektu — nie przypisuj go wyłącznie
                sobie.
              </p>
              <div>
                {field("before", "Wartość przed projektem", "", true)}
                {field("after", "Wartość po projekcie", "", true)}
                {field(
                  "change",
                  "Deklarowana zmiana",
                  "Np. 25% — tylko jeśli masz taką informację.",
                  true,
                )}
              </div>
            </section>
            <label className="candidate-project-checkbox">
              <input
                type="checkbox"
                checked={project.measurementUnknown}
                onChange={(event) => update("measurementUnknown", event.target.checked)}
              />
              Nie mam pełnych danych pomiarowych
            </label>
            {field(
              "measurement",
              "Co wiadomo o pomiarze, a czego brakuje?",
              "Jeśli podajesz liczby, opisz ich podstawę albo zaznacz brak pełnych danych.",
            )}
          </>
        )}
        {step === 3 && (
          <>
            <ProjectSummary project={project} onEdit={go} />
            <details className="candidate-project-cv">
              <summary>CV — {person.name}</summary>
              <CvAttachment candidateId={person.id} fallbackText={person.cv} layout="row" />
            </details>
            <div className="candidate-project-field">
              <label htmlFor="project-answer">Dlaczego pasujesz do tej roli?</label>
              <Textarea
                id="project-answer"
                value={answer}
                maxLength={12000}
                rows={3}
                onChange={(event) => {
                  setAnswer(event.target.value);
                  setConsent(false);
                  setErrors({});
                }}
                aria-invalid={!!errors.answer}
                aria-describedby="project-answer-help"
              />
              <p
                id="project-answer-help"
                className={errors.answer ? "error-message" : "candidate-project-help"}
              >
                {errors.answer ??
                  "Minimum 20 znaków. Ta odpowiedź i opis projektu trafią do zgłoszenia."}
              </p>
            </div>
            <label className="candidate-project-checkbox">
              <input
                type="checkbox"
                checked={consent}
                aria-label="Zatwierdzam treść i przesłanie aplikacji"
                aria-invalid={!!errors.consent}
                aria-describedby={errors.consent ? "project-consent-help" : undefined}
                onChange={(event) => setConsent(event.target.checked)}
              />
              Sprawdziłem opis i zatwierdzam treść zgłoszenia.
            </label>
            {errors.consent && (
              <p id="project-consent-help" className="error-message" role="alert">
                {errors.consent}
              </p>
            )}
          </>
        )}
        <footer className="candidate-project-footer">
          <div>
            {step > 0 && (
              <Button
                type="button"
                variant="outline"
                disabled={saving}
                onClick={() => go(step - 1)}
              >
                <ArrowLeft />
                Wstecz
              </Button>
            )}
            <Button type="button" variant="ghost" disabled={saving} onClick={() => save()}>
              Zapisz szkic
            </Button>
          </div>
          <Button type="submit" disabled={saving}>
            {step === 3
              ? "Wyślij aplikację"
              : ["Dalej: mój wkład", "Dalej: efekt", "Dalej: sprawdź aplikację"][step]}
            <ArrowRight />
          </Button>
        </footer>
        <p role="status" className="candidate-project-help">
          {message}
        </p>
        <p className="candidate-project-help">
          Przejście dalej zapisuje szkic. Prototyp — zapis lokalny, bez wysyłki do firmy. Problemy z
          zapisem pojawią się w komunikacie aplikacji.
        </p>
      </form>
    </section>
  );
}
