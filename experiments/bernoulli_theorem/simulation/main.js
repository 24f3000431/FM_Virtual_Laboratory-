// Main controller for Bernoulli's Theorem interactive simulation.
(function () {
  const C = window.BernoulliConfig;
  const G = window.BernoulliGeometry;
  const P = window.BernoulliPhysics;
  const Ctrl = window.BernoulliControls;
  const Charts = window.BernoulliCharts;
  const Obs = window.BernoulliObservations;

  const el = (id) => document.getElementById(id);

  const sim = {
    powerOn: false,
    pumpOn: false,
    bypassValvePct: 100,
    gateValvePct: 0,
    tempC: C.DEFAULT_TEMP_C,
    widthM: C.CHANNEL_WIDTH_M,
    stations: G.cloneDefaultStations(),
    headLossFactor: C.DEFAULT_HEAD_LOSS_FACTOR,
    fluctuationM: C.DEFAULT_FLUCTUATION_M,
    supplyHeadM: 0,
    stability: 0,
    selectedIdx: 5, // default T6 (Throat)
    measuring: false,
    completedTrial: false,
    phase: 0,
  };

  const meas = window.BernoulliMeasurement.create({
    tankAreaM2: C.MEASURING_TANK_AREA_M2,
    targetRiseM: C.PRESCRIBED_RISE_M,
  });

  const apparatus = window.BernoulliApparatus.create(el('apparatusSvg'), (idx) => {
    sim.selectedIdx = idx;
    syncAll();
  });

  // Controls DOM
  const statusStrip = el('statusStrip'), stepBadge = el('stepBadge'), stepText = el('stepText');
  const powerBtn = el('powerBtn'), pumpBtn = el('pumpBtn');
  const bypassSlider = el('bypassSlider'), bypassVal = el('bypassVal');
  const gateSlider = el('gateSlider'), gateVal = el('gateVal');
  const tempSlider = el('tempSlider'), tempVal = el('tempVal');
  const lossSlider = el('lossSlider'), lossVal = el('lossVal');
  const fluctSlider = el('fluctSlider'), fluctVal = el('fluctVal');
  const widthInput = el('widthInput'), throatHeightInput = el('throatHeightInput'), resetGeomBtn = el('resetGeomBtn');
  const rhoDisp = el('rhoDisp'), muDisp = el('muDisp');

  // Measurement DOM
  const swDisplay = el('swDisplay'), tankRiseDisplay = el('tankRiseDisplay'), tankVolDisplay = el('tankVolDisplay');
  const startBtn = el('startBtn'), stopBtn = el('stopBtn'), resetMeasBtn = el('resetMeasBtn'), saveObsBtn = el('saveObsBtn');
  const resetExpBtn = el('resetExpBtn'), measMsg = el('measMsg');

  // Dashboard DOM
  const dashQ = el('dashQ'), dashStn = el('dashStn'), dashV = el('dashV');
  const dashHp = el('dashHp'), dashHv = el('dashHv'), dashHz = el('dashHz');
  const dashH = el('dashH'), dashMeanH = el('dashMeanH'), dashVarH = el('dashVarH');
  const stagReadout = el('stagReadout'), compareSummary = el('compareSummary');

  // Charts & Table DOM
  const gPressure = el('gPressure'), gVelocity = el('gVelocity'), gTotal = el('gTotal');
  const stationTableBody = el('stationTableBody'), savedTrialsBody = el('savedTrialsBody');
  const exportCsvBtn = el('exportCsvBtn'), clearTrialsBtn = el('clearTrialsBtn');

  function flash(text, type) {
    measMsg.textContent = text;
    measMsg.className = 'msg-inline show ' + (type || 'warn');
    clearTimeout(measMsg._t);
    measMsg._t = setTimeout(() => measMsg.classList.remove('show'), 3600);
  }

  function updateSliderFill(slider, val) {
    const min = Number(slider.min || 0), max = Number(slider.max || 100);
    slider.style.setProperty('--fill', (((val - min) / (max - min)) * 100) + '%');
  }

  function syncAll() {
    powerBtn.textContent = sim.powerOn ? 'ON' : 'OFF';
    powerBtn.classList.toggle('on', sim.powerOn);
    pumpBtn.textContent = sim.pumpOn ? 'ON' : 'OFF';
    pumpBtn.classList.toggle('on', sim.pumpOn);
    pumpBtn.disabled = !sim.powerOn;

    bypassSlider.disabled = !sim.pumpOn;
    gateSlider.disabled = !sim.pumpOn;

    const props = P.getWaterProperties(sim.tempC);
    rhoDisp.textContent = props.rho.toFixed(1) + ' kg/m³';
    muDisp.textContent = (props.mu * 1000).toFixed(3) + ' mPa·s';

    const Q = P.computeFlowRate({
      pumpOn: sim.pumpOn,
      supplyHeadM: sim.supplyHeadM,
      gateValvePct: sim.gateValvePct,
      bypassValvePct: sim.bypassValvePct,
    });

    const profile = P.computeChannelProfile({
      Q,
      stations: sim.stations,
      widthM: sim.widthM,
      headLossFactor: sim.headLossFactor,
      baseTotalHeadM: 0.36,
    });

    meas.setDischarge(Q);
    const mState = meas.getState();
    sim.measuring = mState.running;

    // SVG Apparatus
    apparatus.build(profile.stations, sim.selectedIdx, profile, {
      Q,
      pumpOn: sim.pumpOn,
      bypassPct: sim.bypassValvePct,
      gatePct: sim.gateValvePct,
      fluctuationM: sim.fluctuationM,
      phase: sim.phase,
      measState: mState,
    });

    // Live Dashboard (Region C)
    const sel = profile.stations[sim.selectedIdx];
    dashQ.textContent = Q > 0 ? Q.toExponential(3) : '0.000';
    dashStn.textContent = `${sel.tube} (${sel.zone})`;
    dashV.textContent = sel.velocityMS.toFixed(3);
    dashHp.textContent = sel.pressureHeadM.toFixed(4);
    dashHv.textContent = sel.velocityHeadM.toFixed(4);
    dashHz.textContent = sel.elevationHeadM.toFixed(3);
    dashH.textContent = sel.totalHeadM.toFixed(4);
    dashMeanH.textContent = profile.summary.meanH.toFixed(4);
    dashVarH.textContent = `${profile.summary.variationM.toFixed(4)} m (${profile.summary.variationPct.toFixed(2)}%)`;
    stagReadout.textContent = `${sel.stagnationHeadM.toFixed(4)} m (hp + hv)`;

    const inlet = profile.stations[0], throat = profile.stations[5], outlet = profile.stations[10];
    compareSummary.innerHTML =
      `<b>Inlet (${inlet.tube}):</b> v=${inlet.velocityMS.toFixed(2)} m/s, h<sub>p</sub>=${inlet.pressureHeadM.toFixed(3)} m &nbsp;|&nbsp; ` +
      `<b>Throat (${throat.tube}):</b> v=${throat.velocityMS.toFixed(2)} m/s, h<sub>p</sub>=${throat.pressureHeadM.toFixed(3)} m &nbsp;|&nbsp; ` +
      `<b>Outlet (${outlet.tube}):</b> v=${outlet.velocityMS.toFixed(2)} m/s, h<sub>p</sub>=${outlet.pressureHeadM.toFixed(3)} m (Loss: ${profile.summary.totalLossM.toFixed(4)} m)`;

    // Measurement UI
    swDisplay.textContent = mState.elapsedS.toFixed(1) + ' s';
    tankRiseDisplay.textContent = mState.levelMM.toFixed(1) + ' mm';
    tankVolDisplay.textContent = mState.volumeL.toFixed(2) + ' L';

    startBtn.disabled = mState.running || Q <= 0;
    stopBtn.disabled = !mState.running;
    resetMeasBtn.disabled = mState.running || (mState.levelM === 0 && mState.elapsedS === 0);
    saveObsBtn.disabled = mState.running || mState.levelM <= 0 || mState.elapsedS <= 0;

    // Live Station Table (all 11 tubes)
    stationTableBody.innerHTML = profile.stations.map((s, idx) => `
      <tr class="${idx === sim.selectedIdx ? 'sel-row' : ''}" data-idx="${idx}" style="cursor:pointer;">
        <td><b>${s.tube}</b></td>
        <td>${s.heightM.toFixed(3)}</td>
        <td>${s.areaM2.toExponential(2)}</td>
        <td>${s.pressureHeadM.toFixed(4)}</td>
        <td>${s.velocityMS.toFixed(3)}</td>
        <td>${s.velocityHeadM.toFixed(4)}</td>
        <td>${s.elevationHeadM.toFixed(3)}</td>
        <td><b>${s.totalHeadM.toFixed(4)}</b></td>
      </tr>`).join('');

    stationTableBody.querySelectorAll('tr').forEach((tr) => {
      tr.addEventListener('click', () => {
        sim.selectedIdx = Number(tr.dataset.idx);
        syncAll();
      });
    });

    // 3 Live Energy Charts
    Charts.renderAll({ pressure: gPressure, velocity: gVelocity, total: gTotal }, profile.stations, sim.selectedIdx);

    // State banner
    const st = Ctrl.deriveState(sim);
    const guide = Ctrl.getGuidance(st);
    stepBadge.textContent = guide.badge;
    stepText.innerHTML = guide.text;
    statusStrip.classList.toggle('done', guide.done);

    return { Q, profile, mState };
  }

  function renderSavedTrials() {
    const trials = Obs.loadTrials();
    if (trials.length === 0) {
      savedTrialsBody.innerHTML = '<tr><td colspan="7" style="color:var(--muted); font-style:italic; padding:14px;">No trials saved yet. Collect water and click "Save Observation".</td></tr>';
      return;
    }
    savedTrialsBody.innerHTML = trials.map((t, idx) => `
      <tr>
        <td>${t.trialNo}</td>
        <td>${Number(t.volumeL).toFixed(2)} L</td>
        <td>${Number(t.timeS).toFixed(2)} s</td>
        <td>${Number(t.dischargeM3s).toExponential(3)}</td>
        <td>${Number(t.meanTotalHeadM).toFixed(4)} m</td>
        <td>${Number(t.variationPct).toFixed(2)}%</td>
        <td><button class="mini-btn del" data-del="${idx}">✕</button></td>
      </tr>`).join('');

    savedTrialsBody.querySelectorAll('[data-del]').forEach((btn) => {
      btn.addEventListener('click', () => {
        Obs.deleteTrial(Number(btn.dataset.del));
        renderSavedTrials();
      });
    });
  }

  // Event listeners
  powerBtn.addEventListener('click', () => {
    sim.powerOn = !sim.powerOn;
    if (!sim.powerOn) { sim.pumpOn = false; meas.stop(); }
    syncAll();
  });

  pumpBtn.addEventListener('click', () => {
    if (!sim.powerOn) return;
    sim.pumpOn = !sim.pumpOn;
    if (!sim.pumpOn) meas.stop();
    syncAll();
  });

  bypassSlider.addEventListener('input', () => {
    sim.bypassValvePct = Number(bypassSlider.value);
    bypassVal.textContent = sim.bypassValvePct + '%';
    updateSliderFill(bypassSlider, sim.bypassValvePct);
    syncAll();
  });

  gateSlider.addEventListener('input', () => {
    sim.gateValvePct = Number(gateSlider.value);
    gateVal.textContent = sim.gateValvePct + '%';
    updateSliderFill(gateSlider, sim.gateValvePct);
    sim.stability = Math.min(sim.stability, 0.5);
    syncAll();
  });

  tempSlider.addEventListener('input', () => {
    sim.tempC = Number(tempSlider.value);
    tempVal.textContent = sim.tempC + ' °C';
    updateSliderFill(tempSlider, sim.tempC);
    syncAll();
  });

  lossSlider.addEventListener('input', () => {
    sim.headLossFactor = Number(lossSlider.value) / 100;
    lossVal.textContent = sim.headLossFactor.toFixed(2);
    updateSliderFill(lossSlider, Number(lossSlider.value));
    syncAll();
  });

  fluctSlider.addEventListener('input', () => {
    sim.fluctuationM = Number(fluctSlider.value) / 1000;
    fluctVal.textContent = `±${fluctSlider.value} mm`;
    updateSliderFill(fluctSlider, Number(fluctSlider.value));
    syncAll();
  });

  widthInput.addEventListener('change', () => {
    const w = Number(widthInput.value);
    if (w >= 0.02 && w <= 0.15) sim.widthM = w;
    else widthInput.value = sim.widthM;
    syncAll();
  });

  throatHeightInput.addEventListener('change', () => {
    const h = Number(throatHeightInput.value);
    if (h >= 0.01 && h <= 0.045) {
      sim.stations[5].heightM = h;
      syncAll();
    } else {
      throatHeightInput.value = sim.stations[5].heightM;
    }
  });

  resetGeomBtn.addEventListener('click', () => {
    sim.widthM = C.CHANNEL_WIDTH_M;
    sim.stations = G.cloneDefaultStations();
    widthInput.value = sim.widthM;
    throatHeightInput.value = sim.stations[5].heightM;
    flash('Geometry reset to manual width (0.05 m) and default 11-station profile.', 'ok');
    syncAll();
  });

  startBtn.addEventListener('click', () => {
    const res = meas.start();
    if (!res.ok) { flash(res.reason, 'warn'); return; }
    sim.completedTrial = false;
    syncAll();
  });

  stopBtn.addEventListener('click', () => {
    meas.stop();
    const m = meas.getState();
    sim.completedTrial = m.levelM > 0 && m.elapsedS > 0;
    syncAll();
  });

  resetMeasBtn.addEventListener('click', () => {
    meas.reset();
    sim.completedTrial = false;
    syncAll();
  });

  saveObsBtn.addEventListener('click', () => {
    const m = meas.getState();
    if (m.elapsedS <= 0 || m.levelM <= 0) {
      flash('Invalid measurement: time and tank rise must be > 0.', 'warn');
      return;
    }
    const measuredQ = P.dischargeFromTank(m.levelM, m.elapsedS, C.MEASURING_TANK_AREA_M2);
    const prof = P.computeChannelProfile({
      Q: measuredQ,
      stations: sim.stations,
      widthM: sim.widthM,
      headLossFactor: sim.headLossFactor,
      baseTotalHeadM: 0.36,
    });
    Obs.addTrial({
      volumeL: m.volumeL,
      riseM: m.levelM,
      timeS: m.elapsedS,
      dischargeM3s: measuredQ,
      tempC: sim.tempC,
      meanTotalHeadM: prof.summary.meanH,
      variationPct: prof.summary.variationPct,
      totalLossM: prof.summary.totalLossM,
      stations: prof.stations,
    });
    renderSavedTrials();
    flash(`Saved 11-station trial (Q = ${measuredQ.toExponential(3)} m³/s).`, 'ok');
    meas.reset();
    sim.completedTrial = false;
    syncAll();
  });

  resetExpBtn.addEventListener('click', () => {
    sim.powerOn = false; sim.pumpOn = false;
    sim.bypassValvePct = 100; sim.gateValvePct = 0;
    sim.supplyHeadM = 0; sim.stability = 0;
    bypassSlider.value = 100; bypassVal.textContent = '100%';
    gateSlider.value = 0; gateVal.textContent = '0%';
    meas.reset();
    sim.completedTrial = false;
    updateSliderFill(bypassSlider, 100);
    updateSliderFill(gateSlider, 0);
    syncAll();
  });

  exportCsvBtn.addEventListener('click', () => {
    if (!Obs.downloadCSV(Obs.loadTrials(), 'Bernoulli_Experiment_Observations.csv')) {
      flash('No saved trials to export.', 'warn');
    }
  });

  clearTrialsBtn.addEventListener('click', () => {
    if (Obs.loadTrials().length === 0) return;
    if (window.confirm('Clear all saved Bernoulli trials?')) {
      Obs.clearAll();
      renderSavedTrials();
    }
  });

  // 15 Hz simulation loop
  setInterval(() => {
    sim.phase += 1;
    if (sim.pumpOn) {
      sim.supplyHeadM = Math.min(0.38, sim.supplyHeadM + 0.02);
      if (sim.gateValvePct > 0) sim.stability = Math.min(1, sim.stability + 0.03);
    } else {
      sim.supplyHeadM = Math.max(0, sim.supplyHeadM - 0.03);
      sim.stability = 0;
    }

    const hitCap = meas.tick(performance.now());
    if (hitCap) {
      sim.completedTrial = true;
      flash('Measuring tank reached capacity — stopwatch stopped.', 'warn');
    }
    syncAll();
  }, 66);

  // Init
  updateSliderFill(bypassSlider, 100);
  updateSliderFill(gateSlider, 0);
  updateSliderFill(tempSlider, 20);
  updateSliderFill(lossSlider, 15);
  updateSliderFill(fluctSlider, 2);
  renderSavedTrials();
  syncAll();
})();
