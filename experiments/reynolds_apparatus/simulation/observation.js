// Shared observation store, CSV exporter, and SVG graph renderer for Reynolds Apparatus.
window.ReynoldsObservations = (function () {
  const C = window.ReynoldsConfig;

  function loadAll() {
    try {
      const raw = sessionStorage.getItem(C.STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch (_) {
      return [];
    }
  }

  function saveAll(rows) {
    try {
      sessionStorage.setItem(C.STORAGE_KEY, JSON.stringify(rows));
    } catch (_) {
      // ignore storage errors
    }
  }

  function addRow(rowData) {
    const rows = loadAll();
    const entry = { trial: rows.length + 1, ...rowData };
    rows.push(entry);
    saveAll(rows);
    return rows;
  }

  function deleteRow(index) {
    const rows = loadAll();
    rows.splice(index, 1);
    rows.forEach((r, i) => { r.trial = i + 1; });
    saveAll(rows);
    return rows;
  }

  function clearAll() {
    saveAll([]);
    return [];
  }

  function toCSV(rows) {
    const headers = [
      'Trial',
      'Collected Volume (L)',
      'Collection Time (s)',
      'Discharge (m^3/s)',
      'Pipe Diameter (m)',
      'Pipe Area (m^2)',
      'Mean Velocity (m/s)',
      'Water Temperature (C)',
      'Density (kg/m^3)',
      'Dynamic Viscosity (Pa*s)',
      'Reynolds Number',
      'Calculated Flow Regime',
      'Observed Flow Regime',
    ];
    const lines = rows.map((r) => [
      r.trial,
      Number(r.volumeL).toFixed(4),
      Number(r.timeS).toFixed(2),
      Number(r.Q).toExponential(4),
      Number(r.D).toFixed(4),
      Number(r.A).toExponential(4),
      Number(r.v).toFixed(4),
      Number(r.tempC).toFixed(1),
      Number(r.rho).toFixed(2),
      Number(r.mu).toExponential(4),
      Math.round(r.Re),
      r.calculatedFlow,
      r.observedFlow,
    ].join(','));
    return [headers.join(','), ...lines].join('\n');
  }

  function downloadCSV(rows, filename) {
    if (!rows || rows.length === 0) return false;
    const blob = new Blob([toCSV(rows)], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename || 'Reynolds_Experiment_Observations.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    return true;
  }

  // Lightweight responsive SVG scatter/line chart
  function renderGraphSVG(svgEl, rows, options) {
    const { xKey, xLabel, xFormat, thresholds } = options;
    const W = 520, H = 260;
    const pad = { top: 20, right: 20, bottom: 44, left: 60 };
    const plotW = W - pad.left - pad.right;
    const plotH = H - pad.top - pad.bottom;

    const th = thresholds || C.DEFAULT_THRESHOLDS;
    const xVals = rows.map((r) => Number(r[xKey])).filter((v) => isFinite(v));
    const reVals = rows.map((r) => Number(r.Re)).filter((v) => isFinite(v));

    const maxX = Math.max(xKey === 'v' ? 0.6 : 5e-5, ...(xVals.length ? xVals.map((v) => v * 1.15) : [0]));
    const maxRe = Math.max(5000, ...(reVals.length ? reVals.map((v) => v * 1.15) : [0]));

    const mapX = (val) => pad.left + (val / maxX) * plotW;
    const mapY = (re) => pad.top + plotH - (Math.min(re, maxRe) / maxRe) * plotH;

    // Regime background bands
    const yLamTop = mapY(Math.min(th.laminarMax, maxRe));
    const yTurbBot = mapY(Math.min(th.turbulentMin, maxRe));

    let html = `
      <rect x="${pad.left}" y="${pad.top}" width="${plotW}" height="${Math.max(0, yTurbBot - pad.top)}" fill="rgba(220,38,38,0.06)"/>
      <rect x="${pad.left}" y="${yTurbBot}" width="${plotW}" height="${Math.max(0, yLamTop - yTurbBot)}" fill="rgba(180,83,9,0.07)"/>
      <rect x="${pad.left}" y="${yLamTop}" width="${plotW}" height="${Math.max(0, pad.top + plotH - yLamTop)}" fill="rgba(21,128,61,0.07)"/>
    `;

    // Threshold dashed lines
    if (th.laminarMax <= maxRe) {
      html += `<line x1="${pad.left}" y1="${yLamTop}" x2="${pad.left + plotW}" y2="${yLamTop}" stroke="#15803d" stroke-width="1" stroke-dasharray="4 3"/>`;
      html += `<text x="${pad.left + plotW - 4}" y="${yLamTop - 4}" text-anchor="end" font-family="IBM Plex Mono" font-size="9" fill="#15803d">Re=${th.laminarMax}</text>`;
    }
    if (th.turbulentMin <= maxRe) {
      html += `<line x1="${pad.left}" y1="${yTurbBot}" x2="${pad.left + plotW}" y2="${yTurbBot}" stroke="#dc2626" stroke-width="1" stroke-dasharray="4 3"/>`;
      html += `<text x="${pad.left + plotW - 4}" y="${yTurbBot - 4}" text-anchor="end" font-family="IBM Plex Mono" font-size="9" fill="#dc2626">Re=${th.turbulentMin}</text>`;
    }

    // Axes
    html += `
      <line x1="${pad.left}" y1="${pad.top}" x2="${pad.left}" y2="${pad.top + plotH}" stroke="#122b3d" stroke-width="1.5"/>
      <line x1="${pad.left}" y1="${pad.top + plotH}" x2="${pad.left + plotW}" y2="${pad.top + plotH}" stroke="#122b3d" stroke-width="1.5"/>
    `;

    // Y ticks
    for (let i = 0; i <= 4; i++) {
      const reVal = (maxRe / 4) * i;
      const y = mapY(reVal);
      html += `<line x1="${pad.left - 4}" y1="${y}" x2="${pad.left}" y2="${y}" stroke="#5b7285"/>`;
      html += `<text x="${pad.left - 7}" y="${y + 3}" text-anchor="end" font-family="IBM Plex Mono" font-size="9.5" fill="#5b7285">${Math.round(reVal)}</text>`;
    }

    // X ticks
    for (let i = 0; i <= 4; i++) {
      const xVal = (maxX / 4) * i;
      const x = mapX(xVal);
      html += `<line x1="${x}" y1="${pad.top + plotH}" x2="${x}" y2="${pad.top + plotH + 4}" stroke="#5b7285"/>`;
      html += `<text x="${x}" y="${pad.top + plotH + 16}" text-anchor="middle" font-family="IBM Plex Mono" font-size="9.5" fill="#5b7285">${xFormat(xVal)}</text>`;
    }

    // Axis titles
    html += `<text x="${pad.left + plotW / 2}" y="${H - 6}" text-anchor="middle" font-family="Space Grotesk" font-size="11" font-weight="600" fill="#0c4a6e">${xLabel}</text>`;
    html += `<text x="15" y="${pad.top + plotH / 2}" text-anchor="middle" transform="rotate(-90 15 ${pad.top + plotH / 2})" font-family="Space Grotesk" font-size="11" font-weight="600" fill="#0c4a6e">Reynolds Number (Re)</text>`;

    // Data line & points
    const sorted = [...rows].sort((a, b) => Number(a[xKey]) - Number(b[xKey]));
    if (sorted.length > 1) {
      const pts = sorted.map((r) => `${mapX(Number(r[xKey])).toFixed(1)},${mapY(Number(r.Re)).toFixed(1)}`).join(' ');
      html += `<polyline points="${pts}" fill="none" stroke="#0ea5e9" stroke-width="2"/>`;
    }
    if (sorted.length === 0) {
      html += `<text x="${pad.left + plotW / 2}" y="${pad.top + plotH / 2}" text-anchor="middle" font-family="Inter" font-size="11.5" fill="#5b7285" font-style="italic">Record trials in the simulation to plot experimental data</text>`;
    } else {
      sorted.forEach((r) => {
        const cx = mapX(Number(r[xKey]));
        const cy = mapY(Number(r.Re));
        const col = r.calculatedFlow === 'Laminar' ? '#15803d' : r.calculatedFlow === 'Transitional' ? '#b45309' : '#dc2626';
        html += `<circle cx="${cx}" cy="${cy}" r="4.5" fill="${col}" stroke="#fff" stroke-width="1.5"><title>Trial ${r.trial}: Re=${Math.round(r.Re)} (${r.calculatedFlow})</title></circle>`;
      });
    }

    svgEl.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svgEl.innerHTML = html;
  }

  return { loadAll, saveAll, addRow, deleteRow, clearAll, toCSV, downloadCSV, renderGraphSVG };
})();
