import { Button } from "@/components/ui/button";
import type { CandidateProject } from "./candidate-project";
export function ProjectSummary({
  project,
  onEdit,
}: {
  project: CandidateProject;
  onEdit?: (step: number) => void;
}) {
  return (
    <div className="candidate-project-summary">
      <header>
        <h3>{project.name}</h3>
        <p>{project.problem}</p>
        <p className="record-caption">
          Rola: {project.role} · Zespół: {project.team.trim() || "Nie opisano"}
        </p>
        {onEdit && (
          <Button type="button" variant="ghost" size="sm" onClick={() => onEdit(0)}>
            Edytuj projekt
          </Button>
        )}
      </header>
      {[
        { title: "Co zrobiłem samodzielnie", text: project.own, step: 1 },
        {
          title: "Praca zespołu i podział odpowiedzialności",
          text:
            "Wspólnie: " +
            (project.shared.trim() || "Nie podano") +
            "\nInne osoby: " +
            (project.others.trim() || "Nie podano"),
          step: 1,
        },
        {
          title: "Efekt i niewiadome",
          text: [
            project.effect,
            project.before.trim() && "Przed: " + project.before,
            project.after.trim() && "Po: " + project.after,
            project.change.trim() && "Deklarowana zmiana: " + project.change,
            project.measurementUnknown && "Brak pełnych danych pomiarowych.",
            project.measurement.trim() || "Nie podano podstawy pomiaru.",
            "Wynik dotyczy całego projektu, nie wyłącznie jednej osoby.",
          ]
            .filter(Boolean)
            .join("\n"),
          step: 2,
        },
      ].map((section, index) => (
        <section key={section.title}>
          <div>
            <span className="candidate-section-number" aria-hidden="true">
              {index + 1}
            </span>
            <h4>{section.title}</h4>
            {onEdit && (
              <Button
                type="button"
                size="sm"
                variant="ghost"
                aria-label={"Edytuj: " + section.title}
                onClick={() => onEdit(section.step)}
              >
                Edytuj
              </Button>
            )}
          </div>
          <p>{section.text}</p>
        </section>
      ))}
    </div>
  );
}
