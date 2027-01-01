// Real farm data for a private build only. The public build gets farm.none.json (null), so this repository and
// rotadaily.app never hold farm data. A private build points ROTA_FARM_JSON at a file on the owner's own computer.
import farmData from '@farm-data';
import type { LatLng } from './types';

export type Orchard = {
  id: string;
  name: string;
  hectares: number; // computed from the outline
  polygon: LatLng[];
  variety?: string;
  plantYear?: string;
  trees?: string;
  irrigation?: string;
};

export type Farm = { name: string; source: string; builtOn: string; orchards: Orchard[] };

export const farm: Farm | null = (farmData as Farm | null) ?? null;
export const isPrivateBuild = farm !== null;
