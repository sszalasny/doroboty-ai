import { Component, type ReactNode } from "react";
import posthog from "posthog-js";
import { Button } from "@/components/ui/button";
import { downloadDiagnostics, recordDiagnostic } from "./diagnostics";

export class PrototypeErrorBoundary extends Component<
  { children: ReactNode },
  { failed: boolean; code: string | null }
> {
  state = { failed: false, code: null as string | null };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: Error) {
    try {
      posthog.captureException(error);
    } catch {
      // Error reporting must not interrupt the recovery UI.
    }
    this.setState({ code: recordDiagnostic("render") });
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <main className="prototype-section mx-auto max-w-3xl p-6">
        <h1>Nie udało się wyświetlić strony</h1>
        <p className="my-5">
          Zapisany scenariusz pozostaje w przeglądarce. Pobierz diagnostykę przed odświeżeniem
          strony i przekaż ją osobie prowadzącej test. Niezapisane zmiany mogą wymagać ponownego
          wpisania.
        </p>
        {this.state.code && <p className="my-5">Kod zdarzenia: {this.state.code}</p>}
        <div className="flex flex-wrap gap-3">
          <Button onClick={downloadDiagnostics}>Pobierz diagnostykę</Button>
          <Button variant="outline" onClick={() => window.location.reload()}>
            Odśwież stronę
          </Button>
        </div>
      </main>
    );
  }
}
