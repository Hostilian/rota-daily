# Rota Daily

This public repository has two parts.

1. **Public mock demo (this repo).** A phone-first farm daily app built only with fake data. Names, numbers, block shapes, photos, dates and lab values are invented. The demo looks like the finished app on a working day: an invented farm ("Quinta do Exemplo"), invented people and fields, and one story whose numbers agree from screen to screen. An "Example data" label stays at the top of every screen (English or Portuguese, from the language switch), and copied reports carry it in their first line. The demo always plays the same invented day in the irrigation season, 30 June 2027, from 14:30 (`DEMO_DAY` in `app/src/lib/dates.ts`). Every English text has a Portuguese entry in `app/src/i18nDict.ts`; `app/src/i18n.test.ts` fails if one is missing or left over.
2. **Real product (research-gated).** Real farm data is not in this repo. It waits for the research phase and an authorised, private place to live.

## Screens (demo)

| Screen | What it shows | Source of the demo values |
|---|---|---|
| Today | One day, three views. Worker: a question when a water system was off plan ("do you know why?"), today's spray sheet, own tasks, urgent notes. Coordinator: places to check first (silent meters, missing products, faults nobody booked, water, samples, late services, crop stages, green cover), each given to a worker or turned into a question, plus the evening update. Every view starts with the week: pick a day (or step back and forward) to see what was given, done and left open, with evening updates and sprays. A task not ticked on its day stays on its owner's list under "Left from earlier days" until it is done. Owner (the view the demo opens on): a list of what happened today, written from what the team taps, the decisions the team waits for, three numbers, the latest report | Seed data; the check-first list and the numbers are computed from it |
| Work | Long jobs (short, medium, long term) with % done, who does them and what they wait for. No progress for 14 days marks a job as stuck. Second tab: today's tasks per person | Seed data plus entries |
| Voice | Speak (browser speech input, English or Portuguese) or type. The app cuts it into lines and shows which list each one is for: a task for a person and a day, finished work (ticks off the open task), a repair, something needed, an urgent alert, a goal, a note, fuel, a delivery, the reason for a water gap, progress of a long job, a sample. The person corrects the lines and saves; then every line changes its own list, and a worker's lines also reach the coordinator as one report card. Finishing a spray stays on its own screen, because it needs a count of every product. Everything stays on one device in the demo | Word rules in `app/src/lib/voice.ts`, dates by chrono-node, not AI. The browser maker's service turns sound into text |
| Water and fertilizer | Planned against applied water per irrigation system, weeks off plan in a row, the reason and whether missing water will be made up, nitrogen so far, and which meters and probes still report. Systems 15% or more off plan are marked (a demo rule) | Invented values, laid out like the team's water report |
| Report | The weekly report writes itself from the water, sprays, repairs, samples, jobs, tasks, spoken reports and evening updates, in English or Portuguese; send to the owner (stays on the device), copy or print. Second tab: Monday goals | Computed from app data |
| Spray sheet and store | Pick the tank size and read the amount of each product for a full tank and for the last one, in mixing order. Warns when the store does not hold enough for the job. Counting what is left at the end gives the use, corrects the stock and marks a difference of 10% or more (a demo rule) | Invented products and doses, not advice. In real use the agronomist writes the sheet |
| Machines and repairs | Repairs from reported to booked, fixed and invoice in. The hour meter, written once when filling up, gives the hours to the next service and the litres per hour | Invented values |
| Soil and leaf samples | Each sample from the walk to the lab and back: the label to write on the bag, where it is now, and the result as low, normal or high against the range on that lab's own report. The agronomist's decision becomes a job with the total amount and truckloads. Bags not sent after 3 days (a demo rule) and results nobody decided on appear on Today | Invented values and ranges, not advice. The demo shows a prepared result when you tap "The results arrived"; in real use it comes from the lab's report |
| Bloom and hull split | Hull split per block with the two moments that matter (1% split, 100% split), bloom week by week on the A to H scale, weeks when varieties flowered together, and reminders tied to a stage | Invented values. Moments follow the public SARDI / University of California fact sheet "Assessing Phenology in Almonds" (2018); the team's agronomist decides what to do |
| Blocks from above | What changed since the last image (or that nothing did), a map with each block named, and green cover per block from the last five dated images, marked when it moves 20 points or more (says where, not why). A marked block can be given to a worker as a walk | Canned demo values on a public OpenStreetMap basemap |

## Rules

- Mock data only. Never add real names, boundaries, lab results, credentials or private operational data.
- Every screen and every copied report is labelled as demo data. Single values don't repeat the label.
- No live AI keys, no backend, no subscriptions. Voice uses simple word rules.
- Data stays in the browser (localStorage for state, IndexedDB for photos). Nothing is sent anywhere, except that the browser's own speech service (Google or Apple) hears what is spoken into the microphone.
- Private build: `ROTA_FARM_JSON=/path/outside/this/repo/farm.json npx vite build --outDir /path/outside/this/repo/dist` shows a farm's own orchard outlines on Blocks from above, labelled "Farm data, private"; every other screen keeps the example label. The public build reads `src/farm.none.json` (null). Never commit a farm file or a private build.

## Run it

```bash
cd app
npm ci --legacy-peer-deps
npm run dev          # local preview
npm run build        # type-check and production build (GitHub Pages uses --base=./)
node --test 'src/**/*.test.ts'   # unit tests
```

The app installs to the home screen as a PWA. Once the app shell is cached, the demo works offline. Map tiles need a connection.

## Copied building blocks and licences

| Part | Project | Licence |
|---|---|---|
| Interface components (`src/components/ui`) | shadcn/ui, copied from `apps/v4/registry/new-york-v4/ui`; the owner's number cards follow its `dashboard-01` block | MIT |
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
