// Observation & Results page controller for Pitot Tube.
(function () {
  const C = window.PitotConfig;
  const P = window.PitotPhysics;
  const Obs = window.PitotObservations;
  const Charts = window.PitotCharts;

  const el = (id) => document.getElementById(id);
  const mArr = el('mArr'), mMano = el('mMano'), mH1 = el('mH1'), mH2 = el('mH2');
  const mInit = el('mInit'), mFinal = el('mFinal'), mTime = el('mTime');
  const addTrialBtn = el('addTrialBtn'), exportCsvBtn = el('exportCsvBtn'), clearAllBtn = el('clearAllBtn');
  const obsMsg = el('obsMsg'), obsBody = el('obsTableBody');
  const g1 = el('obsG1'), g2 = el('obsG2'), g3 = el('obsG3');

  const statTrials = el('statTrials'), statAvgVa = el('statAvgVa'), statAvgVth = el('statAvgVth');
  const statAvgPhi = el('statAvgPhi'), statGraphPhi = el('statGraphPhi'), statRangePhi = el('statRangePhi');
  const statR2 = el('statR2'), conclusionBox = el('conclusionBox');

  function flash(msg, cls) {
    obsMsg.textContent = msg;
    obsMsg.className = 'msg-inline show ' + cls;
    clearTimeout(obsMsg._t);
    obsMsg._t = setTimeout(() => obsMsg.classList.remove('show'), 3600);
  }

  function renderAll() {
    const rows = Obs.loadAll();
    statTrials.textContent = rows.length;

    if (rows.length === 0) {
      obsBody.innerHTML = '<tr><td colspan="11" style="color:var(--muted); font-style:italic; padding:16px;">No trials recorded yet. Run the Simulation or add a manual trial above.</td></tr>';
      statAvgVa.textContent = '—'; statAvgVth.textContent = '—';
      statAvgPhi.textContent = '—'; statGraphPhi.textContent = '—';
      statRangePhi.textContent = '—'; statR2.textContent = '—';
      conclusionBox.innerHTML = '<b>Conclusion:</b> No valid observations recorded yet. Collect at least 2–5 trials to determine experimental and graph-derived Φ.';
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
          <td><button class="btn" style="padding:3px 8px; font-size:0.75rem;" data-del="${idx}">✕</button></td>
        </tr>`).join('');

      obsBody.querySelectorAll('[data-del]').forEach((btn) => {
        btn.addEventListener('click', () => {
          Obs.deleteRow(Number(btn.dataset.del));
          renderAll();
        });
      });

      const avgVa = rows.reduce((s, r) => s + Number(r.Va_cms), 0) / rows.length;
      const avgVth = rows.reduce((s, r) => s + Number(r.Vth_cms), 0) / rows.length;
      const phis = rows.map((r) => Number(r.phi));
      const avgPhi = phis.reduce((a, b) => a + b, 0) / phis.length;
      const minPhi = Math.min(...phis), maxPhi = Math.max(...phis);

      statAvgVa.textContent = avgVa.toFixed(1) + ' cm/s';
      statAvgVth.textContent = avgVth.toFixed(1) + ' cm/s';
      statAvgPhi.textContent = avgPhi.toFixed(3);
      statRangePhi.textContent = `${minPhi.toFixed(3)} – ${maxPhi.toFixed(3)}`;
    }

    const reg = Charts.renderAll({ vaVsSqrtH: g1, vaVsVth: g2, phiVsQa: g3 }, rows, C.G);
    if (reg.valid) {
      statGraphPhi.textContent = reg.phiGraph.toFixed(3);
      statR2.textContent = reg.r2.toFixed(4);
      const avgPhi = rows.reduce((s, r) => s + Number(r.phi), 0) / rows.length;
      conclusionBox.innerHTML =
        `<b>Experimental Conclusion (${rows.length} trials):</b> Average arithmetic coefficient of velocity is <b>Φ = ${avgPhi.toFixed(3)}</b>, ` +
        `while linear regression of V<sub>a</sub> vs. √h yields slope m = ${reg.slopeOrigin.toFixed(2)} and <b>Φ<sub>graph</sub> = ${reg.phiGraph.toFixed(3)}</b> (R² = ${reg.r2.toFixed(4)}).`;
    } else if (rows.length === 1) {
      statGraphPhi.textContent = 'Need ≥ 2 trials';
      statR2.textContent = '—';
      conclusionBox.innerHTML = `<b>Conclusion:</b> 1 trial recorded (Φ = ${Number(rows[0].phi).toFixed(3)}). Record at least 2–5 trials across different flow rates for graph regression.`;
    }
  }

  addTrialBtn.addEventListener('click', () => {
    const h1 = Number(mH1.value), h2 = Number(mH2.value);
    const initL = Number(mInit.value), finalL = Number(mFinal.value), t = Number(mTime.value);
    if (!isFinite(h1) || !isFinite(h2) || h1 === h2 || !(finalL > initL) || !(t > 0)) {
      flash('Enter distinct h₁, h₂, final level > initial level, and time > 0.', 'warn');
      return;
    }
    const manoType = mMano.value;
    const Sm = manoType === 'heavy_utube' ? C.HEAVY_MANO_SG : manoType === 'inverted_utube' ? C.LIGHT_MANO_SG : C.WATER_SG;
    const trial = P.computeTrialFromManualReadings({
      arrangementId: mArr.value,
      manometerType: manoType,
      pipeDiaM: C.PIPE_DIAMETER_M,
      probeRadialFrac: 0,
      Sm, Sf: C.WATER_SG,
      h1Cm: h1, h2Cm: h2, initialLevelCm: initL, finalLevelCm: finalL, timeS: t,
      tankAreaM2: C.COLLECTING_TANK_AREA_M2, gVal: C.G,
    });
    Obs.addRow(trial);
    flash(`Added trial (Φ = ${trial.phi.toFixed(3)}).`, 'ok');
    renderAll();
  });

  exportCsvBtn.addEventListener('click', () => {
    if (!Obs.downloadCSV(Obs.loadAll(), 'Pitot_Tube_Observations.csv')) {
      flash('No observations available to export.', 'warn');
    }
  });

  clearAllBtn.addEventListener('click', () => {
    if (Obs.loadAll().length === 0) return;
    if (window.confirm('Clear all saved Pitot Tube observations?')) {
      Obs.clearAll();
      renderAll();
    }
  });

  renderAll();
})();
