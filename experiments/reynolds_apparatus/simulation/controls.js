// Coherent state machine for the Reynolds Apparatus simulation.
// Enforces logical dependencies: OFF -> POWERED -> PUMP_RUNNING -> WATER_FLOWING -> STABLE_HEAD -> DYE_INJECTED -> MEASURING -> COMPLETED
window.ReynoldsControls = (function () {
  function deriveState(raw) {
    if (!raw.powerOn) return 'OFF';
    if (!raw.pumpOn) return 'POWERED';
    if (raw.measuring) return 'MEASURING';
    if (raw.completedTrial) return 'COMPLETED';
    if (raw.headLevel >= 0.88 && raw.outletValvePct > 0 && raw.dyeOn) return 'DYE_INJECTED';
    if (raw.headLevel >= 0.88) return 'STABLE_HEAD';
    if (raw.supplyValvePct > 0 || raw.headLevel > 0.05) return 'WATER_FLOWING';
    return 'PUMP_RUNNING';
  }

  function getGuidance(state, raw) {
    switch (state) {
      case 'OFF':
        return { badge: 'OFF', text: 'Switch <strong>Main Power</strong> ON (180–230 V nominal) to energize the rig.', done: false };
      case 'POWERED':
        return { badge: 'POWERED', text: 'Turn the <strong>Centrifugal Pump</strong> ON to begin water circulation.', done: false };
      case 'PUMP_RUNNING':
        return { badge: 'PUMP ON', text: 'Open the <strong>Water Supply Valve</strong> (and partially close Bypass Valve) to fill the Constant Head Tank.', done: false };
      case 'WATER_FLOWING':
        return { badge: 'FILLING', text: 'Waiting for the <strong>Constant Head Tank</strong> to reach overflow stability…', done: false };
      case 'STABLE_HEAD':
        if (raw.outletValvePct <= 0) {
          return { badge: 'STABLE HEAD', text: 'Head is stable. Open the <strong>Outlet Control Valve</strong> and enable <strong>Dye Injection</strong>.', done: false };
        }
        return { badge: 'STABLE HEAD', text: 'Enable <strong>Dye Injection</strong> to visualize the streamline inside the glass tube.', done: false };
      case 'DYE_INJECTED':
        return { badge: 'DYE ACTIVE', text: 'Observe the dye filament, select <strong>Observed Flow</strong>, then click <strong>Start Collection</strong> to measure discharge.', done: true };
      case 'MEASURING':
        return { badge: 'MEASURING', text: 'Stopwatch running &amp; cylinder filling — click <strong>Stop Collection</strong> when ready.', done: false };
      case 'COMPLETED':
        return { badge: 'READY TO LOG', text: 'Measurement captured! Click <strong>Save Observation</strong> to record this trial.', done: true };
      default:
        return { badge: 'READY', text: 'Operate controls to run the experiment.', done: false };
    }
  }

  return { deriveState, getGuidance };
})();
