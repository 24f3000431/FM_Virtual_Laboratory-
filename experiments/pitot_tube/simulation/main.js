// Main controller for Pitot Tube 4-arrangement simulation.
(function () {
  const C = window.PitotConfig;
  const P = window.PitotPhysics;
  const Ctrl = window.PitotControls;
  const Obs = window.PitotObservations;
  const Charts = window.PitotCharts;

  const el = (id) => document.getElementById(id);

  const sim = {
    powerOn: false,
    pumpOn: false,
    valvePct: 0,
    arrangementId: 'arr4',
    manometerType: 'heavy_utube',
    pipeDiaM: C.PIPE_DIAMETER_M,
    tankAreaM2: C.COLLECTING_TANK_AREA_M2,
    targetRiseCm: C.PRESCRIBED_RISE_CM,
    radialFrac: 0.0,
    Sm: C.HEAVY_MANO_SG,
    Sf: C.WATER_SG,
    gVal: C.G,
    referencePhi: C.ASSUMED_REFERENCE_PHI,
    showScale: true,
    stability: 0,
    pressureConfirmed: false,
    recordedH1: null,
    recordedH2: null,
    recordedHM: null,
    measuring: false,
    completedTrial: false,
    phase: 0,
  };

  const meas = window.PitotMeasurement.create({ tankAreaM2: C.COLLECTING_TANK_AREA_M2, targetRiseCm: C.PRESCRIBED_RISE_CM });
  const apparatus = window.PitotApparatus.create(el('apparatusSvg'));

  // DOM
  const statusStrip = el('statusStrip'), stepBadge = el('stepBadge'), stepText = el('stepText');
  const arrSelect = el('arrSelect'), arrDescBox = el('arrDescBox');
  const manoTypeSelect = el('manoTypeSelect'), smInput = el('smInput'), activeEqDisp = el('activeEqDisp');
  const powerBtn = el('powerBtn'), pumpBtn = el('pumpBtn');
  const valveSlider = el('valveSlider'), valveVal = el('valveVal');
  const probeSlider = el('probeSlider'), probeVal = el('probeVal'), resetProbeBtn = el('resetProbeBtn');

  const scaleToggleBtn = el('scaleToggleBtn'), checkRefBtn = el('checkRefBtn'), refReadout = el('refReadout');
  const h1Input = el('h1Input'), h2Input = el('h2Input'), recordPressBtn = el('recordPressBtn'), pressCalcDisp = el('pressCalcDisp');

  const swDisplay = el('swDisplay'), initLvlDisp = el('initLvlDisp'), finalLvlDisp = el('finalLvlDisp'), riseDisp = el('riseDisp');
  const startBtn = el('startBtn'), stopBtn = el('stopBtn'), resetMeasBtn = el('resetMeasBtn'), saveObsBtn = el('saveObsBtn');
  const measMsg = el('measMsg');

  const diaInput = el('diaInput'), tankAreaInput = el('tankAreaInput'), resetDefaultsBtn = el('resetDefaultsBtn');

  // Dashboard
  const dashArr = el('dashArr'), dashArea = el('dashArea'), dashProbe = el('dashProbe');
  const dashX = el('dashX'), dashH = el('dashH'), dashVth = el('dashVth');
  const dashQa = el('dashQa'), dashVa = el('dashVa'), dashPhi = el('dashPhi'), calcBreakdown = el('calcBreakdown');

  // Charts & Table
  const gVaVsSqrtH = el('gVaVsSqrtH'), gVaVsVth = el('gVaVsVth'), gPhiVsQa = el('gPhiVsQa');
  const obsBody = el('obsBody'), avgPhiDisp = el('avgPhiDisp'), graphPhiDisp = el('graphPhiDisp');
  const exportCsvBtn = el('exportCsvBtn'), clearAllBtn = el('clearAllBtn');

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

  function syncUI() {
    powerBtn.textContent = sim.powerOn ? 'ON' : 'OFF';
    powerBtn.classList.toggle('on', sim.powerOn);
    pumpBtn.textContent = sim.pumpOn ? 'ON' : 'OFF';
    pumpBtn.classList.toggle('on', sim.pumpOn);
    pumpBtn.disabled = !sim.powerOn;
    valveSlider.disabled = !sim.pumpOn;

    const arr = C.ARRANGEMENTS.find((a) => a.id === sim.arrangementId) || C.ARRANGEMENTS[3];
    const mMeta = C.MANOMETER_TYPES[sim.manometerType];
    arrDescBox.innerHTML = `<b>${arr.name}:</b> ${arr.desc}`;
    activeEqDisp.textContent = `Active Equation: ${mMeta.formulaText}`;

    const op = P.computeOperatingPoint({
      pumpOn: sim.pumpOn,
      valvePct: sim.valvePct,
      pipeDiaM: sim.pipeDiaM,
      radialFrac: sim.radialFrac,
      manometerType: sim.manometerType,
      Sm: sim.Sm,
      Sf: sim.Sf,
      gVal: sim.gVal,
      referencePhi: sim.referencePhi,
    });

    meas.setDischarge(op.Qa);
    const mState = meas.getState();
    sim.measuring = mState.running;

    apparatus.render({
      arrangementId: sim.arrangementId,
      manometerType: sim.manometerType,
      pumpOn: sim.pumpOn,
      valvePct: sim.valvePct,
      radialFrac: sim.radialFrac,
      h1Cm: op.h1Cm,
      h2Cm: op.h2Cm,
      showScale: sim.showScale,
      measFillRatio: mState.fillRatio,
      targetRiseCm: sim.targetRiseCm,
      phase: sim.phase,
    });

    swDisplay.textContent = mState.elapsedS.toFixed(1) + ' s';
    initLvlDisp.textContent = mState.initialLevelCm.toFixed(1) + ' cm';
    finalLvlDisp.textContent = mState.finalLevelCm.toFixed(1) + ' cm';
    riseDisp.textContent = mState.riseCm.toFixed(2) + ' cm';

    dashArr.textContent = arr.shortName;
    dashArea.textContent = (op.a * 1e4).toFixed(2) + ' cm²';
    dashProbe.textContent = sim.radialFrac === 0 ? 'Centreline (r/R = 0)' : `r/R = ${sim.radialFrac.toFixed(2)}`;

    if (sim.pressureConfirmed) {
      const xCm = Math.abs(sim.recordedH1 - sim.recordedH2);
      const Vth = P.theoreticalVelocity(sim.recordedHM, sim.gVal);
      dashX.textContent = xCm.toFixed(2) + ' cm';
      dashH.textContent = (sim.recordedHM * 100).toFixed(2) + ' cm';
      dashVth.textContent = (Vth * 100).toFixed(1) + ' cm/s';

      if (mState.riseCm > 0 && mState.elapsedS > 0 && !mState.running) {
        const Qa = P.actualDischarge(sim.tankAreaM2, mState.riseCm * 0.01, mState.elapsedS);
        const Va = P.actualVelocity(Qa, op.a);
        const phi = P.coefficientOfVelocity(Va, Vth);
        dashQa.textContent = (Qa * 1e6).toFixed(1) + ' cm³/s';
        dashVa.textContent = (Va * 100).toFixed(1) + ' cm/s';
        dashPhi.textContent = phi.toFixed(3);
        calcBreakdown.innerHTML =
          `<b>Substituted Breakdown:</b> ` +
          `h = ${(sim.recordedHM * 100).toFixed(2)} cm → V<sub>th</sub> = √(2×981×${(sim.recordedHM * 100).toFixed(2)}) = <b>${(Vth * 100).toFixed(1)} cm/s</b> &nbsp;|&nbsp; ` +
          `Q<sub>a</sub> = ${(sim.tankAreaM2 * 1e4).toFixed(0)}×${mState.riseCm.toFixed(2)}/${mState.elapsedS.toFixed(2)} = <b>${(Qa * 1e6).toFixed(1)} cm³/s</b> &nbsp;|&nbsp; ` +
          `V<sub>a</sub> = Q<sub>a</sub>/a = <b>${(Va * 100).toFixed(1)} cm/s</b> &nbsp;|&nbsp; ` +
          `Φ = V<sub>a</sub>/V<sub>th</sub> = <b>${phi.toFixed(3)}</b>`;
      } else {
        dashQa.textContent = '—'; dashVa.textContent = '—'; dashPhi.textContent = '—';
        calcBreakdown.textContent = 'Complete a collecting-tank timing run to compute Qa, Va, and Φ.';
      }
    } else {
      dashX.textContent = '—'; dashH.textContent = '—'; dashVth.textContent = '—';
      dashQa.textContent = '—'; dashVa.textContent = '—'; dashPhi.textContent = '—';
      calcBreakdown.textContent = 'Read h₁ and h₂ on the apparatus scale and click Record Readings.';
    }

    startBtn.disabled = mState.running || op.Qa <= 0 || !sim.pressureConfirmed;
    stopBtn.disabled = !mState.running;
    resetMeasBtn.disabled = mState.running || (mState.levelCm === 0 && mState.elapsedS === 0);
    saveObsBtn.disabled = mState.running || mState.riseCm <= 0 || mState.elapsedS <= 0 || !sim.pressureConfirmed;
    checkRefBtn.disabled = !sim.pressureConfirmed;

    const st = Ctrl.deriveState(sim);
    const guide = Ctrl.getGuidance(st, arr.shortName);
    stepBadge.textContent = guide.badge;
    stepText.innerHTML = guide.text;
    statusStrip.classList.toggle('done', guide.done);

    return op;
  }

  function renderObservations(rows) {
    if (!rows || rows.length === 0) {
      obsBody.innerHTML = '<tr><td colspan="11" style="color:var(--muted); font-style:italic; padding:16px;">No observations recorded yet.</td></tr>';
      avgPhiDisp.textContent = 'Avg Φ: —';
      graphPhiDisp.textContent = 'Φ_graph: —';
    } else {
      obsBody.innerHTML = rows.map((r, idx) => `
        <tr>
          <td>${r.trial}</td>
          <td>${r.arrangementId.toUpperCase()}</td>
          <td>${Number(r.h1Cm).toFixed(1)}</td>
          <td>${Number(r.h2Cm).toFixed(1)}</td>
          <td>${Number(r.h_cm).toFixed(2)}</td>
          <td>${Number(r.Vth_cms).toFixed(1)}</td>
          <td>${Number(r.timeS).toFixed(2)}</td>
          <td>${Number(r.Qa_cm3s).toFixed(1)}</td>
          <td>${Number(r.Va_cms).toFixed(1)}</td>
          <td><b>${Number(r.phi).toFixed(3)}</b></td>
          <td><button class="mini-btn del" data-idx="${idx}">✕</button></td>
        </tr>`).join('');

      const avgPhi = rows.reduce((s, r) => s + Number(r.phi), 0) / rows.length;
      avgPhiDisp.textContent = `Avg Φ (${rows.length} trials): ${avgPhi.toFixed(3)}`;

      obsBody.querySelectorAll('.del').forEach((btn) => {
        btn.addEventListener('click', () => renderObservations(Obs.deleteRow(Number(btn.dataset.idx))));
      });
    }

    const reg = Charts.renderAll({ vaVsSqrtH: gVaVsSqrtH, vaVsVth: gVaVsVth, phiVsQa: gPhiVsQa }, rows, sim.gVal);
    if (reg.valid) {
      graphPhiDisp.textContent = `Φ_graph: ${reg.phiGraph.toFixed(3)} (R² = ${reg.r2.toFixed(3)})`;
    } else if (rows.length > 0) {
      graphPhiDisp.textContent = 'Φ_graph: Need ≥ 2 trials';
    }
  }

  // Events
  arrSelect.addEventListener('change', () => {
    sim.arrangementId = arrSelect.value;
    const arr = C.ARRANGEMENTS.find((a) => a.id === sim.arrangementId);
    if (arr) {
      sim.manometerType = arr.defaultManometer;
      manoTypeSelect.value = sim.manometerType;
      if (sim.manometerType === 'heavy_utube') { sim.Sm = C.HEAVY_MANO_SG; smInput.value = sim.Sm; }
      else if (sim.manometerType === 'inverted_utube') { sim.Sm = C.LIGHT_MANO_SG; smInput.value = sim.Sm; }
    }
    sim.pressureConfirmed = false;
    refReadout.textContent = '';
    syncUI();
  });

  manoTypeSelect.addEventListener('change', () => {
    sim.manometerType = manoTypeSelect.value;
    if (sim.manometerType === 'heavy_utube') sim.Sm = C.HEAVY_MANO_SG;
    else if (sim.manometerType === 'inverted_utube') sim.Sm = C.LIGHT_MANO_SG;
    else sim.Sm = C.WATER_SG;
    smInput.value = sim.Sm;
    sim.pressureConfirmed = false;
    syncUI();
  });

  smInput.addEventListener('change', () => {
    const v = Number(smInput.value);
    if (v > 0 && v <= 20) sim.Sm = v; else smInput.value = sim.Sm;
    sim.pressureConfirmed = false;
    syncUI();
  });

  powerBtn.addEventListener('click', () => {
    sim.powerOn = !sim.powerOn;
    if (!sim.powerOn) { sim.pumpOn = false; sim.pressureConfirmed = false; meas.stop(); }
    syncUI();
  });

  pumpBtn.addEventListener('click', () => {
    if (!sim.powerOn) return;
    sim.pumpOn = !sim.pumpOn;
    if (!sim.pumpOn) { sim.pressureConfirmed = false; meas.stop(); }
    syncUI();
  });

  valveSlider.addEventListener('input', () => {
    sim.valvePct = Number(valveSlider.value);
    valveVal.textContent = sim.valvePct + '%';
    updateSliderFill(valveSlider, sim.valvePct);
    sim.stability = 0.2;
    sim.pressureConfirmed = false;
    refReadout.textContent = '';
    syncUI();
  });

  probeSlider.addEventListener('input', () => {
    sim.radialFrac = Number(probeSlider.value) / 100;
    probeVal.textContent = `r/R = ${sim.radialFrac.toFixed(2)}`;
    updateSliderFill(probeSlider, Number(probeSlider.value));
    sim.pressureConfirmed = false;
    syncUI();
  });

  resetProbeBtn.addEventListener('click', () => {
    sim.radialFrac = 0; probeSlider.value = 0; probeVal.textContent = 'r/R = 0.00';
    updateSliderFill(probeSlider, 0);
    sim.pressureConfirmed = false;
    syncUI();
  });

  scaleToggleBtn.addEventListener('click', () => {
    sim.showScale = !sim.showScale;
    scaleToggleBtn.textContent = sim.showScale ? 'Hide Scale' : 'Show Scale';
    syncUI();
  });

  recordPressBtn.addEventListener('click', () => {
    if (!sim.pumpOn || sim.valvePct <= 0) {
      flash('Start pump and open flow-control valve first.', 'warn');
      return;
    }
    const h1 = Number(h1Input.value), h2 = Number(h2Input.value);
    if (!isFinite(h1) || !isFinite(h2) || h1 < 0 || h2 < 0 || h1 === h2) {
      flash('Enter valid distinct pressure readings h₁ and h₂ (cm).', 'warn');
      return;
    }
    sim.recordedH1 = h1;
    sim.recordedH2 = h2;
    sim.recordedHM = P.velocityHeadFromReading(Math.abs(h1 - h2) * 0.01, sim.manometerType, sim.Sm, sim.Sf);
    sim.pressureConfirmed = true;
    pressCalcDisp.innerHTML = `Recorded h₁=${h1.toFixed(1)} cm, h₂=${h2.toFixed(1)} cm → x=${Math.abs(h1 - h2).toFixed(2)} cm → <b>h = ${(sim.recordedHM * 100).toFixed(2)} cm H₂O</b>`;
    syncUI();
  });

  checkRefBtn.addEventListener('click', () => {
    const op = syncUI();
    refReadout.textContent = `Actual rig reference: h₁=${op.h1Cm.toFixed(1)} cm, h₂=${op.h2Cm.toFixed(1)} cm (h=${(op.h_m * 100).toFixed(2)} cm H₂O)`;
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
    if (!sim.pressureConfirmed || m.riseCm <= 0 || m.elapsedS <= 0) {
      flash('Record pressure readings and complete a tank collection first.', 'warn');
      return;
    }
    const trial = P.computeTrialFromManualReadings({
      arrangementId: sim.arrangementId,
      manometerType: sim.manometerType,
      pipeDiaM: sim.pipeDiaM,
      probeRadialFrac: sim.radialFrac,
      Sm: sim.Sm,
      Sf: sim.Sf,
      h1Cm: sim.recordedH1,
      h2Cm: sim.recordedH2,
      initialLevelCm: m.initialLevelCm,
      finalLevelCm: m.finalLevelCm,
      timeS: m.elapsedS,
      tankAreaM2: sim.tankAreaM2,
      gVal: sim.gVal,
    });
    const rows = Obs.addRow(trial);
    renderObservations(rows);
    flash(`Saved Trial ${rows.length} (Φ = ${trial.phi.toFixed(3)}).`, 'ok');
    meas.reset();
    sim.completedTrial = false;
    syncUI();
  });

  diaInput.addEventListener('change', () => {
    const v = Number(diaInput.value);
    if (v >= 0.01 && v <= 0.10) sim.pipeDiaM = v; else diaInput.value = sim.pipeDiaM;
    syncUI();
  });

  tankAreaInput.addEventListener('change', () => {
    const v = Number(tankAreaInput.value);
    if (v >= 0.02 && v <= 1.0) { sim.tankAreaM2 = v; meas.setTankArea(v); } else tankAreaInput.value = sim.tankAreaM2;
  });

  resetDefaultsBtn.addEventListener('click', () => {
    sim.pipeDiaM = C.PIPE_DIAMETER_M;
    sim.tankAreaM2 = C.COLLECTING_TANK_AREA_M2;
    diaInput.value = sim.pipeDiaM;
    tankAreaInput.value = sim.tankAreaM2;
    meas.setTankArea(sim.tankAreaM2);
    flash('Reset to default simulation parameters.', 'ok');
    syncUI();
  });

  exportCsvBtn.addEventListener('click', () => {
    if (!Obs.downloadCSV(Obs.loadAll(), 'Pitot_Tube_Observations.csv')) {
      flash('No observations to export yet.', 'warn');
    }
  });

  clearAllBtn.addEventListener('click', () => {
    if (Obs.loadAll().length === 0) return;
    if (window.confirm('Clear all saved Pitot Tube observations?')) {
      renderObservations(Obs.clearAll());
    }
  });

  setInterval(() => {
    sim.phase += 1;
    if (sim.pumpOn && sim.valvePct > 0) sim.stability = Math.min(1, sim.stability + 0.05);
    else sim.stability = 0;

    const hitCap = meas.tick(performance.now());
    if (hitCap) {
      sim.completedTrial = true;
      flash('Collecting tank reached 30 cm capacity — stopwatch stopped.', 'warn');
    }
    syncUI();
  }, 66);

  updateSliderFill(valveSlider, 0);
  updateSliderFill(probeSlider, 0);
  renderObservations(Obs.loadAll());
  syncUI();
})();
