// UI controller, SVG animation, stopwatch, and observation table for Venturimeter simulation.
(function () {
  const P = window.VenturiPhysics;

  let pumpOn = false, valvePct = 0, drainClosed = false;
  let tankLevel = 0, x1 = P.BASELINE, x2 = P.BASELINE;
  let running = false, startTime = 0, startLevel = 0, elapsed = 0, pendingReady = false, lastT = 0;
  let records = [];

  const el = (id) => document.getElementById(id);
  const pumpBtn = el('pumpBtn'), pumpNote = el('pumpNote');
  const valveSlider = el('valveSlider'), valvePctLabel = el('valvePctLabel');
  const liveQtrue = el('liveQtrue'), liveHm = el('liveHm'), hmOverlay = el('hmOverlay');
  const liqLeft = el('liqLeft'), liqRight = el('liqRight'), tickLeft = el('tickLeft'), tickRight = el('tickRight');
  const hmArrowLine = el('hmArrowLine'), hmArrowLabel = el('hmArrowLabel');
  const flowUp = el('flowUp'), flowThroat = el('flowThroat'), flowDown = el('flowDown');
  const tankWaterFill = el('tankWaterFill'), liveLevel = el('liveLevel');
  const drainBtn = el('drainBtn');
  const swDisplay = el('swDisplay'), startBtn = el('startBtn'), resetBtn = el('resetBtn');
  const tX1 = el('tX1'), tX2 = el('tX2'), tHead = el('tHead');
  const addRowBtn = el('addRowBtn'), telemetryMsg = el('telemetryMsg');
  const obsBody = el('obsBody'), obsFoot = el('obsFoot'), avgCd = el('avgCd');
  const stepBadge = el('stepBadge'), stepText = el('stepText'), statusStrip = el('statusStrip');
  const copyBtn = el('copyBtn'), downloadBtn = el('downloadBtn'), clearTableBtn = el('clearTableBtn');

  function flash(elm, text, cls) {
    elm.textContent = text;
    elm.className = 'msg-inline show ' + cls;
    clearTimeout(elm._t);
    elm._t = setTimeout(() => elm.classList.remove('show'), 3200);
  }

  function fmtTime(s) {
    const m = Math.floor(s / 60), sec = s - m * 60;
    return String(m).padStart(2, '0') + ':' + sec.toFixed(1).padStart(4, '0');
  }

  function setStep(n, text, done) {
    stepBadge.textContent = 'STEP ' + n;
    stepText.innerHTML = text;
    statusStrip.classList.toggle('done', !!done);
  }

  function refreshStep() {
    if (!pumpOn) { setStep(1, 'Switch the <strong>Main Pump</strong> ON to begin water flow.'); return; }
    if (valvePct === 0) { setStep(2, 'Open the <strong>Inlet Control Valve</strong> to set a flow velocity.'); return; }
    if (!drainClosed) { setStep(3, 'Close the <strong>Drain Valve</strong> so the tank begins collecting water.'); return; }
    if (!running && !pendingReady) { setStep(4, 'Click <strong>Start</strong> to time the 2&nbsp;cm tank rise.'); return; }
    if (running) { setStep(5, 'Timing in progress — waiting for the 2&nbsp;cm rise…'); return; }
    if (pendingReady) { setStep(6, 'Click <strong>Add Row</strong> to log this trial.', true); return; }
    setStep(7, 'Adjust the valve and repeat for another trial.');
  }

  // ===== pump =====
  pumpBtn.addEventListener('click', () => {
    pumpOn = !pumpOn;
    pumpBtn.textContent = pumpOn ? 'ON' : 'OFF';
    pumpBtn.classList.toggle('on', pumpOn);
    pumpNote.textContent = pumpOn ? 'motor running' : 'click to energize';
    valveSlider.disabled = !pumpOn;
    if (!pumpOn) {
      valveSlider.value = 0; valvePct = 0; updateValveUI();
      drainClosed = false;
      resetStopwatch();
    }
    updateDrainUI();
    updateManometer();
    updateFlowAnim();
    refreshStep();
  });

  // ===== valve =====
  function updateValveUI() {
    valvePctLabel.textContent = valvePct + '%';
    valveSlider.style.setProperty('--fill', valvePct + '%');
  }
  valveSlider.addEventListener('input', () => {
    valvePct = Number(valveSlider.value);
    updateValveUI();
    updateManometer();
    updateFlowAnim();
    refreshStep();
  });

  // ===== manometer & flow animation =====
  function updateManometer() {
    const hm = pumpOn ? P.computeHm(valvePct) : 0;
    x1 = P.BASELINE + hm / 2;
    x2 = P.BASELINE - hm / 2;

    const SCALE = 5; // px per cm
    const bendY = 282;
    const yL = bendY - x1 * SCALE;
    const yR = bendY - x2 * SCALE;
    liqLeft.setAttribute('y', yL); liqLeft.setAttribute('height', Math.max(0, bendY - yL));
    liqRight.setAttribute('y', yR); liqRight.setAttribute('height', Math.max(0, bendY - yR));
    tickLeft.setAttribute('y1', yL); tickLeft.setAttribute('y2', yL);
    tickRight.setAttribute('y1', yR); tickRight.setAttribute('y2', yR);

    const midY = (yL + yR) / 2;
    hmArrowLine.setAttribute('y1', Math.min(yL, yR));
    hmArrowLine.setAttribute('y2', Math.max(yL, yR));
    hmArrowLabel.setAttribute('y', midY + 3);

    liveHm.innerHTML = hm.toFixed(1) + '<span style="font-size:0.6rem;"> cm</span>';
    hmOverlay.textContent = hm.toFixed(1);
    liveQtrue.innerHTML = Math.round(P.computeQtrue(pumpOn, valvePct)) + '<span style="font-size:0.6rem;"> cm³/s</span>';
  }

  function updateFlowAnim() {
    const active = pumpOn && valvePct > 0;
    [flowUp, flowThroat, flowDown].forEach((g2) => { g2.style.opacity = active ? '' : '0.15'; });
    if (!active) {
      [flowUp, flowThroat, flowDown].forEach((g2) => { g2.style.animation = 'none'; });
      return;
    }
    const speedFactor = valvePct / 100;
    const baseDur = 2.2 - speedFactor * 1.7;
    const throatDur = Math.max(0.18, baseDur / 2.2);
    flowUp.style.animation = `flowmoveDash ${baseDur}s linear infinite`;
    flowDown.style.animation = `flowmoveDash ${baseDur}s linear infinite`;
    flowThroat.style.animation = `flowmoveDash ${throatDur}s linear infinite`;
  }

  // ===== drain / tank =====
  function updateDrainUI() {
    drainBtn.textContent = drainClosed ? 'CLOSED' : 'OPEN';
    drainBtn.classList.toggle('on', drainClosed);
    drainBtn.disabled = !pumpOn;
    startBtn.disabled = !drainClosed || running || !pumpOn || valvePct === 0;
  }
  drainBtn.addEventListener('click', () => {
    if (!pumpOn) return;
    drainClosed = !drainClosed;
    updateDrainUI();
    refreshStep();
  });

  // ===== stopwatch (auto-stop at +2cm rise) =====
  function resetStopwatch() {
    running = false; elapsed = 0; pendingReady = false; lastT = 0;
    swDisplay.textContent = fmtTime(0);
    tX1.textContent = '—'; tX2.textContent = '—'; tHead.textContent = '—';
    startBtn.textContent = '▶ Start';
    startBtn.disabled = !drainClosed || !pumpOn || valvePct === 0;
    resetBtn.disabled = true; addRowBtn.disabled = true;
  }
  startBtn.addEventListener('click', () => {
    if (!drainClosed) { flash(telemetryMsg, 'Close the drain valve first.', 'warn'); return; }
    running = true; startTime = performance.now(); startLevel = tankLevel; elapsed = 0; pendingReady = false;
    startBtn.textContent = '⏱ Timing…'; startBtn.disabled = true; resetBtn.disabled = false; addRowBtn.disabled = true;
    refreshStep();
  });
  resetBtn.addEventListener('click', () => { resetStopwatch(); refreshStep(); });

  // ===== add row =====
  addRowBtn.addEventListener('click', () => {
    if (!pendingReady) return;
    const row = P.computeTrialFromReadings(x1, x2, lastT);
    records.push({ n: records.length + 1, ...row });
    renderTable();
    flash(telemetryMsg, 'Row added. Drain re-open recommended for next trial.', 'ok');
    drainClosed = false; updateDrainUI();
    resetStopwatch();
    refreshStep();
  });

  // ===== table =====
  function renderTable() {
    if (records.length === 0) {
      obsBody.innerHTML = '<tr class="empty-row"><td colspan="10">No trials logged yet — run the stopwatch and click "Add Row".</td></tr>';
      obsFoot.style.display = 'none';
      return;
    }
    obsBody.innerHTML = records.map((r, i) => `
      <tr data-idx="${i}">
        <td>${r.n}</td>
        <td class="c-x1">${r.x1}</td>
        <td class="c-x2">${r.x2}</td>
        <td>${r.x}</td>
        <td>${r.head}</td>
        <td class="c-t">${r.t}</td>
        <td>${r.qact}</td>
        <td>${r.qth}</td>
        <td>${r.cd}</td>
        <td><div class="row-actions">
          <button class="mini-btn edit-btn" title="Edit">✎</button>
          <button class="mini-btn del del-btn" title="Delete">✕</button>
        </div></td>
      </tr>`).join('');
    const avg = records.reduce((s, r) => s + Number(r.cd), 0) / records.length;
    avgCd.textContent = avg.toFixed(3);
    obsFoot.style.display = 'table-row-group';

    obsBody.querySelectorAll('.del-btn').forEach((btn) => btn.addEventListener('click', (e) => {
      const idx = Number(e.target.closest('tr').dataset.idx);
      records.splice(idx, 1);
      records.forEach((r, i) => { r.n = i + 1; });
      renderTable();
    }));

    obsBody.querySelectorAll('.edit-btn').forEach((btn) => btn.addEventListener('click', (e) => {
      const tr = e.target.closest('tr');
      const idx = Number(tr.dataset.idx);
      const r = records[idx];
      if (btn.dataset.editing === '1') {
        const nx1 = Number(tr.querySelector('.c-x1 input').value);
        const nx2 = Number(tr.querySelector('.c-x2 input').value);
        const nt = Number(tr.querySelector('.c-t input').value);
        records[idx] = { n: r.n, ...P.computeTrialFromReadings(nx1, nx2, nt) };
        renderTable();
      } else {
        tr.querySelector('.c-x1').innerHTML = `<input class="cell-input" value="${r.x1}">`;
        tr.querySelector('.c-x2').innerHTML = `<input class="cell-input" value="${r.x2}">`;
        tr.querySelector('.c-t').innerHTML = `<input class="cell-input" value="${r.t}">`;
        btn.textContent = '✓'; btn.dataset.editing = '1';
      }
    }));
  }

  function tableAsCSV() {
    const header = ['Trial', 'x1(cm)', 'x2(cm)', 'x(cm)', 'Head h(m H2O)', 't for 2cm rise(s)', 'Q_actual(cm3/s)', 'Q_theoretical(cm3/s)', 'Cd'];
    const rows = records.map((r) => [r.n, r.x1, r.x2, r.x, r.head, r.t, r.qact, r.qth, r.cd]);
    return [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
  }

  downloadBtn.addEventListener('click', () => {
    if (records.length === 0) { flash(telemetryMsg, 'No data to export yet.', 'warn'); return; }
    const blob = new Blob([tableAsCSV()], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = 'venturimeter_observations.csv'; a.click();
    URL.revokeObjectURL(url);
  });

  copyBtn.addEventListener('click', () => {
    if (records.length === 0) { flash(telemetryMsg, 'No data to copy yet.', 'warn'); return; }
    navigator.clipboard.writeText(tableAsCSV()).then(() => flash(telemetryMsg, 'Table copied to clipboard.', 'ok'));
  });

  clearTableBtn.addEventListener('click', () => { records = []; renderTable(); });

  // ===== main tick (10 Hz) =====
  setInterval(() => {
    if (pumpOn && drainClosed && valvePct > 0) {
      const rate = P.computeQtrue(pumpOn, valvePct) / P.A_TANK;
      tankLevel = Math.min(P.GAUGE_MAX - 0.2, tankLevel + rate * 0.1);
    } else if (!drainClosed && tankLevel > 0) {
      tankLevel = Math.max(0, tankLevel - 4 * 0.1);
    }
    const pxPerCm = 198 / 30;
    const hpx = tankLevel * pxPerCm;
    tankWaterFill.setAttribute('y', 220 - hpx);
    tankWaterFill.setAttribute('height', hpx);
    liveLevel.textContent = tankLevel.toFixed(1);

    if (running) {
      elapsed = (performance.now() - startTime) / 1000;
      swDisplay.textContent = fmtTime(elapsed);
      if (tankLevel - startLevel >= P.RISE_TARGET) {
        running = false; pendingReady = true; lastT = elapsed;
        tX1.textContent = x1.toFixed(1); tX2.textContent = x2.toFixed(1);
        tHead.textContent = (((x1 - x2) * P.SG_FACTOR) / 100).toFixed(4);
        startBtn.textContent = '✓ Complete';
        addRowBtn.disabled = false;
        flash(telemetryMsg, '2 cm rise reached — click "Add Row" to log this trial.', 'ok');
        refreshStep();
      }
    }
    if (pumpOn && valvePct > 0) updateManometer();
  }, 100);

  // ===== init =====
  updateValveUI(); updateManometer(); updateFlowAnim(); updateDrainUI(); resetStopwatch(); renderTable(); refreshStep();
})();
