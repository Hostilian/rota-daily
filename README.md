# Rota Daily

This public repository has two parts.

1. **Public mock demo (this repo).** A phone-first farm daily app built only with fake data. Names, numbers, block shapes, photos, dates and lab values are invented. A "DEMO · fake data" label stays at the top of every screen (English or Portuguese, from the language switch), and copied reports carry it in their first line. The demo always plays the same invented day in the irrigation season, 30 June 2027 (`DEMO_DAY` in `app/src/lib/dates.ts`). Every English text has a Portuguese entry in `app/src/i18nDict.ts`; `app/src/i18n.test.ts` fails if one is missing.
2. **Real product (research-gated).** Real farm data is not in this repo. It waits for the research phase and an authorised, private place to live.

## Screens (demo)

| Screen | What it shows | Source of the demo values |
|---|---|---|
| Today | One day, three views. Worker: own tasks to tick off. Coordinator: places to check first, which can be given to a worker, team progress and messages. Owner: water against plan, the latest weekly report, goals and green cover | Seed data; the check-first list is computed from the water, probe and cover values |
| Water | Planned against applied water per irrigation system: four weeks, season so far, and the author's note. Systems 15% or more off plan are marked (a demo rule) | Invented values, laid out like the team's water report |
| Map | Invented block shapes on a public OpenStreetMap basemap, coloured by green cover | Seed data |
| Checklist | Daily checklist per person; coordinators delegate tasks; photo per task | Entered in the app |
| Reports | Who reports to whom; the coordinator's evening update (each line can become a Monday goal); weekly report form with the team's seven sections, sent to the owner; Friday report text, including last week's water, which includes the week's evening updates; Monday goals with a weekly completion chart | Computed from app data and invented demo text |
| Voice | Speak or type a note (browser speech input, English or Portuguese, follows the app language). Each sentence becomes a proposed goal or task with a due date. A worker can send the note to the coordinator's inbox. Nothing changes until a person approves | Rule-based parser, dates by chrono-node, not AI |
| Satellite | Green cover per block, one snapshot every 5 days, change flag at 20 points or more (says where, not why) | Canned demo values |
| Farms | Farms and blocks; add a block | Seed data plus entries |
| Uploads | Photo, caption and block tag for worker uploads | Entered in the app |
| Zone ranking | Weekly within-orchard nitrogen ranking in thirds, no-data zones, next steps, water stress not built yet | Invented zone values |
| Phenology | Bloom week by week per block and variety on the team's A to H scale: most common stage, most behind to most advanced, open flowers | Invented values, laid out like the team's phenology summary |

## Rules

- Mock data only. Never add real names, boundaries, lab results, credentials or private operational data.
- Every screen and every copied report is labelled as demo data. Single values don't repeat the label.
- No live AI keys, no backend, no subscriptions. Voice proposals use simple rules.
- Data stays in the browser (localStorage for state, IndexedDB for photos). Nothing is sent anywhere.

## Run it

```bash
cd app
npm ci --legacy-peer-deps
npm run dev          # local preview
npm run build        # type-check and production build (GitHub Pages uses --base=/rota-daily/)
node --test src/lib/analysis.test.ts src/lib/voice.test.ts src/lib/ranking.test.ts src/lib/checkFirst.test.ts src/i18n.test.ts   # unit tests
```

The app installs to the home screen as a PWA. Once the app shell is cached, the demo works offline. Map tiles need a connection.

## Copied building blocks and licences

| Part | Project | Licence |
|---|---|---|
| Interface components (`src/components/ui`) | shadcn/ui, copied from `apps/v4/registry/new-york-v4/ui` | MIT |
| Styling | Tailwind CSS v4, theme variables from shadcn `globals.css` | MIT |
| Accessible primitives | Radix UI (`radix-ui`) | MIT |
| Charts | Recharts (through the shadcn chart component) | MIT |
| Icons | Lucide (`lucide-react`) | ISC |
| Map | Leaflet (used directly) | BSD-2-Clause |
| Local storage of photos | `idb-keyval` | Apache-2.0 |
| Due dates in voice notes (English and Portuguese) | `chrono-node` (github.com/wanasit/chrono) | MIT |
| Installable PWA and offline cache | `vite-plugin-pwa` | MIT |

`react-leaflet` was removed: version 5 is under the Hippocratic License, not an open-source licence. Ionic was replaced by shadcn/ui after the design decision on 18 Dec 2026.

## Not built yet (later phases)

- Real login, roles and sync between phones (needs a private backend and an approved host).
- Sending weekly reports and messages between phones (the demo keeps them on one device).
- Image resizing, consent and retention rules for worker photos and locations.

## Status

Public mock demo: all screens built, checked on a phone-sized viewport. Real product: research only, pending approval.
