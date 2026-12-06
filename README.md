# DoRoboty.ai — AIPH3 prototype

A frontend-only job marketplace for participants to extend and test. Built with React, TypeScript and Vite, using Base UI components. The required visual direction for new and changed screens is the accepted Warsztat zadań design system (System Weaver, hero B).

## Design system — start here for UI work

Read [GUI.md](GUI.md) and the self-contained [System Weaver guide](docs/design-system/WORKSHOP.md). Tokens and src/app/workshop.css adapt the existing React/Base UI application. Preserve hash routing, persona data and application/employer operations. The Poster People kit under docs/design-system/agent-kit is preserved as historical reference; its preview on port 8952 is not the active design. npm run design-system:check verifies only that legacy kit.

## Run

Requirements: **Node.js 24 and npm**.

```sh
npm ci
npm run dev
```

Open http://127.0.0.1:3001. No environment file, account, database or additional service is required. Package installation requires access to the npm registry.

Select Anna or Marek as a candidate, Karolina or Tomasz as an employer, or the instructor. Publish a job, apply, switch person and record the employer decision. Changes survive reload in this browser; settings provide export, import and reset. AI and scores simulate prepared scenarios. Use example CVs only.

## Build and verify

```sh
npm run build
npm run preview
./scripts/verify
```

The static output is dist/. Browser checks require an already provisioned Playwright Chromium; starting the app never installs it. See [participant guide](docs/PARTICIPANT_GUIDE.md), [architecture](docs/architecture.md), [current features](FEATURES.md) and [case protocol](docs/case/CASE_PROTOCOL.md).

For local checks with an already installed Microsoft Edge, set
`PLAYWRIGHT_CHANNEL=msedge` before `npm run check` (in PowerShell:
`$env:PLAYWRIGHT_CHANNEL = "msedge"`). CI retains its provisioned Chromium default.
See the [release and recovery procedure](docs/RELEASE.md) for the agreed test scope,
artifact rollback, diagnostic downloads and checks required after deployment.

To distribute a baseline participant package, run npm run package:participant -- /absolute/output/directory. This excludes Git history and instructor source material. Never distribute this repository’s history as a stage-safe packet.
