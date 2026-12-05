import { simulationSteps, type EvidenceId } from "./decision-simulation";

export function SimulationEvidence({
  references,
  onToggle,
  readOnly,
}: {
  references: EvidenceId[];
  onToggle: (id: EvidenceId) => void;
  readOnly: boolean;
}) {
  return (
    <div className="cf-evidence">
      <div className="cf-notice">
        <strong>Przygotowana symulacja · fikcyjne zgłoszenie</strong>
        <p>
          To autorski przykład przebiegu zadania przypisany do Marka, a nie zapis pracy realnego
          kandydata. Nie korzysta z AI ani nie potwierdza kompetencji.
        </p>
      </div>
      <section className="cf-brief">
        <p className="cf-eyebrow">Zadanie dla kandydata</p>
        <h3>Dlaczego wyszukiwarka pokazuje nietrafne wyniki?</h3>
        <p>
          Zaproponuj sposób rozpoznania przyczyny. Wybierz informacje, uzasadnij hipotezę i zaplanuj
          test. Możesz zmienić zdanie po otrzymaniu nowych danych.
        </p>
        <dl>
          <div>
            <dt>Kryterium roli</dt>
            <dd>
              Diagnozowanie problemu produktu na podstawie danych oraz planowanie sprawdzenia
              hipotezy.
            </dd>
          </div>
          <div>
            <dt>Zasady scenariusza</dt>
            <dd>
              Źródła i odpowiedzi przygotowano wcześniej. Brak wyniku uruchomienia testu; brak
              danych o użyciu narzędzi przez kandydata.
            </dd>
          </div>
        </dl>
      </section>
      <h3>Przebieg decyzji</h3>
      <p className="record-caption">
        Zaznacz fragmenty, na których oprzesz obserwacje. Samo otwarcie lub zaznaczenie fragmentu
        nie jest oceną jego jakości.
      </p>
      <ol className="cf-trace">
        {simulationSteps.map((step, index) => (
          <li
            key={step.id}
            className={references.includes(step.id) ? "cf-step cf-step-selected" : "cf-step"}
          >
            <div className="cf-step-heading">
              <span className="cf-step-number" aria-hidden="true">
                {index + 1}
              </span>
              <div>
                <p className="cf-eyebrow">{step.kind}</p>
                <h4>{step.title}</h4>
              </div>
            </div>
            <p>{step.content}</p>
            <blockquote>
              <span>Uzasadnienie w przygotowanym przykładzie</span>
              {step.reasoning}
            </blockquote>
            <label className="cf-reference">
              <input
                type="checkbox"
                checked={references.includes(step.id)}
                disabled={readOnly}
                onChange={() => onToggle(step.id)}
              />
              Uwzględnij w ocenie: {step.title}
            </label>
          </li>
        ))}
      </ol>
      <p className="record-caption">
        Nie ma jednej wymaganej decyzji rekrutacyjnej. Materiał nie potwierdza autorstwa
        wcześniejszych projektów ani wyniku rekrutacji. Match Score pochodzi z osobnych danych
        przykładowego profilu.
      </p>
    </div>
  );
}
