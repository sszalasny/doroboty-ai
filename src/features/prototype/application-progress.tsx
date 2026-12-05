import { Check, Minus } from "lucide-react";
import type { Stage } from "./model";

import { applicationSteps as steps, applicationStageIndex } from "./application-stage";
import { currentRecruitmentHistory } from "./recruitment-history";

export function ApplicationProgress({
  stage,
  history,
}: {
  stage: Stage;
  history: { stage: Stage }[];
}) {
  const stopped = stage === "rejected" || stage === "withdrawn";
  const hired = stage === "hired";
  const current = applicationStageIndex(stage, history);
  const visited = new Set(currentRecruitmentHistory(history).map((event) => event.stage));
  return (
    <section className="application-progress" aria-label="Etapy aplikacji">
      <div className="application-progress-heading">
        <h2>Etapy aplikacji</h2>
        <p>
          {stopped
            ? stage === "rejected"
              ? "Aplikacja odrzucona"
              : "Aplikacja wycofana"
            : hired
              ? "Proces zakończony zatrudnieniem"
              : `Etap ${current + 1} z ${steps.length}: ${steps[current]?.label ?? "Brak informacji"}`}
        </p>
      </div>
      {stopped && (
        <p className="application-progress-stop">
          {current >= 0
            ? `Zakończono na etapie: ${steps[current].label}. Dalsze etapy nie zostały zrealizowane.`
            : "Brak informacji o ostatnim etapie."}
        </p>
      )}
      <ol>
        {steps.map((step, index) => {
          const state =
            hired || index < current
              ? visited.has(step.stage)
                ? "complete"
                : "skipped"
              : index === current
                ? stopped
                  ? "stopped"
                  : "current"
                : "upcoming";
          return (
            <li
              key={step.stage}
              data-state={state}
              aria-current={index === current ? "step" : undefined}
              aria-label={
                state === "current"
                  ? undefined
                  : `${step.label} — ${state === "complete" ? "zakończony" : state === "skipped" ? "pominięty" : state === "stopped" ? "koniec procesu" : stopped ? "niezrealizowany" : "kolejny etap"}`
              }
            >
              <span className="application-progress-mark" aria-hidden="true">
                {state === "complete" ? (
                  <Check />
                ) : state === "stopped" || state === "skipped" ? (
                  <Minus />
                ) : (
                  index + 1
                )}
              </span>
              <span className="application-progress-label">
                {step.label}
                {state === "current" && <small>Teraz</small>}
              </span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
