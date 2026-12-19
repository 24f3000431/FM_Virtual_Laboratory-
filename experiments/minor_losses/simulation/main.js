// Main controller for Minor Losses in Pipe Fittings interactive simulation.
(function () {
  const C = window.MinorLossesConfig;
  const P = window.MinorLossesPhysics;
  const Ctrl = window.MinorLossesControls;
  const Obs = window.MinorLossesObservations;
  const Charts = window.MinorLossesCharts;

  const el = (id) => document.getElementById(id);

  const sim = {
    powerOn: false,
    pumpOn: false,
    flowValvePct: 0,
    selectedFittingId: 'large_bend',
    tapsOpen: true,
    gateOpeningPct: 100,
    dMainM: C.MAIN_PIPE_DIAMETER_M,
    dLargeM: C.LARGE_PIPE_DIAMETER_M,
    tankAreaM2: C.ASSUMED_TANK_AREA_M2,
    sgFactor: C.SG_FACTOR,
    gVal: C.G,
    showScale: true,
    guidedMode: false,
    guidedStepIdx: 0,
    stability: 0,
    manometerConfirmed: false,
    recordedH1: null,
    recordedH2: null,
    recordedHpCm: null,
    measuring: false,
    completedTrial: false,
    phase: 0,
  };

  const meas = window.MinorLossesMeasurement.create({ tankAreaM2: C.ASSUMED_TANK_AREA_M2 });
  const apparatus = window.MinorLossesApparatus.create(el('apparatusSvg'), (id) => selectFitting(id));

  // DOM
  const statusStrip = el('statusStrip'), stepBadge = el('stepBadge'), stepText = el('stepText');
  const powerBtn = el('powerBtn'), pumpBtn = el('pumpBtn');
  const flowSlider = el('flowSlider'), flowVal = el('flowVal'), resetFlowBtn = el('resetFlowBtn');
  const gateOpenSlider = el('gateOpenSlider'), gateOpenVal = el('gateOpenVal');
  const fittingSelect = el('fittingSelect'), tapsBtn = el('tapsBtn'), activeFittingBadge = el('activeFittingBadge');
  const fittingInfoBox = el('fittingInfoBox');

  const guidedToggleBtn = el('guidedToggleBtn'), guidedBox = el('guidedBox'), guidedProgress = el('guidedProgress'), guidedPrompt = el('guidedPrompt'), skipFittingBtn = el('skipFittingBtn');

  const scaleToggleBtn = el('scaleToggleBtn'), checkRefBtn = el('checkRefBtn'), refReadout = el('refReadout');
  const h1Input = el('h1Input'), h2Input = el('h2Input'), recordManBtn = el('recordManBtn'), calcHeadBtn = el('calcHeadBtn'), manCalcDisp = el('manCalcDisp');

  const swDisplay = el('swDisplay'), initLvlDisp = el('initLvlDisp'), finalLvlDisp = el('finalLvlDisp'), riseDisp = el('riseDisp');
  const startBtn = el('startBtn'), stopBtn = el('stopBtn'), resetMeasBtn = el('resetMeasBtn'), saveObsBtn = el('saveObsBtn');
  const measMsg = el('measMsg');

  const tankAreaInput = el('tankAreaInput'), resetDefaultsBtn = el('resetDefaultsBtn');

  // Dashboard
  const dashFitting = el('dashFitting'), dashDia = el('dashDia'), dashArea = el('dashArea');
  const dashQ = el('dashQ'), dashV = el('dashV'), dashH1 = el('dashH1'), dashH2 = el('dashH2');
  const dashHp = el('dashHp'), dashHL = el('dashHL'), dashK = el('dashK'), dashRefConv = el('dashRefConv');

  // Charts & Table
  const gHlVsVh = el('gHlVsVh'), gKvsQ = el('gKvsQ'), gCompare = el('gCompare');
  const tableHeaderRow = el('tableHeaderRow'), obsBody = el('obsBody'), avgKDisp = el('avgKDisp');
  const exportFittingCsvBtn = el('exportFittingCsvBtn'), exportAllCsvBtn = el('exportAllCsvBtn'), clearFittingBtn = el('clearFittingBtn');

  function flash(msg, cls) {
    measMsg.textContent = msg;
    measMsg.className = 'msg-inline show ' + (cls || 'warn');
    clearTimeout(measMsg._t);
    measMsg._t = setTimeout(() => measMsg.classList.remove('show'), 3600);
  }

  function updateSliderFill(slider, val) {
    const min = Number(slider.min || 0), max = Number(slider.max || 100);
    slider.style.setProperty('--fill', (((val - min) / (max - min)) * 100) + '%');
  }

  function selectFitting(id) {
    if (sim.measuring) {
      meas.stop();
      meas.reset();
      flash('Changed fitting — unfinished measurement was reset.', 'warn');
    }
    sim.selectedFittingId = id;
    fittingSelect.value = id;
    sim.manometerConfirmed = false;
    sim.recordedH1 = null; sim.recordedH2 = null; sim.recordedHpCm = null;
    sim.completedTrial = false;
    refReadout.textContent = '';
    manCalcDisp.textContent = 'Enter h₁ & h₂ from the scale and click Record Readings.';
    renderObservations(Obs.loadAll());
    syncUI();
  }

  function updateGuidedUI(rows) {
    guidedBox.style.display = sim.guidedMode ? 'block' : 'none';
    guidedToggleBtn.textContent = sim.guidedMode ? 'Exit Guided Mode' : 'Start Guided Mode';
    if (!sim.guidedMode) return;

    const doneIds = new Set(rows.map((r) => r.fittingId));
    const doneCount = C.FITTINGS.filter((f) => doneIds.has(f.id)).length;
    guidedProgress.textContent = `${doneCount} / 6 fittings completed`;

    const f = P.getFittingById(sim.selectedFittingId);
    guidedPrompt.innerHTML = `<b>Current Guided Fitting (${f.name}):</b> ${f.desc} Isolate its taps, read h₁ &amp; h₂, collect water, and save at least 1 trial.`;
  }

  function syncUI() {
    powerBtn.textContent = sim.powerOn ? 'ON' : 'OFF';
    powerBtn.classList.toggle('on', sim.powerOn);
    pumpBtn.textContent = sim.pumpOn ? 'ON' : 'OFF';
    pumpBtn.classList.toggle('on', sim.pumpOn);
    pumpBtn.disabled = !sim.powerOn;
    flowSlider.disabled = !sim.pumpOn;
    gateOpenSlider.disabled = !sim.pumpOn;

    tapsBtn.textContent = sim.tapsOpen ? 'OPEN (Connected)' : 'CLOSED (Isolated)';
    tapsBtn.classList.toggle('on', sim.tapsOpen);

    const circuit = P.computeCircuitState({
      pumpOn: sim.pumpOn,
      flowValvePct: sim.flowValvePct,
      fittingId: sim.selectedFittingId,
      tapsOpen: sim.tapsOpen,
      gateOpeningPct: sim.gateOpeningPct,
      dMainM: sim.dMainM,
      dLargeM: sim.dLargeM,
      sgFactor: sim.sgFactor,
      gVal: sim.gVal,
    });

    activeFittingBadge.textContent = `Measuring: ${circuit.fitting.name}`;
    fittingInfoBox.innerHTML = `<b>${circuit.fitting.name}:</b> ${circuit.fitting.desc} <br><span style="color:var(--sky-dark);">Ref velocity: ${circuit.fitting.refVelocityLabel}</span>`;

    meas.setDischarge(circuit.Q);
    const mState = meas.getState();
    sim.measuring = mState.running;

    apparatus.render({
      pumpOn: sim.pumpOn,
      flowValvePct: sim.flowValvePct,
      selectedFittingId: sim.selectedFittingId,
      tapsOpen: sim.tapsOpen,
      gateOpeningPct: sim.gateOpeningPct,
      h1Cm: circuit.h1Cm,
      h2Cm: circuit.h2Cm,
      showScale: sim.showScale,
      measFillRatio: mState.fillRatio,
      phase: sim.phase,
    });

    // Measurement readouts
    swDisplay.textContent = mState.elapsedS.toFixed(1) + ' s';
    initLvlDisp.textContent = mState.initialLevelCm.toFixed(1) + ' cm';
    finalLvlDisp.textContent = mState.finalLevelCm.toFixed(1) + ' cm';
    riseDisp.textContent = mState.riseCm.toFixed(2) + ' cm';

    // Dashboard (strictly from manual readings when completed)
    dashFitting.textContent = circuit.fitting.name;
    dashDia.textContent = circuit.d1 === circuit.d2
      ? `${(circuit.d1 * 1000).toFixed(0)} mm`
      : `${(circuit.d1 * 1000).toFixed(0)} → ${(circuit.d2 * 1000).toFixed(0)} mm`;
    dashArea.textContent = `${(circuit.a1 * 1e4).toFixed(2)} cm²`;
    dashRefConv.textContent = circuit.fitting.refVelocityLabel;

    if (sim.manometerConfirmed && mState.riseCm > 0 && mState.elapsedS > 0 && !mState.running) {
      const trial = P.computeTrialFromManualReadings({
        fittingId: sim.selectedFittingId,
        h1Cm: sim.recordedH1,
        h2Cm: sim.recordedH2,
        initialLevelCm: mState.initialLevelCm,
        finalLevelCm: mState.finalLevelCm,
        timeS: mState.elapsedS,
        tankAreaM2: sim.tankAreaM2,
        dMainM: sim.dMainM,
        dLargeM: sim.dLargeM,
        sgFactor: sim.sgFactor,
        gVal: sim.gVal,
      });
      dashQ.textContent = `${trial.Q_cm3s.toFixed(1)} cm³/s`;
      dashV.textContent = `${trial.V1_cms.toFixed(1)} cm/s`;
      dashH1.textContent = `${trial.h1Cm.toFixed(1)} cm`;
      dashH2.textContent = `${trial.h2Cm.toFixed(1)} cm`;
      dashHp.textContent = `${trial.hp_cm.toFixed(2)} cm`;
      dashHL.textContent = `${trial.hL_cm.toFixed(2)} cm`;
      dashK.textContent = trial.K.toFixed(3);
    } else {
      dashQ.textContent = circuit.Q > 0 ? `${(circuit.Q * 1e6).toFixed(1)} cm³/s (live)` : '0 cm³/s';
      dashV.textContent = circuit.Q > 0 ? `${(circuit.V1 * 100).toFixed(1)} cm/s` : '0 cm/s';
      dashH1.textContent = sim.recordedH1 !== null ? `${sim.recordedH1.toFixed(1)} cm` : '—';
      dashH2.textContent = sim.recordedH2 !== null ? `${sim.recordedH2.toFixed(1)} cm` : '—';
      dashHp.textContent = sim.recordedHpCm !== null ? `${sim.recordedHpCm.toFixed(2)} cm` : '—';
      dashHL.textContent = '—';
      dashK.textContent = '—';
    }

    startBtn.disabled = mState.running || circuit.Q <= 0 || !sim.manometerConfirmed || !sim.tapsOpen;
    stopBtn.disabled = !mState.running;
    resetMeasBtn.disabled = mState.running || (mState.levelCm === 0 && mState.elapsedS === 0);
    saveObsBtn.disabled = mState.running || mState.riseCm <= 0 || mState.elapsedS <= 0 || !sim.manometerConfirmed;
    checkRefBtn.disabled = !sim.manometerConfirmed || !sim.tapsOpen;

    const st = Ctrl.deriveState(sim);
    const guide = Ctrl.getGuidance(st, circuit.fitting.name);
    stepBadge.textContent = guide.badge;
    stepText.innerHTML = guide.text;
    statusStrip.classList.toggle('done', guide.done);

    return circuit;
  }

  function renderObservations(allRows) {
    const fitting = P.getFittingById(sim.selectedFittingId);
    const rows = allRows.filter((r) => r.fittingId === sim.selectedFittingId);

    // Dynamic table format per fitting type (constant vs sudden enlargement vs sudden contraction)
    if (fitting.type === 'enlargement') {
      tableHeaderRow.innerHTML = '<th>S.No.</th><th>Initial (cm)</th><th>Final (cm)</th><th>Time (s)</th><th>Q (cm³/s)</th><th>h₁ (cm)</th><th>h₂ (cm)</th><th>hL (cm)</th><th>V₂ (cm/s)</th><th>V₁ (cm/s)</th><th>K</th><th>Action</th>';
    } else if (fitting.type === 'contraction') {
      tableHeaderRow.innerHTML = '<th>S.No.</th><th>Initial (cm)</th><th>Final (cm)</th><th>Time (s)</th><th>Q (cm³/s)</th><th>h₁ (cm)</th><th>h₂ (cm)</th><th>hL (cm)</th><th>V_large (cm/s)</th><th>V_small (cm/s)</th><th>Kc</th><th>Action</th>';
    } else {
      tableHeaderRow.innerHTML = '<th>S.No.</th><th>Initial (cm)</th><th>Final (cm)</th><th>Time (s)</th><th>Q (cm³/s)</th><th>h₁ (cm)</th><th>h₂ (cm)</th><th>hL (cm)</th><th>V (cm/s)</th><th>K</th><th>Action</th>';
    }

    if (rows.length === 0) {
      const cols = fitting.type === 'constant' ? 11 : 12;
      obsBody.innerHTML = `<tr><td colspan="${cols}" style="color:var(--muted); font-style:italic; padding:16px;">No trials recorded for ${fitting.name} yet.</td></tr>`;
      avgKDisp.textContent = 'Average K: —';
    } else {
      obsBody.innerHTML = rows.map((r) => {
        const velCols = fitting.type === 'constant'
          ? `<td>${Number(r.V1_cms).toFixed(1)}</td>`
          : `<td>${fitting.type === 'enlargement' ? Number(r.V2_cms).toFixed(1) : Number(r.V1_cms).toFixed(1)}</td><td>${fitting.type === 'enlargement' ? Number(r.V1_cms).toFixed(1) : Number(r.V2_cms).toFixed(1)}</td>`;
        return `
          <tr>
            <td>${r.trial}</td>
            <td>${Number(r.initialLevelCm).toFixed(1)}</td>
            <td>${Number(r.finalLevelCm).toFixed(1)}</td>
            <td>${Number(r.timeS).toFixed(2)}</td>
            <td>${Number(r.Q_cm3s).toFixed(1)}</td>
            <td>${Number(r.h1Cm).toFixed(1)}</td>
            <td>${Number(r.h2Cm).toFixed(1)}</td>
            <td>${Number(r.hL_cm).toFixed(2)}</td>
            ${velCols}
            <td><b>${Number(r.K).toFixed(3)}</b></td>
            <td><button class="mini-btn del" data-id="${r.id}">✕</button></td>
          </tr>`;
      }).join('');

      const avgK = rows.reduce((s, r) => s + Number(r.K), 0) / rows.length;
      avgKDisp.textContent = `Average K (${rows.length} trial${rows.length > 1 ? 's' : ''}): ${avgK.toFixed(3)}`;

      obsBody.querySelectorAll('.del').forEach((btn) => {
        btn.addEventListener('click', () => {
          renderObservations(Obs.deleteById(Number(btn.dataset.id)));
        });
      });
    }

    Charts.renderAll({ hlVsVh: gHlVsVh, kVsQ: gKvsQ, compare: gCompare }, allRows);
    updateGuidedUI(allRows);
  }

  // Events
  powerBtn.addEventListener('click', () => {
    sim.powerOn = !sim.powerOn;
    if (!sim.powerOn) { sim.pumpOn = false; sim.manometerConfirmed = false; meas.stop(); }
    syncUI();
  });

  pumpBtn.addEventListener('click', () => {
    if (!sim.powerOn) return;
    sim.pumpOn = !sim.pumpOn;
    if (!sim.pumpOn) { sim.manometerConfirmed = false; meas.stop(); }
    syncUI();
  });

  flowSlider.addEventListener('input', () => {
    sim.flowValvePct = Number(flowSlider.value);
    flowVal.textContent = sim.flowValvePct + '%';
    updateSliderFill(flowSlider, sim.flowValvePct);
    sim.stability = 0.2;
    sim.manometerConfirmed = false;
    refReadout.textContent = '';
    syncUI();
  });

  resetFlowBtn.addEventListener('click', () => {
    sim.flowValvePct = 0; flowSlider.value = 0; flowVal.textContent = '0%';
    updateSliderFill(flowSlider, 0);
    sim.manometerConfirmed = false;
    syncUI();
  });

  gateOpenSlider.addEventListener('input', () => {
    sim.gateOpeningPct = Number(gateOpenSlider.value);
    gateOpenVal.textContent = sim.gateOpeningPct + '%';
    updateSliderFill(gateOpenSlider, sim.gateOpeningPct);
    sim.manometerConfirmed = false;
    syncUI();
  });

  fittingSelect.addEventListener('change', () => selectFitting(fittingSelect.value));

  tapsBtn.addEventListener('click', () => {
    sim.tapsOpen = !sim.tapsOpen;
    if (!sim.tapsOpen) sim.manometerConfirmed = false;
    syncUI();
  });

  scaleToggleBtn.addEventListener('click', () => {
    sim.showScale = !sim.showScale;
    scaleToggleBtn.textContent = sim.showScale ? 'Hide Scale' : 'Show Scale';
    syncUI();
  });

  recordManBtn.addEventListener('click', () => {
    if (!sim.pumpOn || sim.flowValvePct <= 0 || !sim.tapsOpen) {
      flash('Ensure pump is ON, flow is established, and pressure taps are OPEN.', 'warn');
      return;
    }
    const h1 = Number(h1Input.value), h2 = Number(h2Input.value);
    if (!isFinite(h1) || !isFinite(h2) || h1 < 0 || h2 < 0 || h1 === h2) {
      flash('Enter valid distinct mercury levels h₁ and h₂ (cm).', 'warn');
      return;
    }
    sim.recordedH1 = h1;
    sim.recordedH2 = h2;
    sim.recordedHpCm = sim.sgFactor * Math.abs(h1 - h2);
    sim.manometerConfirmed = true;
    manCalcDisp.innerHTML = `Recorded h₁=${h1.toFixed(1)} cm, h₂=${h2.toFixed(1)} cm → x=${Math.abs(h1 - h2).toFixed(2)} cm, h<sub>p</sub>=${sim.recordedHpCm.toFixed(2)} cm H₂O`;
    syncUI();
  });

  calcHeadBtn.addEventListener('click', () => {
    const h1 = Number(h1Input.value), h2 = Number(h2Input.value);
    if (!isFinite(h1) || !isFinite(h2)) return;
    const x = Math.abs(h1 - h2);
    manCalcDisp.innerHTML = `x = |${h1.toFixed(1)} − ${h2.toFixed(1)}| = <b>${x.toFixed(2)} cm</b> → h<sub>p</sub> = 12.6 × ${x.toFixed(2)} = <b>${(12.6 * x).toFixed(2)} cm H₂O</b>`;
  });

  checkRefBtn.addEventListener('click', () => {
    const c = syncUI();
    refReadout.textContent = `Actual rig reference (${c.fitting.name}): h₁=${c.h1Cm.toFixed(1)} cm, h₂=${c.h2Cm.toFixed(1)} cm (x=${c.x_cm.toFixed(2)} cm)`;
  });

  startBtn.addEventListener('click', () => {
    const res = meas.start();
    if (!res.ok) { flash(res.reason, 'warn'); return; }
    sim.completedTrial = false;
    syncUI();
  });

  stopBtn.addEventListener('click', () => {
    meas.stop();
    const m = meas.getState();
    sim.completedTrial = m.riseCm > 0 && m.elapsedS > 0;
    syncUI();
  });

  resetMeasBtn.addEventListener('click', () => {
    meas.reset();
    sim.completedTrial = false;
    syncUI();
  });

  saveObsBtn.addEventListener('click', () => {
    const m = meas.getState();
    if (!sim.manometerConfirmed || m.riseCm <= 0 || m.elapsedS <= 0) {
      flash('Record manometer readings and complete a valid collection first.', 'warn');
      return;
    }
    const trial = P.computeTrialFromManualReadings({
      fittingId: sim.selectedFittingId,
      h1Cm: sim.recordedH1,
      h2Cm: sim.recordedH2,
      initialLevelCm: m.initialLevelCm,
      finalLevelCm: m.finalLevelCm,
      timeS: m.elapsedS,
      tankAreaM2: sim.tankAreaM2,
      dMainM: sim.dMainM,
      dLargeM: sim.dLargeM,
      sgFactor: sim.sgFactor,
      gVal: sim.gVal,
    });
    const all = Obs.addRow(trial);
    renderObservations(all);
    flash(`Saved ${trial.fittingName} Trial ${trial.trial} (K = ${trial.K.toFixed(3)}).`, 'ok');
    meas.reset();
    sim.completedTrial = false;

    if (sim.guidedMode) {
      sim.guidedStepIdx = (sim.guidedStepIdx + 1) % C.FITTINGS.length;
    }
    syncUI();
  });

  guidedToggleBtn.addEventListener('click', () => {
    sim.guidedMode = !sim.guidedMode;
    if (sim.guidedMode) selectFitting(C.FITTINGS[0].id);
    else updateGuidedUI(Obs.loadAll());
  });

  skipFittingBtn.addEventListener('click', () => {
    sim.guidedStepIdx = (sim.guidedStepIdx + 1) % C.FITTINGS.length;
    selectFitting(C.FITTINGS[sim.guidedStepIdx].id);
  });

  tankAreaInput.addEventListener('change', () => {
    const v = Number(tankAreaInput.value);
    if (v >= 0.02 && v <= 1.0) { sim.tankAreaM2 = v; meas.setTankArea(v); }
    else tankAreaInput.value = sim.tankAreaM2;
  });

  resetDefaultsBtn.addEventListener('click', () => {
    sim.tankAreaM2 = C.ASSUMED_TANK_AREA_M2;
    tankAreaInput.value = sim.tankAreaM2;
    meas.setTankArea(sim.tankAreaM2);
    flash('Reset collecting tank area to default 0.09 m² (900 cm²).', 'ok');
  });

  exportFittingCsvBtn.addEventListener('click', () => {
    const f = P.getFittingById(sim.selectedFittingId);
    const sub = Obs.loadAll().filter((r) => r.fittingId === sim.selectedFittingId);
    const fname = `Minor_Losses_${f.name.replace(/\s+/g, '_')}.csv`;
    if (!Obs.downloadCSV(sub, fname)) flash(`No trials for ${f.name} to export.`, 'warn');
  });

  exportAllCsvBtn.addEventListener('click', () => {
    if (!Obs.downloadCSV(Obs.loadAll(), 'Minor_Losses_All_Fittings.csv')) {
      flash('No observations across any fitting yet.', 'warn');
    }
  });

  clearFittingBtn.addEventListener('click', () => {
    const f = P.getFittingById(sim.selectedFittingId);
    if (Obs.loadAll().filter((r) => r.fittingId === sim.selectedFittingId).length === 0) return;
    if (window.confirm(`Clear all observations for ${f.name}?`)) {
      renderObservations(Obs.clearFitting(sim.selectedFittingId));
    }
  });

  setInterval(() => {
    sim.phase += 1;
    if (sim.pumpOn && sim.flowValvePct > 0 && sim.tapsOpen) {
      sim.stability = Math.min(1, sim.stability + 0.04);
    } else {
      sim.stability = 0;
    }
    const hitCap = meas.tick(performance.now());
    if (hitCap) {
      sim.completedTrial = true;
      flash('Collecting tank reached 30 cm capacity — stopwatch stopped.', 'warn');
    }
    syncUI();
  }, 66);

  // Init
  updateSliderFill(flowSlider, 0);
  updateSliderFill(gateOpenSlider, 100);
  renderObservations(Obs.loadAll());
  syncUI();
})();
