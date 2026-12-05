import type { Stage } from "./model";
import { currentRecruitmentHistory } from "./recruitment-history";
export const applicationSteps: { stage: Stage; label: string }[] = [
  { stage: "submitted", label: "Zgłoszenie" },
  { stage: "reviewed", label: "Przegląd" },
  { stage: "interview_invited", label: "Zaproszenie" },
  { stage: "first_conversation_held", label: "Rozmowa" },
  { stage: "continued", label: "Kolejny etap" },
  { stage: "hired", label: "Zatrudnienie" },
];
export function applicationStageIndex(stage: Stage, history: { stage: Stage }[]) {
  const last =
    stage === "rejected" || stage === "withdrawn"
      ? [...currentRecruitmentHistory(history)]
          .reverse()
          .find((event) => applicationSteps.some((step) => step.stage === event.stage))?.stage
      : stage;
  return applicationSteps.findIndex((step) => step.stage === last);
}
export function applicationStageLabel(stage: Stage, history: { stage: Stage }[]) {
  const index = applicationStageIndex(stage, history);
  return index < 0 ? "Etap nieustalony" : `Etap ${index + 1}/${applicationSteps.length}`;
}
