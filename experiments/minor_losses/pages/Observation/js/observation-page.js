// Observation & Results page controller for Minor Losses in Pipe Fittings.
(function () {
  const C = window.MinorLossesConfig;
  const P = window.MinorLossesPhysics;
  const Obs = window.MinorLossesObservations;
  const Charts = window.MinorLossesCharts;

  const el = (id) => document.getElementById(id);
  const fitSel = el('obsFittingSelect'), geomCard = el('geomCard');
  const mInit = el('mInit'), mFinal = el('mFinal'), mTime = el('mTime'), mH1 = el('mH1'), mH2 = el('mH2');
  const addTrialBtn = el('addTrialBtn'), exportFittingBtn = el('exportFittingBtn'), exportAllBtn = el('exportAllBtn'), clearFittingBtn = el('clearFittingBtn');
  const obsMsg = el('obsMsg'), headerRow = el('obsHeaderRow'), obsBody = el('obsBody'), avgKDisp = el('obsAvgK');
  const g1 = el('obsG1'), g2 = el('obsG2'), g3 = el('obsG3');
  const summaryBody = el('summaryBody'), conclusionBox = el('conclusionBox');

  function flash(msg, cls) {
    obsMsg.textContent = msg;
    obsMsg.className = 'msg-inline show ' + cls;
    clearTimeout(obsMsg._t);
    obsMsg._t = setTimeout(() => obsMsg.classList.remove('show'), 3600);
  }

  function renderGeomInfo(fitting) {
    const d1 = fitting.type === 'contraction' ? C.LARGE_PIPE_DIAMETER_M : C.MAIN_PIPE_DIAMETER_M;
    const d2 = fitting.type === 'enlargement' ? C.LARGE_PIPE_DIAMETER_M : C.MAIN_PIPE_DIAMETER_M;
    const a1 = P.circularArea(d1) * 1e4;
    const a2 = P.circularArea(d2) * 1e4;
    geomCard.innerHTML = `
      <div class="spec-item"><div class="lab">Selected Fitting</div><div class="val" style="font-size:0.95rem;">${fitting.name}</div></div>
      <div class="spec-item"><div class="lab">Upstream d₁ / a₁</div><div class="val" style="font-size:0.95rem;">${(d1 * 1000).toFixed(0)} mm (${a1.toFixed(2)} cm²)</div></div>
      <div class="spec-item"><div class="lab">Downstream d₂ / a₂</div><div class="val" style="font-size:0.95rem;">${(d2 * 1000).toFixed(0)} mm (${a2.toFixed(2)} cm²)</div></div>
      <div class="spec-item"><div class="lab">Tank Area Aₜ (Assumed)</div><div class="val" style="font-size:0.95rem;">900 cm² (0.09 m²)</div></div>
      <div class="spec-item"><div class="lab">Reference Velocity</div><div class="val" style="font-size:0.82rem;">${fitting.refVelocityLabel}</div></div>
    `;
  }

  function renderAll() {
    const fittingId = fitSel.value;
    const fitting = P.getFittingById(fittingId);
    renderGeomInfo(fitting);

    const allRows = Obs.loadAll();
    const rows = allRows.filter((r) => r.fittingId === fittingId);

    if (fitting.type === 'enlargement') {
      headerRow.innerHTML = '<th>S.No.</th><th>Initial (cm)</th><th>Final (cm)</th><th>Time (s)</th><th>Q (cm³/s)</th><th>Left h₁ (cm)</th><th>Right h₂ (cm)</th><th>hL (cm)</th><th>V₂ (cm/s)</th><th>V₁ (cm/s)</th><th>K</th><th>Action</th>';
    } else if (fitting.type === 'contraction') {
      headerRow.innerHTML = '<th>S.No.</th><th>Initial (cm)</th><th>Final (cm)</th><th>Time (s)</th><th>Q (cm³/s)</th><th>Left h₁ (cm)</th><th>Right h₂ (cm)</th><th>hL (cm)</th><th>V_large (cm/s)</th><th>V_small (cm/s)</th><th>Kc</th><th>Action</th>';
    } else {
      headerRow.innerHTML = '<th>S.No.</th><th>Initial (cm)</th><th>Final (cm)</th><th>Time (s)</th><th>Q (cm³/s)</th><th>Left h₁ (cm)</th><th>Right h₂ (cm)</th><th>hL (cm)</th><th>V (cm/s)</th><th>K</th><th>Action</th>';
    }

    if (rows.length === 0) {
      const cols = fitting.type === 'constant' ? 11 : 12;
      obsBody.innerHTML = `<tr><td colspan="${cols}" style="color:var(--muted); font-style:italic; padding:16px;">No observations saved for ${fitting.name} yet.</td></tr>`;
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
            <td><button class="btn" style="padding:3px 8px; font-size:0.75rem;" data-id="${r.id}">✕</button></td>
          </tr>`;
      }).join('');

      const avgK = rows.reduce((s, r) => s + Number(r.K), 0) / rows.length;
      avgKDisp.textContent = `Average K (${rows.length} trial${rows.length > 1 ? 's' : ''}): ${avgK.toFixed(3)}`;

      obsBody.querySelectorAll('[data-id]').forEach((btn) => {
        btn.addEventListener('click', () => {
          Obs.deleteById(Number(btn.dataset.id));
          renderAll();
        });
      });
    }

    Charts.renderAll({ hlVsVh: g1, kVsQ: g2, compare: g3 }, allRows);

    // Summary across all 6 fittings
    const validFittings = [];
    summaryBody.innerHTML = C.FITTINGS.map((f) => {
      const sub = allRows.filter((r) => r.fittingId === f.id);
      if (sub.length === 0) {
        return `<tr><td><b>${f.name}</b></td><td>0</td><td>—</td><td>—</td><td>—</td><td>—</td></tr>`;
      }
      const ks = sub.map((r) => Number(r.K));
      const avg = ks.reduce((a, b) => a + b, 0) / ks.length;
      const minK = Math.min(...ks), maxK = Math.max(...ks);
      const avgQ = sub.reduce((s, r) => s + Number(r.Q_cm3s), 0) / sub.length;
      validFittings.push({ name: f.name, avgK: avg });
      return `<tr><td><b>${f.name}</b></td><td>${sub.length}</td><td>${avgQ.toFixed(1)} cm³/s</td><td><b>${avg.toFixed(3)}</b></td><td>${minK.toFixed(3)} – ${maxK.toFixed(3)}</td><td>${f.refVelocityLabel}</td></tr>`;
    }).join('');

    if (validFittings.length === 0) {
      conclusionBox.innerHTML = '<b>Conclusion:</b> No valid observations recorded yet. Run trials in the Simulation (or enter readings above) to compare minor loss coefficients.';
    } else {
      const sorted = [...validFittings].sort((a, b) => b.avgK - a.avgK);
      conclusionBox.innerHTML = `<b>Experimental Conclusion (${validFittings.length}/6 fittings tested):</b> Based on your recorded trials, <b>${sorted[0].name}</b> exhibited the highest average loss coefficient (K = ${sorted[0].avgK.toFixed(3)}) among the tested fittings under the recorded valve/geometry conditions, while <b>${sorted[sorted.length - 1].name}</b> showed the lowest (K = ${sorted[sorted.length - 1].avgK.toFixed(3)}).`;
    }
  }

  fitSel.addEventListener('change', renderAll);

  addTrialBtn.addEventListener('click', () => {
    const initL = Number(mInit.value), finalL = Number(mFinal.value), t = Number(mTime.value);
    const h1 = Number(mH1.value), h2 = Number(mH2.value);
    if (!(finalL > initL) || !(t > 0) || !isFinite(h1) || !isFinite(h2) || h1 === h2) {
      flash('Enter final level > initial level, time > 0, and distinct h₁, h₂.', 'warn');
      return;
    }
    const trial = P.computeTrialFromManualReadings({
      fittingId: fitSel.value,
      h1Cm: h1, h2Cm: h2, initialLevelCm: initL, finalLevelCm: finalL, timeS: t,
      tankAreaM2: C.ASSUMED_TANK_AREA_M2, dMainM: C.MAIN_PIPE_DIAMETER_M, dLargeM: C.LARGE_PIPE_DIAMETER_M,
      sgFactor: C.SG_FACTOR, gVal: C.G,
    });
    Obs.addRow(trial);
    flash(`Added ${trial.fittingName} trial (K = ${trial.K.toFixed(3)}).`, 'ok');
    renderAll();
  });

  exportFittingBtn.addEventListener('click', () => {
    const f = P.getFittingById(fitSel.value);
    const sub = Obs.loadAll().filter((r) => r.fittingId === fitSel.value);
    if (!Obs.downloadCSV(sub, `Minor_Losses_${f.name.replace(/\s+/g, '_')}.csv`)) {
      flash(`No trials for ${f.name} to export.`, 'warn');
    }
  });

  exportAllBtn.addEventListener('click', () => {
    if (!Obs.downloadCSV(Obs.loadAll(), 'Minor_Losses_All_Fittings.csv')) {
      flash('No observations available to export.', 'warn');
    }
  });

  clearFittingBtn.addEventListener('click', () => {
    const f = P.getFittingById(fitSel.value);
    if (Obs.loadAll().filter((r) => r.fittingId === fitSel.value).length === 0) return;
    if (window.confirm(`Clear all trials for ${f.name}?`)) {
      Obs.clearFitting(fitSel.value);
      renderAll();
    }
  });

  renderAll();
})();
