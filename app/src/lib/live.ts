// Loaded first by main.tsx. The app the team uses shows no example farm: only the team's own records and the farm file.
// The unit tests do not load this file, so they keep their made-up data.
(globalThis as { __rotaLive?: boolean }).__rotaLive = true;
export const isLive = (): boolean => Boolean((globalThis as { __rotaLive?: boolean }).__rotaLive);
