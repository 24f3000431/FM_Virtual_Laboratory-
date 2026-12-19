// State machine for Orifice Meter apparatus.
// OFF -> POWERED -> PUMP_RUNNING -> WATER_FLOWING -> STABLE_FLOW -> MANOMETER_STABILIZING -> READY_TO_MEASURE -> MEASURING -> MEASUREMENT_COMPLETED
window.OrificeControls = (function () {
  function deriveState(raw) {
    if (!raw.powerOn) return 'OFF';
    if (!raw.pumpOn) return 'POWERED';
    if (raw.measuring) return 'MEASURING';
    if (raw.completedTrial) return 'MEASUREMENT_COMPLETED';
    if (raw.valvePct <= 0) return 'PUMP_RUNNING';
    if (raw.stability < 0.5) return 'WATER_FLOWING';
    if (raw.stability < 0.95) return 'MANOMETER_STABILIZING';
    if (raw.manometerConfirmed) return 'READY_TO_MEASURE';
    return 'STABLE_FLOW';
  }

  function getGuidance(state) {
    switch (state) {
      case 'OFF':
        return { badge: 'OFF', text: 'Switch <strong>Main Power</strong> ON to energize the Orifice Meter rig.', done: false };
      case 'POWERED':
        return { badge: 'POWERED', text: 'Turn the <strong>Centrifugal Pump</strong> ON to circulate water.', done: false };
      case 'PUMP_RUNNING':
        return { badge: 'PUMP ON', text: 'Open the <strong>Regulating Valve</strong> to establish flow across the orifice plate.', done: false };
      case 'WATER_FLOWING':
      case 'MANOMETER_STABILIZING':
        return { badge: 'STABILIZING', text: 'Stabilizing flow and differential mercury levels in the U-tube manometer…', done: false };
      case 'STABLE_FLOW':
        return { badge: 'READ MANOMETER', text: 'Read <strong>h₁</strong> and <strong>h₂</strong> on the graduated scale, enter them, and click <strong>Record Readings</strong>.', done: false };
      case 'READY_TO_MEASURE':
        return { badge: 'READY', text: 'Manometer recorded! Click <strong>Start</strong> on the stopwatch to collect water in the measuring tank.', done: true };
      case 'MEASURING':
        return { badge: 'MEASURING', text: 'Collecting water &amp; timing — click <strong>Stop</strong> when ready.', done: false };
      case 'MEASUREMENT_COMPLETED':
        return { badge: 'COMPLETE', text: 'Collection stopped! Click <strong>Save Observation</strong> to log this trial.', done: true };
      default:
        return { badge: 'READY', text: 'Operate controls to run the experiment.', done: false };
    }
  }

  return { deriveState, getGuidance };
})();
