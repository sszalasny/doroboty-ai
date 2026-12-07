import type { Ref } from "react";
import { BadgeCheck, CircleX } from "lucide-react";
import { cn } from "@/lib/utils";
import { stageLabels, type Stage } from "./model";
import { applicationStageLabel } from "./application-stage";

export function applicationOutcome(stage: Stage) {
  return stage === "hired" || stage === "rejected" ? stage : undefined;
}

export function RecruiterStageBadge({
  stage,
  history,
  className,
  statusRef,
  tabIndex,
}: {
  stage: Stage;
  history: { stage: Stage }[];
  className?: string;
  statusRef?: Ref<HTMLSpanElement>;
  tabIndex?: number;
}) {
  const outcome = applicationOutcome(stage);
  const Icon = outcome === "hired" ? BadgeCheck : outcome === "rejected" ? CircleX : null;
  return (
    <span
      className={cn("recruiter-stage-badge", className)}
      data-outcome={outcome}
      ref={statusRef}
      tabIndex={tabIndex}
    >
      {Icon && <Icon aria-hidden="true" />}
      {applicationStageLabel(stage, history)} · {stageLabels[stage]}
    </span>
  );
}

export function ApplicationOutcome({ stage }: { stage: Stage }) {
  const outcome = applicationOutcome(stage);
  if (!outcome) return null;
  const Icon = outcome === "hired" ? BadgeCheck : CircleX;
  return (
    <div className="recruiter-outcome-banner" data-outcome={outcome}>
      <span className="recruiter-outcome-icon">
        <Icon aria-hidden="true" />
      </span>
      <div>
        <strong>{outcome === "hired" ? "Zatrudniono" : "Odrzucono"}</strong>
        <p>
          {outcome === "hired"
            ? "Rekrutacja zakończona zatrudnieniem."
            : "Rekrutacja zakończona odrzuceniem aplikacji."}
        </p>
      </div>
    </div>
  );
}
