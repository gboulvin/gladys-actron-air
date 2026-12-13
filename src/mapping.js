// Gladys <-> Actron values. The numbers are the Gladys air-conditioning
// conventions (auto 0, cool 1, heat 2, fan 4) and a fan speed from 0 (auto)
// to 3 (high); they are documented in docs/*.md.

export const MODE_TO_GLADYS = { AUTO: 0, COOL: 1, HEAT: 2, FAN: 4 };
export const MODE_FROM_GLADYS = { 0: 'AUTO', 1: 'COOL', 2: 'HEAT', 4: 'FAN' };
export const FAN_TO_GLADYS = { AUTO: 0, LOW: 1, MED: 2, HIGH: 3 };
export const FAN_FROM_GLADYS = { 0: 'AUTO', 1: 'LOW', 2: 'MED', 3: 'HIGH' };

// Manifest scene-action option values -> Actron modes.
export const MODE_BY_NAME = { auto: 'AUTO', cool: 'COOL', heat: 'HEAT', fan: 'FAN' };
