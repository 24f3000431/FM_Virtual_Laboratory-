// State machine for Bernoulli's Theorem apparatus.
// OFF -> POWERED -> PUMP_RUNNING -> WATER_CIRCULATING -> FLOW_STABILIZING -> STEADY_FLOW -> MEASURING -> COMPLETED
window.BernoulliControls = (function () {
  function deriveState(raw) {
    if (!raw.powerOn) return 'OFF';
    if (!raw.pumpOn) return 'POWERED';
    if (raw.measuring) return 'MEASURING';
    if (raw.completedTrial) return 'COMPLETED';
    if (raw.supplyHeadM <= 0.05 || raw.gateValvePct <= 0) return 'PUMP_RUNNING';
    if (raw.stability < 0.95) return raw.stability < 0.4 ? 'WATER_CIRCULATING' : 'FLOW_STABILIZING';
    return 'STEADY_FLOW';
  }

  function getGuidance(state) {
    switch (state) {
      case 'OFF':
        return { badge: 'OFF', text: 'Switch <strong>Main Power</strong> ON to energize the Bernoulli test rig.', done: false };
      case 'POWERED':
        return { badge: 'POWERED', text: 'Switch the <strong>Pump</strong> ON to start water circulation.', done: false };
      case 'PUMP_RUNNING':
        return { badge: 'PUMP ON', text: 'Open the <strong>Bypass Valve</strong> and adjust the <strong>Gate Valve</strong> to establish flow.', done: false };
      case 'WATER_CIRCULATING':
      case 'FLOW_STABILIZING':
        return { badge: 'STABILIZING', text: 'Allowing water levels in all <strong>11 piezometer tubes</strong> to stabilize…', done: false };
      case 'STEADY_FLOW':
        return { badge: 'STEADY FLOW', text: 'Observe T1–T11 &amp; Stagnation tube. Click <strong>Start Collection</strong> to time the 100 mm tank rise.', done: true };
      case 'MEASURING':
        return { badge: 'MEASURING', text: 'Stopwatch running &amp; measuring tank filling — click <strong>Stop</strong> at 100 mm rise (or anytime).', done: false };
      case 'COMPLETED':
        return { badge: 'MEASURED', text: 'Measurement captured! Click <strong>Save Observation</strong> to log all 11 stations.', done: true };
      default:
        return { badge: 'READY', text: 'Operate controls to run the Bernoulli experiment.', done: false };
    }
  }

  return { deriveState, getGuidance };
})();
