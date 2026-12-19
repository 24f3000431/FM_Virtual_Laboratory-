// Observation & Results page controller for Bernoulli's Theorem.
(function () {
  const C = window.BernoulliConfig;
  const G = window.BernoulliGeometry;
  const P = window.BernoulliPhysics;
  const Charts = window.BernoulliCharts;
  const Obs = window.BernoulliObservations;

  const el = (id) => document.getElementById(id);
  const manRiseMM = el('manRiseMM'), manTimeS = el('manTimeS'), addTrialBtn = el('addTrialBtn');
  const exportCsvBtn = el('exportCsvBtn'), clearAllBtn = el('clearAllBtn'), obsMsg = el('obsMsg');
  const trialSelect = el('trialSelect'), obsTableBody = el('obsTableBody');
  const gPressure = el('obsGPressure'), gVelocity = el('obsGVelocity'), gTotal = el('obsGTotal');

  const statQ = el('statQ'), statTrials = el('statTrials'), statMeanH = el('statMeanH'), statVarH = el('statVarH');
  const statLoss = el('statLoss'), verificationBox = el('verificationBox');

  function flash(msg, cls) {
    obsMsg.textContent = msg;
    obsMsg.className = 'msg-inline show ' + cls;
    clearTimeout(obsMsg._t);
    obsMsg._t = setTimeout(() => obsMsg.classList.remove('show'), 3600);
  }

  function renderAll() {
    const trials = Obs.loadTrials();
    statTrials.textContent = trials.length;

    if (trials.length === 0) {
      trialSelect.innerHTML = '<option value="">No trials recorded</option>';
      obsTableBody.innerHTML = '<tr><td colspan="10" style="color:var(--muted); font-style:italic; padding:18px;">No trials saved yet. Run the Simulation or add a manual collection trial above.</td></tr>';
      statQ.textContent = '—'; statMeanH.textContent = '—'; statVarH.textContent = '—'; statLoss.textContent = '—';
      verificationBox.innerHTML = '<b>Verification Status:</b> Pending experimental data. Record at least one trial to evaluate total-head conservation.';
      Charts.renderAll({ pressure: gPressure, velocity: gVelocity, total: gTotal }, G.cloneDefaultStations().map((s) => ({
        ...s, pressureHeadM: 0, velocityHeadM: 0, totalHeadM: 0, idealTotalHeadM: 0,
      })), -1);
      return;
    }

    const prevIdx = Number(trialSelect.value);
    trialSelect.innerHTML = trials.map((t, i) => `<option value="${i}">Trial ${t.trialNo} (Q = ${Number(t.dischargeM3s).toExponential(2)} m³/s, t = ${Number(t.timeS).toFixed(1)} s)</option>`).join('');
    const activeIdx = prevIdx >= 0 && prevIdx < trials.length ? prevIdx : trials.length - 1;
    trialSelect.value = String(activeIdx);

    const tr = trials[activeIdx];
    const stations = tr.stations || [];

    obsTableBody.innerHTML = stations.map((s) => `
      <tr>
        <td>${tr.trialNo}</td>
        <td><b>${s.tube}</b></td>
        <td>${Number(s.pressureHeadM).toFixed(4)}</td>
        <td>${Number(s.heightM).toFixed(3)}</td>
        <td>${Number(s.areaM2).toExponential(2)}</td>
        <td>${Number(s.velocityMS).toFixed(3)}</td>
        <td>${Number(s.velocityHeadM).toFixed(4)}</td>
        <td>${Number(s.elevationHeadM).toFixed(3)}</td>
        <td><b>${Number(s.totalHeadM).toFixed(4)}</b></td>
        <td style="color:var(--muted);">${Number(s.manualPrintedExprM).toFixed(4)}</td>
      </tr>`).join('');

    Charts.renderAll({ pressure: gPressure, velocity: gVelocity, total: gTotal }, stations, -1);

    const totalHeads = stations.map((s) => Number(s.totalHeadM));
    const maxH = Math.max(...totalHeads), minH = Math.min(...totalHeads);
    const meanH = totalHeads.reduce((a, b) => a + b, 0) / totalHeads.length;
    const varM = maxH - minH;
    const varPct = meanH > 0 ? (varM / meanH) * 100 : 0;
    const lossM = stations.length ? Number(stations[stations.length - 1].headLossM) : 0;

    statQ.textContent = Number(tr.dischargeM3s).toExponential(3) + ' m³/s';
    statMeanH.textContent = meanH.toFixed(4) + ' m';
    statVarH.textContent = `${varM.toFixed(4)} m (${varPct.toFixed(2)}%)`;
    statLoss.textContent = lossM.toFixed(4) + ' m';

    const withinTol = varPct <= C.VERIFICATION_TOLERANCE_PCT;
    verificationBox.innerHTML = withinTol
      ? `<b>Verification Result (Trial ${tr.trialNo}):</b> Total head varied by <b>${varM.toFixed(4)} m (${varPct.toFixed(2)}%)</b>, which is within the <b>${C.VERIFICATION_TOLERANCE_PCT}%</b> tolerance. These observations approximately support Bernoulli's theorem (with ${lossM.toFixed(4)} m cumulative apparatus head loss).`
      : `<b>Verification Result (Trial ${tr.trialNo}):</b> Total head varied by <b>${varM.toFixed(4)} m (${varPct.toFixed(2)}%)</b>, exceeding the <b>${C.VERIFICATION_TOLERANCE_PCT}%</b> ideal tolerance due to modeled friction/expansion losses (${lossM.toFixed(4)} m).`;
  }

  trialSelect.addEventListener('change', renderAll);

  addTrialBtn.addEventListener('click', () => {
    const riseM = Number(manRiseMM.value) / 1000;
    const timeS = Number(manTimeS.value);
    if (!(riseM > 0) || !(timeS > 0)) {
      flash('Enter positive values for water-level rise (mm) and time (s).', 'warn');
      return;
    }
    const Q = P.dischargeFromTank(riseM, timeS, C.MEASURING_TANK_AREA_M2);
    const prof = P.computeChannelProfile({
      Q,
      stations: G.cloneDefaultStations(),
      widthM: C.CHANNEL_WIDTH_M,
      headLossFactor: C.DEFAULT_HEAD_LOSS_FACTOR,
      baseTotalHeadM: 0.36,
    });
    Obs.addTrial({
      volumeL: riseM * C.MEASURING_TANK_AREA_M2 * 1000,
      riseM,
      timeS,
      dischargeM3s: Q,
      tempC: C.DEFAULT_TEMP_C,
      meanTotalHeadM: prof.summary.meanH,
      variationPct: prof.summary.variationPct,
      totalLossM: prof.summary.totalLossM,
      stations: prof.stations,
    });
    flash(`Added 11-station trial (Q = ${Q.toExponential(3)} m³/s).`, 'ok');
    renderAll();
  });

  exportCsvBtn.addEventListener('click', () => {
    if (!Obs.downloadCSV(Obs.loadTrials(), 'Bernoulli_Experiment_Observations.csv')) {
      flash('No observations available to export.', 'warn');
    }
  });

  clearAllBtn.addEventListener('click', () => {
    if (Obs.loadTrials().length === 0) return;
    if (window.confirm('Clear all saved Bernoulli trials?')) {
      Obs.clearAll();
      renderAll();
    }
  });

  renderAll();
})();
