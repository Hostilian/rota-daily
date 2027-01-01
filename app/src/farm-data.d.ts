// '@farm-data' is aliased in vite.config.ts: null in the public build, the farm file in a private one.
declare module '@farm-data' {
  const value: unknown;
  export default value;
}
