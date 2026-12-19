// Main controller for Orifice Meter interactive simulation.
(function () {
  const C = window.OrificeConfig;
  const P = window.OrificePhysics;
  const Ctrl = window.OrificeControls;
  const Obs = window.OrificeObservations;
  const Charts = window.OrificeCharts;

  const el = (id) => document.getElementById(id);

  const sim = {
    powerOn: false,
    pumpOn: false,
    valvePct: 0,
    tempC: C.DEFAULT_TEMP_C,
    rhoWater: C.WATER_DENSITY_20C,
    rhoMercury: C.MERCURY_DENSITY_20C,
    gVal: C.G,
    d1M: C.PIPE_DIAMETER_M,
    d2M: C.ORIFICE_DIAMETER_M,
    tankAreaM2: C.MEASURING_TANK_AREA_M2,
    referenceCd: C.ASSUMED_REFERENCE_CD,
    showScale: true,
    stability: 0,
    manometerConfirmed: false,
    recordedH1: null,
    recordedH2: null,
    recordedR_m: null,
    recordedH_m: null,
    measuring: false,
    completedTrial: false,
    phase: 0,
  };

  const apparatus = window.OrificeApparatus.create(el('apparatusSvg'));
  const meas = window.OrificeMeasurement.create({ tankAreaM2: C.MEASURING_TANK_AREA_M2 });

  // DOM
  const statusStrip = el('statusStrip'), stepBadge = el('stepBadge'), stepText = el('stepText');
  const powerBtn = el('powerBtn'), pumpBtn = el('pumpBtn');
  const valveSlider = el('valveSlider'), valveVal = el('valveVal');
  const scaleToggleBtn = el('scaleToggleBtn'), checkRefBtn = el('checkRefBtn'), refReadout = el('refReadout');
  const h1Input = el('h1Input'), h2Input = el('h2Input');
  const recordManBtn = el('recordManBtn'), calcRBtn = el('calcRBtn'), calcHBtn = el('calcHBtn');
  const manCalcDisp = el('manCalcDisp');

  const swDisplay = el('swDisplay'), initLvlDisp = el('initLvlDisp'), finalLvlDisp = el('finalLvlDisp'), riseDisp = el('riseDisp');
  const startBtn = el('startBtn'), stopBtn = el('stopBtn'), resetMeasBtn = el('resetMeasBtn'), saveObsBtn = el('saveObsBtn');
  const measMsg = el('measMsg');

  const tempSlider = el('tempSlider'), tempVal = el('tempVal');
  const d1Input = el('d1Input'), d2Input = el('d2Input'), tankAreaInput = el('tankAreaInput'), resetDefaultsBtn = el('resetDefaultsBtn');
  const rhoWDisp = el('rhoWDisp'), rhoHgDisp = el('rhoHgDisp');

  // Dashboard
  const dashValve = el('dashValve'), dashBeta = el('dashBeta'), dashR = el('dashR'), dashH = el('dashH');
  const dashQact = el('dashQact'), dashQth = el('dashQth'), dashCd = el('dashCd'), calcBreakdown = el('calcBreakdown');

  // Charts & Table
  const gQvsH = el('gQvsH'), gQthVsQact = el('gQthVsQact'), gCdVsQact = el('gCdVsQact');
  const obsBody = el('obsBody'), exportCsvBtn = el('exportCsvBtn'), clearAllBtn = el('clearAllBtn');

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

    const op = P.computeOperatingPoint({
      pumpOn: sim.pumpOn,
      valvePct: sim.valvePct,
      d1M: sim.d1M,
      d2M: sim.d2M,
      rhoWater: sim.rhoWater,
      rhoMercury: sim.rhoMercury,
      gVal: sim.gVal,
      referenceCd: sim.referenceCd,
    });

    meas.setDischarge(op.Qact);
    const mState = meas.getState();
    sim.measuring = mState.running;

    apparatus.render({
      pumpOn: sim.pumpOn,
      valvePct: sim.valvePct,
      h1Cm: op.h1Cm,
      h2Cm: op.h2Cm,
      showScale: sim.showScale,
      measFillRatio: mState.fillRatio,
      phase: sim.phase,
    });

    // Dashboard updates
    dashValve.textContent = sim.valvePct + '%';
    dashBeta.textContent = op.beta.toFixed(3);

    swDisplay.textContent = mState.elapsedS.toFixed(1) + ' s';
    initLvlDisp.textContent = mState.initialLevelCm.toFixed(1) + ' cm';
    finalLvlDisp.textContent = mState.finalLevelCm.toFixed(1) + ' cm';
    riseDisp.textContent = mState.riseCm.toFixed(2) + ' cm';

    // Student calculation preview from manual readings + manual tank collection
    const R_m = sim.recordedR_m ?? 0;
    const H_m = sim.recordedH_m ?? 0;
    const Qact = (mState.riseCm > 0 && mState.elapsedS > 0 && !mState.running)
      ? P.actualDischarge(sim.tankAreaM2, mState.riseCm * 0.01, mState.elapsedS)
      : 0;
    const Qth = H_m > 0 ? P.theoreticalDischarge(op.a1, op.a2, H_m, sim.gVal) : 0;
    const Cd = (Qact > 0 && Qth > 0) ? P.coefficientOfDischarge(Qact, Qth) : 0;

    dashR.textContent = R_m > 0 ? (R_m * 100).toFixed(2) + ' cm' : '—';
    dashH.textContent = H_m > 0 ? H_m.toFixed(4) + ' m' : '—';
    dashQact.textContent = Qact > 0 ? Qact.toExponential(3) : '—';
    dashQth.textContent = Qth > 0 ? Qth.toExponential(3) : '—';
    dashCd.textContent = Cd > 0 ? Cd.toFixed(3) : '—';

    if (Qact > 0 && Qth > 0) {
      calcBreakdown.innerHTML =
        `<b>Substituted Breakdown:</b> ` +
        `Q<sub>act</sub> = ${sim.tankAreaM2.toFixed(2)} × ${(mState.riseCm * 0.01).toFixed(4)} / ${mState.elapsedS.toFixed(2)} = <b>${Qact.toExponential(3)} m³/s</b> &nbsp;|&nbsp; ` +
        `Q<sub>th</sub> = (${op.a1.toExponential(2)}·${op.a2.toExponential(2)}·√(2·${sim.gVal}·${H_m.toFixed(4)})) / √(a₁²−a₂²) = <b>${Qth.toExponential(3)} m³/s</b> &nbsp;|&nbsp; ` +
        `C<sub>d</sub> = Q<sub>act</sub>/Q<sub>th</sub> = <b>${Cd.toFixed(3)}</b>`;
    } else {
      calcBreakdown.textContent = 'Record manual manometer readings (h₁, h₂) and complete a stopwatch collection to view the substituted calculation breakdown.';
    }

    startBtn.disabled = mState.running || op.Qact <= 0 || !sim.manometerConfirmed;
    stopBtn.disabled = !mState.running;
    resetMeasBtn.disabled = mState.running || (mState.levelCm === 0 && mState.elapsedS === 0);
    saveObsBtn.disabled = mState.running || mState.riseCm <= 0 || mState.elapsedS <= 0 || !sim.manometerConfirmed;
    checkRefBtn.disabled = !sim.manometerConfirmed;

    const st = Ctrl.deriveState(sim);
    const guide = Ctrl.getGuidance(st);
    stepBadge.textContent = guide.badge;
    stepText.innerHTML = guide.text;
    statusStrip.classList.toggle('done', guide.done);

    return op;
  }

  function renderObservations(rows) {
    if (!rows || rows.length === 0) {
      obsBody.innerHTML = '<tr><td colspan="11" style="color:var(--muted); font-style:italic; padding:16px;">No observations saved yet. Read h₁ &amp; h₂, collect water, and click "Save Observation".</td></tr>';
    } else {
      obsBody.innerHTML = rows.map((r, idx) => `
        <tr>
          <td>${r.trial}</td>
          <td>${Number(r.h1Cm).toFixed(1)}</td>
          <td>${Number(r.h2Cm).toFixed(1)}</td>
          <td>${Number(r.R_cm).toFixed(1)}</td>
          <td>${Number(r.H_m).toFixed(4)}</td>
          <td>${Number(r.riseCm).toFixed(2)}</td>
          <td>${Number(r.timeS).toFixed(2)}</td>
          <td>${Number(r.Qact).toExponential(3)}</td>
          <td>${Number(r.Qth).toExponential(3)}</td>
          <td><b>${Number(r.Cd).toFixed(3)}</b></td>
          <td><button class="mini-btn del" data-idx="${idx}">✕</button></td>
        </tr>`).join('');

      obsBody.querySelectorAll('.del').forEach((btn) => {
        btn.addEventListener('click', () => {
          renderObservations(Obs.deleteRow(Number(btn.dataset.idx)));
        });
      });
    }
    Charts.renderAll({ qVsH: gQvsH, qthVsQact: gQthVsQact, cdVsQact: gCdVsQact }, rows);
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

  valveSlider.addEventListener('input', () => {
    sim.valvePct = Number(valveSlider.value);
    valveVal.textContent = sim.valvePct + '%';
    updateSliderFill(valveSlider, sim.valvePct);
    sim.stability = 0.2;
    sim.manometerConfirmed = false;
    sim.recordedR_m = null;
    sim.recordedH_m = null;
    refReadout.textContent = '';
    manCalcDisp.textContent = 'Enter h₁ & h₂ from the scale and click Record Readings.';
    syncUI();
  });

  scaleToggleBtn.addEventListener('click', () => {
    sim.showScale = !sim.showScale;
    scaleToggleBtn.textContent = sim.showScale ? 'Hide Scale' : 'Show Scale';
    syncUI();
  });

  recordManBtn.addEventListener('click', () => {
    if (!sim.pumpOn || sim.valvePct <= 0) {
      flash('Start the pump and open the regulating valve before recording manometer readings.', 'warn');
      return;
    }
    const h1 = Number(h1Input.value), h2 = Number(h2Input.value);
    if (!isFinite(h1) || !isFinite(h2) || h1 < 0 || h2 < 0 || h1 === h2) {
      flash('Enter valid distinct mercury levels h₁ and h₂ (cm) read from the scale.', 'warn');
      return;
    }
    sim.recordedH1 = h1;
    sim.recordedH2 = h2;
    sim.recordedR_m = P.manometerDifferenceM(h1, h2);
    sim.recordedH_m = P.differentialHeadM(sim.recordedR_m, sim.rhoWater, sim.rhoMercury);
    sim.manometerConfirmed = true;
    manCalcDisp.innerHTML = `Recorded h₁=${h1.toFixed(1)} cm, h₂=${h2.toFixed(1)} cm → <b>R=${(sim.recordedR_m * 100).toFixed(2)} cm</b>, <b>H=${sim.recordedH_m.toFixed(4)} m H₂O</b>`;
    syncUI();
  });

  calcRBtn.addEventListener('click', () => {
    const h1 = Number(h1Input.value), h2 = Number(h2Input.value);
    if (!isFinite(h1) || !isFinite(h2)) return;
    const R_cm = Math.abs(h1 - h2);
    manCalcDisp.innerHTML = `R = |${h1.toFixed(1)} − ${h2.toFixed(1)}| = <b>${R_cm.toFixed(2)} cm Hg</b>`;
  });

  calcHBtn.addEventListener('click', () => {
    const h1 = Number(h1Input.value), h2 = Number(h2Input.value);
    if (!isFinite(h1) || !isFinite(h2)) return;
    const R_m = P.manometerDifferenceM(h1, h2);
    const H_m = P.differentialHeadM(R_m, sim.rhoWater, sim.rhoMercury);
    manCalcDisp.innerHTML = `H = ${R_m.toFixed(4)} × (${(sim.rhoMercury / sim.rhoWater).toFixed(2)} − 1) = <b>${H_m.toFixed(4)} m H₂O</b>`;
  });

  checkRefBtn.addEventListener('click', () => {
    const op = syncUI();
    refReadout.textContent = `Actual rig reference: h₁=${op.h1Cm.toFixed(1)} cm, h₂=${op.h2Cm.toFixed(1)} cm (R=${op.R_cm.toFixed(1)} cm)`;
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
      flash('Record manometer readings and complete a valid tank collection first.', 'warn');
      return;
    }
    const row = P.computeTrialFromManualReadings({
      h1Cm: sim.recordedH1,
      h2Cm: sim.recordedH2,
      initialLevelCm: m.initialLevelCm,
      finalLevelCm: m.finalLevelCm,
      timeS: m.elapsedS,
      d1M: sim.d1M,
      d2M: sim.d2M,
      tankAreaM2: sim.tankAreaM2,
      tempC: sim.tempC,
      rhoWater: sim.rhoWater,
      rhoMercury: sim.rhoMercury,
      gVal: sim.gVal,
    });
    const rows = Obs.addRow(row);
    renderObservations(rows);
    flash(`Saved Trial ${rows.length} (Cd = ${row.Cd.toFixed(3)})`, 'ok');
    meas.reset();
    sim.completedTrial = false;
    syncUI();
  });

  tempSlider.addEventListener('input', () => {
    sim.tempC = Number(tempSlider.value);
    tempVal.textContent = sim.tempC + ' °C';
    updateSliderFill(tempSlider, sim.tempC);
    const props = P.getWaterProperties(sim.tempC);
    sim.rhoWater = props.rho;
    rhoWDisp.textContent = props.rho.toFixed(1) + ' kg/m³';
    syncUI();
  });

  d1Input.addEventListener('change', () => {
    const v = Number(d1Input.value);
    if (v > sim.d2M && v <= 0.10) sim.d1M = v; else d1Input.value = sim.d1M;
    syncUI();
  });

  d2Input.addEventListener('change', () => {
    const v = Number(d2Input.value);
    if (v >= 0.005 && v < sim.d1M) sim.d2M = v; else d2Input.value = sim.d2M;
    syncUI();
  });

  tankAreaInput.addEventListener('change', () => {
    const v = Number(tankAreaInput.value);
    if (v >= 0.02 && v <= 1.0) { sim.tankAreaM2 = v; meas.setTankArea(v); } else tankAreaInput.value = sim.tankAreaM2;
    syncUI();
  });

  resetDefaultsBtn.addEventListener('click', () => {
    sim.d1M = C.PIPE_DIAMETER_M;
    sim.d2M = C.ORIFICE_DIAMETER_M;
    sim.tankAreaM2 = C.MEASURING_TANK_AREA_M2;
    sim.tempC = C.DEFAULT_TEMP_C;
    sim.rhoWater = C.WATER_DENSITY_20C;
    d1Input.value = sim.d1M;
    d2Input.value = sim.d2M;
    tankAreaInput.value = sim.tankAreaM2;
    tempSlider.value = sim.tempC;
    tempVal.textContent = sim.tempC + ' °C';
    rhoWDisp.textContent = sim.rhoWater.toFixed(1) + ' kg/m³';
    meas.setTankArea(sim.tankAreaM2);
    updateSliderFill(tempSlider, sim.tempC);
    flash('Reset to GLOBAL LUMINOUS manual defaults.', 'ok');
    syncUI();
  });

  exportCsvBtn.addEventListener('click', () => {
    if (!Obs.downloadCSV(Obs.loadAll(), 'Orifice_Meter_Observations.csv')) {
      flash('No observations to export yet.', 'warn');
    }
  });

  clearAllBtn.addEventListener('click', () => {
    if (Obs.loadAll().length === 0) return;
    if (window.confirm('Clear all saved Orifice Meter trials?')) {
      renderObservations(Obs.clearAll());
    }
  });

  // 15 Hz simulation loop
  setInterval(() => {
    sim.phase += 1;
    if (sim.pumpOn && sim.valvePct > 0) {
      sim.stability = Math.min(1, sim.stability + 0.04);
    } else {
      sim.stability = 0;
    }
    const hitCap = meas.tick(performance.now());
    if (hitCap) {
      sim.completedTrial = true;
      flash('Measuring tank reached 30 cm capacity — stopwatch stopped.', 'warn');
    }
    syncUI();
  }, 66);

  // Init
  rhoWDisp.textContent = sim.rhoWater.toFixed(1) + ' kg/m³';
  rhoHgDisp.textContent = sim.rhoMercury.toFixed(0) + ' kg/m³';
  updateSliderFill(valveSlider, 0);
  updateSliderFill(tempSlider, 20);
  renderObservations(Obs.loadAll());
  syncUI();
})();
