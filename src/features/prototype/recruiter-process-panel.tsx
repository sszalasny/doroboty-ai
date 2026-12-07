import { useState } from "react";
import { ClipboardList, MessageSquare, Save, Check, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { nextStages, stageLabels, type Stage } from "./model";
import { CandidateFeedbackComposer } from "./candidate-feedback-composer";

export function RecruiterProcessPanel({
  stage,
  noteLabel,
  feedback,
  savedFeedback,
  onFeedback,
  onSaveFeedback,
  onDecision,
  revisionTargets,
  onRevise,
  candidateFeedback,
  onCandidateFeedback,
  onSendCandidateFeedback,
  saving,
}: {
  stage: Stage;
  noteLabel: "Notatka wewnętrzna" | "Feedback po rozmowie";
  feedback: string;
  savedFeedback: string;
  onFeedback: (value: string) => void;
  onSaveFeedback: () => void;
  onDecision: (stage: Stage) => void;
  revisionTargets: Stage[];
  onRevise: (stage: Stage, reason: string) => void;
  candidateFeedback: string;
  onCandidateFeedback: (value: string) => void;
  onSendCandidateFeedback: () => void;
  saving: boolean;
}) {
  const available = nextStages[stage];
  const following: Stage[] = available.filter((item) => item !== "hired" && item !== "rejected");
  const editable = available.length > 0;
  const beforeConversation = noteLabel === "Notatka wewnętrzna";
  const [action, setAction] = useState("advance");
  const closing = action === "close" || !following.length;
  const [outcome, setOutcome] = useState<Stage>("rejected");
  const [next, setNext] = useState<Stage>(following[0] ?? stage);
  const target = following.includes(next) ? next : following[0];
  const [revising, setRevising] = useState(false);
  const [revision, setRevision] = useState<Stage>("submitted");
  const [reason, setReason] = useState("");
  return (
    <section
      className="recruiter-decision-panel recruiter-process-panel"
      aria-labelledby="process-panel-title"
    >
      <h2 id="process-panel-title">
        <ClipboardList aria-hidden="true" />
        Proces rekrutacji
      </h2>
      <p className="recruiter-process-current">
        Aktualny etap: <strong>{stageLabels[stage]}</strong>
      </p>
      <label htmlFor="interview-feedback">
        <MessageSquare aria-hidden="true" />
        {noteLabel}
      </label>
      <Textarea
        id="interview-feedback"
        value={feedback}
        readOnly={!editable}
        maxLength={2500}
        rows={6}
        aria-describedby="feedback-privacy"
        placeholder={
          beforeConversation
            ? "Zapisz obserwacje dotyczące aplikacji, pytania i kwestie do sprawdzenia."
            : "Zapisz wnioski z rozmowy, mocne strony, wątpliwości i uzasadnienie dalszej decyzji."
        }
        onChange={(event) => onFeedback(event.target.value)}
      />
      <p id="feedback-privacy" className="record-caption">
        Notatka wewnętrzna. Kandydat jej nie widzi.
      </p>
      <CandidateFeedbackComposer
        saving={saving}
        value={candidateFeedback}
        onChange={onCandidateFeedback}
        onSend={onSendCandidateFeedback}
      />
      {editable ? (
        <>
          <Button
            variant="outline"
            disabled={saving || feedback === savedFeedback}
            onClick={onSaveFeedback}
          >
            <Save aria-hidden="true" />
            {beforeConversation ? "Zapisz notatkę" : "Zapisz feedback"}
          </Button>
          {feedback !== savedFeedback && (
            <p className="record-caption">
              {beforeConversation
                ? "Notatka ma niezapisane zmiany."
                : "Feedback ma niezapisane zmiany."}
            </p>
          )}
          <label htmlFor="process-action">
            Działanie
            <select
              id="process-action"
              value={closing ? "close" : "advance"}
              onChange={(event) => setAction(event.target.value)}
            >
              {!!following.length && <option value="advance">Zmień etap</option>}
              <option value="close">Zakończ rekrutację</option>
            </select>
          </label>
          {closing ? (
            <>
              <label htmlFor="process-outcome">
                Rodzaj zakończenia
                <select
                  id="process-outcome"
                  value={outcome}
                  onChange={(event) => setOutcome(event.target.value as Stage)}
                >
                  <option value="rejected">Odrzucenie</option>
                  <option value="hired" disabled={!available.includes("hired")}>
                    Przyjęcie do pracy
                  </option>
                </select>
              </label>
              {!available.includes("hired") && (
                <p className="record-caption">
                  Przyjęcie do pracy jest dostępne po pierwszej rozmowie.
                </p>
              )}
              <Button disabled={saving} onClick={() => onDecision(outcome)}>
                {outcome === "hired" ? <Check aria-hidden="true" /> : <X aria-hidden="true" />}
                Zapisz zakończenie
              </Button>
            </>
          ) : (
            <>
              <label htmlFor="process-next-stage">
                Kolejny etap
                <select
                  id="process-next-stage"
                  value={target}
                  onChange={(event) => setNext(event.target.value as Stage)}
                >
                  {following.map((item) => (
                    <option key={item} value={item}>
                      {stageLabels[item]}
                    </option>
                  ))}
                </select>
              </label>
              <Button disabled={saving} onClick={() => onDecision(target)}>
                Zapisz etap
              </Button>
            </>
          )}
          <p className="recruiter-panel-footnote">
            Zapis zachowa notatkę wewnętrzną. Wpisany feedback dla kandydata zostanie wysłany razem
            ze zmianą etapu.
          </p>
        </>
      ) : (
        <p className="recruiter-process-closed">
          {stage === "hired" ? <Check aria-hidden="true" /> : <X aria-hidden="true" />}
          {stage === "hired"
            ? "Zakończono: przyjęcie do pracy."
            : stage === "rejected"
              ? "Zakończono: odrzucenie."
              : "Kandydat wycofał aplikację."}{" "}
          {beforeConversation
            ? "Zapisana notatka pozostaje do odczytu."
            : "Zapisany feedback pozostaje do odczytu."}
        </p>
      )}
      {!!revisionTargets.length && (
        <>
          {!revising ? (
            <Button variant="outline" disabled={saving} onClick={() => setRevising(true)}>
              Zmień decyzję
            </Button>
          ) : (
            <>
              <label htmlFor="revised-decision">
                Nowa decyzja lub etap
                <select
                  id="revised-decision"
                  value={revision}
                  onChange={(event) => setRevision(event.target.value as Stage)}
                >
                  {revisionTargets.map((item) => (
                    <option key={item} value={item}>
                      {item === "submitted" ? "Wznów od pierwszego etapu" : stageLabels[item]}
                    </option>
                  ))}
                </select>
              </label>
              <label htmlFor="decision-reason">
                Powód zmiany
                <Textarea
                  id="decision-reason"
                  value={reason}
                  maxLength={1000}
                  rows={3}
                  onChange={(event) => setReason(event.target.value)}
                  placeholder="Wyjaśnij zmianę decyzji (minimum 3 znaki)."
                />
              </label>
              <p className="record-caption">Poprzednia decyzja i notatki pozostaną w historii.</p>
              <Button
                disabled={saving || reason.trim().length < 3}
                onClick={() => onRevise(revision, reason)}
              >
                Zapisz zmianę decyzji
              </Button>
              <Button variant="ghost" onClick={() => setRevising(false)}>
                Anuluj zmianę
              </Button>
            </>
          )}
        </>
      )}
    </section>
  );
}
