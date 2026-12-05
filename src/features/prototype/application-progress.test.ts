import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ApplicationProgress } from "./application-progress";
import { applicationStageLabel } from "./application-stage";
import type { Stage } from "./model";
function render(stage: Stage, stages: Stage[]) {
  return renderToStaticMarkup(
    createElement(ApplicationProgress, { stage, history: stages.map((stage) => ({ stage })) }),
  );
}
describe("employer application progress semantics", () => {
  it("identifies the current review stage without marking future stages complete", () => {
    const html = render("reviewed", ["submitted", "reviewed"]);
    expect(html).toContain("Etap 2 z 6: Przegląd");
    expect(html.match(/<small>Teraz<\/small>/g)).toHaveLength(1);
    expect(html).not.toContain("Przed Tobą");
    expect(applicationStageLabel("reviewed", [])).toBe("Etap 2/6");
    expect(html).toContain('data-state="current" aria-current="step"');
    expect(html.match(/data-state="complete"/g)).toHaveLength(1);
    expect(html.match(/data-state="upcoming"/g)).toHaveLength(4);
  });
  it("shows rejection and withdrawal at the last reached stage rather than full completion", () => {
    for (const stage of ["rejected", "withdrawn"] as const) {
      const html = render(stage, ["submitted", "reviewed", stage]);
      expect(html).toContain(stage === "rejected" ? "Aplikacja odrzucona" : "Aplikacja wycofana");
      expect(html).toContain("Zakończono na etapie: Przegląd");
      expect(html).toContain('data-state="stopped" aria-current="step"');
      expect(html.match(/data-state="complete"/g)).toHaveLength(1);
      expect(html.match(/data-state="upcoming"/g)).toHaveLength(4);
      expect(html).not.toContain("<small>");
      expect(
        applicationStageLabel(stage, [{ stage: "submitted" }, { stage: "reviewed" }, { stage }]),
      ).toBe("Etap 2/6");
    }
  });
  it("only marks the whole path complete after hiring", () => {
    const html = render("hired", [
      "submitted",
      "reviewed",
      "interview_invited",
      "first_conversation_held",
      "continued",
      "hired",
    ]);
    expect(html).toContain("Proces zakończony zatrudnieniem");
    expect(html.match(/data-state="complete"/g)).toHaveLength(6);
    expect(html).not.toContain('data-state="upcoming"');
  });
  it("marks an unneeded continuation as skipped when hiring after the first conversation", () => {
    const html = render("hired", [
      "submitted",
      "reviewed",
      "interview_invited",
      "first_conversation_held",
      "hired",
    ]);
    expect(html.match(/data-state="complete"/g)).toHaveLength(5);
    expect(html.match(/data-state="skipped"/g)).toHaveLength(1);
    expect(html).toContain("Kolejny etap — pominięty");
  });
  it("uses the restarted cycle instead of earlier completed stages", () => {
    const html = render("rejected", [
      "submitted",
      "reviewed",
      "interview_invited",
      "first_conversation_held",
      "hired",
      "submitted",
      "rejected",
    ]);
    expect(html).toContain("Zakończono na etapie: Zgłoszenie");
    expect(html).not.toContain('data-state="complete"');
  });
});
