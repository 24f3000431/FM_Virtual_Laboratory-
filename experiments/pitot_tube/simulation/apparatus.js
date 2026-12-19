// SVG Apparatus renderer supporting all 4 selectable Pitot Tube arrangements + adjustable probe + manometer/piezometers.
window.PitotApparatus = (function () {
  function create(svgEl) {
    const W = 880, H = 430;

    function render(state) {
      const {
        arrangementId,
        manometerType,
        pumpOn,
        valvePct,
        radialFrac,
        h1Cm,
        h2Cm,
        showScale,
        measFillRatio,
        targetRiseCm,
        phase,
      } = state;

      const flowing = pumpOn && valvePct > 0;
      const dashOffset = -(phase * (1 + valvePct / 25)) % 32;

      // Pipe geometry: y = 205..265 (center 235, radius 30)
      const pipeTop = 205, pipeBot = 265, pipeMid = 235;
      const tipY = pipeMid + (Number(radialFrac) || 0) * 24;
      const tipX = 335;

      // Probe drawing (concentric Pitot-Static for arr4, standard Pitot for arr1-3)
      const probeSVG = arrangementId === 'arr4'
        ? `
          <!-- Concentric Pitot-Static Tube -->
          <path d="M${tipX + 55},185 L${tipX + 55},${tipY} L${tipX},${tipY}" fill="none" stroke="#b45309" stroke-width="9" stroke-linecap="round"/>
          <path d="M${tipX + 55},185 L${tipX + 55},${tipY} L${tipX},${tipY}" fill="none" stroke="#dc2626" stroke-width="3.5" stroke-linecap="round"/>
          <circle cx="${tipX}" cy="${tipY}" r="3" fill="#dc2626"/>
          <circle cx="${tipX + 24}" cy="${tipY - 4}" r="1.8" fill="#0284c7"/>
          <circle cx="${tipX + 24}" cy="${tipY + 4}" r="1.8" fill="#0284c7"/>
          <text x="${tipX + 10}" y="${tipY - 12}" font-family="IBM Plex Mono" font-size="8.5" font-weight="700" fill="#b45309">Pitot-Static Tip</text>
        `
        : `
          <!-- Standard Pitot Tube facing upstream -->
          <path d="M${tipX + 55},185 L${tipX + 55},${tipY} L${tipX},${tipY}" fill="none" stroke="#dc2626" stroke-width="5" stroke-linecap="round"/>
          <circle cx="${tipX}" cy="${tipY}" r="3.2" fill="#dc2626"/>
          <text x="${tipX - 4}" y="${tipY - 10}" text-anchor="end" font-family="IBM Plex Mono" font-size="8.5" font-weight="700" fill="#dc2626">Stagnation Tip</text>
        `;

      // Pressure display section (x = 300..540, y = 25..195) depending on arrangement
      let pressureSVG = '';
      if (arrangementId === 'arr1' || arrangementId === 'arr2') {
        // Direct piezometer columns (0..50 cm -> y = 185..35, 3.0 px/cm)
        const botY = 185, pxPerCm = 3.0;
        const y1 = botY - Math.max(0, Math.min(50, h1Cm)) * pxPerCm;
        const y2 = botY - Math.max(0, Math.min(50, h2Cm)) * pxPerCm;
        let ticks = '';
        if (showScale) {
          for (let cm = 0; cm <= 50; cm += 10) {
            const ty = botY - cm * pxPerCm;
            ticks += `<line x1="365" y1="${ty}" x2="375" y2="${ty}" stroke="#475569"/><text x="362" y="${ty + 3}" text-anchor="end" font-family="IBM Plex Mono" font-size="8" fill="#475569">${cm}</text>`;
          }
        }
        const connLine = arrangementId === 'arr2'
          ? `<path d="M390,185 L390,196 L465,196 L465,185" fill="none" stroke="#0c4a6e" stroke-width="3"/>
             <text x="428" y="193" text-anchor="middle" font-family="IBM Plex Mono" font-size="7.5" fill="#0c4a6e">Connected Passage</text>`
          : `<line x1="465" y1="185" x2="465" y2="205" stroke="#0284c7" stroke-width="4"/>`;

        pressureSVG = `
          <rect x="335" y="25" width="185" height="175" rx="6" fill="#f8fcff" stroke="#cbd5e1"/>
          ${connLine}
          <!-- Total Head Column (h1) -->
          <rect x="382" y="35" width="16" height="150" fill="#fff" stroke="#dc2626" stroke-width="1.5"/>
          <rect x="384" y="${y1.toFixed(1)}" width="12" height="${Math.max(0, botY - y1).toFixed(1)}" fill="#fca5a5"/>
          <text x="390" y="30" text-anchor="middle" font-family="IBM Plex Mono" font-size="8.5" font-weight="700" fill="#dc2626">H_tot (h₁)</text>
          <!-- Static Head Column (h2) -->
          <rect x="457" y="35" width="16" height="150" fill="#fff" stroke="#0284c7" stroke-width="1.5"/>
          <rect x="459" y="${y2.toFixed(1)}" width="12" height="${Math.max(0, botY - y2).toFixed(1)}" fill="#7dd3fc"/>
          <text x="465" y="30" text-anchor="middle" font-family="IBM Plex Mono" font-size="8.5" font-weight="700" fill="#0284c7">H_stat (h₂)</text>
          ${ticks}
        `;
      } else {
        // Arrangements 3 & 4: Differential U-Tube (or Inverted U-Tube)
        const isInv = manometerType === 'inverted_utube';
        const fluidCol = isInv ? '#f59e0b' : '#64748b';
        const botY = 175, topY = 45, pxPerCm = 4.2;
        const y1 = botY - Math.max(0, Math.min(30, h1Cm)) * pxPerCm;
        const y2 = botY - Math.max(0, Math.min(30, h2Cm)) * pxPerCm;

        let ticks = '';
        if (showScale) {
          for (let cm = 0; cm <= 30; cm += 5) {
            const ty = botY - cm * pxPerCm;
            ticks += `<line x1="378" y1="${ty.toFixed(1)}" x2="388" y2="${ty.toFixed(1)}" stroke="#475569"/><text x="375" y="${(ty + 3).toFixed(1)}" text-anchor="end" font-family="IBM Plex Mono" font-size="8" fill="#475569">${cm}</text>`;
          }
        }

        const uTubeBody = isInv
          ? `
            <path d="M398,185 L398,52 Q398,38 412,38 L452,38 Q466,38 466,52 L466,185" fill="none" stroke="#122b3d" stroke-width="11"/>
            <path d="M398,185 L398,52 Q398,38 412,38 L452,38 Q466,38 466,52 L466,185" fill="none" stroke="#fef3c7" stroke-width="7"/>
            <rect x="394.5" y="${y1.toFixed(1)}" width="7" height="${Math.max(0, 185 - y1).toFixed(1)}" fill="#7dd3fc"/>
            <rect x="462.5" y="${y2.toFixed(1)}" width="7" height="${Math.max(0, 185 - y2).toFixed(1)}" fill="#7dd3fc"/>
          `
          : `
            <path d="M398,38 L398,175 Q398,190 412,190 L452,190 Q466,190 466,175 L466,38" fill="none" stroke="#122b3d" stroke-width="11"/>
            <path d="M398,38 L398,175 Q398,190 412,190 L452,190 Q466,190 466,175 L466,38" fill="none" stroke="#bae6fd" stroke-width="7"/>
            <path d="M394.5,172 L394.5,175 Q394.5,193.5 412,193.5 L452,193.5 Q469.5,193.5 469.5,175 L469.5,172 Z" fill="${fluidCol}"/>
            <rect x="394.5" y="${y1.toFixed(1)}" width="7" height="${Math.max(0, botY - y1).toFixed(1)}" fill="${fluidCol}"/>
            <rect x="462.5" y="${y2.toFixed(1)}" width="7" height="${Math.max(0, botY - y2).toFixed(1)}" fill="${fluidCol}"/>
          `;

        const staticTapNote = arrangementId === 'arr3'
          ? `<line x1="466" y1="185" x2="466" y2="205" stroke="#0284c7" stroke-width="3"/><text x="474" y="200" font-family="IBM Plex Mono" font-size="8" fill="#0284c7">Static Tap</text>`
          : `<text x="495" y="120" font-family="IBM Plex Mono" font-size="8.5" fill="#b45309">Concentric<tspan x="495" dy="11">Pitot-Static</tspan></text>`;

        pressureSVG = `
          <rect x="345" y="20" width="210" height="180" rx="6" fill="#f8fcff" stroke="#cbd5e1"/>
          ${uTubeBody}
          <line x1="390" y1="${y1.toFixed(1)}" x2="405" y2="${y1.toFixed(1)}" stroke="#dc2626" stroke-width="1.5"/>
          <text x="386" y="${(y1 + 3).toFixed(1)}" text-anchor="end" font-family="IBM Plex Mono" font-size="8.5" font-weight="700" fill="#dc2626">h₁</text>
          <line x1="459" y1="${y2.toFixed(1)}" x2="474" y2="${y2.toFixed(1)}" stroke="#dc2626" stroke-width="1.5"/>
          <text x="478" y="${(y2 + 3).toFixed(1)}" text-anchor="start" font-family="IBM Plex Mono" font-size="8.5" font-weight="700" fill="#dc2626">h₂</text>
          ${ticks}
          ${staticTapNote}
        `;
      }

      const cylH = measFillRatio * 126;
      const targetLineY = 402 - (Math.min(30, targetRiseCm) / 30) * 126;

      svgEl.setAttribute('viewBox', `0 0 ${W} ${H}`);
      svgEl.innerHTML = `
        <defs>
          <linearGradient id="pWater" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stop-color="#bae6fd"/><stop offset="1" stop-color="#38bdf8"/>
          </linearGradient>
        </defs>

        <!-- Supply Tank & Centrifugal Pump -->
        <rect x="25" y="295" width="130" height="110" rx="4" fill="#e0f2fe" stroke="#122b3d" stroke-width="2"/>
        <rect x="27" y="325" width="126" height="78" fill="url(#pWater)" opacity="0.85"/>
        <text x="90" y="366" text-anchor="middle" font-family="Space Grotesk" font-weight="600" font-size="10.5" fill="#0c4a6e">Supply Tank</text>

        <path d="M90,295 L90,235 L200,235" fill="none" stroke="#122b3d" stroke-width="16"/>
        <path d="M90,295 L90,235 L200,235" fill="none" stroke="${flowing ? '#bae6fd' : '#f1f5f9'}" stroke-width="10"/>
        <circle cx="90" cy="268" r="15" fill="#fff" stroke="#122b3d" stroke-width="2"/>
        <circle cx="90" cy="268" r="7" fill="${pumpOn ? '#0ea5e9' : '#cbd5e1'}"/>
        <text x="68" y="272" text-anchor="end" font-family="IBM Plex Mono" font-size="9" fill="#0c4a6e">Pump</text>

        <!-- Flow Control Valve -->
        <rect x="135" y="223" width="24" height="24" fill="#e2e8f0" stroke="#122b3d" stroke-width="1.6"/>
        <text x="147" y="214" text-anchor="middle" font-family="IBM Plex Mono" font-size="8.5" fill="#0c4a6e">Valve (${valvePct}%)</text>

        <!-- Horizontal Transparent Pipe -->
        <rect x="200" y="${pipeTop}" width="440" height="${pipeBot - pipeTop}" fill="${flowing ? '#e0f2fe' : '#f8fafc'}" stroke="#122b3d" stroke-width="2.2"/>
        <line x1="205" y1="${pipeMid}" x2="635" y2="${pipeMid}" stroke="#94a3b8" stroke-width="1" stroke-dasharray="4 4"/>
        ${flowing ? `
          <g stroke="#0284c7" stroke-width="2" fill="none" stroke-dasharray="8 8" stroke-dashoffset="${dashOffset.toFixed(1)}">
            <line x1="210" y1="218" x2="625" y2="218"/>
            <line x1="210" y1="235" x2="625" y2="235"/>
            <line x1="210" y1="252" x2="625" y2="252"/>
          </g>
        ` : ''}
        <text x="245" y="282" font-family="IBM Plex Mono" font-size="9" fill="#0284c7">Flow →</text>

        ${pressureSVG}
        ${probeSVG}

        <!-- Outlet Pipe & Collecting Tank -->
        <path d="M640,235 L745,235 L745,260" fill="none" stroke="#122b3d" stroke-width="16"/>
        <path d="M640,235 L745,235 L745,260" fill="none" stroke="${flowing ? '#bae6fd' : '#f1f5f9'}" stroke-width="10"/>
        ${flowing ? `<line x1="745" y1="260" x2="745" y2="400" stroke="#38bdf8" stroke-width="4" stroke-dasharray="6 4"/>` : ''}

        <rect x="680" y="272" width="130" height="132" rx="4" fill="#f7fcff" stroke="#122b3d" stroke-width="2"/>
        <rect x="682" y="${(402 - cylH).toFixed(1)}" width="126" height="${cylH.toFixed(1)}" fill="url(#pWater)"/>
        <line x1="680" y1="${targetLineY.toFixed(1)}" x2="810" y2="${targetLineY.toFixed(1)}" stroke="#dc2626" stroke-width="1.2" stroke-dasharray="4 3"/>
        <text x="806" y="${(targetLineY - 4).toFixed(1)}" text-anchor="end" font-family="IBM Plex Mono" font-size="8" fill="#dc2626">${targetRiseCm} cm</text>
        <text x="745" y="420" text-anchor="middle" font-family="Space Grotesk" font-weight="600" font-size="10" fill="#0c4a6e">Collecting Tank (Aₜ)</text>
      `;
    }

    return { render };
  }

  return { create };
})();
