import type { CandidateProject } from "./candidate-project";
/** Authored example expanding the fictional Marek application; not research evidence. */
export const contributionIds = ["context", "research", "process", "integration", "impact"] as const;
export type ContributionId = (typeof contributionIds)[number];
export const ownershipLabels = {
  context: "Kontekst projektu",
  own: "Moja praca",
  shared: "Wspólnie",
  other: "Inna osoba",
  unknown: "Brak informacji",
} as const;
export type ContributionPoint = {
  id: ContributionId;
  stage: string;
  title: string;
  ownership: keyof typeof ownershipLabels;
  summary: string;
  detail: string;
  question: string;
};
export const contributionPoints: ContributionPoint[] = [
  {
    id: "context",
    stage: "Problem",
    title: "Automatyzacja obsługi zgłoszeń",
    ownership: "context",
    summary: "Zespół chciał ograniczyć ręczne przekazywanie zgłoszeń i skrócić czas odpowiedzi.",
    detail:
      "Przygotowany kontekst projektu: zgłoszenia wymagały ręcznego przypisania i doprecyzowania. Opis pokazuje zakres odpowiedzialności Marka, a nie pełny opis rozwiązania.",
    question: "Jaki fragment procesu obejmował projekt, a co pozostało poza jego zakresem?",
  },
  {
    id: "research",
    stage: "Rozpoznanie problemu",
    title: "Badania i określenie potrzeb",
    ownership: "own",
    summary: "Prowadziłem badania z użytkownikami i opisałem problemy procesu do rozwiązania.",
    detail:
      "W przygotowanej deklaracji Marek przypisuje sobie prowadzenie rozmów i zebranie potrzeb. Brakuje liczby rozmów, przykładowego materiału oraz opisu, które decyzje zmieniły się po badaniu.",
    question: "Które elementy badań wykonałeś samodzielnie, a które przejęły inne osoby?",
  },
  {
    id: "process",
    stage: "Decyzje i wykonanie",
    title: "Nowy proces i wdrożenie",
    ownership: "shared",
    summary: "Wspólnie z zespołem uzgadnialiśmy nowy sposób obsługi i wdrażaliśmy automatyzację.",
    detail:
      "Przygotowany podział: Marek prowadził część produktową i uzgodnienia, zespół współtworzył przebieg obsługi. Nie wskazano autora poszczególnych decyzji ani zakresu samodzielności.",
    question: "Które decyzje dotyczące procesu podjąłeś sam, a które wspólnie z zespołem?",
  },
  {
    id: "integration",
    stage: "Praca innych osób",
    title: "Integracja i utrzymanie techniczne",
    ownership: "other",
    summary: "Implementacja integracji i jej utrzymanie należały do osób technicznych.",
    detail:
      "Ten element jest przykładowym doprecyzowaniem podziału zespołu. Nie przypisujemy Markowi napisania integracji. Brakuje informacji o jego udziale w wymaganiach i odbiorze tej części.",
    question: "Za co odpowiadałeś przy przekazaniu wymagań i odbiorze integracji?",
  },
  {
    id: "impact",
    stage: "Efekt",
    title: "Deklarowane skrócenie czasu odpowiedzi o 25%",
    ownership: "unknown",
    summary: "Efekt podano w zgłoszeniu, ale nie opisano pomiaru ani udziału poszczególnych zmian.",
    detail:
      "25% pochodzi z fikcyjnego zgłoszenia Marka. Nie znamy okresu porównania, wartości początkowej ani innych zmian w tym czasie. Wynik dotyczy projektu; nie przypisujemy go wyłącznie kandydatowi.",
    question:
      "Jak mierzono skrócenie czasu odpowiedzi i co pozwala powiązać zmianę z tym projektem?",
  },
];

export function projectContributionPoints(project?: CandidateProject): ContributionPoint[] {
  if (!project) return contributionPoints;
  return [
    {
      id: "context",
      stage: "Projekt",
      title: project.name,
      ownership: "context",
      summary: project.problem,
      detail: "Rola: " + project.role + ". Zespół: " + (project.team.trim() || "Nie podano"),
      question: "Co należało do zakresu tego projektu, a co pozostawało poza nim?",
    },
    {
      id: "research",
      stage: "Praca kandydata",
      title: "Samodzielny wkład",
      ownership: "own",
      summary: project.own,
      detail: "Deklaracja kandydata. Nie jest niezależnym potwierdzeniem autorstwa.",
      question: "Które z tych działań wykonałeś samodzielnie i jak możesz je zilustrować?",
    },
    {
      id: "process",
      stage: "Praca wspólna",
      title: "Wspólnie z zespołem",
      ownership: project.shared.trim() ? "shared" : "unknown",
      summary: project.shared.trim() || "Nie podano pracy wspólnej.",
      detail: "Brak opisu nie oznacza, że praca wspólna nie wystąpiła.",
      question: "Jak przebiegał podział odpowiedzialności przy wspólnych działaniach?",
    },
    {
      id: "integration",
      stage: "Praca innych osób",
      title: "Zakres innych osób",
      ownership: project.others.trim() ? "other" : "unknown",
      summary: project.others.trim() || "Nie podano zakresu innych osób.",
      detail: "Nie przypisujemy kandydatowi pracy innych osób.",
      question: "Za jakie części odpowiadały inne osoby, a gdzie kończył się Twój zakres?",
    },
    {
      id: "impact",
      stage: "Efekt",
      title: "Efekt i podstawa pomiaru",
      ownership: "unknown",
      summary: project.effect,
      detail: [
        project.before.trim() && "Przed: " + project.before,
        project.after.trim() && "Po: " + project.after,
        project.change.trim() && "Deklarowana zmiana: " + project.change,
        project.measurementUnknown && "Brak pełnych danych pomiarowych.",
        project.measurement.trim() || "Nie podano podstawy pomiaru.",
        "Wynik dotyczy całego projektu i nie został niezależnie zweryfikowany.",
      ]
        .filter(Boolean)
        .join("\n"),
      question: "Jak określono efekt i jaki był udział poszczególnych zmian?",
    },
  ];
}
