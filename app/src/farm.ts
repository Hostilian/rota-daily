// Real farm data for a private build only. The public build gets farm.none.json (null), so this repository and
// rotadaily.app never hold farm data. A private build points ROTA_FARM_JSON at a file on the owner's own computer.
import farmData from '@farm-data';
import type { LatLng } from './types';
import type { WaterSystem } from './lib/water';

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

export type Farm = {
  name: string; source: string; builtOn: string; orchards: Orchard[]; soilRows?: number;
  water?: { report: string; dataUntil: string; systems: WaterSystem[] };
  spraySheets?: SpraySheet[];
  stock?: StockCount[];
};

export const farm: Farm | null = (farmData as Farm | null) ?? null;
export const isPrivateBuild = farm !== null;

// Modules that also run in the unit tests (no Vite alias there) read the farm from here instead of importing it.
(globalThis as { __rotaFarm?: Farm | null }).__rotaFarm = farm;
