# Weekly block alert in the demo (P14, plan only)

Date: 22 Dec 2026. Status: plan. No code changed. No pull request opened; waits for the owner's OK.

## Rule for this demo

Everything shown is fake. Every screen keeps the "DEMO · fake data only" label. The alert is labelled **synthetic demonstration**. No validation number, accuracy, r, or money figure from the research goes into the demo. The research has not passed its bar yet (r ≥ 0.8 on held-out orchards), so showing its numbers would overstate it.

## What the weekly block alert is in the demo

One card per block, once a week, on the Today screen next to the existing zone ranking:

- Block name (fake, for example "Demo block 3").
- Alert type: nitrogen check or water check (never both on one card).
- Plain words: "Canopy looks lower than your other blocks this week. Walk it first." It says *where* to look, never *why*.
- A date and the age of the last satellite image. If the image is older than 14 days, no alert is shown (same rule as the zone ranking, `STALE_DAYS`).
- A small "Why this block?" line that lists the inputs used (for example green cover change, last image date), so the user sees what the card is based on.
- A "Confirm walk" button that logs a task in the existing checklist. Nothing is sent outside the app.

## Where it lives in the code

- Data: a new seed list next to `app/src/data.ts`, marked FAKE DEMO DATA ONLY at the top of the file.
- Logic: reuse `rankZones` and `STALE_DAYS` from `app/src/lib/ranking.ts`. The alert only adds a rule for "lowest third this week AND image not stale".
- UI: one card component on the Today screen, using the existing design tokens. Strings in both `en` and `pt` in `app/src/i18n.ts`.
- Tests: one test for the stale-image rule and one for the lowest-third rule.

## Steps (when the owner says go)

1. Add fake block seed data with one alert-ready block, one stale block, one no-alert block.
2. Add the alert rule as a pure function with tests.
3. Add the card to Today, both languages, with the demo label.
4. Browser check on phone width and desktop, both light and dark, to confirm the label is readable.
5. Open a draft PR in `rota-daily` only after the owner OKs it.

## Not in this plan

- Real block shapes, real farm names, real dates, real lab values or photos.
- Any research number (leaf N r, soil r, water r, accuracy).
- Any price or value per hectare from the value model (see `rota-unica-rd` `docs/research/value-model-2026-12-22.md`). That stays private until the hit rate is tested.
- Any sending of alerts to a real person.

## Labels

- synthetic demonstration: every alert on screen.
- unverified interpretation: the rule that "lowest third" means worth walking, until a pre-registered test supports it.
