> Superseded by case-forge-contribution-scenario.md after the user changed direction. This document records the previous prototype only.

# Case Forge demonstration scenario

## Scope

Primary user: recruiter. The candidate trace is authored fictional material. The interface supports selecting evidence, noting observations/unknowns and recording a human decision. This does not measure candidate competence or product effectiveness. No real recruiters or candidates participate, and no model is called.

## Local walkthrough

1. Open http://127.0.0.1:3001/#/auth/sign-in?audience=employer&next=/app/kandydaci/application-example and select Karolina Wiśniewska (BrightLabs).
2. Open Candidates / Marek Nowak if the direct link was not used. The existing example belongs to the AI Product Manager offer.
3. Read the default Przebieg zadania tab. Compare the first hypothesis with the prepared indexing log and the revised hypothesis. The final proposed test is not executed.
4. Select the indexing-log and revised-hypothesis evidence fragments.
5. Write an observation such as: “Kandydat zmienia hipotezę po sprawdzeniu wersji dokumentu, nie uogólnia jednego przykładu na całą bazę.”
6. Write a question such as: “Jak dobrałbyś zapytania do porównania i ustalił próg akceptacji?” These are illustrative reviewer notes, not an expected correct decision.
7. Save the assessment without changing stage. Reload: selected references and both fields should remain. Check the application-wide storage warning before claiming persistence.
8. Choose W przeglądzie, then a permissible next stage according to your reasoning. History should retain a text snapshot of the assessment with each decision. Editing a later assessment must not rewrite earlier history.
9. Switch to Marek's candidate persona: the employer assessment and private history notes must not render. Normal local submissions must not inherit the fictional trace.

Do not reset existing local data just to access the example. If a custom import has replaced it or the process is terminal, preserve/export the current scenario before preparing a separate demonstration state.

## Evidence to capture later

A screenshot may show the trace, selected fragments and recruiter assessment. Browser desktop/mobile checks and screenshot capture remain unverified until the browser runtime is available. The screenshot is not yet a completed Questlog submission or a Circle post.
