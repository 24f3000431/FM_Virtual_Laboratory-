// Configuration for Pitot Tube Experiment.
// Clearly separates manual procedure defaults from configurable simulation assumptions.
window.PitotConfig = {
  // Configurable apparatus defaults (not numerically fixed in manual)
  PIPE_DIAMETER_M: 0.025,          // 2.5 cm
  COLLECTING_TANK_AREA_M2: 0.09,   // 900 cm^2 (30 x 30 cm assumed default)
  PRESCRIBED_RISE_CM: 10.0,        // 10 cm rise from manual
  G: 9.81,                         // m/s^2
  DEFAULT_TEMP_C: 20,
  WATER_SG: 1.0,
  HEAVY_MANO_SG: 13.6,             // Mercury
  LIGHT_MANO_SG: 0.80,             // Lighter oil for inverted U-tube

  // Assumed simulation calibration coefficient (NOT from manual)
  ASSUMED_REFERENCE_PHI: 0.98,
  MAX_FLOW_M3S: 0.0014,            // 1400 cm^3/s max flow

  ARRANGEMENTS: [
    {
      id: 'arr1',
      name: 'Arrangement 1: Pitot Tube + Vertical Piezometer',
      shortName: 'Arr. 1 (Pitot + Piezometer)',
      defaultManometer: 'direct_piezometer',
      desc: 'Pitot tube measures total head (H_total); wall piezometer measures static head (H_static). Velocity head h = H_total − H_static.',
    },
    {
      id: 'arr2',
      name: 'Arrangement 2: Pitot Connected with Piezometer Tube',
      shortName: 'Arr. 2 (Connected Columns)',
      defaultManometer: 'direct_piezometer',
      desc: 'Educational schematic: Pitot and piezometer passages route total and static pressures into adjacent graduated columns for direct head comparison.',
    },
    {
      id: 'arr3',
      name: 'Arrangement 3: Pitot + Piezometer + Differential U-Tube',
      shortName: 'Arr. 3 (Separate Taps + U-Tube)',
      defaultManometer: 'heavy_utube',
      desc: 'Separate Pitot stagnation tap and wall static piezometer tap connected to a differential U-tube manometer.',
    },
    {
      id: 'arr4',
      name: 'Arrangement 4: Concentric Pitot-Static Tube',
      shortName: 'Arr. 4 (Pitot-Static Probe)',
      defaultManometer: 'heavy_utube',
      desc: 'Advanced concentric probe: inner stagnation passage + outer static ports connected to a differential manometer.',
    },
  ],

  MANOMETER_TYPES: {
    heavy_utube: {
      label: 'Conventional U-Tube (Heavier Fluid)',
      formulaText: 'h = x · (Sₘ / S_f − 1)',
    },
    inverted_utube: {
      label: 'Inverted U-Tube (Lighter Fluid)',
      formulaText: 'h = x · (1 − Sₘ / S_f)',
    },
    direct_piezometer: {
      label: 'Direct Piezometer Columns',
      formulaText: 'h = |h₁ − h₂| (H_total − H_static)',
    },
  },

  STORAGE_KEY: 'pitot_observations_v1',
};
