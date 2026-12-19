// State machine & Guided Mode for Minor Losses in Pipe Fittings.
window.MinorLossesControls = (function () {
  function deriveState(raw) {
    if (!raw.powerOn) return 'OFF';
    if (!raw.pumpOn) return 'POWERED';
    if (raw.measuring) return 'MEASURING';
    if (raw.completedTrial) return 'MEASUREMENT_COMPLETED';
    if (raw.flowValvePct <= 0) return 'PUMP_RUNNING';
    if (!raw.tapsOpen) return 'WATER_FLOWING';
    if (raw.stability < 0.5) return 'FLOW_STABILIZING';
    if (raw.stability < 0.95) return 'MANOMETER_STABILIZING';
    if (raw.manometerConfirmed) return 'READY_TO_MEASURE';
    return 'STEADY_FLOW';
  }

  function getGuidance(state, fittingName) {
    switch (state) {
      case 'OFF':
        return { badge: 'OFF', text: 'Switch <strong>Main Power</strong> ON to energize the pipe circuit.', done: false };
      case 'POWERED':
        return { badge: 'POWERED', text: 'Turn the <strong>Centrifugal Pump</strong> ON to circulate water.', done: false };
      case 'PUMP_RUNNING':
        return { badge: 'PUMP ON', text: 'Open the <strong>Flow-Control Valve</strong> to establish steady water flow.', done: false };
      case 'WATER_FLOWING':
        return { badge: 'OPEN TAPS', text: `Open the pressure taps for <strong>${fittingName}</strong> to connect the mercury manometer.`, done: false };
      case 'FLOW_STABILIZING':
      case 'MANOMETER_STABILIZING':
        return { badge: 'STABILIZING', text: `Stabilizing flow and mercury levels across <strong>${fittingName}</strong>…`, done: false };
      case 'STEADY_FLOW':
        return { badge: 'READ MANOMETER', text: 'Read <strong>h₁</strong> &amp; <strong>h₂</strong> on the graduated scale, enter them, and click <strong>Record Readings</strong>.', done: false };
      case 'READY_TO_MEASURE':
        return { badge: 'READY', text: 'Manometer recorded! Click <strong>Start Collection</strong> to time collecting-tank rise.', done: true };
      case 'MEASURING':
        return { badge: 'MEASURING', text: 'Stopwatch running &amp; collecting tank filling — click <strong>Stop</strong> when ready.', done: false };
      case 'MEASUREMENT_COMPLETED':
        return { badge: 'COMPLETE', text: 'Collection complete! Click <strong>Save Trial</strong> to log this observation.', done: true };
      default:
        return { badge: 'READY', text: 'Operate controls to test each pipe fitting.', done: false };
    }
  }

  return { deriveState, getGuidance };
})();
