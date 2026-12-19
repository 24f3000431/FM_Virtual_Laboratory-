// Configuration for Minor Losses in Pipe Fittings.
// Clearly separates manual-printed defaults from assumed configurable simulation defaults.
window.MinorLossesConfig = {
  // Manual-printed pipe dimensions (verify against physical rig)
  MAIN_PIPE_DIAMETER_M: 0.015,     // 15 mm
  LARGE_PIPE_DIAMETER_M: 0.025,    // 25 mm
  MERCURY_SG: 13.6,
  WATER_SG: 1.0,
  SG_FACTOR: 12.6,                 // (13.6 / 1.0) - 1
  G: 9.81,                         // m/s^2

  // Assumed configurable collecting tank dimensions (not specified in manual)
  ASSUMED_TANK_L_M: 0.30,
  ASSUMED_TANK_W_M: 0.30,
  ASSUMED_TANK_AREA_M2: 0.09,      // 900 cm^2

  // Manometer scale (equal-bore U-tube)
  MANOMETER_BASELINE_CM: 15.0,
  MANOMETER_MAX_CM: 30.0,
  MAX_FLOW_M3S: 0.00075,           // 750 cm^3/s max circuit flow

  // Six fittings from page 1 of manual (with configurable reference K assumptions)
  FITTINGS: [
    {
      id: 'large_bend',
      name: 'Large Bend',
      type: 'constant',
      d1M: 0.015,
      d2M: 0.015,
      refK: 0.35,
      refVelocityLabel: '15 mm pipe velocity (V)',
      desc: 'Large-radius 90° bend; gradual change in direction produces moderate secondary flow.',
    },
    {
      id: 'gate_valve',
      name: 'Gate Valve',
      type: 'constant',
      d1M: 0.015,
      d2M: 0.015,
      refK: 0.30, // scales dynamically with gate opening in physics.js
      refVelocityLabel: 'Main 15 mm pipe velocity (V)',
      desc: 'Movable gate perpendicular to flow; resistance rises sharply as gate closes.',
    },
    {
      id: 'sudden_enlargement',
      name: 'Sudden Enlargement',
      type: 'enlargement',
      d1M: 0.015, // upstream smaller pipe
      d2M: 0.025, // downstream larger pipe
      refK: 1.00, // Borda-Carnot convention
      refVelocityLabel: 'Velocity difference (V₁ − V₂) per manual',
      desc: 'Abrupt 15 mm → 25 mm expansion; jet separates and forms recirculation eddies.',
    },
    {
      id: 'globe_valve',
      name: 'Globe Valve',
      type: 'constant',
      d1M: 0.015,
      d2M: 0.015,
      refK: 6.20,
      refVelocityLabel: 'Main 15 mm pipe velocity (V)',
      desc: 'Internal S-shaped flow path and seat constriction cause high local energy loss.',
    },
    {
      id: 'sudden_contraction',
      name: 'Sudden Contraction',
      type: 'contraction',
      d1M: 0.025, // upstream larger pipe
      d2M: 0.015, // downstream smaller pipe
      refK: 0.36,
      refVelocityLabel: 'Smaller downstream 15 mm pipe velocity (V_small)',
      desc: 'Abrupt 25 mm → 15 mm contraction; streamlines form a vena contracta.',
    },
    {
      id: 'small_bend',
      name: 'Small Bend',
      type: 'constant',
      d1M: 0.015,
      d2M: 0.015,
      refK: 0.85,
      refVelocityLabel: '15 mm pipe velocity (V)',
      desc: 'Tight-radius 90° bend; sharper curvature creates stronger separation than Large Bend.',
    },
  ],

  STORAGE_KEY: 'minor_losses_observations_v1',
};
