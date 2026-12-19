// SVG Energy Profile Charts for all 11 stations (Pressure Head, Velocity Head, Total Head).
window.BernoulliCharts = (function () {
  function renderLineChart(svgEl, stations, cfg) {
    const W = 420, H = 210;
    const pad = { top: 18, right: 16, bottom: 36, left: 52 };
    const plotW = W - pad.left - pad.right;
    const plotH = H - pad.top - pad.bottom;

    const vals = stations.map((s) => Number(s[cfg.key]) || 0);
    const idealVals = cfg.idealKey ? stations.map((s) => Number(s[cfg.idealKey]) || 0) : [];
    const maxY = Math.max(0.10, ...vals, ...idealVals) * 1.15;

    const mapX = (i) => pad.left + (i / Math.max(1, stations.length - 1)) * plotW;
    const mapY = (v) => pad.top + plotH - (Math.max(0, v) / maxY) * plotH;

    let html = `
      <line x1="${pad.left}" y1="${pad.top}" x2="${pad.left}" y2="${pad.top + plotH}" stroke="#122b3d" stroke-width="1.4"/>
      <line x1="${pad.left}" y1="${pad.top + plotH}" x2="${pad.left + plotW}" y2="${pad.top + plotH}" stroke="#122b3d" stroke-width="1.4"/>
    `;

    // Y ticks
    for (let i = 0; i <= 4; i++) {
      const val = (maxY / 4) * i;
      const y = mapY(val);
      html += `<line x1="${pad.left}" y1="${y}" x2="${pad.left + plotW}" y2="${y}" stroke="#e2edf5" stroke-width="1"/>`;
      html += `<text x="${pad.left - 6}" y="${y + 3}" text-anchor="end" font-family="IBM Plex Mono" font-size="9" fill="#5b7285">${val.toFixed(3)}</text>`;
    }

    // X labels (T1..T11)
    stations.forEach((s, i) => {
      const x = mapX(i);
      html += `<text x="${x}" y="${pad.top + plotH + 14}" text-anchor="middle" font-family="IBM Plex Mono" font-size="8.5" fill="#5b7285">${s.tube}</text>`;
    });

    // Axis titles
    html += `<text x="${pad.left + plotW / 2}" y="${H - 4}" text-anchor="middle" font-family="Space Grotesk" font-size="10" font-weight="600" fill="#0c4a6e">Station (T1–T11)</text>`;
    html += `<text x="13" y="${pad.top + plotH / 2}" text-anchor="middle" transform="rotate(-90 13 ${pad.top + plotH / 2})" font-family="Space Grotesk" font-size="10" font-weight="600" fill="#0c4a6e">${cfg.yLabel}</text>`;

    // Ideal curve if provided
    if (cfg.idealKey && stations.length > 1) {
      const iPts = stations.map((s, i) => `${mapX(i).toFixed(1)},${mapY(s[cfg.idealKey]).toFixed(1)}`).join(' ');
      html += `<polyline points="${iPts}" fill="none" stroke="#94a3b8" stroke-width="1.8" stroke-dasharray="5 4"/>`;
    }

    // Main curve
    if (stations.length > 1) {
      const pts = stations.map((s, i) => `${mapX(i).toFixed(1)},${mapY(s[cfg.key]).toFixed(1)}`).join(' ');
      html += `<polyline points="${pts}" fill="none" stroke="${cfg.color}" stroke-width="2.4"/>`;
    }

    stations.forEach((s, i) => {
      const cx = mapX(i), cy = mapY(s[cfg.key]);
      const r = cfg.selectedIdx === i ? 5.5 : 3.6;
      const stroke = cfg.selectedIdx === i ? '#0c4a6e' : '#ffffff';
      html += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${cfg.color}" stroke="${stroke}" stroke-width="1.5"><title>${s.tube}: ${Number(s[cfg.key]).toFixed(4)} m</title></circle>`;
    });

    svgEl.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svgEl.innerHTML = html;
  }

  function renderAll(svgMap, stations, selectedIdx) {
    if (!stations || stations.length === 0) return;
    if (svgMap.pressure) {
      renderLineChart(svgMap.pressure, stations, {
        key: 'pressureHeadM',
        yLabel: 'Pressure Head (m)',
        color: '#0ea5e9',
        selectedIdx,
      });
    }
    if (svgMap.velocity) {
      renderLineChart(svgMap.velocity, stations, {
        key: 'velocityHeadM',
        yLabel: 'Velocity Head (m)',
        color: '#b45309',
        selectedIdx,
      });
    }
    if (svgMap.total) {
      renderLineChart(svgMap.total, stations, {
        key: 'totalHeadM',
        idealKey: 'idealTotalHeadM',
        yLabel: 'Total Head (m)',
        color: '#15803d',
        selectedIdx,
      });
    }
  }

  return { renderAll };
})();
