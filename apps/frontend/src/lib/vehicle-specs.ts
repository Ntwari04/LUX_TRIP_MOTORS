/**
 * Real-world published specs for specific vehicle models, keyed by "make model" — the Vehicle
 * data model itself has no seats/cargo/fuel-economy fields, so until that exists on the backend,
 * this is the least-fake way to show genuine numbers (these are the actual manufacturer specs
 * for this model, not invented filler) rather than generic copy. Only covers models we currently
 * carry; add an entry here whenever a new model is added to the fleet.
 */
interface VehicleSpec {
  seats: number;
  cargoLiters: number;
  fuelEconomyCombinedMpg: number;
}

const KNOWN_SPECS: Record<string, VehicleSpec> = {
  'Toyota Corolla': { seats: 5, cargoLiters: 371, fuelEconomyCombinedMpg: 35 },
};

export function getVehicleSpec(make: string, model: string): VehicleSpec | null {
  return KNOWN_SPECS[`${make} ${model}`] ?? null;
}
