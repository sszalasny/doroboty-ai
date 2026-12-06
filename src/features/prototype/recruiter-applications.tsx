import { useState } from "react";
import { Link } from "react-router";
import {
  Search,
  Filter,
  FileText,
  ChevronRight,
  FolderOpen,
  UserRound,
  Users,
  BarChart3,
  Target,
  Info,
} from "lucide-react";
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { CvAttachment } from "./cv-attachment";
import { usePrototype } from "./store";
import { currentPerson, stageLabels, type Application } from "./model";
import { applicationStageLabel } from "./application-stage";
import { ApplicationProgress } from "./application-progress";

function ProjectPresence({ application }: { application: Application }) {
  return application.project ? (
    <span className="recruiter-project-badge">
      <FileText aria-hidden="true" />
      Dołączony
    </span>
  ) : (
    <span className="recruiter-no-project">Nie dołączono</span>
  );
}
function ApplicationPreview({ application }: { application: Application }) {
  const [cvOpen, setCvOpen] = useState(false);
  const project = application.project;
  return (
    <Dialog>
      <DialogTrigger
        render={<Button variant="default" size="sm" />}
        aria-label={"Otwórz aplikację: " + application.candidateName}
      >
        Otwórz
        <ChevronRight aria-hidden="true" />
      </DialogTrigger>
      <DialogContent className="recruiter-drawer">
        <div className="recruiter-drawer-heading">
          <DialogTitle>{application.candidateName}</DialogTitle>
          <DialogDescription>{application.jobTitle}</DialogDescription>
          <div className="recruiter-drawer-meta">
            <span className="recruiter-stage-badge">
              {applicationStageLabel(application.stage, application.events)} ·{" "}
              {stageLabels[application.stage]}
            </span>
            <ProjectPresence application={application} />
          </div>
        </div>
        <div className="recruiter-drawer-body">
          <ApplicationProgress stage={application.stage} history={application.events} />
          {project ? (
            <section className="recruiter-preview-project">
              <h3>
                <FolderOpen aria-hidden="true" />
                Przegląd projektu
              </h3>
              <dl>
                <div>
                  <dt>Projekt</dt>
                  <dd>{project.name}</dd>
                </div>
                <div>
                  <dt>Rola</dt>
                  <dd>{project.role}</dd>
                </div>
              </dl>
              <div className="recruiter-preview-fact">
                <Target aria-hidden="true" />
                <div>
                  <h4>Problem</h4>
                  <p>{project.problem}</p>
                </div>
              </div>
              <div className="recruiter-preview-fact">
                <UserRound aria-hidden="true" />
                <div>
                  <h4>Mój wkład</h4>
                  <p>{project.own}</p>
                </div>
              </div>
              <div className="recruiter-preview-fact">
                <Users aria-hidden="true" />
                <div>
                  <h4>Praca zespołu</h4>
                  <p>
                    {[project.shared, project.others].filter(Boolean).join("\n") || "Nie podano"}
                  </p>
                </div>
              </div>
              <div className="recruiter-preview-fact">
                <BarChart3 aria-hidden="true" />
                <div>
                  <h4>Efekt — deklaracja kandydata</h4>
                  <p>{project.effect}</p>
                  {project.change && <p>Deklarowana zmiana: {project.change}</p>}
                </div>
              </div>
              <div className="recruiter-preview-gap">
                <Info aria-hidden="true" />
                <div>
                  <strong>Podstawa pomiaru</strong>
                  <p>
                    {project.measurementUnknown ? "Brak pełnych danych pomiarowych. " : ""}
                    {project.measurement.trim() || "Nie podano."}
                  </p>
                </div>
              </div>
            </section>
          ) : (
            <section className="recruiter-preview-project">
              <h3>
                <FileText aria-hidden="true" />
                Aplikacja bez opisu wkładu
              </h3>
              <p>Kandydat przesłał odpowiedź i CV. Opis projektu nie został dołączony.</p>
              <h4>Przesłana odpowiedź</h4>
              <p>{application.answer}</p>
            </section>
          )}
          {cvOpen && (
            <section className="recruiter-preview-cv" aria-label="CV kandydata">
              <h3>CV z momentu aplikowania</h3>
              <CvAttachment
                candidateId={application.candidateId}
                fallbackText={application.cv}
                layout="row"
                preview
              />
            </section>
          )}
        </div>
        <footer className="recruiter-drawer-footer">
          <Link className={buttonVariants()} to={"/app/kandydaci/" + application.id}>
            Przejdź do pełnej aplikacji
            <ChevronRight aria-hidden="true" />
          </Link>
          <Button variant="outline" onClick={() => setCvOpen(!cvOpen)} aria-expanded={cvOpen}>
            <FileText aria-hidden="true" />
            {cvOpen ? "Ukryj CV" : "Otwórz CV"}
          </Button>
        </footer>
      </DialogContent>
    </Dialog>
  );
}
export function RecruiterApplications() {
  const { state } = usePrototype();
  const person = currentPerson(state)!;
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const applications = state.applications.filter(
    (application) =>
      application.companyId === person.companyId &&
      (filter === "all" || (filter === "with") === !!application.project) &&
      [application.candidateName, application.jobTitle, application.project?.name ?? ""]
        .join(" ")
        .toLocaleLowerCase("pl")
        .includes(query.trim().toLocaleLowerCase("pl")),
  );
  return (
    <section className="recruiter-applications">
      <header>
        <h1>Aplikacje kandydatów</h1>
        <p>Aplikacje na Twoje oferty pracy, wraz z opisem projektów i wkładu kandydatów.</p>
      </header>
      <div className="recruiter-table-toolbar">
        <label className="recruiter-search">
          <Search aria-hidden="true" />
          <span className="sr-only">Szukaj kandydata lub oferty</span>
          <Input
            aria-label="Szukaj kandydata lub oferty"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Szukaj kandydata, stanowiska lub projektu…"
          />
        </label>
        <label className="recruiter-project-filter">
          <Filter aria-hidden="true" />
          <span className="sr-only">Wkład w projekt</span>
          <select
            aria-label="Wkład w projekt"
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
          >
            <option value="all">Wszystkie aplikacje</option>
            <option value="with">Z opisem wkładu</option>
            <option value="without">Bez opisu wkładu</option>
          </select>
        </label>
      </div>
      <p className="recruiter-table-caption">
        <Info aria-hidden="true" />
        Opis projektu jest deklaracją kandydata.
      </p>
      <div
        className="recruiter-table-scroll"
        role="region"
        aria-label="Tabela aplikacji"
        tabIndex={0}
      >
        <table className="recruiter-table">
          <caption className="sr-only">Aplikacje na oferty Twojej firmy</caption>
          <thead>
            <tr>
              <th scope="col">Kandydat</th>
              <th scope="col">Stanowisko</th>
              <th scope="col">Etap</th>
              <th scope="col">Wkład w projekt</th>
              <th scope="col">Działanie</th>
            </tr>
          </thead>
          <tbody>
            {applications.map((application) => (
              <tr key={application.id}>
                <th scope="row">
                  <Link to={"/app/kandydaci/" + application.id}>{application.candidateName}</Link>
                </th>
                <td>{application.jobTitle}</td>
                <td>
                  <span className="recruiter-stage-badge">
                    {applicationStageLabel(application.stage, application.events)} ·{" "}
                    {stageLabels[application.stage]}
                  </span>
                </td>
                <td>
                  <ProjectPresence application={application} />
                  {application.project && (
                    <small className="recruiter-project-name">{application.project.name}</small>
                  )}
                </td>
                <td>
                  <ApplicationPreview application={application} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!applications.length && (
          <p className="recruiter-table-empty" role="status">
            Brak aplikacji spełniających kryteria.
          </p>
        )}
      </div>
      <p className="recruiter-table-caption">Dane demonstracyjne · zapis lokalny</p>
    </section>
  );
}
