// Configurable simulation defaults for Metacentric Height Experiment.
// Dimensions are clearly labeled simulation assumptions (manual omits numerical dimensions).
window.MetacentricConfig = {
  PONTOON_LENGTH_M: 0.40,       // Longitudinal length L (m)
  PONTOON_WIDTH_M: 0.30,        // Transverse beam B_w across which heel occurs (m)
  PONTOON_DEPTH_M: 0.16,        // Pontoon hull depth D_p (m)
  PONTOON_MASS_KG: 4.50,        // Pontoon hull mass m_p (kg)
  PONTOON_CG_Z_M: 0.08,         // Hull CG height above keel (m)

  HORIZ_WEIGHT_KG: 0.30,        // Horizontal sliding weight w (kg)
  HORIZ_WEIGHT_Z_M: 0.18,       // Height of horizontal rail above keel (m)
  HORIZ_TRAVEL_MAX_M: 0.14,     // +/- 14 cm travel from centreline

  VERT_WEIGHT_KG: 1.20,         // Vertical sliding weight m_v (kg)
  VERT_Z_MIN_M: 0.04,           // Lowest vertical weight position above keel (m)
  VERT_Z_MAX_M: 0.58,           // Highest vertical weight position above keel (m)
  VERT_Z_DEFAULT_M: 0.12,       // Default vertical weight position (m)

  WATER_DENSITY_KG_M3: 1000.0,  // Fresh water density rho (kg/m^3)
  G: 9.81,                      // Gravitational acceleration (m/s^2)

  NEUTRAL_GM_TOL_M: 0.002,      // +/- 2 mm tolerance for Neutral equilibrium
  SMALL_ANGLE_LIMIT_DEG: 15.0,  // Small-angle metacentric theory validity limit
  MAX_HEEL_DISPLAY_DEG: 25.0,   // Physical/indicator display limit

  STORAGE_KEY: 'metacentric_observations_v1',
};
