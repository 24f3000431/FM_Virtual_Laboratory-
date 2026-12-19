// SVG Graph Renderer for Orifice Meter (Qact vs H, Qth vs Qact, Cd vs Qact).
window.OrificeCharts = (function () {
  function renderScatter(svgEl, rows, cfg) {
    const W = 420, H = 220;
    const pad = { top: 18, right: 16, bottom: 38, left: 56 };
    const plotW = W - pad.left - pad.right;
    const plotH = H - pad.top - pad.bottom;

    const xVals = rows.map((r) => Number(r[cfg.xKey])).filter(isFinite);
    const yVals = rows.map((r) => Number(r[cfg.yKey])).filter(isFinite);

    const maxX = Math.max(cfg.minMaxX, ...(xVals.length ? xVals.map((v) => v * 1.15) : [0]));
    const maxY = Math.max(cfg.minMaxY, ...(yVals.length ? yVals.map((v) => v * 1.15) : [0]));

    const mapX = (v) => pad.left + (v / maxX) * plotW;
    const mapY = (v) => pad.top + plotH - (Math.min(v, maxY) / maxY) * plotH;

    let html = `
      <line x1="${pad.left}" y1="${pad.top}" x2="${pad.left}" y2="${pad.top + plotH}" stroke="#122b3d" stroke-width="1.4"/>
      <line x1="${pad.left}" y1="${pad.top + plotH}" x2="${pad.left + plotW}" y2="${pad.top + plotH}" stroke="#122b3d" stroke-width="1.4"/>
    `;

    for (let i = 0; i <= 4; i++) {
      const yv = (maxY / 4) * i;
      const y = mapY(yv);
      html += `<line x1="${pad.left}" y1="${y}" x2="${pad.left + plotW}" y2="${y}" stroke="#e2edf5"/>`;
      html += `<text x="${pad.left - 6}" y="${y + 3}" text-anchor="end" font-family="IBM Plex Mono" font-size="8.5" fill="#5b7285">${cfg.yFmt(yv)}</text>`;

      const xv = (maxX / 4) * i;
      const x = mapX(xv);
      html += `<text x="${x}" y="${pad.top + plotH + 14}" text-anchor="middle" font-family="IBM Plex Mono" font-size="8.5" fill="#5b7285">${cfg.xFmt(xv)}</text>`;
    }

    html += `<text x="${pad.left + plotW / 2}" y="${H - 4}" text-anchor="middle" font-family="Space Grotesk" font-size="10" font-weight="600" fill="#0c4a6e">${cfg.xLabel}</text>`;
    html += `<text x="13" y="${pad.top + plotH / 2}" text-anchor="middle" transform="rotate(-90 13 ${pad.top + plotH / 2})" font-family="Space Grotesk" font-size="10" font-weight="600" fill="#0c4a6e">${cfg.yLabel}</text>`;

    const sorted = [...rows].sort((a, b) => Number(a[cfg.xKey]) - Number(b[cfg.xKey]));
    if (sorted.length > 1) {
      const pts = sorted.map((r) => `${mapX(Number(r[cfg.xKey])).toFixed(1)},${mapY(Number(r[cfg.yKey])).toFixed(1)}`).join(' ');
      html += `<polyline points="${pts}" fill="none" stroke="${cfg.color}" stroke-width="2"/>`;
    }
    if (sorted.length === 0) {
      html += `<text x="${pad.left + plotW / 2}" y="${pad.top + plotH / 2}" text-anchor="middle" font-family="Inter" font-size="11" fill="#5b7285" font-style="italic">Record trials to plot data</text>`;
    } else {
      sorted.forEach((r) => {
        const cx = mapX(Number(r[cfg.xKey])), cy = mapY(Number(r[cfg.yKey]));
        html += `<circle cx="${cx}" cy="${cy}" r="4.2" fill="${cfg.color}" stroke="#fff" stroke-width="1.4"><title>Trial ${r.trial}</title></circle>`;
      });
    }

    svgEl.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svgEl.innerHTML = html;
  }

  function renderAll(svgMap, rows) {
    if (svgMap.qVsH) {
      renderScatter(svgMap.qVsH, rows, {
        xKey: 'H_m', yKey: 'Qact',
        xLabel: 'Differential Head H (m H₂O)', yLabel: 'Q_act (m³/s)',
        minMaxX: 0.5, minMaxY: 0.001,
        xFmt: (v) => v.toFixed(2), yFmt: (v) => v.toExponential(1),
        color: '#0ea5e9',
      });
    }
    if (svgMap.qthVsQact) {
      renderScatter(svgMap.qthVsQact, rows, {
        xKey: 'Qact', yKey: 'Qth',
        xLabel: 'Actual Discharge Q_act (m³/s)', yLabel: 'Q_th (m³/s)',
        minMaxX: 0.001, minMaxY: 0.0015,
        xFmt: (v) => v.toExponential(1), yFmt: (v) => v.toExponential(1),
        color: '#0369a1',
      });
    }
    if (svgMap.cdVsQact) {
      renderScatter(svgMap.cdVsQact, rows, {
        xKey: 'Qact', yKey: 'Cd',
        xLabel: 'Actual Discharge Q_act (m³/s)', yLabel: 'Cd',
        minMaxX: 0.001, minMaxY: 1.0,
        xFmt: (v) => v.toExponential(1), yFmt: (v) => v.toFixed(2),
        color: '#15803d',
      });
    }
  }

  return { renderAll };
})();
