// Main integration controller for the Reynolds Apparatus simulation.
(function () {
  const C = window.ReynoldsConfig;
  const P = window.ReynoldsPhysics;
  const Ctrl = window.ReynoldsControls;
  const Obs = window.ReynoldsObservations;

  const el = (id) => document.getElementById(id);

  // Simulation state
  const sim = {
    powerOn: false,
    pumpOn: false,
    supplyValvePct: 0,
    bypassValvePct: 100,
    outletValvePct: 0,
    dyeOn: false,
    dyeIntensity: 65,
    tempC: C.DEFAULT_TEMP_C,
    diameterM: C.PIPE_DIAMETER_M,
    thresholds: { ...C.DEFAULT_THRESHOLDS },
    headLevel: 0, // 0..1
    measuring: false,
    completedTrial: false,
  };

  // Sub-modules
  const flowAnim = window.ReynoldsFlowAnimation.create(el('flowCanvas'));
  const meas = window.ReynoldsMeasurement.create({ capacityML: C.CYLINDER_CAPACITY_ML });

  // DOM elements
  const statusStrip = el('statusStrip'), stepBadge = el('stepBadge'), stepText = el('stepText');
  const powerBtn = el('powerBtn'), pumpBtn = el('pumpBtn');
  const supplySlider = el('supplySlider'), supplyVal = el('supplyVal');
  const bypassSlider = el('bypassSlider'), bypassVal = el('bypassVal');
  const outletSlider = el('outletSlider'), outletVal = el('outletVal');
  const dyeBtn = el('dyeBtn'), dyeSlider = el('dyeSlider'), dyeVal = el('dyeVal');
  const tempSlider = el('tempSlider'), tempVal = el('tempVal');
  const diaInput = el('diaInput'), capSelect = el('capSelect');
  const rhoDisp = el('rhoDisp'), muDisp = el('muDisp');

  const startBtn = el('startBtn'), stopBtn = el('stopBtn'), resetMeasBtn = el('resetMeasBtn'), saveObsBtn = el('saveObsBtn');
  const obsRegimeSelect = el('obsRegimeSelect'), measMsg = el('measMsg');

  // Region C readouts
  const resQ = el('resQ'), resV = el('resV'), resRe = el('resRe');
  const resCalcRegime = el('resCalcRegime'), resObsRegime = el('resObsRegime');
  const resVol = el('resVol'), resTime = el('resTime');
  const swDisplay = el('swDisplay'), cylVolDisplay = el('cylVolDisplay');

  // Apparatus SVG elements
  const headWaterRect = el('headWaterRect'), overflowStream = el('overflowStream');
  const cylWaterRect = el('cylWaterRect'), outletStream = el('outletStream');
  const headStatusTag = el('headStatusTag');

  // Table & Graphs
  const obsBody = el('obsBody'), clearTableBtn = el('clearTableBtn'), exportCsvBtn = el('exportCsvBtn');
  const graph1Svg = el('graph1Svg'), graph2Svg = el('graph2Svg');

  function flash(text, type) {
    measMsg.textContent = text;
    measMsg.className = 'msg-inline show ' + (type || 'warn');
    clearTimeout(measMsg._t);
    measMsg._t = setTimeout(() => measMsg.classList.remove('show'), 3600);
  }

  function updateFluidDisplay() {
    const props = P.getWaterProperties(sim.tempC);
    rhoDisp.textContent = props.rho.toFixed(1) + ' kg/m³';
    muDisp.textContent = (props.mu * 1000).toFixed(3) + ' mPa·s';
  }

  function updateSliderFill(slider, val) {
    const min = Number(slider.min || 0), max = Number(slider.max || 100);
    const pct = ((val - min) / (max - min)) * 100;
    slider.style.setProperty('--fill', pct + '%');
  }

  function syncUI() {
    powerBtn.textContent = sim.powerOn ? 'ON' : 'OFF';
    powerBtn.classList.toggle('on', sim.powerOn);

    pumpBtn.textContent = sim.pumpOn ? 'ON' : 'OFF';
    pumpBtn.classList.toggle('on', sim.pumpOn);
    pumpBtn.disabled = !sim.powerOn;

    supplySlider.disabled = !sim.pumpOn;
    bypassSlider.disabled = !sim.pumpOn;
    outletSlider.disabled = !sim.pumpOn;

    dyeBtn.textContent = sim.dyeOn ? 'ON' : 'OFF';
    dyeBtn.classList.toggle('on', sim.dyeOn);
    dyeBtn.disabled = !sim.pumpOn;
    dyeSlider.disabled = !sim.pumpOn || !sim.dyeOn;

    const flow = P.computeInstantaneousFlow({
      headLevel: sim.headLevel,
      outletValvePct: sim.outletValvePct,
      diameterM: sim.diameterM,
      tempC: sim.tempC,
      thresholds: sim.thresholds,
    });

    meas.setDischarge(flow.Q);
    const mState = meas.getState();
    sim.measuring = mState.running;

    // Region C live results
    resQ.textContent = flow.Q > 0 ? flow.Q.toExponential(2) : '0.00';
    resV.textContent = flow.v.toFixed(3);
    resRe.textContent = Math.round(flow.Re);
    resCalcRegime.textContent = flow.regime;
    resCalcRegime.className = 'regime-pill ' + flow.regime.toLowerCase().replace(/\s+/g, '-');
    resObsRegime.textContent = obsRegimeSelect.value;

    resVol.textContent = mState.volumeML.toFixed(0) + ' mL';
    resTime.textContent = mState.elapsedS.toFixed(1) + ' s';
    swDisplay.textContent = mState.elapsedS.toFixed(1) + ' s';
    cylVolDisplay.textContent = `${mState.volumeML.toFixed(0)} / ${mState.capacityML} mL`;

    // Apparatus SVG updates
    const headH = sim.headLevel * 124;
    headWaterRect.setAttribute('y', 166 - headH);
    headWaterRect.setAttribute('height', headH);
    const overflowing = sim.pumpOn && sim.headLevel >= 0.94 && sim.supplyValvePct > 0;
    overflowStream.setAttribute('opacity', overflowing ? '0.85' : '0');
    headStatusTag.textContent = sim.headLevel >= 0.88 ? 'HEAD STABLE' : sim.headLevel > 0.05 ? 'FILLING...' : 'EMPTY';

    const cylH = mState.fillRatio * 106;
    cylWaterRect.setAttribute('y', 306 - cylH);
    cylWaterRect.setAttribute('height', cylH);
    outletStream.setAttribute('opacity', flow.Q > 0 ? '0.85' : '0');

    // Dye animation state
    flowAnim.updateState({
      flowing: flow.Q > 0,
      dyeOn: sim.dyeOn && sim.pumpOn,
      dyeIntensity: sim.dyeIntensity,
      Re: flow.Re,
      velocity: flow.v,
      thresholds: sim.thresholds,
    });

    // Measurement buttons
    startBtn.disabled = mState.running || flow.Q <= 0;
    stopBtn.disabled = !mState.running;
    resetMeasBtn.disabled = mState.running || (mState.volumeML === 0 && mState.elapsedS === 0);
    saveObsBtn.disabled = mState.running || mState.volumeML <= 0 || mState.elapsedS <= 0;

    // State machine guidance banner
    const st = Ctrl.deriveState(sim);
    const guide = Ctrl.getGuidance(st, sim);
    stepBadge.textContent = guide.badge;
    stepText.innerHTML = guide.text;
    statusStrip.classList.toggle('done', guide.done);
  }

  // Event listeners
  powerBtn.addEventListener('click', () => {
    sim.powerOn = !sim.powerOn;
    if (!sim.powerOn) {
      sim.pumpOn = false;
      sim.dyeOn = false;
      meas.stop();
    }
    syncUI();
  });

  pumpBtn.addEventListener('click', () => {
    if (!sim.powerOn) { flash('Turn Main Power ON first.', 'warn'); return; }
    sim.pumpOn = !sim.pumpOn;
    if (!sim.pumpOn) {
      sim.dyeOn = false;
      meas.stop();
    }
    syncUI();
  });

  supplySlider.addEventListener('input', () => {
    sim.supplyValvePct = Number(supplySlider.value);
    supplyVal.textContent = sim.supplyValvePct + '%';
    updateSliderFill(supplySlider, sim.supplyValvePct);
    syncUI();
  });

  bypassSlider.addEventListener('input', () => {
    sim.bypassValvePct = Number(bypassSlider.value);
    bypassVal.textContent = sim.bypassValvePct + '%';
    updateSliderFill(bypassSlider, sim.bypassValvePct);
    syncUI();
  });

  outletSlider.addEventListener('input', () => {
    sim.outletValvePct = Number(outletSlider.value);
    outletVal.textContent = sim.outletValvePct + '%';
    updateSliderFill(outletSlider, sim.outletValvePct);
    syncUI();
  });

  dyeBtn.addEventListener('click', () => {
    if (!sim.pumpOn) { flash('Start the pump before enabling dye injection.', 'warn'); return; }
    sim.dyeOn = !sim.dyeOn;
    syncUI();
  });

  dyeSlider.addEventListener('input', () => {
    sim.dyeIntensity = Number(dyeSlider.value);
    dyeVal.textContent = sim.dyeIntensity + '%';
    updateSliderFill(dyeSlider, sim.dyeIntensity);
    syncUI();
  });

  tempSlider.addEventListener('input', () => {
    sim.tempC = Number(tempSlider.value);
    tempVal.textContent = sim.tempC + ' °C';
    updateSliderFill(tempSlider, sim.tempC);
    updateFluidDisplay();
    syncUI();
  });

  diaInput.addEventListener('change', () => {
    const val = Number(diaInput.value);
    if (val >= 0.004 && val <= 0.05) {
      sim.diameterM = val;
    } else {
      diaInput.value = sim.diameterM;
      flash('Pipe diameter must be between 0.004 m and 0.050 m.', 'warn');
    }
    syncUI();
  });

  capSelect.addEventListener('change', () => {
    meas.setCapacity(Number(capSelect.value));
    syncUI();
  });

  obsRegimeSelect.addEventListener('change', syncUI);

  startBtn.addEventListener('click', () => {
    const res = meas.start();
    if (!res.ok) { flash(res.reason, 'warn'); return; }
    sim.completedTrial = false;
    syncUI();
  });

  stopBtn.addEventListener('click', () => {
    meas.stop();
    const m = meas.getState();
    sim.completedTrial = m.volumeML > 0 && m.elapsedS > 0;
    syncUI();
  });

  resetMeasBtn.addEventListener('click', () => {
    meas.reset();
    sim.completedTrial = false;
    syncUI();
  });

  saveObsBtn.addEventListener('click', () => {
    const m = meas.getState();
    if (m.elapsedS <= 0 || m.volumeL <= 0) {
      flash('Invalid measurement: time and volume must be greater than zero.', 'warn');
      return;
    }
    const row = P.computeObservationRow({
      volumeL: m.volumeL,
      timeS: m.elapsedS,
      tempC: sim.tempC,
      diameterM: sim.diameterM,
      observedFlow: obsRegimeSelect.value,
      thresholds: sim.thresholds,
    });
    const rows = Obs.addRow(row);
    renderObservations(rows);
    if (row.observedFlow !== row.calculatedFlow) {
      flash(`Saved Trial ${rows.length} — Note: Observed (${row.observedFlow}) differs from Calculated (${row.calculatedFlow}).`, 'warn');
    } else {
      flash(`Saved Trial ${rows.length} (Re = ${Math.round(row.Re)}, ${row.calculatedFlow}).`, 'ok');
    }
    meas.reset();
    sim.completedTrial = false;
    syncUI();
  });

  clearTableBtn.addEventListener('click', () => {
    if (Obs.loadAll().length === 0) return;
    if (window.confirm('Clear all recorded Reynolds observations?')) {
      renderObservations(Obs.clearAll());
    }
  });

  exportCsvBtn.addEventListener('click', () => {
    const rows = Obs.loadAll();
    if (!Obs.downloadCSV(rows, 'Reynolds_Experiment_Observations.csv')) {
      flash('No observations to export yet.', 'warn');
    }
  });

  function renderObservations(rows) {
    if (!rows || rows.length === 0) {
      obsBody.innerHTML = '<tr class="empty-row"><td colspan="9">No trials recorded yet — collect water using the measuring cylinder and stopwatch, then click "Save Observation".</td></tr>';
    } else {
      obsBody.innerHTML = rows.map((r, idx) => {
        const mismatch = r.observedFlow !== r.calculatedFlow;
        return `
          <tr>
            <td>${r.trial}</td>
            <td>${Number(r.volumeL).toFixed(3)}</td>
            <td>${Number(r.timeS).toFixed(2)}</td>
            <td>${Number(r.Q).toExponential(3)}</td>
            <td>${Number(r.v).toFixed(3)}</td>
            <td>${Math.round(r.Re)}</td>
            <td>${r.calculatedFlow}</td>
            <td>${r.observedFlow} ${mismatch ? '<span class="warn-tag" title="Differs from calculated regime">⚠</span>' : ''}</td>
            <td><button class="mini-btn del" data-idx="${idx}" title="Delete row">✕</button></td>
          </tr>`;
      }).join('');

      obsBody.querySelectorAll('.del').forEach((btn) => {
        btn.addEventListener('click', () => {
          const next = Obs.deleteRow(Number(btn.dataset.idx));
          renderObservations(next);
        });
      });
    }

    Obs.renderGraphSVG(graph1Svg, rows, {
      xKey: 'v',
      xLabel: 'Mean Velocity v (m/s)',
      xFormat: (val) => val.toFixed(2),
      thresholds: sim.thresholds,
    });
    Obs.renderGraphSVG(graph2Svg, rows, {
      xKey: 'Q',
      xLabel: 'Discharge Q (m³/s)',
      xFormat: (val) => val.toExponential(1),
      thresholds: sim.thresholds,
    });
  }

  // 20 Hz simulation loop for smooth tank head & cylinder filling
  setInterval(() => {
    const dt = 0.05;
    if (sim.pumpOn && sim.supplyValvePct > 0) {
      const bypassFactor = 1 - 0.65 * (sim.bypassValvePct / 100);
      const fillRate = (sim.supplyValvePct / 100) * bypassFactor * 0.25;
      sim.headLevel = Math.min(0.96, sim.headLevel + fillRate * dt);
    } else {
      const drainRate = sim.outletValvePct > 0 ? 0.08 * (sim.outletValvePct / 100) : 0.02;
      sim.headLevel = Math.max(0, sim.headLevel - drainRate * dt);
    }

    const hitCap = meas.tick(performance.now());
    if (hitCap) {
      sim.completedTrial = true;
      flash('Measuring cylinder reached maximum capacity — stopwatch stopped. Save or reset.', 'warn');
    }
    syncUI();
  }, 50);

  // Init
  updateSliderFill(supplySlider, 0);
  updateSliderFill(bypassSlider, 100);
  updateSliderFill(outletSlider, 0);
  updateSliderFill(dyeSlider, 65);
  updateSliderFill(tempSlider, 20);
  updateFluidDisplay();
  renderObservations(Obs.loadAll());
  flowAnim.start();
  syncUI();
})();
