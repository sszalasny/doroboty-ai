export function hasExampleApplication(application: {
  id: string;
  candidateId: string;
  jobId: string;
  companyId: string;
}) {
  return (
    application.id === "application-example" &&
    application.candidateId === "candidate-marek" &&
    application.companyId === "10000000-0000-4000-8000-000000000001" &&
    application.jobId === "20000000-0000-4000-8000-000000000001"
  );
}
