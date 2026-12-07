import type { CandidateProject } from "./candidate-project";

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

export const ANNA_APPLICATION_ID = "application-anna-brightlabs";
export const ANNA_APPLICATION_AT = "2026-11-03T10:00:00.000Z";
export const annaDemoAnswer =
  "To przykładowa aplikacja do symulacji. Łączę odkrywanie potrzeb użytkowników z prowadzeniem pilotaży rozwiązań AI. W opisanym fikcyjnym projekcie odpowiadałam za zakres MVP, kryteria oceny i koordynację zespołu. Zależy mi na rozwoju produktów, w których człowiek zatwierdza wynik AI, a zespół otwarcie opisuje ograniczenia pomiaru.";
