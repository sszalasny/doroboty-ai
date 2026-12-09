import { Link } from "react-router";
import { usePostHog } from "@posthog/react";
import { Bell, MessageSquare } from "lucide-react";
import { Button } from "@/components/ui/button";
import { candidateUpdatesFor, currentPerson, stageLabels, type Application } from "./model";
import { usePrototype } from "./store";

const date = new Intl.DateTimeFormat("pl-PL", { dateStyle: "medium", timeStyle: "short" });
export function CandidateNotifications() {
  const { state } = usePrototype();
  const person = currentPerson(state);
  if (person?.role !== "candidate") return null;
  const records = state.applications.filter(
    (application) =>
      application.candidateId === person.id &&
      candidateUpdatesFor(application).some((update) => !update.readAt),
  );
  if (!records.length) return null;
  return (
    <section className="candidate-notifications" aria-labelledby="candidate-notifications-title">
      <h2 id="candidate-notifications-title">
        <Bell aria-hidden="true" />
        Aktualizacje Twoich aplikacji
      </h2>
      <p role="status">Liczba aplikacji z nowymi informacjami: {records.length}.</p>
      <ul>
        {records.map((application) => {
          const unread = candidateUpdatesFor(application).filter((update) => !update.readAt);
          return (
            <li key={application.id}>
              <div>
                <h3>
                  {application.jobTitle} ·{" "}
                  {state.companies.find((company) => company.id === application.companyId)?.name}
                </h3>
                <strong>{stageLabels[application.stage]}</strong>
                <p>
                  {unread.some((update) => update.feedback)
                    ? "Nowy feedback od pracodawcy"
                    : "Zmiana etapu rekrutacji"}{" "}
                  · Nowe aktualizacje: {unread.length}
                </p>
              </div>
              <Link to={"/app/aplikacje/" + application.id}>Zobacz aktualizacje</Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export function CandidateApplicationUpdates({ application }: { application: Application }) {
  const { run } = usePrototype();
  const posthog = usePostHog();
  const updates = candidateUpdatesFor(application);
  if (!updates.length) return null;
  return (
    <section className="candidate-application-updates" aria-labelledby="application-updates-title">
      <h2 id="application-updates-title">
        <MessageSquare aria-hidden="true" />
        Wiadomości i etapy rekrutacji
      </h2>
      <p>
        Aktualny status: <strong>{stageLabels[application.stage]}</strong>
      </p>
      {updates.some((update) => !update.readAt) && (
        <Button
          variant="outline"
          onClick={async () => {
            if (await run({ type: "read_candidate_updates", applicationId: application.id })) {
              posthog?.capture("candidate_updates_marked_read");
            }
          }}
        >
          Oznacz aktualizacje jako przeczytane
        </Button>
      )}
      <ol>
        {[...updates].reverse().map((update) => (
          <li key={update.id}>
            <header>
              <strong>
                {update.kind === "feedback" ? "Feedback od pracodawcy" : stageLabels[update.stage]}
              </strong>
              <time dateTime={update.at}>{date.format(new Date(update.at))}</time>
              {!update.readAt && <span>Nowe</span>}
            </header>
            {update.feedback && <p className="candidate-feedback-message">{update.feedback}</p>}
          </li>
        ))}
      </ol>
    </section>
  );
}
