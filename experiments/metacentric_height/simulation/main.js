// Main controller for Metacentric Height & Static Stability simulation.
(function () {
  const C = window.MetacentricConfig;
  const P = window.MetacentricPhysics;
  const Obs = window.MetacentricObservations;
  const Charts = window.MetacentricCharts;

  const el = (id) => document.getElementById(id);

  const sim = {
    xM: 0.0,
    zvM: C.VERT_Z_DEFAULT_M,
    lengthM: C.PONTOON_LENGTH_M,
    widthM: C.PONTOON_WIDTH_M,
    depthM: C.PONTOON_DEPTH_M,
    pontoonMassKg: C.PONTOON_MASS_KG,
    horizMassKg: C.HORIZ_WEIGHT_KG,
    vertMassKg: C.VERT_WEIGHT_KG,
    rho: C.WATER_DENSITY_KG_M3,
    g: C.G,
    showGeometry: true,
  };

  const apparatus = window.MetacentricApparatus.create(el('apparatusSvg'));

  // Controls DOM
  const xSlider = el('xSlider'), xVal = el('xVal'), leftBtn = el('leftBtn'), rightBtn = el('rightBtn'), centerXBtn = el('centerXBtn');
  const zvSlider = el('zvSlider'), zvVal = el('zvVal'), lowerBtn = el('lowerBtn'), raiseBtn = el('raiseBtn'), resetZvBtn = el('resetZvBtn');
  const geomToggleBtn = el('geomToggleBtn'), stabilityBadge = el('stabilityBadge'), warnBanner = el('warnBanner');

  const autoThetaDisp = el('autoThetaDisp'), autoGmDisp = el('autoGmDisp');
  const saveObsBtn = el('saveObsBtn'), obsMsg = el('obsMsg');

  const wMassInput = el('wMassInput'), mvMassInput = el('mvMassInput'), resetParamsBtn = el('resetParamsBtn');

  // Dashboard DOM
  const dashW = el('dashW'), dashDraft = el('dashDraft'), dashKB = el('dashKB'), dashBM = el('dashBM');
  const dashKG = el('dashKG'), dashGM = el('dashGM'), dashMh = el('dashMh'), dashTheta = el('dashTheta');

  // Charts & Table
  const g1 = el('gGmVsTheta'), g2 = el('gThetaVsX'), g3 = el('gGmVsZv');
  const obsBody = el('obsBody'), avgGmDisp = el('avgGmDisp'), zeroGmDisp = el('zeroGmDisp');
  const exportCsvBtn = el('exportCsvBtn'), clearAllBtn = el('clearAllBtn');

  function flash(msg, cls) {
    obsMsg.textContent = msg;
    obsMsg.className = 'msg-inline show ' + (cls || 'warn');
    clearTimeout(obsMsg._t);
    obsMsg._t = setTimeout(() => obsMsg.classList.remove('show'), 3600);
  }

  function updateSliderFill(slider, val) {
    const min = Number(slider.min || 0), max = Number(slider.max || 100);
    slider.style.setProperty('--fill', (((val - min) / (max - min)) * 100) + '%');
  }

  function syncUI() {
    const st = P.computeStabilityState(sim);

    apparatus.render(st, sim.showGeometry);

    xVal.textContent = `${(sim.xM * 100).toFixed(1)} cm`;
    zvVal.textContent = `${(sim.zvM * 100).toFixed(1)} cm`;

    // Stability indicator
    stabilityBadge.textContent = `${st.stability.toUpperCase()} (GM = ${st.GM.toFixed(4)} m)`;
    stabilityBadge.className = 'stab-pill ' + st.stability.toLowerCase();

    if (st.overturning) {
      warnBanner.textContent = `⚠ ${st.stability} Equilibrium (GM = ${st.GM.toFixed(4)} m): Any horizontal offset causes overturning tendency!`;
      warnBanner.style.display = 'block';
    } else if (st.exceedingSmallAngle) {
      warnBanner.textContent = `⚠ Heel angle (${st.thetaDeg.toFixed(1)}°) exceeds ±${C.SMALL_ANGLE_LIMIT_DEG}° small-angle metacentric theory validity.`;
      warnBanner.style.display = 'block';
    } else {
      warnBanner.style.display = 'none';
    }

    // Dashboard & B3 auto readout
    autoThetaDisp.textContent = st.thetaDeg.toFixed(2) + '°';
    autoGmDisp.textContent = st.GM.toFixed(4) + ' m';
    dashW.textContent = st.W.toFixed(2) + ' kg';
    dashDraft.textContent = (st.draftM * 100).toFixed(2) + ' cm';
    dashKB.textContent = st.KB.toFixed(4) + ' m';
    dashBM.textContent = st.BM.toFixed(4) + ' m';
    dashKG.textContent = st.KG.toFixed(4) + ' m';
    dashGM.textContent = st.GM.toFixed(4) + ' m';
    dashMh.textContent = st.heelingMomentNm.toFixed(3) + ' N·m';
    dashTheta.textContent = st.thetaDeg.toFixed(2) + '°';

    return st;
  }

  function renderObservations(rows) {
    if (!rows || rows.length === 0) {
      obsBody.innerHTML = '<tr><td colspan="7" style="color:var(--muted); font-style:italic; padding:16px;">No observations recorded yet. Move horizontal weight x ≠ 0, read heel angle, and click "Save Observation".</td></tr>';
      avgGmDisp.textContent = 'Avg GM: —';
      zeroGmDisp.textContent = 'Extrapolated GM(0): —';
    } else {
      obsBody.innerHTML = rows.map((r, idx) => `
        <tr>
          <td>${r.trial}</td>
          <td>${Number(r.wKg).toFixed(2)}</td>
          <td>${Number(r.WKg).toFixed(2)}</td>
          <td>${Number(r.xM).toFixed(3)}</td>
          <td>${Number(r.thetaDeg).toFixed(2)}°</td>
          <td><b>${Number(r.gmExp).toFixed(4)}</b></td>
          <td><button class="mini-btn del" data-idx="${idx}">✕</button></td>
        </tr>`).join('');

      const avgGM = rows.reduce((s, r) => s + Number(r.gmExp), 0) / rows.length;
      avgGmDisp.textContent = `Avg GM (${rows.length} trials): ${avgGM.toFixed(4)} m`;

      obsBody.querySelectorAll('.del').forEach((btn) => {
        btn.addEventListener('click', () => renderObservations(Obs.deleteRow(Number(btn.dataset.idx))));
      });
    }

    const fit = Charts.renderAll({ gmVsTheta: g1, thetaVsX: g2, gmVsZv: g3 }, rows);
    if (fit.valid) {
      zeroGmDisp.textContent = `Extrapolated GM(θ=0): ${fit.gmZero.toFixed(4)} m (R² = ${fit.r2.toFixed(3)})`;
    } else if (rows.length > 0) {
      zeroGmDisp.textContent = 'Extrapolated GM(0): Need ≥ 2 trials';
    }
  }

  // Weight & Control Events
  function setXCm(cm) {
    const clamped = Math.max(-14, Math.min(14, cm));
    sim.xM = clamped / 100;
    xSlider.value = clamped;
    updateSliderFill(xSlider, clamped);
    syncUI();
  }

  function setZvCm(cm) {
    const clamped = Math.max(4, Math.min(58, cm));
    sim.zvM = clamped / 100;
    zvSlider.value = clamped;
    updateSliderFill(zvSlider, clamped);
    syncUI();
  }

  xSlider.addEventListener('input', () => setXCm(Number(xSlider.value)));
  leftBtn.addEventListener('click', () => setXCm(Math.round(sim.xM * 100) - 1));
  rightBtn.addEventListener('click', () => setXCm(Math.round(sim.xM * 100) + 1));
  centerXBtn.addEventListener('click', () => setXCm(0));

  zvSlider.addEventListener('input', () => setZvCm(Number(zvSlider.value)));
  lowerBtn.addEventListener('click', () => setZvCm(Math.round(sim.zvM * 100) - 2));
  raiseBtn.addEventListener('click', () => setZvCm(Math.round(sim.zvM * 100) + 2));
  resetZvBtn.addEventListener('click', () => setZvCm(C.VERT_Z_DEFAULT_M * 100));

  geomToggleBtn.addEventListener('click', () => {
    sim.showGeometry = !sim.showGeometry;
    geomToggleBtn.textContent = sim.showGeometry ? 'Hide Stability Geometry' : 'Show Stability Geometry';
    syncUI();
  });

  saveObsBtn.addEventListener('click', () => {
    const st = syncUI();
    if (Math.abs(sim.xM) < 1e-5 || Math.abs(st.thetaDeg) < 1e-3) {
      flash('Move the horizontal weight away from 0 cm (so θ ≠ 0°) before saving.', 'warn');
      return;
    }
    const thetaDeg = Number(st.thetaDeg.toFixed(2));
    const res = P.computeExperimentalGM({
      wKg: sim.horizMassKg,
      WKg: st.W,
      xM: sim.xM,
      thetaDeg,
    });
    if (!res.ok) {
      flash(res.reason, 'warn');
      return;
    }
    const rows = Obs.addRow({
      wKg: sim.horizMassKg,
      mvKg: sim.vertMassKg,
      WKg: st.W,
      xM: sim.xM,
      zvM: sim.zvM,
      thetaDeg,
      simThetaDeg: st.thetaDeg,
      gmExp: res.gm,
      stability: st.stability,
    });
    renderObservations(rows);
    flash(`Saved Trial ${rows.length} (GM = ${res.gm.toFixed(4)} m).`, 'ok');
  });

  wMassInput.addEventListener('change', () => {
    const v = Number(wMassInput.value);
    if (v >= 0.05 && v <= 2.0) sim.horizMassKg = v; else wMassInput.value = sim.horizMassKg;
    syncUI();
  });

  mvMassInput.addEventListener('change', () => {
    const v = Number(mvMassInput.value);
    if (v >= 0.2 && v <= 4.0) sim.vertMassKg = v; else mvMassInput.value = sim.vertMassKg;
    syncUI();
  });

  resetParamsBtn.addEventListener('click', () => {
    sim.horizMassKg = C.HORIZ_WEIGHT_KG;
    sim.vertMassKg = C.VERT_WEIGHT_KG;
    wMassInput.value = sim.horizMassKg;
    mvMassInput.value = sim.vertMassKg;
    setXCm(0);
    setZvCm(C.VERT_Z_DEFAULT_M * 100);
    flash('Reset weights and positions to defaults.', 'ok');
  });

  exportCsvBtn.addEventListener('click', () => {
    const rows = Obs.loadAll();
    const fit = P.computeZeroAngleExtrapolation(rows);
    if (!Obs.downloadCSV(rows, fit.valid ? fit.gmZero : null, 'Metacentric_Height_Observations.csv')) {
      flash('No observations to export yet.', 'warn');
    }
  });

  clearAllBtn.addEventListener('click', () => {
    if (Obs.loadAll().length === 0) return;
    if (window.confirm('Clear all saved Metacentric Height observations?')) {
      renderObservations(Obs.clearAll());
    }
  });

  updateSliderFill(xSlider, 0);
  updateSliderFill(zvSlider, C.VERT_Z_DEFAULT_M * 100);
  renderObservations(Obs.loadAll());
  syncUI();
})();
