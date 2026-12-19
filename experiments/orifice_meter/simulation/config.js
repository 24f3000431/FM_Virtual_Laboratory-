// Default configuration for Orifice Meter (GLOBAL LUMINOUS Instruction Manual).
window.OrificeConfig = {
  // Manual-specified default dimensions
  PIPE_DIAMETER_M: 0.025,        // d1 = 2.5 cm
  ORIFICE_DIAMETER_M: 0.015,     // d2 = 1.5 cm
  MEASURING_TANK_L_M: 0.30,      // 30 cm
  MEASURING_TANK_W_M: 0.30,      // 30 cm
  MEASURING_TANK_AREA_M2: 0.09,  // 900 cm^2
  SUMP_TANK_M: { length: 0.30, width: 0.30, height: 0.90 },
  G: 9.81,                       // m/s^2

  // Fluid properties (correcting manual's printed kg/cm^3 typo -> specific gravity & SI density)
  DEFAULT_TEMP_C: 20,
  WATER_DENSITY_20C: 998.2,      // kg/m^3
  MERCURY_DENSITY_20C: 13546,    // kg/m^3 (~13.6 SG)
  MERCURY_SG_DEFAULT: 13.6,
  WATER_SG_DEFAULT: 1.0,
  WATER_PROPS_TABLE: [
    { tempC: 10, rho: 999.7, mu: 0.001307 },
    { tempC: 15, rho: 999.1, mu: 0.001138 },
    { tempC: 20, rho: 998.2, mu: 0.001002 },
    { tempC: 25, rho: 997.0, mu: 0.000890 },
    { tempC: 30, rho: 995.6, mu: 0.000798 },
    { tempC: 40, rho: 992.2, mu: 0.000653 },
  ],

  // Manometer geometry (equal-bore U-tube, 0..30 cm graduated scale)
  MANOMETER_BASELINE_CM: 15.0,
  MANOMETER_SCALE_MAX_CM: 30.0,

  // Assumed simulation calibration parameter (NOT from manual)
  ASSUMED_REFERENCE_CD: 0.62,
  MAX_FLOW_M3S: 0.0010,          // 1.0 L/s (1000 cm^3/s) at 100% valve opening

  STORAGE_KEY: 'orifice_observations_v1',
};
