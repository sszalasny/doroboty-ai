import { useLayoutEffect, useRef, useState } from "react";
import { usePostHog } from "@posthog/react";
import { Link, useSearchParams } from "react-router";
import {
  ArrowLeft,
  ChevronRight,
  FolderOpen,
  UserRound,
  Users,
  BarChart3,
  Info,
  FileText,
  ClipboardList,
  Check,
  Circle,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { RecordSheet } from "@/components/record-sheet";
import { CvAttachment } from "./cv-attachment";
import { ApplicationProgress } from "./application-progress";
import { ApplicationOutcome, RecruiterStageBadge } from "./application-outcome";
import { recruiterNoteLabel } from "./recruitment-history";
import {
  nextStages,
  decisionRevisionTargets,
  stageLabels,
  contributionReviewSchema,
  type Application,
  type ContributionReview,
  type Stage,
} from "./model";
import { projectContributionPoints } from "./contribution-map-data";
import { ProjectContribution } from "./project-contribution";
import { usePrototype } from "./store";
import { RecruiterProcessPanel } from "./recruiter-process-panel";
import { CandidateFeedbackComposer } from "./candidate-feedback-composer";
const dateFormat = new Intl.DateTimeFormat("pl-PL", { dateStyle: "medium", timeStyle: "short" });
function DecisionNote({ text, noteLabel }: { text: string; noteLabel: string }) {
  const labels = {
    "Feedback po rozmowie: ": noteLabel,
    "Notatka wewnętrzna: ": "Notatka wewnętrzna",
    "Punkty: ": "Odwołania do aplikacji",
    "Wkład i podział odpowiedzialności: ": "Obserwacja rekrutera",
    "Pytania i niewiadome: ": "Pytania do doprecyzowania",
  };
  return (
    <div className="recruiter-history-note">
      {text.split("\n\n").map((block, index) => {
        const prefix = Object.keys(labels).find((key) => block.startsWith(key));
        return prefix ? (
          <div key={index}>
            <strong>{labels[prefix as keyof typeof labels]}</strong>
            <p>{block.slice(prefix.length)}</p>
          </div>
        ) : (
          <p key={index}>{block}</p>
        );
      })}
    </div>
  );
}
export function RecruitingApplication({ application }: { application: Application }) {
  const { state, run, saving } = usePrototype();
  const posthog = usePostHog();
  const [params, setParams] = useSearchParams();
  const mode =
    params.get("view") === "history"
      ? "history"
      : params.get("view") === "review"
        ? "review"
        : "project";
  const tab = params.get("tab") ?? (application.project ? "contribution" : "answer");
  const company = state.companies.find((item) => item.id === application.companyId);
  const project = application.project;
  const points = projectContributionPoints(project);
  const available = nextStages[application.stage];
  const [targetStage, setTargetStage] = useState<Stage>(available[0] ?? application.stage);
  const target = available.includes(targetStage) ? targetStage : available[0];
  const [review, setReview] = useState<ContributionReview>(
    application.contributionReview && project
      ? application.contributionReview
      : { references: [], observations: "", questions: "" },
  );
  const [note, setNote] = useState("");
  const [feedback, setFeedback] = useState(application.interviewFeedback ?? "");
  const noteLabel = recruiterNoteLabel(application.events);
  const [candidateFeedback, setCandidateFeedback] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [announcement, setAnnouncement] = useState("");
  const statusRef = useRef<HTMLSpanElement>(null);
  const questionsRef = useRef<HTMLTextAreaElement>(null);
  const observationsRef = useRef<HTMLTextAreaElement>(null);
  const pendingFocus = useRef<"status" | "questions" | null>(null);
  const editable = available.length > 0;
  const changed =
    project &&
    JSON.stringify(review) !==
      JSON.stringify(
        application.contributionReview ?? { references: [], observations: "", questions: "" },
      );
  function show(view: "project" | "review" | "history", sourceTab?: string) {
    if (view !== "history") setNotice("");
    setParams((previous) => {
      const next = new URLSearchParams(previous);
      next.set("view", view);
      if (sourceTab) next.set("tab", sourceTab);
      return next;
    });
  }
  useLayoutEffect(() => {
    if (pendingFocus.current === "status") {
      statusRef.current?.focus();
      pendingFocus.current = null;
    }
    if (pendingFocus.current === "questions" && mode === "review") {
      questionsRef.current?.focus();
      pendingFocus.current = null;
    }
  }, [application.stage, mode]);
  function validateReview() {
    const result = contributionReviewSchema.safeParse(review);
    if (!result.success) {
      setError(
        "Wskaż przynajmniej jeden punkt oraz zapisz obserwacje i pytania lub niewiadome (po 10–2500 znaków).",
      );
      if (!review.observations.trim()) observationsRef.current?.focus();
      else questionsRef.current?.focus();
      return null;
    }
    setError("");
    return result.data;
  }
  async function saveDecision() {
    if (!target) return;
    const started =
      project &&
      (review.references.length ||
        review.observations.trim() ||
        review.questions.trim() ||
        application.contributionReview);
    const parsed = started ? validateReview() : undefined;
    if (parsed === null) return;
    if (
      await run({
        type: "stage",
        applicationId: application.id,
        stage: target,
        note,
        feedback,
        candidateFeedback,
        contributionReview: parsed,
        context: "contribution",
      })
    ) {
      posthog?.capture("application_stage_changed", {
        from_stage: application.stage,
        to_stage: target,
      });
      posthog?.logger.info("application stage changed", {
        event: "application_stage_changed",
        from_stage: application.stage,
        to_stage: target,
      });
      if (candidateFeedback.trim()) posthog?.capture("candidate_feedback_sent");
      if (parsed) setReview(parsed);
      setNote("");
      setTargetStage(nextStages[target][0] ?? target);
      setNotice(
        candidateFeedback.trim()
          ? "Zapisano decyzję i wysłano feedback do kandydata."
          : "Zapisano decyzję.",
      );
      pendingFocus.current = "status";
      statusRef.current?.focus();
      setCandidateFeedback("");
    }
  }
  async function saveProcessDecision(stage: Stage) {
    if (
      await run({
        type: "stage",
        applicationId: application.id,
        stage,
        note: "",
        feedback,
        candidateFeedback,
        context: "contribution",
      })
    ) {
      posthog?.capture("application_stage_changed", {
        from_stage: application.stage,
        to_stage: stage,
      });
      posthog?.logger.info("application stage changed", {
        event: "application_stage_changed",
        from_stage: application.stage,
        to_stage: stage,
      });
      if (candidateFeedback.trim()) posthog?.capture("candidate_feedback_sent");
      setFeedback(feedback.trim());
      setNotice(
        candidateFeedback.trim()
          ? "Zapisano etap i wysłano feedback do kandydata."
          : "Zapisano etap i notatkę wewnętrzną w historii procesu.",
      );
      pendingFocus.current = "status";
      statusRef.current?.focus();
      setCandidateFeedback("");
    }
  }
  async function sendCandidateFeedback() {
    if (
      await run({
        type: "candidate_feedback",
        applicationId: application.id,
        feedback: candidateFeedback,
      })
    ) {
      posthog?.capture("candidate_feedback_sent");
      setCandidateFeedback("");
      setNotice("Wysłano feedback do aplikacji kandydata.");
    }
  }
  const processPanel = (
    <RecruiterProcessPanel
      saving={saving}
      stage={application.stage}
      noteLabel={noteLabel}
      feedback={feedback}
      savedFeedback={application.interviewFeedback ?? ""}
      onFeedback={setFeedback}
      onSaveFeedback={async () => {
        if (await run({ type: "interview_feedback", applicationId: application.id, feedback })) {
          setFeedback(feedback.trim());
          setNotice(
            noteLabel === "Notatka wewnętrzna"
              ? "Zapisano notatkę bez zmiany etapu."
              : "Zapisano feedback bez zmiany etapu.",
          );
        }
      }}
      onDecision={saveProcessDecision}
      candidateFeedback={candidateFeedback}
      onCandidateFeedback={setCandidateFeedback}
      onSendCandidateFeedback={sendCandidateFeedback}
      revisionTargets={decisionRevisionTargets(application)}
      onRevise={async (stage, reason) => {
        if (
          await run({
            type: "revise_decision",
            applicationId: application.id,
            stage,
            reason,
            candidateFeedback,
          })
        ) {
          posthog?.capture("application_stage_changed", {
            from_stage: application.stage,
            to_stage: stage,
            change_type: "revision",
          });
          posthog?.logger.info("application stage changed", {
            event: "application_stage_changed",
            from_stage: application.stage,
            to_stage: stage,
            change_type: "revision",
          });
          if (candidateFeedback.trim()) posthog?.capture("candidate_feedback_sent");
          setNotice("Zmieniono decyzję. Poprzedni zapis pozostaje w historii.");
          pendingFocus.current = "status";
          statusRef.current?.focus();
          setCandidateFeedback("");
        }
      }}
    />
  );
  const materials = [
    ...(project
      ? [
          {
            value: "contribution",
            label: "Wkład w projekt",
            content: (
              <ProjectContribution
                project={project}
                references={review.references}
                readOnly={!editable}
                onToggle={(ids) => {
                  setReview((previous) => ({
                    ...previous,
                    references: ids.every((id) => previous.references.includes(id))
                      ? previous.references.filter((id) => !ids.includes(id))
                      : [...new Set([...previous.references, ...ids])],
                  }));
                  setError("");
                }}
                onQuestion={(id) => {
                  const point = points.find((item) => item.id === id)!;
                  const addition = `${point.title}: ${point.question}`;
                  const questions = review.questions.includes(addition)
                    ? review.questions
                    : [review.questions, addition].filter(Boolean).join("\n\n");
                  if (questions.length > 2500) {
                    setError("Skróć notatkę, zanim dodasz kolejne pytanie.");
                    show("review");
                    return;
                  }
                  setReview((previous) => ({
                    ...previous,
                    references: [...new Set([...previous.references, id])],
                    questions,
                  }));
                  setError("");
                  if (mode === "review") questionsRef.current?.focus();
                  else pendingFocus.current = "questions";
                  show("review");
                }}
              />
            ),
          },
        ]
      : []),
    {
      value: "answer",
      label: "Odpowiedź",
      content: (
        <section>
          <h3>Przesłana aplikacja</h3>
          <p className="recruiter-answer-copy">{application.answer}</p>
        </section>
      ),
    },
    {
      value: "cv",
      label: "CV",
      content: (
        <section>
          <h3>CV z momentu aplikowania</h3>
          <CvAttachment
            candidateId={application.candidateId}
            fallbackText={application.cv}
            layout="row"
            preview
          />
        </section>
      ),
    },
  ];
  return (
    <article className={"recruiter-detail recruiter-detail-" + mode}>
      {notice && (
        <p className="recruiter-saved-notice" role="status">
          <Info aria-hidden="true" />
          {notice}
        </p>
      )}
      <header className="recruiter-detail-heading">
        <Link className="recruiter-back-link" to="/app/kandydaci">
          <ArrowLeft aria-hidden="true" />
          Wróć do listy kandydatów
        </Link>
        <div>
          <h1>{application.candidateName}</h1>
          <p>
            {application.jobTitle} · {company?.name}
          </p>
          <div className="recruiter-detail-meta">
            <RecruiterStageBadge
              stage={application.stage}
              history={application.events}
              className="record-stage"
              statusRef={statusRef}
              tabIndex={-1}
            />
            <span className={project ? "recruiter-project-badge" : "recruiter-no-project"}>
              <FileText aria-hidden="true" />
              {project ? "Wkład w projekt dołączony" : "Bez opisu wkładu"}
            </span>
          </div>
        </div>
        <div className="recruiter-header-actions">
          {mode !== "history" && (
            <Button
              variant={mode === "review" ? "outline" : "default"}
              onClick={() => show(mode === "review" ? "project" : "review")}
            >
              <ClipboardList aria-hidden="true" />
              {mode === "review" ? "Wróć do opisu" : "Przejdź do oceny"}
            </Button>
          )}
          <Button variant="outline" onClick={() => show("project", "cv")}>
            <FileText aria-hidden="true" />
            Zobacz CV
          </Button>
          {mode !== "history" && (
            <Button variant="ghost" onClick={() => show("history")}>
              Historia procesu
            </Button>
          )}
        </div>
        <ApplicationOutcome stage={application.stage} />
      </header>
      <ApplicationProgress stage={application.stage} history={application.events} />
      {mode === "history" ? (
        <>
          <div className="recruiter-history-layout">
            <section className="recruiter-history" aria-labelledby="recruiter-history-title">
              <h2 id="recruiter-history-title">Historia procesu</h2>
              <ol className="process-timeline recruiter-history-list">
                {[...application.events].reverse().map((event, index) => (
                  <li key={event.at + index} aria-current={index === 0 ? "step" : undefined}>
                    <span className="recruiter-history-marker" aria-hidden="true">
                      {index === 0 ? <Circle /> : <Check />}
                    </span>
                    <strong>
                      {event.kind === "restart"
                        ? "Wznowiono rekrutację — "
                        : event.kind === "revision"
                          ? "Zmieniono decyzję — "
                          : ""}
                      {stageLabels[event.stage]}
                    </strong>
                    <time dateTime={event.at}>{dateFormat.format(new Date(event.at))}</time>
                    {event.note && (
                      <DecisionNote
                        text={event.note}
                        noteLabel={recruiterNoteLabel(
                          application.events.slice(
                            0,
                            application.events.length - index - (event.kind === "restart" ? 1 : 0),
                          ),
                        )}
                      />
                    )}
                  </li>
                ))}
              </ol>
            </section>
            <div className="recruiter-history-side">
              {processPanel}
              <aside
                className="recruiter-history-project"
                aria-label="Wkład w projekt — podsumowanie"
              >
                <h2>
                  <FolderOpen aria-hidden="true" />
                  Wkład w projekt
                </h2>
                {project ? (
                  <>
                    <h3>{project.name}</h3>
                    <p>
                      <UserRound aria-hidden="true" />
                      <strong>Rola w projekcie</strong>
                      {project.role}
                    </p>
                    <p>
                      <UserRound aria-hidden="true" />
                      <strong>Mój wkład</strong>
                      {project.own}
                    </p>
                    <p>
                      <Users aria-hidden="true" />
                      <strong>Praca zespołu</strong>
                      {[project.shared, project.others].filter(Boolean).join("\n") || "Nie podano"}
                    </p>
                    <p>
                      <BarChart3 aria-hidden="true" />
                      <strong>Efekt — deklarowany</strong>
                      {project.effect}
                    </p>
                    <p>
                      <Info aria-hidden="true" />
                      <strong>Podstawa pomiaru</strong>
                      {project.measurement || "Nie podano"}
                    </p>
                  </>
                ) : (
                  <p>Nie dołączono opisu wkładu. Odpowiedź i CV są dostępne w aplikacji.</p>
                )}
              </aside>
            </div>
          </div>
          <footer className="recruiter-history-footer">
            <p>
              <Info aria-hidden="true" />
              Etap i uzasadnienie są zapisane. Wysłany feedback jest dostępny w aplikacji kandydata.
            </p>
            <Button variant="outline" onClick={() => show("project")}>
              Wróć do aplikacji
            </Button>
            {project && (
              <Button onClick={() => show("project", "contribution")}>
                Zobacz opis projektu
                <ChevronRight aria-hidden="true" />
              </Button>
            )}
          </footer>
        </>
      ) : (
        <div
          className={
            mode === "review"
              ? "recruiter-review-layout"
              : "recruiter-source-layout recruiter-process-layout"
          }
        >
          <div className="recruiter-materials">
            <RecordSheet
              label="Materiały kandydata"
              sections={materials}
              section={materials.some((item) => item.value === tab) ? tab : materials[0].value}
              onSectionChange={(value) => show(mode, value)}
            />
            {(application.recruiterReview || (!project && application.contributionReview)) && (
              <details className="cf-archive">
                <summary>Archiwum wcześniejszych notatek</summary>
                <p>
                  To wcześniejsze notatki rekrutera. Nie oznaczają dołączenia projektu przez
                  kandydata.
                </p>
                {application.recruiterReview && (
                  <>
                    <p>{application.recruiterReview.observations}</p>
                    <p>{application.recruiterReview.questions}</p>
                  </>
                )}
                {!project && application.contributionReview && (
                  <>
                    <p>{application.contributionReview.observations}</p>
                    <p>{application.contributionReview.questions}</p>
                  </>
                )}
              </details>
            )}
          </div>
          {mode === "project" && (
            <aside className="recruiter-process-rail" aria-label="Zarządzanie rekrutacją">
              {processPanel}
              <div className="recruiter-context-rail">
                <h2>{application.jobTitle}</h2>
                <p>{company?.name}</p>
                <RecruiterStageBadge stage={application.stage} history={application.events} />
                <h3>Kandydaci na to stanowisko</h3>
                {state.applications
                  .filter(
                    (item) =>
                      item.companyId === application.companyId && item.jobId === application.jobId,
                  )
                  .map((item) => (
                    <Link
                      key={item.id}
                      to={"/app/kandydaci/" + item.id}
                      aria-current={item.id === application.id ? "page" : undefined}
                    >
                      <strong>{item.candidateName}</strong>
                      <small>{item.project ? "Aplikacja z opisem wkładu" : "CV i odpowiedź"}</small>
                      <ChevronRight aria-hidden="true" />
                    </Link>
                  ))}
              </div>
            </aside>
          )}
          {mode === "review" && (
            <aside className="recruiter-decision-panel" aria-labelledby="recruiter-decision-title">
              <h2 id="recruiter-decision-title">
                <ClipboardList aria-hidden="true" />
                Decyzja rekrutera
              </h2>
              <RecruiterStageBadge stage={application.stage} history={application.events} />
              <CandidateFeedbackComposer
                saving={saving}
                value={candidateFeedback}
                onChange={setCandidateFeedback}
                onSend={sendCandidateFeedback}
              />
              {project && (
                <>
                  <h3>Na podstawie</h3>
                  <div className="recruiter-reference-chips">
                    {review.references.map((id) => (
                      <span key={id}>
                        {points.find((point) => point.id === id)?.title}
                        <Button
                          variant="ghost"
                          size="icon-xs"
                          disabled={!editable}
                          aria-label={
                            "Usuń punkt: " + points.find((point) => point.id === id)?.title
                          }
                          onClick={() =>
                            setReview({
                              ...review,
                              references: review.references.filter((key) => key !== id),
                            })
                          }
                        >
                          <X aria-hidden="true" />
                        </Button>
                      </span>
                    ))}
                    {!review.references.length && <p>Zaznacz punkty w opisie projektu.</p>}
                  </div>
                  <label htmlFor="cf-observations">
                    Obserwacje
                    <Textarea
                      id="cf-observations"
                      ref={observationsRef}
                      value={review.observations}
                      readOnly={!editable}
                      maxLength={2500}
                      rows={5}
                      onChange={(event) => {
                        setReview({ ...review, observations: event.target.value });
                        setError("");
                      }}
                    />
                  </label>
                  <label htmlFor="cf-questions">
                    Pytania do doprecyzowania
                    <Textarea
                      id="cf-questions"
                      ref={questionsRef}
                      value={review.questions}
                      readOnly={!editable}
                      maxLength={2500}
                      rows={4}
                      onChange={(event) => {
                        setReview({ ...review, questions: event.target.value });
                        setError("");
                      }}
                    />
                  </label>
                </>
              )}
              {!project && (
                <>
                  <label htmlFor="recruiting-note">
                    Notatka rekrutacyjna
                    <Textarea
                      id="recruiting-note"
                      aria-label="Notatka rekrutacyjna (widoczna pracodawcy)"
                      value={note}
                      readOnly={!editable}
                      maxLength={project ? 3000 : 12000}
                      rows={3}
                      onChange={(event) => setNote(event.target.value)}
                    />
                  </label>
                </>
              )}
              {error && (
                <p role="alert" className="error-message">
                  {error}
                </p>
              )}
              {editable ? (
                <>
                  <label htmlFor="recruiter-next-stage">
                    Kolejny etap
                    <select
                      id="recruiter-next-stage"
                      aria-label="Kolejny etap"
                      value={target}
                      onChange={(event) => setTargetStage(event.target.value as Stage)}
                    >
                      {available.map((stage) => (
                        <option key={stage} value={stage}>
                          {stageLabels[stage]}
                        </option>
                      ))}
                    </select>
                  </label>
                  <Button disabled={saving} onClick={saveDecision}>
                    Zapisz decyzję
                    <ChevronRight aria-hidden="true" />
                  </Button>
                  {project && (
                    <Button
                      variant="outline"
                      disabled={saving}
                      onClick={async () => {
                        const parsed = validateReview();
                        if (
                          parsed &&
                          (await run({
                            type: "contribution_review",
                            applicationId: application.id,
                            review: parsed,
                          }))
                        ) {
                          setReview(parsed);
                          setAnnouncement("Zapisano notatkę bez zmiany etapu.");
                        }
                      }}
                    >
                      Zapisz samą notatkę
                    </Button>
                  )}
                </>
              ) : (
                <p>Proces zakończony. Brak kolejnych działań.</p>
              )}
              {changed && <p className="record-caption">Masz niezapisane zmiany.</p>}
              <p className="recruiter-panel-footnote">
                <FileText aria-hidden="true" />
                Notatka wewnętrzna · zapis lokalny. Nie wysyła wiadomości do kandydata.
              </p>
            </aside>
          )}
        </div>
      )}
      <p role="status" className="sr-only">
        {announcement}
      </p>
    </article>
  );
}
