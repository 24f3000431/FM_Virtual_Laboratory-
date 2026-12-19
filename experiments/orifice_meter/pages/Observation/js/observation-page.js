// Observation & Results page controller for Orifice Meter.
(function () {
  const C = window.OrificeConfig;
  const P = window.OrificePhysics;
  const Obs = window.OrificeObservations;
  const Charts = window.OrificeCharts;

  const el = (id) => document.getElementById(id);
  const mH1 = el('mH1'), mH2 = el('mH2'), mInit = el('mInit'), mFinal = el('mFinal'), mTime = el('mTime');
  const addTrialBtn = el('addTrialBtn'), exportCsvBtn = el('exportCsvBtn'), clearAllBtn = el('clearAllBtn');
  const obsMsg = el('obsMsg'), obsBody = el('obsTableBody');
  const g1 = el('obsG1'), g2 = el('obsG2'), g3 = el('obsG3');

  const statTrials = el('statTrials'), statAvgQact = el('statAvgQact'), statAvgQth = el('statAvgQth');
  const statAvgCd = el('statAvgCd'), statRangeCd = el('statRangeCd'), conclusionBox = el('conclusionBox');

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
      obsBody.innerHTML = '<tr><td colspan="11" style="color:var(--muted); font-style:italic; padding:18px;">No trials recorded yet. Run the Simulation or enter manual readings above.</td></tr>';
      statAvgQact.textContent = '—'; statAvgQth.textContent = '—';
      statAvgCd.textContent = '—'; statRangeCd.textContent = '—';
      conclusionBox.innerHTML = '<b>Conclusion:</b> No valid observations recorded yet. Complete at least one trial to compute experimental C<sub>d</sub>.';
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
          <td><button class="btn" style="padding:3px 8px; font-size:0.75rem;" data-del="${idx}">✕</button></td>
        </tr>`).join('');

      obsBody.querySelectorAll('[data-del]').forEach((btn) => {
        btn.addEventListener('click', () => {
          Obs.deleteRow(Number(btn.dataset.del));
          renderAll();
        });
      });

      const avgQact = rows.reduce((s, r) => s + Number(r.Qact), 0) / rows.length;
      const avgQth = rows.reduce((s, r) => s + Number(r.Qth), 0) / rows.length;
      const cds = rows.map((r) => Number(r.Cd));
      const avgCd = cds.reduce((a, b) => a + b, 0) / cds.length;
      const minCd = Math.min(...cds), maxCd = Math.max(...cds);

      statAvgQact.textContent = avgQact.toExponential(3) + ' m³/s';
      statAvgQth.textContent = avgQth.toExponential(3) + ' m³/s';
      statAvgCd.textContent = avgCd.toFixed(3);
      statRangeCd.textContent = `${minCd.toFixed(3)} – ${maxCd.toFixed(3)} (Δ=${(maxCd - minCd).toFixed(3)})`;

      conclusionBox.innerHTML = avgCd > 0 && avgCd < 1
        ? `<b>Experimental Conclusion:</b> Across <b>${rows.length}</b> trial(s), the mean coefficient of discharge is <b>C<sub>d</sub> = ${avgCd.toFixed(3)}</b> (range ${minCd.toFixed(3)}–${maxCd.toFixed(3)}). Because C<sub>d</sub> &lt; 1, actual discharge is consistently lower than ideal theoretical discharge due to vena-contracta contraction and downstream eddy losses.`
        : `<b>Experimental Conclusion:</b> Across <b>${rows.length}</b> trial(s), mean C<sub>d</sub> = <b>${avgCd.toFixed(3)}</b>. Check manual manometer or stopwatch readings if C<sub>d</sub> ≥ 1.`;
    }

    Charts.renderAll({ qVsH: g1, qthVsQact: g2, cdVsQact: g3 }, rows);
  }

  addTrialBtn.addEventListener('click', () => {
    const h1 = Number(mH1.value), h2 = Number(mH2.value);
    const initL = Number(mInit.value), finalL = Number(mFinal.value), t = Number(mTime.value);
    if (!isFinite(h1) || !isFinite(h2) || h1 === h2 || !(finalL > initL) || !(t > 0)) {
      flash('Enter distinct h₁, h₂, final level > initial level, and time > 0.', 'warn');
      return;
    }
    const row = P.computeTrialFromManualReadings({
      h1Cm: h1, h2Cm: h2, initialLevelCm: initL, finalLevelCm: finalL, timeS: t,
      d1M: C.PIPE_DIAMETER_M, d2M: C.ORIFICE_DIAMETER_M, tankAreaM2: C.MEASURING_TANK_AREA_M2,
      tempC: C.DEFAULT_TEMP_C, rhoWater: C.WATER_DENSITY_20C, rhoMercury: C.MERCURY_DENSITY_20C, gVal: C.G,
    });
    Obs.addRow(row);
    flash(`Added trial (Cd = ${row.Cd.toFixed(3)}).`, 'ok');
    renderAll();
  });

  exportCsvBtn.addEventListener('click', () => {
    if (!Obs.downloadCSV(Obs.loadAll(), 'Orifice_Meter_Observations.csv')) {
      flash('No observations available to export.', 'warn');
    }
  });

  clearAllBtn.addEventListener('click', () => {
    if (Obs.loadAll().length === 0) return;
    if (window.confirm('Clear all saved Orifice Meter trials?')) {
      Obs.clearAll();
      renderAll();
    }
  });

  renderAll();
})();
