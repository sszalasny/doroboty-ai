import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./features/prototype/app";
import { installDiagnostics } from "./features/prototype/diagnostics";
import { PrototypeErrorBoundary } from "./features/prototype/error-boundary";
import "./app/globals.css";
const stopDiagnostics = installDiagnostics(window);
if (import.meta.hot) import.meta.hot.dispose(stopDiagnostics);
createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <PrototypeErrorBoundary>
      <App />
    </PrototypeErrorBoundary>
  </StrictMode>,
);
