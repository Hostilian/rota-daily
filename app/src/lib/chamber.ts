// Pressure chamber round with 3 of the farm's 7 valves, as tested in rota-unica-rd
// research/three-valves-frost-spray-heat-2026-12-30 (pass): in 2021 any three valves matched the other four within 0.78 bar, r 0.89
// (19 days). 2022 was weaker (5 days, 1.18 bar) and all trees were mildly stressed, so severe stress is untested.
// Past mild stress the round asks for all 7: UC Davis guidance puts fully watered almonds near -6 to -10 bar and moderate
// stress from about -14 bar.
export const VALVES = 7;
export const ROUND_VALVES = 3;
export const PAST_MILD_BAR = -14;

// The gauge reads a positive number; stem water potential is negative. Either way in, a negative bar out.
export const toBar = (typed: string): number | null => {
  const n = Number(typed.replace(',', '.').trim());
  return typed.trim() && Number.isFinite(n) && n !== 0 && Math.abs(n) <= 60 ? -Math.abs(n) : null;
};

export const farmLevel = (bars: number[]): number | null => (bars.length ? Math.round((bars.reduce((a, b) => a + b, 0) / bars.length) * 10) / 10 : null);

// Read all 7 when any reading is past mild stress: the 3-valve test never saw that.
export const needsAllValves = (bars: number[]): boolean => bars.some(b => b <= PAST_MILD_BAR);
