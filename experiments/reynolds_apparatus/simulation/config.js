// Default configuration for Reynolds Apparatus (IIT Patna manual specifications).
window.ReynoldsConfig = {
  PIPE_DIAMETER_M: 0.01,        // 10 mm
  PIPE_LENGTH_M: 0.74,          // 740 mm
  FLUID_NAME: 'Water',
  DEFAULT_TEMP_C: 20,
  CYLINDER_CAPACITY_ML: 1000,   // 1.0 L
  DEFAULT_THRESHOLDS: {
    laminarMax: 2300,
    turbulentMin: 4000,
  },
  // Validated water properties (1 atm) for 10 C to 40 C
  WATER_PROPS_TABLE: [
    { tempC: 10, rho: 999.7, mu: 0.001307 },
    { tempC: 15, rho: 999.1, mu: 0.001138 },
    { tempC: 20, rho: 998.2, mu: 0.001002 },
    { tempC: 25, rho: 997.0, mu: 0.000890 },
    { tempC: 30, rho: 995.6, mu: 0.000798 },
    { tempC: 35, rho: 994.0, mu: 0.000719 },
    { tempC: 40, rho: 992.2, mu: 0.000653 },
  ],
  STORAGE_KEY: 'reynolds_observations_v1',
  STATE_KEY: 'reynolds_settings_v1',
};
