// SVG Charts & Zero-Angle Extrapolation for Metacentric Height.
window.MetacentricCharts = (function () {
  function renderPlot(svgEl, pts, cfg, fit) {
    const W = 430, H = 225;
    const pad = { top: 20, right: 16, bottom: 38, left: 54 };
    const plotW = W - pad.left - pad.right;
    const plotH = H - pad.top - pad.bottom;

    const minX = cfg.minX ?? 0;
    const maxX = Math.max(cfg.minMaxX, ...(pts.length ? pts.map((p) => p.x * 1.15) : [minX]));
    const minY = cfg.minY ?? 0;
    const maxY = Math.max(cfg.minMaxY, ...(pts.length ? pts.map((p) => p.y * 1.15) : [minY]));

    const mapX = (v) => pad.left + ((v - minX) / Math.max(1e-6, maxX - minX)) * plotW;
    const mapY = (v) => pad.top + plotH - ((v - minY) / Math.max(1e-6, maxY - minY)) * plotH;

    let html = `
      <line x1="${pad.left}" y1="${pad.top}" x2="${pad.left}" y2="${pad.top + plotH}" stroke="#122b3d" stroke-width="1.4"/>
      <line x1="${pad.left}" y1="${pad.top + plotH}" x2="${pad.left + plotW}" y2="${pad.top + plotH}" stroke="#122b3d" stroke-width="1.4"/>
    `;
    for (let i = 0; i <= 4; i++) {
      const yv = minY + ((maxY - minY) / 4) * i, y = mapY(yv);
      html += `<line x1="${pad.left}" y1="${y}" x2="${pad.left + plotW}" y2="${y}" stroke="#e2edf5"/>`;
      html += `<text x="${pad.left - 6}" y="${y + 3}" text-anchor="end" font-family="IBM Plex Mono" font-size="8.5" fill="#5b7285">${cfg.yFmt(yv)}</text>`;
      const xv = minX + ((maxX - minX) / 4) * i, x = mapX(xv);
      html += `<text x="${x}" y="${pad.top + plotH + 14}" text-anchor="middle" font-family="IBM Plex Mono" font-size="8.5" fill="#5b7285">${cfg.xFmt(xv)}</text>`;
    }

    html += `<text x="${pad.left + plotW / 2}" y="${H - 4}" text-anchor="middle" font-family="Space Grotesk" font-size="10" font-weight="600" fill="#0c4a6e">${cfg.xLabel}</text>`;
    html += `<text x="13" y="${pad.top + plotH / 2}" text-anchor="middle" transform="rotate(-90 13 ${pad.top + plotH / 2})" font-family="Space Grotesk" font-size="10" font-weight="600" fill="#0c4a6e">${cfg.yLabel}</text>`;

    if (pts.length === 0) {
      html += `<text x="${pad.left + plotW / 2}" y="${pad.top + plotH / 2}" text-anchor="middle" font-family="Inter" font-size="11" fill="#5b7285" font-style="italic">${cfg.emptyMsg || 'Record trials to plot data'}</text>`;
    } else {
      if (fit && fit.valid) {
        const y0 = fit.gmZero;
        const yEnd = fit.slope * maxX + fit.gmZero;
        html += `<line x1="${mapX(0).toFixed(1)}" y1="${mapY(y0).toFixed(1)}" x2="${mapX(maxX).toFixed(1)}" y2="${mapY(yEnd).toFixed(1)}" stroke="#dc2626" stroke-width="1.8" stroke-dasharray="5 3"/>`;
        html += `<circle cx="${mapX(0).toFixed(1)}" cy="${mapY(y0).toFixed(1)}" r="4.5" fill="#dc2626"/>`;
        html += `<text x="${pad.left + 8}" y="${pad.top + 12}" font-family="IBM Plex Mono" font-size="8.5" font-weight="700" fill="#dc2626">GM(0) = ${y0.toFixed(4)} m · R² = ${fit.r2.toFixed(3)}</text>`;
      }
      pts.forEach((p) => {
        html += `<circle cx="${mapX(p.x).toFixed(1)}" cy="${mapY(p.y).toFixed(1)}" r="4.2" fill="${cfg.color}" stroke="#fff" stroke-width="1.4"><title>${p.label || ''}</title></circle>`;
      });
    }

    svgEl.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svgEl.innerHTML = html;
  }

  function renderAll(svgMap, rows) {
    const fit = window.MetacentricPhysics.computeZeroAngleExtrapolation(rows);
    if (svgMap.gmVsTheta) {
      const pts1 = rows.map((r) => ({ x: Math.abs(Number(r.thetaDeg)), y: Number(r.gmExp), label: `Trial ${r.trial}: θ=${r.thetaDeg}°, GM=${Number(r.gmExp).toFixed(4)} m` }));
      renderPlot(svgMap.gmVsTheta, pts1, {
        xLabel: 'Heel Angle |θ| (deg)', yLabel: 'GM (m)',
        minX: 0, minMaxX: 15, minY: 0, minMaxY: 0.14,
        xFmt: (v) => v.toFixed(1), yFmt: (v) => v.toFixed(3),
        color: '#0ea5e9',
        emptyMsg: 'Record ≥ 2 trials to extrapolate GM(0)',
      }, fit);
    }
    if (svgMap.thetaVsX) {
      const pts2 = rows.map((r) => ({ x: Number(r.xM) * 100, y: Number(r.thetaDeg), label: `Trial ${r.trial}` }));
      renderPlot(svgMap.thetaVsX, pts2, {
        xLabel: 'Horizontal Weight x (cm)', yLabel: 'Heel Angle θ (deg)',
        minX: -15, minMaxX: 15, minY: -20, minMaxY: 20,
        xFmt: (v) => v.toFixed(0), yFmt: (v) => v.toFixed(0),
        color: '#0369a1',
      });
    }
    if (svgMap.gmVsZv) {
      const pts3 = rows.map((r) => ({ x: Number(r.zvM) * 100, y: Number(r.gmExp), label: `Trial ${r.trial}: zv=${(r.zvM * 100).toFixed(1)} cm` }));
      renderPlot(svgMap.gmVsZv, pts3, {
        xLabel: 'Vertical Weight Position zv (cm)', yLabel: 'GM (m)',
        minX: 0, minMaxX: 60, minY: 0, minMaxY: 0.14,
        xFmt: (v) => v.toFixed(0), yFmt: (v) => v.toFixed(3),
        color: '#15803d',
      });
    }
    return fit;
  }

  return { renderAll };
})();
