// Real farm data never sits in this repository or the public build (farm.none.json is null). It reaches a phone in
// one of two ways: a private build pointing ROTA_FARM_JSON at a file on the owner's own computer, or the team's server,
// which hands it only to the team's own phones (lib/farmSync.ts keeps the phone's copy).
import farmData from '@farm-data';
import { cachedFarm } from './lib/farmSync';
import type { LatLng } from './types';
import type { WaterSystem } from './lib/water';
import type { BloomBlock } from './lib/bloom';

export type Orchard = {
  id: string;
  name: string;
  hectares: number; // computed from the outline
  polygon: LatLng[];
  variety?: string;
  plantYear?: string;
  trees?: string;
  irrigation?: string;
  soil?: { pH?: number; OM?: number; clay?: number; sand?: number }; // orchard average of the lab reports
  leafN?: { date: string; pct: number; lab: string }[];
};

export type SpraySheet = {
  file: string; code: string; operation: string; month: string | null; litresPerHa: number | null; systems: string[];
  products: { name: string; per1000: number | null; perHa: number | null; note: string | null }[];
};
export type StockCount = { store: string; file: string; countedOn: string | null; items: { name: string; unit: string; qty: number }[] };

// The service table as the farm keeps it: each machine's reading at its last check, and the reading its next service is due at.
export type FarmMachine = { group: string; name: string; code: string; reading: number; readOn: string | null; nextAt: number; unit: 'h' | 'km'; lastServiceOn: string | null };

export type Farm = {
  name: string; source: string; builtOn: string; orchards: Orchard[]; soilRows?: number;
  water?: { report: string; dataUntil: string; systems: WaterSystem[] };
  spraySheets?: SpraySheet[];
  stock?: StockCount[];
  bloom?: { season: string; file: string; weekStarts: string[]; blocks: BloomBlock[] } | null; // the newest season with visits
  machines?: { file: string; machines: FarmMachine[] };
};

export const farm: Farm | null = (farmData as Farm | null) ?? cachedFarm<Farm>();
export const isPrivateBuild = farm !== null;

// Modules that also run in the unit tests (no Vite alias there) read the farm from here instead of importing it.
(globalThis as { __rotaFarm?: Farm | null }).__rotaFarm = farm;
