import { Link, useNavigate } from "react-router";
import type { FormEvent } from "react";
import { Target } from "lucide-react";
import { TopEmployers } from "@/features/employers/top-employers";
import { WorkshopHero } from "@/features/jobs/workshop-hero";
import { JobCard } from "@/features/jobs/job-card";
import { usePrototype } from "./store";
import { currentPerson, publishedJobs } from "./model";
import { CandidateNotifications } from "./candidate-updates";

const categories = [
  { slug: "build", label: "Build", icon: "{ }", description: "Buduj rozwiązania AI" },
  { slug: "apply", label: "Apply", icon: "ϟ", description: "Stosuj AI w pracy" },
  { slug: "lead", label: "Lead", icon: "◇", description: "Prowadź inicjatywy AI" },
] as const;

export default function HomePage() {
  const { state } = usePrototype();
  const person = currentPerson(state);
  const jobs = publishedJobs(state);
  const navigate = useNavigate();
  function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const params = new URLSearchParams();
    for (const key of ["query", "location"]) {
      const value = String(data.get(key) ?? "").trim();
      if (value) params.set(key, value);
    }
    navigate(`/oferty?${params}`);
  }
  return (
    <>
      <section className="pp-intro-section">
        <div className="pp-container">
          <WorkshopHero
            minimal
            locations={[...new Set(jobs.flatMap((job) => job.locations))]}
            onSearch={search}
          />
        </div>
      </section>
      <div className="pp-container">
        <CandidateNotifications />
      </div>
      <div className="pp-container sw-home-categories">
        <Link to="/oferty" className="sw-category-link">
          <span>✳</span>
          <div>
            <strong>Wszystkie role</strong>
            <small>Przeglądaj oferty pracy z AI</small>
          </div>
          <b>{jobs.length}</b>
        </Link>
        {categories.map((category) => (
          <Link
            key={category.slug}
            className="sw-category-link"
            to={`/oferty?category=${category.slug}`}
          >
            <span>{category.icon}</span>
            <div>
              <strong>{category.label}</strong>
              <small>{category.description}</small>
            </div>
            <b>{jobs.filter((job) => job.category === category.slug).length}</b>
          </Link>
        ))}
      </div>
      <section className="pp-container sw-home-list">
        <div className="sw-section-heading">
          <div>
            <p className="sw-eyebrow">Twój następny ruch</p>
            <h2>Oferty pracy z AI.</h2>
          </div>
          <Link to="/oferty">Wszystkie oferty</Link>
        </div>
        <div className="pp-job-list">
          {jobs.slice(0, 4).map((job) => (
            <JobCard
              key={job.id}
              job={job}
              saved={
                person?.role === "candidate"
                  ? state.saved.some(
                      (item) => item.candidateId === person.id && item.jobId === job.id,
                    )
                  : undefined
              }
            />
          ))}
        </div>
        <aside className="sw-match-info" aria-labelledby="home-match-title">
          <Target aria-hidden="true" />
          <div>
            <h3 id="home-match-title">Match Score — dopasowanie do oferty</h3>
            <p>
              Spójrz na wymagania oferty w kontekście swojego doświadczenia i opisanych projektów.
              Match Score to pomocniczy wskaźnik dopasowania — punkt wyjścia do rozmowy, a nie ocena
              kompetencji ani gwarancja zatrudnienia.
            </p>
          </div>
        </aside>
      </section>
      <TopEmployers companies={state.companies} jobs={jobs} />
      <section className="pp-container sw-how">
        <div>
          <p className="sw-eyebrow">Dla kandydatów</p>
          <h2>
            Twoje doświadczenie.
            <br />
            Nowe możliwości z AI.
          </h2>
          <p>Znajdź rolę, w której chcesz budować, usprawniać albo prowadzić.</p>
          <Link to="/auth/sign-in?audience=candidate">Poznaj strefę kandydata</Link>
        </div>
        <ol>
          <li>
            <strong>Wybierz swój kierunek</strong>
            <p>Build, Apply czy Lead? Sprawdź konkretne zadania i wymagania.</p>
          </li>
          <li>
            <strong>Poznaj warunki</strong>
            <p>Porównaj wynagrodzenie, tryb pracy i zakres odpowiedzialności.</p>
          </li>
          <li>
            <strong>Przygotuj zgłoszenie</strong>
            <p>Opisz swoje doświadczenie i świadomie zatwierdź odpowiedzi przed wysłaniem.</p>
          </li>
        </ol>
      </section>
    </>
  );
}
