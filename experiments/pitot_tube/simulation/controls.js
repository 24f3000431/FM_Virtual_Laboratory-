// State machine for Pitot Tube apparatus.
window.PitotControls = (function () {
  function deriveState(raw) {
    if (!raw.powerOn) return 'OFF';
    if (!raw.pumpOn) return 'POWERED';
    if (raw.measuring) return 'MEASURING';
    if (raw.completedTrial) return 'COMPLETED';
    if (raw.valvePct <= 0) return 'PUMP_RUNNING';
    if (raw.stability < 0.9) return 'STABILIZING';
    if (raw.pressureConfirmed) return 'READY_TO_MEASURE';
    return 'READY_TO_READ';
  }

  function getGuidance(state, arrShortName) {
    switch (state) {
      case 'OFF':
        return { badge: 'OFF', text: 'Switch <strong>Main Power</strong> ON to energize the Pitot Tube rig.', done: false };
      case 'POWERED':
        return { badge: 'POWERED', text: 'Turn the <strong>Centrifugal Pump</strong> ON to circulate water.', done: false };
      case 'PUMP_RUNNING':
        return { badge: 'PUMP ON', text: 'Open the <strong>Flow-Control Valve</strong> to establish flow past the Pitot probe.', done: false };
      case 'STABILIZING':
        return { badge: 'STABILIZING', text: `Stabilizing pressure readings for <strong>${arrShortName}</strong>…`, done: false };
      case 'READY_TO_READ':
        return { badge: 'READ PRESSURE', text: 'Read <strong>h₁</strong> &amp; <strong>h₂</strong> from the graduated scale, enter them, and click <strong>Record Readings</strong>.', done: false };
      case 'READY_TO_MEASURE':
        return { badge: 'READY', text: 'Pressure recorded! Click <strong>Start Collection</strong> to time the 10 cm collecting-tank rise.', done: true };
      case 'MEASURING':
        return { badge: 'MEASURING', text: 'Collecting tank filling &amp; stopwatch running — click <strong>Stop</strong> at 10 cm (or anytime).', done: false };
      case 'COMPLETED':
        return { badge: 'COMPLETE', text: 'Measurement captured! Click <strong>Save Observation</strong> to log this trial.', done: true };
      default:
        return { badge: 'READY', text: 'Operate controls to run the Pitot Tube experiment.', done: false };
    }
  }

  return { deriveState, getGuidance };
})();
