// Observation page controller: reuses ReynoldsConfig, ReynoldsPhysics, and ReynoldsObservations.
(function () {
  const C = window.ReynoldsConfig;
  const P = window.ReynoldsPhysics;
  const Obs = window.ReynoldsObservations;

  const el = (id) => document.getElementById(id);
  const tempSlider = el('obsTempSlider'), tempLabel = el('obsTempVal');
  const pRho = el('pRho'), pMu = el('pMu'), pNu = el('pNu');
  const manVol = el('manVol'), manTime = el('manTime'), manObsFlow = el('manObsFlow');
  const addManualBtn = el('addManualBtn'), exportCsvBtn = el('exportCsvBtn'), clearAllBtn = el('clearAllBtn');
  const obsTableBody = el('obsTableBody'), obsPageMsg = el('obsPageMsg');
  const g1 = el('obsGraph1'), g2 = el('obsGraph2');

  const statTrials = el('statTrials'), statMinRe = el('statMinRe'), statMaxRe = el('statMaxRe'), statCritRe = el('statCritRe');
  const transitionSummary = el('transitionSummary');

  function flash(msg, cls) {
    obsPageMsg.textContent = msg;
    obsPageMsg.className = 'msg-inline show ' + cls;
    clearTimeout(obsPageMsg._t);
    obsPageMsg._t = setTimeout(() => obsPageMsg.classList.remove('show'), 3600);
  }

  function updateFluidParams() {
    const t = Number(tempSlider.value);
    tempLabel.textContent = t + ' °C';
    const props = P.getWaterProperties(t);
    pRho.textContent = props.rho.toFixed(1) + ' kg/m³';
    pMu.textContent = (props.mu * 1000).toFixed(3) + ' × 10⁻³ Pa·s';
    pNu.textContent = (props.nu * 1e6).toFixed(3) + ' × 10⁻⁶ m²/s';
  }

  function updateResultsSummary(rows) {
    statTrials.textContent = rows.length;
    if (rows.length === 0) {
      statMinRe.textContent = '—';
      statMaxRe.textContent = '—';
      statCritRe.textContent = 'Pending data';
      transitionSummary.textContent = 'Record laminar, transitional, and/or turbulent trials in the Simulation (or add observations above) to estimate the experimental transition interval.';
      return;
    }

    const res = rows.map((r) => Number(r.Re));
    statMinRe.textContent = Math.round(Math.min(...res));
    statMaxRe.textContent = Math.round(Math.max(...res));

    const sorted = [...rows].sort((a, b) => Number(a.Re) - Number(b.Re));
    const lamRows = sorted.filter((r) => r.observedFlow === 'Laminar');
    const nonLamRows = sorted.filter((r) => r.observedFlow !== 'Laminar');

    if (lamRows.length > 0 && nonLamRows.length > 0) {
      const highestLam = Math.round(Math.max(...lamRows.map((r) => Number(r.Re))));
      const lowestNonLam = Math.round(Math.min(...nonLamRows.map((r) => Number(r.Re))));
      const estCrit = Math.round((highestLam + lowestNonLam) / 2);
      statCritRe.textContent = `~${estCrit}`;
      transitionSummary.innerHTML =
        `Based on your <b>observed</b> flow patterns, the highest laminar reading occurred at <b>Re = ${highestLam}</b> and the earliest non-laminar reading at <b>Re = ${lowestNonLam}</b>. ` +
        `This gives an estimated experimental critical Reynolds number of <b>~${estCrit}</b> (compared with conventional engineering reference limits of 2300–4000).`;
    } else {
      statCritRe.textContent = 'Need both regimes';
      transitionSummary.textContent = 'To estimate the experimental critical Reynolds number, record at least one Laminar trial and one Transitional or Turbulent trial.';
    }
  }

  function renderAll() {
    const rows = Obs.loadAll();
    if (rows.length === 0) {
      obsTableBody.innerHTML = '<tr><td colspan="8" style="color:var(--muted); font-style:italic; padding:18px;">No experimental observations recorded yet. Run the Simulation or add a manual trial above.</td></tr>';
    } else {
      obsTableBody.innerHTML = rows.map((r, idx) => {
        const mismatch = r.observedFlow !== r.calculatedFlow;
        return `
          <tr>
            <td>${r.trial}</td>
            <td>${Number(r.volumeL).toFixed(3)}</td>
            <td>${Number(r.timeS).toFixed(2)}</td>
            <td>${Number(r.Q).toExponential(3)}</td>
            <td>${Number(r.v).toFixed(3)}</td>
            <td>${Math.round(r.Re)}</td>
            <td><b>${r.calculatedFlow}</b> / ${r.observedFlow} ${mismatch ? '<span style="color:var(--amber); font-weight:700;" title="Observed regime differs from calculated regime">⚠</span>' : ''}</td>
            <td><button class="btn" style="padding:3px 9px; font-size:0.75rem;" data-del="${idx}">✕</button></td>
          </tr>`;
      }).join('');

      obsTableBody.querySelectorAll('[data-del]').forEach((btn) => {
        btn.addEventListener('click', () => {
          Obs.deleteRow(Number(btn.dataset.del));
          renderAll();
        });
      });
    }

    Obs.renderGraphSVG(g1, rows, {
      xKey: 'v',
      xLabel: 'Mean Velocity v (m/s)',
      xFormat: (val) => val.toFixed(2),
      thresholds: C.DEFAULT_THRESHOLDS,
    });
    Obs.renderGraphSVG(g2, rows, {
      xKey: 'Q',
      xLabel: 'Discharge Q (m³/s)',
      xFormat: (val) => val.toExponential(1),
      thresholds: C.DEFAULT_THRESHOLDS,
    });
    updateResultsSummary(rows);
  }

  tempSlider.addEventListener('input', updateFluidParams);

  addManualBtn.addEventListener('click', () => {
    const volL = Number(manVol.value);
    const timeS = Number(manTime.value);
    if (!(volL > 0) || !(timeS > 0)) {
      flash('Enter positive values for both collected volume (L) and time (s).', 'warn');
      return;
    }
    const row = P.computeObservationRow({
      volumeL: volL,
      timeS,
      tempC: Number(tempSlider.value),
      diameterM: C.PIPE_DIAMETER_M,
      observedFlow: manObsFlow.value,
      thresholds: C.DEFAULT_THRESHOLDS,
    });
    Obs.addRow(row);
    if (row.observedFlow !== row.calculatedFlow) {
      flash(`Added trial — Warning: Observed (${row.observedFlow}) disagrees with Calculated (${row.calculatedFlow}, Re = ${Math.round(row.Re)}).`, 'warn');
    } else {
      flash(`Added trial (Re = ${Math.round(row.Re)}, ${row.calculatedFlow}).`, 'ok');
    }
    renderAll();
  });

  exportCsvBtn.addEventListener('click', () => {
    const rows = Obs.loadAll();
    if (!Obs.downloadCSV(rows, 'Reynolds_Experiment_Observations.csv')) {
      flash('No observations available to export.', 'warn');
    }
  });

  clearAllBtn.addEventListener('click', () => {
    if (Obs.loadAll().length === 0) return;
    if (window.confirm('Are you sure you want to clear all saved observations?')) {
      Obs.clearAll();
      renderAll();
    }
  });

  updateFluidParams();
  renderAll();
})();
