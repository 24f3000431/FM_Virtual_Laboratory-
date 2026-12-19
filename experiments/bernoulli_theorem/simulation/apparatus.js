// SVG Apparatus & 11-Piezometer + Stagnation Tube renderer for Bernoulli's Theorem.
window.BernoulliApparatus = (function () {
  function create(svgEl, onSelectStation) {
    const W = 880, H = 420;
    const chLeft = 175, chRight = 665;
    const chCenterY = 235;
    const datumY = 295;
    const tubeTopY = 38;
    const tubeBotY = chCenterY - 12;
    const pxPerM = 460; // vertical scale: 1 m head -> 460 px

    function mapX(xM) {
      return chLeft + (xM / 0.70) * (chRight - chLeft);
    }

    function headToY(headAboveDatumM) {
      const y = datumY - headAboveDatumM * pxPerM;
      return Math.max(tubeTopY + 4, Math.min(tubeBotY - 2, y));
    }

    function build(stations, selectedIdx, flowData, uiState) {
      const topPts = [];
      const botPts = [];
      const heightScale = 950; // exaggerate mm channel height visually inside acrylic channel

      // Inlet & outlet channel edges
      const firstH = stations[0].heightM * heightScale;
      const lastH = stations[stations.length - 1].heightM * heightScale;
      topPts.push(`${chLeft},${chCenterY - firstH / 2}`);
      botPts.unshift(`${chLeft},${chCenterY + firstH / 2}`);

      stations.forEach((s) => {
        const x = mapX(s.xM);
        const hh = (s.heightM * heightScale) / 2;
        topPts.push(`${x.toFixed(1)},${(chCenterY - hh).toFixed(1)}`);
        botPts.unshift(`${x.toFixed(1)},${(chCenterY + hh).toFixed(1)}`);
      });

      topPts.push(`${chRight},${chCenterY - lastH / 2}`);
      botPts.unshift(`${chRight},${chCenterY + lastH / 2}`);
      const channelPoly = [...topPts, ...botPts].join(' ');

      const flowing = uiState.Q > 0;
      const measState = uiState.measState;

      let html = `
        <defs>
          <linearGradient id="bWater" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stop-color="#aee0f7"/><stop offset="1" stop-color="#38bdf8"/>
          </linearGradient>
          <linearGradient id="bChannel" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stop-color="#d7f0fc"/><stop offset="0.5" stop-color="#e8f7fe"/><stop offset="1" stop-color="#c3e8fa"/>
          </linearGradient>
        </defs>

        <!-- Datum line -->
        <line x1="120" y1="${datumY}" x2="710" y2="${datumY}" stroke="#64748b" stroke-width="1.2" stroke-dasharray="6 4"/>
        <text x="124" y="${datumY + 13}" font-family="IBM Plex Mono" font-size="9.5" fill="#475569">DATUM (z = 0)</text>

        <!-- Piezometer backboard & vertical graduations -->
        <rect x="160" y="${tubeTopY - 8}" width="525" height="${tubeBotY - tubeTopY + 12}" rx="6" fill="#f8fcff" stroke="#cbd5e1" stroke-width="1.2"/>
      `;

      // Vertical scale ticks on left of backboard
      for (let hM = 0.15; hM <= 0.45; hM += 0.05) {
        const y = datumY - hM * pxPerM;
        if (y >= tubeTopY && y <= tubeBotY) {
          html += `<line x1="160" y1="${y.toFixed(1)}" x2="685" y2="${y.toFixed(1)}" stroke="#e2edf5" stroke-width="1"/>`;
          html += `<text x="156" y="${(y + 3).toFixed(1)}" text-anchor="end" font-family="IBM Plex Mono" font-size="8.5" fill="#64748b">${hM.toFixed(2)}m</text>`;
        }
      }

      // Inlet & Outlet pipes
      html += `
        <path d="M95,335 L95,235 L${chLeft},235" fill="none" stroke="#122b3d" stroke-width="14"/>
        <path d="M95,335 L95,235 L${chLeft},235" fill="none" stroke="${flowing ? '#7dd3fc' : '#e2e8f0'}" stroke-width="9"/>
        <path d="M${chRight},235 L775,235 L775,268" fill="none" stroke="#122b3d" stroke-width="14"/>
        <path d="M${chRight},235 L775,235 L775,268" fill="none" stroke="${flowing ? '#7dd3fc' : '#e2e8f0'}" stroke-width="9"/>
      `;

      // Variable-area acrylic flow channel
      html += `<polygon points="${channelPoly}" fill="url(#bChannel)" stroke="#122b3d" stroke-width="2.2"/>`;

      // Flow streamlines inside channel
      if (flowing) {
        html += `<line x1="${chLeft + 10}" y1="${chCenterY}" x2="${chRight - 10}" y2="${chCenterY}" stroke="#0284c7" stroke-width="2" stroke-dasharray="8 8" class="b-flow-anim"/>`;
      }

      // 11 Piezometer Tubes (T1..T11)
      const hglPoints = [];
      const eglPoints = [];

      stations.forEach((s, idx) => {
        const x = mapX(s.xM);
        const isSel = idx === selectedIdx;
        const ripple = flowing ? uiState.fluctuationM * Math.sin(uiState.phase * 0.12 + idx * 1.3) : 0;
        const pHeadAboveDatum = s.elevationHeadM + s.pressureHeadM + ripple;
        const eHeadAboveDatum = s.elevationHeadM + s.pressureHeadM + s.velocityHeadM;

        const yWater = headToY(pHeadAboveDatum);
        const yEGL = headToY(eHeadAboveDatum);
        hglPoints.push(`${x.toFixed(1)},${yWater.toFixed(1)}`);
        eglPoints.push(`${x.toFixed(1)},${yEGL.toFixed(1)}`);

        const topEdgeY = chCenterY - (s.heightM * heightScale) / 2;

        // Clickable group for each tube
        html += `<g class="tube-group" data-idx="${idx}" style="cursor:pointer;">`;
        // Tube glass outline
        html += `<rect x="${(x - 6).toFixed(1)}" y="${tubeTopY}" width="12" height="${(topEdgeY - tubeTopY).toFixed(1)}" rx="2" fill="${isSel ? '#fef9c3' : '#ffffff'}" stroke="${isSel ? '#0369a1' : '#334155'}" stroke-width="${isSel ? 2.2 : 1.3}"/>`;
        // Water column inside tube
        const colH = Math.max(0, topEdgeY - yWater);
        html += `<rect x="${(x - 4.5).toFixed(1)}" y="${yWater.toFixed(1)}" width="9" height="${colH.toFixed(1)}" fill="url(#bWater)"/>`;
        // Tapping dot on channel
        html += `<circle cx="${x.toFixed(1)}" cy="${topEdgeY.toFixed(1)}" r="2.8" fill="${isSel ? '#dc2626' : '#0c4a6e'}"/>`;
        // Tube label
        html += `<text x="${x.toFixed(1)}" y="${tubeTopY - 12}" text-anchor="middle" font-family="IBM Plex Mono" font-size="9.5" font-weight="${isSel ? '700' : '500'}" fill="${isSel ? '#0369a1' : '#122b3d'}">${s.tube}</text>`;
        html += `</g>`;
      });

      // HGL & EGL lines when flowing
      if (flowing) {
        html += `<polyline points="${hglPoints.join(' ')}" fill="none" stroke="#0284c7" stroke-width="1.6" stroke-dasharray="4 3"/>`;
        html += `<polyline points="${eglPoints.join(' ')}" fill="none" stroke="#dc2626" stroke-width="1.6" stroke-dasharray="2 3"/>`;
        html += `<text x="678" y="${headToY(stations[10].totalHeadM) - 4}" text-anchor="end" font-family="IBM Plex Mono" font-size="8.5" fill="#dc2626">EGL</text>`;
        html += `<text x="678" y="${headToY(stations[10].elevationHeadM + stations[10].pressureHeadM) + 10}" text-anchor="end" font-family="IBM Plex Mono" font-size="8.5" fill="#0284c7">HGL</text>`;
      }

      // Separate Stagnation Tube (positioned at selected station or T4)
      const stagStation = stations[selectedIdx];
      const stagX = mapX(stagStation.xM) + 14;
      const stagLevelY = headToY(stagStation.elevationHeadM + stagStation.stagnationHeadM);
      html += `
        <g>
          <path d="M${stagX.toFixed(1)},${tubeTopY} L${stagX.toFixed(1)},${chCenterY} L${(stagX - 10).toFixed(1)},${chCenterY}" fill="none" stroke="#b45309" stroke-width="3"/>
          <rect x="${(stagX - 4).toFixed(1)}" y="${tubeTopY}" width="8" height="${(chCenterY - tubeTopY).toFixed(1)}" fill="rgba(254,243,199,0.55)" stroke="#b45309" stroke-width="1.2"/>
          <rect x="${(stagX - 3).toFixed(1)}" y="${stagLevelY.toFixed(1)}" width="6" height="${Math.max(0, chCenterY - stagLevelY).toFixed(1)}" fill="#f59e0b" opacity="0.8"/>
          <text x="${(stagX + 4).toFixed(1)}" y="${tubeTopY + 11}" font-family="IBM Plex Mono" font-size="8.5" font-weight="700" fill="#b45309">Stag. (${stagStation.tube})</text>
        </g>
      `;

      // Sump Tank, Pump, Bypass Valve, Gate Valve
      html += `
        <!-- Sump Tank -->
        <rect x="35" y="330" width="220" height="78" rx="4" fill="#e0f2fe" stroke="#122b3d" stroke-width="2"/>
        <rect x="37" y="352" width="216" height="54" fill="url(#bWater)" opacity="0.85"/>
        <text x="145" y="384" text-anchor="middle" font-family="Space Grotesk" font-weight="600" font-size="11.5" fill="#0c4a6e">Sump Tank (1×0.5×0.4 m)</text>

        <!-- Pump -->
        <circle cx="95" cy="300" r="18" fill="#ffffff" stroke="#122b3d" stroke-width="2.2"/>
        <circle cx="95" cy="300" r="8" fill="${uiState.pumpOn ? '#0ea5e9' : '#cbd5e1'}"/>
        <text x="68" y="304" text-anchor="end" font-family="IBM Plex Mono" font-size="9.5" fill="#0c4a6e">Pump</text>

        <!-- Bypass branch -->
        <path d="M95,265 L145,265 L145,330" fill="none" stroke="#122b3d" stroke-width="3"/>
        <rect x="137" y="286" width="16" height="16" fill="#fff" stroke="#122b3d" stroke-width="1.6"/>
        <text x="158" y="298" font-family="IBM Plex Mono" font-size="8.5" fill="#0c4a6e">Bypass (${uiState.bypassPct}%)</text>

        <!-- Gate Valve -->
        <rect x="705" y="226" width="34" height="18" fill="#e2e8f0" stroke="#122b3d" stroke-width="1.8"/>
        <line x1="722" y1="212" x2="722" y2="226" stroke="#122b3d" stroke-width="2.2"/>
        <line x1="710" y1="212" x2="734" y2="212" stroke="#0c4a6e" stroke-width="3" stroke-linecap="round"/>
        <text x="722" y="204" text-anchor="middle" font-family="IBM Plex Mono" font-size="9" fill="#0c4a6e">Gate (${uiState.gatePct}%)</text>

        <!-- Measuring Tank -->
        <rect x="715" y="275" width="130" height="132" rx="4" fill="#f7fcff" stroke="#122b3d" stroke-width="2"/>
        <rect x="717" y="${(405 - measState.fillRatio * 126).toFixed(1)}" width="126" height="${(measState.fillRatio * 126).toFixed(1)}" fill="url(#bWater)"/>
        <!-- 100 mm target mark -->
        <line x1="715" y1="${(405 - (0.10 / 0.40) * 126).toFixed(1)}" x2="845" y2="${(405 - (0.10 / 0.40) * 126).toFixed(1)}" stroke="#dc2626" stroke-width="1.2" stroke-dasharray="4 3"/>
        <text x="842" y="${(405 - (0.10 / 0.40) * 126 - 4).toFixed(1)}" text-anchor="end" font-family="IBM Plex Mono" font-size="8.5" fill="#dc2626">100 mm</text>
        <text x="780" y="418" text-anchor="middle" font-family="IBM Plex Mono" font-size="9" fill="#0c4a6e">Measuring Tank</text>
      `;

      // Outlet stream into measuring tank
      if (flowing) {
        html += `<line x1="775" y1="268" x2="775" y2="404" stroke="#38bdf8" stroke-width="4" stroke-dasharray="6 4"/>`;
      }

      svgEl.setAttribute('viewBox', `0 0 ${W} ${H}`);
      svgEl.innerHTML = html;

      svgEl.querySelectorAll('.tube-group').forEach((g) => {
        g.addEventListener('click', () => {
          onSelectStation(Number(g.dataset.idx));
        });
      });
    }

    return { build };
  }

  return { create };
})();
