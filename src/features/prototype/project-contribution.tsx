import {
  FolderOpen,
  UserRound,
  Target,
  Users,
  BarChart3,
  Plus,
  Info,
  CheckSquare,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import type { CandidateProject } from "./candidate-project";
import type { ContributionId } from "./contribution-map-data";
const groups: { id: string; title: string; references: ContributionId[] }[] = [
  { id: "own", title: "Co kandydat zrobił samodzielnie", references: ["research"] },
  {
    id: "team",
    title: "Praca zespołu i podział odpowiedzialności",
    references: ["process", "integration"],
  },
  { id: "effect", title: "Efekt i niewiadome", references: ["impact"] },
];
export function ProjectContribution({
  project,
  references,
  onToggle,
  onQuestion,
  readOnly,
}: {
  project: CandidateProject;
  references: ContributionId[];
  onToggle: (ids: ContributionId[]) => void;
  onQuestion: (id: ContributionId) => void;
  readOnly: boolean;
}) {
  return (
    <div className="recruiter-project-source">
      <header className="recruiter-source-context">
        <h3>
          <FolderOpen aria-hidden="true" />
          {project.name}
        </h3>
        <dl>
          <div>
            <dt>
              <UserRound aria-hidden="true" />
              Rola
            </dt>
            <dd>{project.role}</dd>
          </div>
          <div>
            <dt>
              <Target aria-hidden="true" />
              Problem
            </dt>
            <dd>{project.problem}</dd>
          </div>
          <div>
            <dt>
              <Users aria-hidden="true" />
              Zespół
            </dt>
            <dd>{project.team.trim() || "Nie podano"}</dd>
          </div>
        </dl>
      </header>
      <div className="project-contribution-sections">
        {groups.map((group, index) => {
          const checked = group.references.every((id) => references.includes(id));
          const partial = !checked && group.references.some((id) => references.includes(id));
          return (
            <section
              className="recruiter-source-section"
              key={group.id}
              aria-labelledby={"source-" + group.id}
            >
              <header>
                <span className="recruiter-source-number" aria-hidden="true">
                  {index + 1}
                </span>
                <h3 id={"source-" + group.id}>{group.title}</h3>
                <div className="recruiter-source-tools">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={readOnly}
                    aria-label={"Dodaj pytanie: " + group.title}
                    onClick={() => onQuestion(group.references[0])}
                  >
                    <Plus aria-hidden="true" />
                    Dodaj pytanie
                  </Button>
                  <label>
                    <input
                      type="checkbox"
                      checked={checked}
                      ref={(input) => {
                        if (input) input.indeterminate = partial;
                      }}
                      disabled={readOnly}
                      onChange={() => onToggle(group.references)}
                      aria-label={"Uwzględnij w ocenie: " + group.title}
                    />
                    Uwzględnij w ocenie
                  </label>
                </div>
              </header>
              {group.id === "own" && <p className="recruiter-source-copy">{project.own}</p>}
              {group.id === "team" && (
                <div className="recruiter-source-team">
                  <div>
                    <Users aria-hidden="true" />
                    <p>
                      <strong>Wspólnie</strong>
                      {project.shared.trim() || "Nie podano"}
                    </p>
                  </div>
                  <div>
                    <UserRound aria-hidden="true" />
                    <p>
                      <strong>Inne osoby</strong>
                      {project.others.trim() || "Nie podano"}
                    </p>
                  </div>
                </div>
              )}
              {group.id === "effect" && (
                <dl className="recruiter-source-effect">
                  <div>
                    <dt>
                      <BarChart3 aria-hidden="true" />
                      Efekt — deklaracja kandydata
                    </dt>
                    <dd>{project.effect}</dd>
                  </div>
                  <div>
                    <dt>Wartość przed zmianą</dt>
                    <dd>{project.before.trim() || "Nie podano"}</dd>
                  </div>
                  <div>
                    <dt>Wartość po zmianie</dt>
                    <dd>{project.after.trim() || "Nie podano"}</dd>
                  </div>
                  {project.change.trim() && (
                    <div>
                      <dt>Deklarowana zmiana</dt>
                      <dd>{project.change}</dd>
                    </div>
                  )}
                  <div>
                    <dt>Dane pomiarowe</dt>
                    <dd>
                      {project.measurementUnknown ? (
                        <span className="recruiter-source-gap">
                          <CheckSquare aria-hidden="true" />
                          Brak pełnych danych pomiarowych
                        </span>
                      ) : (
                        "Nie zaznaczono braku pełnych danych"
                      )}
                    </dd>
                  </div>
                  <div>
                    <dt>Podstawa pomiaru i brakujące informacje</dt>
                    <dd>{project.measurement.trim() || "Nie podano"}</dd>
                  </div>
                </dl>
              )}
            </section>
          );
        })}
      </div>
      <p className="recruiter-source-disclaimer">
        <Info aria-hidden="true" />
        Deklaracje kandydata — bez niezależnej weryfikacji.
      </p>
    </div>
  );
}
