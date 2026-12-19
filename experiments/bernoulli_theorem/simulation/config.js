// Configuration for Bernoulli's Theorem Experiment.
// Clearly separates manual-certified dimensions from assumed configurable channel geometry.
window.BernoulliConfig = {
  // Manual-specified dimensions
  CHANNEL_LENGTH_M: 0.70,          // 700 mm
  CHANNEL_WIDTH_M: 0.05,           // 50 mm
  NUM_STATIONS: 11,
  SUMP_TANK_M: { length: 1.0, width: 0.5, height: 0.4 },
  MEASURING_TANK_M: { length: 0.5, width: 0.4, height: 0.4 },
  MEASURING_TANK_AREA_M2: 0.20,    // 0.5 * 0.4
  PRESCRIBED_RISE_M: 0.10,         // 100 mm -> 0.020 m^3 (20 L)
  PIPE_DIAMETER_PRINTED_MM: 150,   // Printed in manual; verify against physical rig
  G: 9.81,

  // Configurable fluid defaults (Water at 20 C)
  DEFAULT_TEMP_C: 20,
  WATER_PROPS_TABLE: [
    { tempC: 10, rho: 999.7, mu: 0.001307 },
    { tempC: 15, rho: 999.1, mu: 0.001138 },
    { tempC: 20, rho: 998.2, mu: 0.001002 },
    { tempC: 25, rho: 997.0, mu: 0.000890 },
    { tempC: 30, rho: 995.6, mu: 0.000798 },
    { tempC: 40, rho: 992.2, mu: 0.000653 },
  ],

  // Assumed configurable 11-station channel profile (NOT manufacturer-certified)
  ASSUMED_STATIONS: [
    { tube: 'T1',  xM: 0.05, heightM: 0.048, zM: 0.150, zone: 'Inlet' },
    { tube: 'T2',  xM: 0.11, heightM: 0.044, zM: 0.150, zone: 'Converging' },
    { tube: 'T3',  xM: 0.17, heightM: 0.038, zM: 0.150, zone: 'Converging' },
    { tube: 'T4',  xM: 0.23, heightM: 0.031, zM: 0.150, zone: 'Converging' },
    { tube: 'T5',  xM: 0.29, heightM: 0.025, zM: 0.150, zone: 'Converging' },
    { tube: 'T6',  xM: 0.35, heightM: 0.020, zM: 0.150, zone: 'Throat' },
    { tube: 'T7',  xM: 0.41, heightM: 0.025, zM: 0.150, zone: 'Diverging' },
    { tube: 'T8',  xM: 0.47, heightM: 0.031, zM: 0.150, zone: 'Diverging' },
    { tube: 'T9',  xM: 0.53, heightM: 0.038, zM: 0.150, zone: 'Diverging' },
    { tube: 'T10', xM: 0.59, heightM: 0.044, zM: 0.150, zone: 'Diverging' },
    { tube: 'T11', xM: 0.65, heightM: 0.048, zM: 0.150, zone: 'Outlet' },
  ],

  DEFAULT_HEAD_LOSS_FACTOR: 0.15,  // 0 = ideal inviscid, >0 = cumulative friction/expansion loss
  DEFAULT_FLUCTUATION_M: 0.002,    // +/- 2 mm optional piezometer reading ripple
  VERIFICATION_TOLERANCE_PCT: 5.0, // max total-head variation % for approximate verification
  STORAGE_KEY: 'bernoulli_observations_v1',
};
