// Observation & Results page controller for Metacentric Height.
(function () {
  const C = window.MetacentricConfig;
  const P = window.MetacentricPhysics;
  const Obs = window.MetacentricObservations;
  const Charts = window.MetacentricCharts;

  const el = (id) => document.getElementById(id);
  const mWSmall = el('mWSmall'), mWTotal = el('mWTotal'), mX = el('mX'), mZv = el('mZv'), mTheta = el('mTheta');
  const addTrialBtn = el('addTrialBtn'), exportCsvBtn = el('exportCsvBtn'), clearAllBtn = el('clearAllBtn');
  const obsMsg = el('obsMsg'), obsBody = el('obsTableBody');
  const g1 = el('obsG1'), g2 = el('obsG2'), g3 = el('obsG3');

  const statTrials = el('statTrials'), statAvgGM = el('statAvgGM'), statZeroGM = el('statZeroGM');
  const statAvgTheta = el('statAvgTheta'), statStab = el('statStab'), conclusionBox = el('conclusionBox');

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
      obsBody.innerHTML = '<tr><td colspan="7" style="color:var(--muted); font-style:italic; padding:16px;">No observations recorded yet. Run the Simulation or add manual readings above.</td></tr>';
      statAvgGM.textContent = '—'; statZeroGM.textContent = '—';
      statAvgTheta.textContent = '—'; statStab.textContent = '—';
      conclusionBox.innerHTML = '<b>Conclusion:</b> No valid observations recorded yet. Record at least 2–5 trials to determine experimental GM and zero-angle extrapolated GM(0).';
    } else {
      obsBody.innerHTML = rows.map((r, idx) => `
        <tr>
          <td>${r.trial}</td>
          <td>${Number(r.wKg).toFixed(2)}</td>
          <td>${Number(r.WKg).toFixed(2)}</td>
          <td>${Number(r.xM).toFixed(3)}</td>
          <td>${Number(r.thetaDeg).toFixed(2)}°</td>
          <td><b>${Number(r.gmExp).toFixed(4)}</b></td>
          <td><button class="btn" style="padding:3px 8px; font-size:0.75rem;" data-del="${idx}">✕</button></td>
        </tr>`).join('');

      obsBody.querySelectorAll('[data-del]').forEach((btn) => {
        btn.addEventListener('click', () => {
          Obs.deleteRow(Number(btn.dataset.del));
          renderAll();
        });
      });

      const avgGM = rows.reduce((s, r) => s + Number(r.gmExp), 0) / rows.length;
      const avgTheta = rows.reduce((s, r) => s + Math.abs(Number(r.thetaDeg)), 0) / rows.length;
      statAvgGM.textContent = avgGM.toFixed(4) + ' m';
      statAvgTheta.textContent = avgTheta.toFixed(2) + '°';
      statStab.textContent = avgGM > C.NEUTRAL_GM_TOL_M ? 'Stable' : avgGM < -C.NEUTRAL_GM_TOL_M ? 'Unstable' : 'Neutral';
    }

    const fit = Charts.renderAll({ gmVsTheta: g1, thetaVsX: g2, gmVsZv: g3 }, rows);
    if (fit.valid) {
      statZeroGM.textContent = fit.gmZero.toFixed(4) + ' m';
      const avgGM = rows.reduce((s, r) => s + Number(r.gmExp), 0) / rows.length;
      conclusionBox.innerHTML =
        `<b>Experimental Conclusion (${rows.length} trials):</b> Average experimental metacentric height is <b>GM = ${avgGM.toFixed(4)} m</b>, ` +
        `and linear extrapolation to zero heel yields <b>GM(θ=0) = ${fit.gmZero.toFixed(4)} m</b> (R² = ${fit.r2.toFixed(3)}). ` +
        `Since GM ${fit.gmZero > 0 ? '&gt; 0, the floating pontoon exhibits <b>stable</b> initial equilibrium.' : '≤ 0, the pontoon is neutral or unstable.'}`;
    } else if (rows.length === 1) {
      statZeroGM.textContent = 'Need ≥ 2 trials';
      conclusionBox.innerHTML = `<b>Conclusion:</b> 1 trial recorded (GM = ${Number(rows[0].gmExp).toFixed(4)} m). Record at least 2–5 trials for zero-angle extrapolation.`;
    }
  }

  addTrialBtn.addEventListener('click', () => {
    const wKg = Number(mWSmall.value), WKg = Number(mWTotal.value);
    const xM = Number(mX.value), zvM = Number(mZv.value), thetaDeg = Number(mTheta.value);
    const res = P.computeExperimentalGM({ wKg, WKg, xM, thetaDeg });
    if (!res.ok) {
      flash(res.reason, 'warn');
      return;
    }
    const stability = res.gm > C.NEUTRAL_GM_TOL_M ? 'Stable' : res.gm < -C.NEUTRAL_GM_TOL_M ? 'Unstable' : 'Neutral';
    Obs.addRow({
      wKg, mvKg: C.VERT_WEIGHT_KG, WKg, xM, zvM,
      thetaDeg, simThetaDeg: thetaDeg, gmExp: res.gm, stability,
    });
    flash(`Added trial (GM = ${res.gm.toFixed(4)} m).`, 'ok');
    renderAll();
  });

  exportCsvBtn.addEventListener('click', () => {
    const rows = Obs.loadAll();
    const fit = P.computeZeroAngleExtrapolation(rows);
    if (!Obs.downloadCSV(rows, fit.valid ? fit.gmZero : null, 'Metacentric_Height_Observations.csv')) {
      flash('No observations available to export.', 'warn');
    }
  });

  clearAllBtn.addEventListener('click', () => {
    if (Obs.loadAll().length === 0) return;
    if (window.confirm('Clear all saved Metacentric Height observations?')) {
      Obs.clearAll();
      renderAll();
    }
  });

  renderAll();
})();
