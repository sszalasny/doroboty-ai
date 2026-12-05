import type { Stage } from "./model";

export function currentRecruitmentHistory<T extends { stage: Stage }>(history: T[]): T[] {
  let start = 0;
  history.forEach((event, index) => {
    if (event.stage === "submitted") start = index;
  });
  return history.slice(start);
}
