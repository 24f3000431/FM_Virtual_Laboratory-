// SVG Charts & Linear Regression (Va vs sqrt(h) -> Phi_graph = slope / sqrt(2g)).
window.PitotCharts = (function () {
  function renderPlot(svgEl, pts, cfg, regLine) {
    const W = 430, H = 225;
    const pad = { top: 20, right: 16, bottom: 38, left: 52 };
    const plotW = W - pad.left - pad.right;
    const plotH = H - pad.top - pad.bottom;

    const maxX = Math.max(cfg.minMaxX, ...(pts.length ? pts.map((p) => p.x * 1.15) : [0]));
    const maxY = Math.max(cfg.minMaxY, ...(pts.length ? pts.map((p) => p.y * 1.15) : [0]));

    const mapX = (v) => pad.left + (v / maxX) * plotW;
    const mapY = (v) => pad.top + plotH - (Math.min(v, maxY) / maxY) * plotH;

    let html = `
      <line x1="${pad.left}" y1="${pad.top}" x2="${pad.left}" y2="${pad.top + plotH}" stroke="#122b3d" stroke-width="1.4"/>
      <line x1="${pad.left}" y1="${pad.top + plotH}" x2="${pad.left + plotW}" y2="${pad.top + plotH}" stroke="#122b3d" stroke-width="1.4"/>
    `;
    for (let i = 0; i <= 4; i++) {
      const yv = (maxY / 4) * i, y = mapY(yv);
      html += `<line x1="${pad.left}" y1="${y}" x2="${pad.left + plotW}" y2="${y}" stroke="#e2edf5"/>`;
      html += `<text x="${pad.left - 6}" y="${y + 3}" text-anchor="end" font-family="IBM Plex Mono" font-size="8.5" fill="#5b7285">${cfg.yFmt(yv)}</text>`;
      const xv = (maxX / 4) * i, x = mapX(xv);
      html += `<text x="${x}" y="${pad.top + plotH + 14}" text-anchor="middle" font-family="IBM Plex Mono" font-size="8.5" fill="#5b7285">${cfg.xFmt(xv)}</text>`;
    }

    html += `<text x="${pad.left + plotW / 2}" y="${H - 4}" text-anchor="middle" font-family="Space Grotesk" font-size="10" font-weight="600" fill="#0c4a6e">${cfg.xLabel}</text>`;
    html += `<text x="13" y="${pad.top + plotH / 2}" text-anchor="middle" transform="rotate(-90 13 ${pad.top + plotH / 2})" font-family="Space Grotesk" font-size="10" font-weight="600" fill="#0c4a6e">${cfg.yLabel}</text>`;

    if (pts.length === 0) {
      html += `<text x="${pad.left + plotW / 2}" y="${pad.top + plotH / 2}" text-anchor="middle" font-family="Inter" font-size="11" fill="#5b7285" font-style="italic">${cfg.emptyMsg || 'Record observations to plot data'}</text>`;
    } else {
      if (regLine && regLine.valid) {
        const yEnd = regLine.slopeOrigin * maxX;
        html += `<line x1="${mapX(0).toFixed(1)}" y1="${mapY(0).toFixed(1)}" x2="${mapX(maxX).toFixed(1)}" y2="${mapY(yEnd).toFixed(1)}" stroke="#dc2626" stroke-width="1.8" stroke-dasharray="5 3"/>`;
        html += `<text x="${pad.left + 8}" y="${pad.top + 12}" font-family="IBM Plex Mono" font-size="8.5" font-weight="700" fill="#dc2626">Va = ${regLine.slopeOrigin.toFixed(2)}·√h · Φ_graph=${regLine.phiGraph.toFixed(3)} · R²=${regLine.r2.toFixed(3)}</text>`;
      }
      pts.forEach((p) => {
        html += `<circle cx="${mapX(p.x).toFixed(1)}" cy="${mapY(p.y).toFixed(1)}" r="4.2" fill="${cfg.color}" stroke="#fff" stroke-width="1.4"><title>${p.label || ''}</title></circle>`;
      });
    }

    svgEl.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svgEl.innerHTML = html;
  }

  function renderAll(svgMap, rows, gVal) {
    const reg = window.PitotPhysics.computeGraphRegression(rows, gVal);
    if (svgMap.vaVsSqrtH) {
      const pts1 = rows.map((r) => ({
        x: Math.sqrt(Math.max(0, Number(r.h_cm))),
        y: Number(r.Va_cms),
        label: `Trial ${r.trial}: √h=${Math.sqrt(r.h_cm).toFixed(2)}, Va=${Number(r.Va_cms).toFixed(1)}`,
      }));
      renderPlot(svgMap.vaVsSqrtH, pts1, {
        xLabel: '√h (cm⁰·⁵)', yLabel: 'Va (cm/s)',
        minMaxX: 10, minMaxY: 300,
        xFmt: (v) => v.toFixed(1), yFmt: (v) => Math.round(v),
        color: '#0ea5e9',
        emptyMsg: 'Record ≥ 2 trials to fit Va = Φ√(2gh)',
      }, reg);
    }
    if (svgMap.vaVsVth) {
      const pts2 = rows.map((r) => ({ x: Number(r.Vth_cms), y: Number(r.Va_cms), label: `Trial ${r.trial}` }));
      renderPlot(svgMap.vaVsVth, pts2, {
        xLabel: 'Theoretical Velocity Vth (cm/s)', yLabel: 'Actual Velocity Va (cm/s)',
        minMaxX: 300, minMaxY: 300,
        xFmt: (v) => Math.round(v), yFmt: (v) => Math.round(v),
        color: '#0369a1',
      });
    }
    if (svgMap.phiVsQa) {
      const pts3 = rows.map((r) => ({ x: Number(r.Qa_cm3s), y: Number(r.phi), label: `Trial ${r.trial}: Φ=${Number(r.phi).toFixed(3)}` }));
      renderPlot(svgMap.phiVsQa, pts3, {
        xLabel: 'Actual Discharge Qa (cm³/s)', yLabel: 'Coefficient Φ',
        minMaxX: 1400, minMaxY: 1.2,
        xFmt: (v) => Math.round(v), yFmt: (v) => v.toFixed(2),
        color: '#15803d',
      });
    }
    return reg;
  }

  return { renderAll };
})();
