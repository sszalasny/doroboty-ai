import { transition } from "./model";
import { readState, saveState, type StoragePort } from "./storage";
import type { CandidateProject } from "./candidate-project";

export const ANNA_DEMO_KEY = "doroboty.demo.anna-brightlabs.v1";
export const annaDemoProject: CandidateProject = {
  name: "Asystent AI do obsługi zgłoszeń — symulacja",
  role: "AI Product Manager / Product Owner",
  problem:
    "W fikcyjnym zespole SaaS konsultanci ręcznie klasyfikowali zgłoszenia i szukali odpowiedzi w rozproszonej bazie wiedzy. Celem pilotażu było skrócenie czasu przygotowania odpowiedzi przy zachowaniu kontroli konsultanta nad jej treścią.",
  team: "Zespół pięcioosobowy: ja jako Product Owner, projektantka UX, dwoje inżynierów oraz liderka obsługi klienta. Pilotaż obejmował trzech konsultantów. Wszystkie osoby, zdarzenia i wyniki w tym opisie są fikcyjne.",
  own: "Samodzielnie przeanalizowałam 120 przykładowych zgłoszeń, pogrupowałam potrzeby i wybrałam dwa najczęstsze typy pytań do MVP. Napisałam brief, backlog i kryteria akceptacji. Przygotowałam 30 przypadków do oceny odpowiedzi, w tym pytania bez pokrycia w bazie wiedzy. Zaproponowałam obowiązkowe wskazanie źródła i przekazanie sprawy człowiekowi, gdy brakowało podstaw do odpowiedzi. Prowadziłam cotygodniowy przegląd pilotażu i rekomendowałam ograniczenie zakresu przed dalszym wdrożeniem.",
  shared:
    "Z projektantką UX opracowałyśmy przepływ: propozycja AI → sprawdzenie źródeł → edycja → zatwierdzenie przez konsultanta. Z inżynierami uzgodniłam sposób pobierania fragmentów wiedzy i rejestrowania błędów. Z liderką obsługi wybrałyśmy uczestników pilotażu oraz ustaliłyśmy kryterium odpowiedzi wymagającej poprawy.",
  others:
    "Projektantka przygotowała makiety i poprowadziła testy interfejsu. Inżynierowie napisali integrację z systemem zgłoszeń, wyszukiwanie w bazie wiedzy i logowanie. Liderka obsługi zatwierdzała poprawność merytoryczną odpowiedzi. Nie tworzyłam modelu, kodu integracji ani infrastruktury; decyzja o rozszerzeniu pilotażu należała do liderki obsługi.",
  effect:
    "W dwutygodniowej symulacji pilotażu konsultanci szybciej przygotowywali robocze odpowiedzi. Asystent nie wysyłał ich automatycznie. Siedem z 30 przypadków oceny wymagało istotnej korekty, dlatego rekomendowałam dalszy pilotaż ograniczony do dwóch typów pytań. Nie przypisuję całej poprawy swojemu wkładowi ani samemu AI — uporządkowanie bazy wiedzy również mogło wpłynąć na wynik.",
  before: "Mediana 12 minut przygotowania odpowiedzi (40 przykładowych zgłoszeń)",
  after: "Mediana 8 minut (40 innych zgłoszeń podczas pilotażu)",
  change: "Około 33% krótszy czas w tej symulacji; bez wniosku o przyczynowości",
  measurementUnknown: true,
  measurement:
    "Dane i wyniki są całkowicie fikcyjne, przygotowane do demonstracji interfejsu. Porównanie dwóch niewielkich, różnych prób po 40 zgłoszeń nie było randomizowane ani skorygowane o trudność spraw. Brakuje danych o retencji, długoterminowej jakości i kosztach utrzymania. Do rozmowy mogłabym przygotować strukturę briefu i kryteria oceny, ale ta demonstracja nie zawiera rzeczywistych załączników ani dowodów autorstwa.",
};

export function readStateWithAnnaDemo(storage: StoragePort | null) {
  const loaded = readState(storage);
  if (!storage || loaded.blocked || loaded.issue) return loaded;
  try {
    if (storage.getItem(ANNA_DEMO_KEY)) return loaded;
    const state = loaded.state;
    const company = state.companies.find((item) => item.slug === "brightlabs");
    const job = state.jobs.find(
      (item) =>
        item.companyId === company?.id &&
        item.slug === "ai-product-manager" &&
        item.publicationStatus === "published",
    );
    const anna = state.people.find((item) => item.id === "candidate-anna");
    const employer = state.people.find(
      (item) => item.role === "employer" && item.companyId === company?.id,
    );
    if (!job || !anna || !employer) return loaded;
    if (state.applications.some((item) => item.candidateId === anna.id && item.jobId === job.id)) {
      storage.setItem(ANNA_DEMO_KEY, "existing-application-preserved");
      return loaded;
    }
    let next = transition(state, { type: "select_person", id: anna.id });
    next = transition(next, {
      type: "submit",
      jobId: job.id,
      notes: "",
      generated: "",
      answer:
        "To przykładowa aplikacja do symulacji. Łączę odkrywanie potrzeb użytkowników z prowadzeniem pilotaży rozwiązań AI. W opisanym fikcyjnym projekcie odpowiadałam za zakres MVP, kryteria oceny i koordynację zespołu. Zależy mi na rozwoju produktów, w których człowiek zatwierdza wynik AI, a zespół otwarcie opisuje ograniczenia pomiaru.",
      project: annaDemoProject,
      consent: true,
    });
    next = transition(next, { type: "select_person", id: employer.id });
    saveState(storage, next);
    // Saving succeeded. Even if the marker fails, the existing-application guard prevents duplication.
    try {
      storage.setItem(ANNA_DEMO_KEY, "created");
    } catch {
      // The submitted application remains usable and already persisted.
    }
    return { ...loaded, state: next };
  } catch {
    // A failed bootstrap must never replace the user's loaded scenario.
    return loaded;
  }
}
