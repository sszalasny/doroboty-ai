import { Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

export function CandidateFeedbackComposer({
  value,
  onChange,
  onSend,
  saving = false,
}: {
  value: string;
  onChange: (value: string) => void;
  onSend: () => void;
  saving?: boolean;
}) {
  return (
    <section className="candidate-feedback-composer" aria-label="Wiadomość do kandydata">
      <label htmlFor="candidate-feedback">Feedback dla kandydata</label>
      <Textarea
        id="candidate-feedback"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        maxLength={2500}
        rows={4}
        placeholder="Napisz informację, którą kandydat zobaczy w swojej aplikacji."
      />
      <p>
        Ta wiadomość jest widoczna dla kandydata. Możesz wysłać ją osobno lub razem ze zmianą etapu.
      </p>
      <Button variant="outline" disabled={saving || !value.trim()} onClick={onSend}>
        <Send aria-hidden="true" />
        Wyślij feedback
      </Button>
    </section>
  );
}
