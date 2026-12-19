// Comparative SVG Graphs for Minor Losses in Pipe Fittings.
window.MinorLossesCharts = (function () {
  const COLORS = {
    large_bend: '#0ea5e9',
    gate_valve: '#8b5cf6',
    sudden_enlargement: '#15803d',
    globe_valve: '#dc2626',
    sudden_contraction: '#b45309',
    small_bend: '#0369a1',
  };

  function renderMultiSeries(svgEl, rows, cfg) {
    const W = 440, H = 225;
    const pad = { top: 18, right: 16, bottom: 38, left: 54 };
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
      const yv = (maxY / 4) * i, y = mapY(yv);
      html += `<line x1="${pad.left}" y1="${y}" x2="${pad.left + plotW}" y2="${y}" stroke="#e2edf5"/>`;
      html += `<text x="${pad.left - 6}" y="${y + 3}" text-anchor="end" font-family="IBM Plex Mono" font-size="8.5" fill="#5b7285">${cfg.yFmt(yv)}</text>`;
      const xv = (maxX / 4) * i, x = mapX(xv);
      html += `<text x="${x}" y="${pad.top + plotH + 14}" text-anchor="middle" font-family="IBM Plex Mono" font-size="8.5" fill="#5b7285">${cfg.xFmt(xv)}</text>`;
    }
    html += `<text x="${pad.left + plotW / 2}" y="${H - 4}" text-anchor="middle" font-family="Space Grotesk" font-size="10" font-weight="600" fill="#0c4a6e">${cfg.xLabel}</text>`;
    html += `<text x="13" y="${pad.top + plotH / 2}" text-anchor="middle" transform="rotate(-90 13 ${pad.top + plotH / 2})" font-family="Space Grotesk" font-size="10" font-weight="600" fill="#0c4a6e">${cfg.yLabel}</text>`;

    if (rows.length === 0) {
      html += `<text x="${pad.left + plotW / 2}" y="${pad.top + plotH / 2}" text-anchor="middle" font-family="Inter" font-size="11" fill="#5b7285" font-style="italic">Record observations to plot data</text>`;
    } else {
      window.MinorLossesConfig.FITTINGS.forEach((f) => {
        const sub = rows.filter((r) => r.fittingId === f.id).sort((a, b) => Number(a[cfg.xKey]) - Number(b[cfg.xKey]));
        if (sub.length === 0) return;
        const col = COLORS[f.id] || '#0ea5e9';
        if (sub.length > 1) {
          const pts = sub.map((r) => `${mapX(Number(r[cfg.xKey])).toFixed(1)},${mapY(Number(r[cfg.yKey])).toFixed(1)}`).join(' ');
          html += `<polyline points="${pts}" fill="none" stroke="${col}" stroke-width="2"/>`;
        }
        sub.forEach((r) => {
          html += `<circle cx="${mapX(Number(r[cfg.xKey])).toFixed(1)}" cy="${mapY(Number(r[cfg.yKey])).toFixed(1)}" r="4" fill="${col}" stroke="#fff" stroke-width="1.3"><title>${f.name} T${r.trial}: ${Number(r[cfg.yKey]).toFixed(3)}</title></circle>`;
        });
      });
    }
    svgEl.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svgEl.innerHTML = html;
  }

  function renderComparisonBar(svgEl, rows) {
    const W = 440, H = 225;
    const pad = { top: 20, right: 16, bottom: 48, left: 46 };
    const plotW = W - pad.left - pad.right;
    const plotH = H - pad.top - pad.bottom;

    const fittings = window.MinorLossesConfig.FITTINGS;
    const stats = fittings.map((f) => {
      const sub = rows.filter((r) => r.fittingId === f.id);
      const avgK = sub.length ? sub.reduce((s, r) => s + Number(r.K), 0) / sub.length : 0;
      return { f, avgK, count: sub.length };
    });

    const maxK = Math.max(2.0, ...stats.map((s) => s.avgK * 1.15));
    const mapY = (v) => pad.top + plotH - (Math.min(v, maxK) / maxK) * plotH;

    let html = `
      <line x1="${pad.left}" y1="${pad.top}" x2="${pad.left}" y2="${pad.top + plotH}" stroke="#122b3d" stroke-width="1.4"/>
      <line x1="${pad.left}" y1="${pad.top + plotH}" x2="${pad.left + plotW}" y2="${pad.top + plotH}" stroke="#122b3d" stroke-width="1.4"/>
    `;
    for (let i = 0; i <= 4; i++) {
      const kv = (maxK / 4) * i, y = mapY(kv);
      html += `<line x1="${pad.left}" y1="${y}" x2="${pad.left + plotW}" y2="${y}" stroke="#e2edf5"/>`;
      html += `<text x="${pad.left - 6}" y="${y + 3}" text-anchor="end" font-family="IBM Plex Mono" font-size="8.5" fill="#5b7285">${kv.toFixed(1)}</text>`;
    }

    const slotW = plotW / fittings.length;
    stats.forEach((st, i) => {
      const bx = pad.left + i * slotW + slotW * 0.22;
      const bw = slotW * 0.56;
      const by = mapY(st.avgK);
      const bh = pad.top + plotH - by;
      const col = COLORS[st.f.id] || '#0ea5e9';
      const shortName = st.f.name.replace('Sudden ', 'S. ').replace(' Valve', '');
      html += `<rect x="${bx.toFixed(1)}" y="${by.toFixed(1)}" width="${bw.toFixed(1)}" height="${Math.max(0, bh).toFixed(1)}" rx="3" fill="${col}" opacity="${st.count ? 0.88 : 0.15}"/>`;
      if (st.count > 0) {
        html += `<text x="${(bx + bw / 2).toFixed(1)}" y="${(by - 4).toFixed(1)}" text-anchor="middle" font-family="IBM Plex Mono" font-size="8.5" font-weight="700" fill="#0c4a6e">${st.avgK.toFixed(2)}</text>`;
      }
      html += `<text x="${(bx + bw / 2).toFixed(1)}" y="${pad.top + plotH + 14}" text-anchor="middle" font-family="IBM Plex Mono" font-size="7.8" fill="#475569">${shortName}</text>`;
    });

    html += `<text x="13" y="${pad.top + plotH / 2}" text-anchor="middle" transform="rotate(-90 13 ${pad.top + plotH / 2})" font-family="Space Grotesk" font-size="10" font-weight="600" fill="#0c4a6e">Avg Experimental K</text>`;
    svgEl.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svgEl.innerHTML = html;
  }

  function renderAll(svgMap, rows) {
    if (svgMap.hlVsVh) {
      renderMultiSeries(svgMap.hlVsVh, rows, {
        xKey: 'velHead_m', yKey: 'hL_m',
        xLabel: 'Velocity Head V²/(2g) (m)', yLabel: 'Head Loss hL (m)',
        minMaxX: 0.25, minMaxY: 0.5,
        xFmt: (v) => v.toFixed(2), yFmt: (v) => v.toFixed(2),
      });
    }
    if (svgMap.kVsQ) {
      renderMultiSeries(svgMap.kVsQ, rows, {
        xKey: 'Q_cm3s', yKey: 'K',
        xLabel: 'Discharge Q (cm³/s)', yLabel: 'Loss Coefficient K',
        minMaxX: 700, minMaxY: 4.0,
        xFmt: (v) => Math.round(v), yFmt: (v) => v.toFixed(1),
      });
    }
    if (svgMap.compare) {
      renderComparisonBar(svgMap.compare, rows);
    }
  }

  return { renderAll, COLORS };
})();
