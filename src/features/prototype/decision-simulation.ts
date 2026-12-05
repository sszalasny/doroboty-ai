/** Authored fictional scenario, not interview evidence or an AI assessment. */
export const evidenceIds = ["queries", "hypothesis", "logs", "revision", "test"] as const;
export const simulationSteps = [
  {
    id: "queries",
    title: "Sprawdzenie zapytań",
    kind: "Wybrane źródło",
    content:
      "Dla zapytania „urlop rodzicielski” wyszukiwarka pokazuje ogólny regulamin. Aktualna instrukcja istnieje w bazie, ale pojawia się dopiero na ósmej pozycji. To przygotowany przykład, nie pomiar produktu.",
    reasoning: "Najpierw sprawdzę, czy dokumentu brakuje, czy jest obecny, ale trudno go znaleźć.",
  },
  {
    id: "hypothesis",
    title: "Pierwsza hipoteza",
    kind: "Wersja 1 — zachowana",
    content: "Indeks może zawierać nieaktualną wersję dokumentów.",
    reasoning:
      "Jeśli nowa instrukcja nie trafiła do indeksu, zmiana rankingu nie rozwiąże problemu. Potrzebuję dat i identyfikatorów wersji.",
  },
  {
    id: "logs",
    title: "Sprawdzenie logów indeksowania",
    kind: "Wybrane źródło",
    content:
      "Przygotowany log: instrukcja v3 została zaindeksowana 14 listopada o 09:00. Zapytanie wykonano o 10:15. Wynik na ósmej pozycji wskazuje tę samą wersję v3. To stałe dane scenariusza.",
    reasoning:
      "Dla tego przykładu nie widzę opóźnienia indeksowania. To nie wyklucza problemu dla innych dokumentów.",
  },
  {
    id: "revision",
    title: "Zmiana hipotezy po nowych danych",
    kind: "Wersja 2",
    content: "Prawdopodobny problem dotyczy kolejności wyników, a nie braku aktualnej instrukcji.",
    reasoning:
      "Aktualny dokument jest dostępny. Sprawdzę, czy wyszukiwarka nadmiernie promuje ogólne regulaminy. Nie wnioskuję jeszcze o skali problemu.",
  },
  {
    id: "test",
    title: "Proponowany test i ograniczenia",
    kind: "Plan — niewykonany",
    content:
      "Wybrać 20 zapytań dotyczących procedur, z właścicielami treści ustalić oczekiwane dokumenty i porównać obecną kolejność z wariantem uwzględniającym intencję zapytania. Obserwować obecność właściwego dokumentu w pierwszych trzech wynikach i regresje pozostałych zapytań.",
    reasoning:
      "Jedno zapytanie nie wystarcza do wdrożenia zmiany. Próg akceptacji uzgodnię przed porównaniem; w tym scenariuszu nie wykonano testu ani nie uzyskano poprawy.",
  },
] as const;
export type EvidenceId = (typeof evidenceIds)[number];
export { hasExampleApplication as hasDecisionSimulation } from "./example-application";
