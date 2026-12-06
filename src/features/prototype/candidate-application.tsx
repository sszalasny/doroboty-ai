import { useLayoutEffect, useRef, useState } from "react";
import { usePostHog } from "@posthog/react";
import { Button } from "@/components/ui/button";
import { ProjectSummary } from "./project-summary";
import { ApplicationRecord } from "./application-record";
import type { Application } from "./model";
import { usePrototype } from "./store";
import { CandidateApplicationUpdates } from "./candidate-updates";

export function CandidateApplication({ application }: { application: Application }) {
  const { state, run, saving } = usePrototype();
  const posthog = usePostHog();
  const [confirming, setConfirming] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  const statusRef = useRef<HTMLSpanElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const confirmRef = useRef<HTMLButtonElement>(null);
  const focusAfter = useRef<"status" | "trigger" | "confirm" | null>(null);
  const company = state.companies.find((item) => item.id === application.companyId);
  const terminal = ["withdrawn", "rejected", "hired"].includes(application.stage);

  useLayoutEffect(() => {
    const targets = { status: statusRef, trigger: triggerRef, confirm: confirmRef };
    if (focusAfter.current) targets[focusAfter.current].current?.focus();
    focusAfter.current = null;
  }, [confirming, application.stage]);

  return (
    <>
      <CandidateApplicationUpdates application={application} />
      <ApplicationRecord
        application={application}
        companyName={company?.name ?? ""}
        audience="candidate"
        history={application.events.map(({ stage, at }) => ({ stage, at }))}
        extraSections={
          application.project
            ? [
                {
                  value: "project",
                  label: "Wkład w projekt",
                  content: <ProjectSummary project={application.project} />,
                },
              ]
            : []
        }
        statusRef={statusRef}
        footer={
          terminal ? (
            <p className="record-caption">
              {application.stage === "withdrawn"
                ? "Aplikacja została wycofana."
                : "Proces rekrutacyjny został zakończony."}
            </p>
          ) : confirming ? (
            <div className="record-withdrawal">
              <p>Czy na pewno chcesz wycofać aplikację?</p>
              <div className="record-actions">
                <Button
                  ref={confirmRef}
                  variant="destructive"
                  disabled={saving}
                  onClick={async () => {
                    if (await run({ type: "withdraw", applicationId: application.id })) {
                      posthog?.capture("application_withdrawn");
                      focusAfter.current = "status";
                      statusRef.current?.focus();
                      setConfirming(false);
                      setAnnouncement("Aplikacja została wycofana.");
                    }
                  }}
                >
                  Potwierdź wycofanie
                </Button>
                <Button
                  variant="outline"
                  onClick={() => {
                    focusAfter.current = "trigger";
                    setConfirming(false);
                  }}
                >
                  Anuluj
                </Button>
              </div>
            </div>
          ) : (
            <div className="record-withdrawal">
              <p className="record-caption">
                To kopia aplikacji z momentu wysłania. Późniejsze zmiany profilu jej nie zmieniają.
              </p>
              <div className="record-actions">
                <Button
                  ref={triggerRef}
                  variant="outline"
                  onClick={() => {
                    focusAfter.current = "confirm";
                    setConfirming(true);
                  }}
                >
                  Wycofaj aplikację
                </Button>
              </div>
            </div>
          )
        }
      />
      <p role="status" className="sr-only">
        {announcement}
      </p>
    </>
  );
}
