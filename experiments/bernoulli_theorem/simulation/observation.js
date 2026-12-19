// Observation storage (sessionStorage) & CSV exporter for Bernoulli's Theorem (11 stations per trial).
window.BernoulliObservations = (function () {
  const C = window.BernoulliConfig;

  function loadTrials() {
    try {
      const raw = sessionStorage.getItem(C.STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch (_) {
      return [];
    }
  }

  function saveTrials(trials) {
    try {
      sessionStorage.setItem(C.STORAGE_KEY, JSON.stringify(trials));
    } catch (_) {
      // ignore storage errors
    }
  }

  function addTrial(trialObj) {
    const trials = loadTrials();
    const entry = { trialNo: trials.length + 1, ...trialObj };
    trials.push(entry);
    saveTrials(trials);
    return trials;
  }

  function deleteTrial(index) {
    const trials = loadTrials();
    trials.splice(index, 1);
    trials.forEach((t, i) => { t.trialNo = i + 1; });
    saveTrials(trials);
    return trials;
  }

  function clearAll() {
    saveTrials([]);
    return [];
  }

  function toCSV(trials) {
    const headers = [
      'Trial',
      'Tube',
      'Station Position (m)',
      'Channel Height (m)',
      'Channel Width (m)',
      'Cross-Sectional Area (m^2)',
      'Measured Pressure Head (m)',
      'Pressure Head P/(rho*g) (m)',
      'Discharge Q (m^3/s)',
      'Velocity v (m/s)',
      'Velocity Head v^2/(2g) (m)',
      'Elevation Head z (m)',
      'Total Head H (m)',
      'Head Loss (m)',
      'Measurement Time (s)',
      'Water Temperature (C)',
    ];
    const lines = [];
    trials.forEach((tr) => {
      (tr.stations || []).forEach((st) => {
        lines.push([
          tr.trialNo,
          st.tube,
          Number(st.xM).toFixed(3),
          Number(st.heightM).toFixed(4),
          Number(st.widthM).toFixed(4),
          Number(st.areaM2).toExponential(4),
          Number(st.pressureHeadM).toFixed(4),
          Number(st.pressureHeadM).toFixed(4),
          Number(tr.dischargeM3s).toExponential(4),
          Number(st.velocityMS).toFixed(4),
          Number(st.velocityHeadM).toFixed(4),
          Number(st.elevationHeadM).toFixed(4),
          Number(st.totalHeadM).toFixed(4),
          Number(st.headLossM).toFixed(4),
          Number(tr.timeS).toFixed(2),
          Number(tr.tempC).toFixed(1),
        ].join(','));
      });
    });
    return [headers.join(','), ...lines].join('\n');
  }

  function downloadCSV(trials, filename) {
    if (!trials || trials.length === 0) return false;
    const blob = new Blob([toCSV(trials)], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename || 'Bernoulli_Experiment_Observations.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    return true;
  }

  return { loadTrials, saveTrials, addTrial, deleteTrial, clearAll, toCSV, downloadCSV };
})();
