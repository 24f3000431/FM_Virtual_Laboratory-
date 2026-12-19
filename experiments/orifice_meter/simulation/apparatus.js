// SVG Apparatus + Sharp-Edged Orifice Flow + Equal-Bore Differential Mercury Manometer renderer.
window.OrificeApparatus = (function () {
  function create(svgEl) {
    const W = 860, H = 400;

    function render(state) {
      const {
        pumpOn,
        valvePct,
        h1Cm,
        h2Cm,
        showScale,
        measFillRatio,
        phase,
      } = state;

      const flowing = pumpOn && valvePct > 0;
      const dashOffset = -(phase * (1 + valvePct / 30)) % 32;

      // Manometer geometry: scale 0..30 cm mapped to y = 340..190 (5 px per cm)
      const scaleBotY = 340;
      const pxPerCm = 5;
      const y1 = scaleBotY - Math.max(0, Math.min(30, h1Cm)) * pxPerCm;
      const y2 = scaleBotY - Math.max(0, Math.min(30, h2Cm)) * pxPerCm;

      let scaleTicks = '';
      if (showScale) {
        for (let cm = 0; cm <= 30; cm += 5) {
          const ty = scaleBotY - cm * pxPerCm;
          scaleTicks += `<line x1="308" y1="${ty}" x2="318" y2="${ty}" stroke="#475569" stroke-width="1.2"/>`;
          scaleTicks += `<text x="304" y="${ty + 3}" text-anchor="end" font-family="IBM Plex Mono" font-size="8.5" fill="#475569">${cm}</text>`;
          scaleTicks += `<line x1="422" y1="${ty}" x2="432" y2="${ty}" stroke="#475569" stroke-width="1.2"/>`;
          scaleTicks += `<text x="436" y="${ty + 3}" text-anchor="start" font-family="IBM Plex Mono" font-size="8.5" fill="#475569">${cm}</text>`;
        }
      }

      const cylH = measFillRatio * 136;

      svgEl.setAttribute('viewBox', `0 0 ${W} ${H}`);
      svgEl.innerHTML = `
        <defs>
          <linearGradient id="oWater" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stop-color="#bae6fd"/><stop offset="1" stop-color="#38bdf8"/>
          </linearGradient>
          <linearGradient id="oMercury" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stop-color="#64748b"/><stop offset="0.5" stop-color="#475569"/><stop offset="1" stop-color="#64748b"/>
          </linearGradient>
        </defs>

        <!-- Sump / Supply Tank -->
        <rect x="25" y="255" width="140" height="120" rx="4" fill="#e0f2fe" stroke="#122b3d" stroke-width="2"/>
        <rect x="27" y="285" width="136" height="88" fill="url(#oWater)" opacity="0.85"/>
        <text x="95" y="330" text-anchor="middle" font-family="Space Grotesk" font-weight="600" font-size="11" fill="#0c4a6e">Supply / Sump Tank</text>
        <text x="95" y="346" text-anchor="middle" font-family="IBM Plex Mono" font-size="8.5" fill="#475569">30 × 30 × 90 cm</text>

        <!-- Delivery Pipe & Centrifugal Pump -->
        <path d="M95,255 L95,95 L220,95" fill="none" stroke="#122b3d" stroke-width="24"/>
        <path d="M95,255 L95,95 L220,95" fill="none" stroke="${flowing ? '#bae6fd' : '#f1f5f9'}" stroke-width="18"/>
        <circle cx="95" cy="195" r="18" fill="#fff" stroke="#122b3d" stroke-width="2.2"/>
        <circle cx="95" cy="195" r="8" fill="${pumpOn ? '#0ea5e9' : '#cbd5e1'}"/>
        <text x="68" y="199" text-anchor="end" font-family="IBM Plex Mono" font-size="9.5" fill="#0c4a6e">Pump</text>

        <!-- Regulating Valve -->
        <rect x="148" y="81" width="26" height="28" fill="#e2e8f0" stroke="#122b3d" stroke-width="1.8"/>
        <line x1="161" y1="67" x2="161" y2="81" stroke="#122b3d" stroke-width="2.5"/>
        <line x1="149" y1="67" x2="173" y2="67" stroke="#0c4a6e" stroke-width="3.5" stroke-linecap="round"/>
        <text x="161" y="59" text-anchor="middle" font-family="IBM Plex Mono" font-size="9" fill="#0c4a6e">Valve (${valvePct}%)</text>

        <!-- Horizontal Pipeline (d1 = 2.5 cm) -->
        <rect x="220" y="75" width="380" height="40" fill="${flowing ? '#cffafe' : '#f8fafc'}" stroke="#122b3d" stroke-width="2.2"/>
        <text x="275" y="64" text-anchor="middle" font-family="Space Grotesk" font-weight="600" font-size="10.5" fill="#0c4a6e">Upstream (d₁ = 2.5 cm)</text>
        <text x="485" y="64" text-anchor="middle" font-family="Space Grotesk" font-weight="600" font-size="10.5" fill="#0c4a6e">Downstream</text>

        <!-- Sharp-Edged Concentric Orifice Plate (d2 = 1.5 cm) -->
        <rect x="366" y="75" width="8" height="12" fill="#1e293b"/>
        <rect x="366" y="103" width="8" height="12" fill="#1e293b"/>
        <text x="370" y="50" text-anchor="middle" font-family="IBM Plex Mono" font-size="9.5" font-weight="700" fill="#dc2626">Orifice Plate (d₂ = 1.5 cm)</text>
        <line x1="370" y1="54" x2="370" y2="74" stroke="#dc2626" stroke-width="1" stroke-dasharray="2 2"/>

        <!-- Qualitative Flow Jet & Mixing Animation -->
        ${flowing ? `
          <g stroke="#0284c7" stroke-width="2" fill="none" stroke-dasharray="8 8" stroke-dashoffset="${dashOffset.toFixed(1)}">
            <path d="M230,85 L356,85 L382,91 L585,87"/>
            <path d="M230,95 L585,95"/>
            <path d="M230,105 L356,105 L382,99 L585,103"/>
          </g>
          <text x="255" y="130" font-family="IBM Plex Mono" font-size="9" fill="#0284c7">Flow →</text>
        ` : ''}

        <!-- Upstream & Downstream Pressure Taps -> U-Tube Manometer -->
        <path d="M326,115 L326,355 Q326,374 345,374 L395,374 Q414,374 414,355 L414,115" fill="none" stroke="#122b3d" stroke-width="14"/>
        <path d="M326,115 L326,355 Q326,374 345,374 L395,374 Q414,374 414,355 L414,115" fill="none" stroke="#bae6fd" stroke-width="10"/>

        <!-- Mercury Pool at Bottom Bend + Dynamic Equal-Bore Columns -->
        <path d="M321,340 L321,355 Q321,379 345,379 L395,379 Q419,379 419,355 L419,340 Z" fill="url(#oMercury)"/>
        <rect x="321" y="${y1.toFixed(1)}" width="10" height="${Math.max(0, scaleBotY - y1).toFixed(1)}" fill="url(#oMercury)"/>
        <rect x="409" y="${y2.toFixed(1)}" width="10" height="${Math.max(0, scaleBotY - y2).toFixed(1)}" fill="url(#oMercury)"/>

        <!-- Interface markers h1 & h2 -->
        <line x1="312" y1="${y1.toFixed(1)}" x2="335" y2="${y1.toFixed(1)}" stroke="#dc2626" stroke-width="1.6"/>
        <text x="302" y="${(y1 + 3).toFixed(1)}" text-anchor="end" font-family="IBM Plex Mono" font-size="9.5" font-weight="700" fill="#dc2626">h₁</text>
        <line x1="405" y1="${y2.toFixed(1)}" x2="428" y2="${y2.toFixed(1)}" stroke="#dc2626" stroke-width="1.6"/>
        <text x="434" y="${(y2 + 3).toFixed(1)}" text-anchor="start" font-family="IBM Plex Mono" font-size="9.5" font-weight="700" fill="#dc2626">h₂</text>

        ${scaleTicks}
        <text x="370" y="394" text-anchor="middle" font-family="Space Grotesk" font-weight="600" font-size="11" fill="#0c4a6e">Differential Hg Manometer (cm)</text>

        <!-- Outlet Pipe & Measuring Tank (30 x 30 cm, At = 0.09 m^2) -->
        <path d="M600,95 L725,95 Q740,95 740,110 L740,210" fill="none" stroke="#122b3d" stroke-width="16"/>
        <path d="M600,95 L725,95 Q740,95 740,110 L740,210" fill="none" stroke="${flowing ? '#bae6fd' : '#f1f5f9'}" stroke-width="10"/>
        ${flowing ? `<line x1="740" y1="210" x2="740" y2="368" stroke="#38bdf8" stroke-width="4" stroke-dasharray="6 4"/>` : ''}

        <rect x="675" y="220" width="130" height="150" rx="4" fill="#f7fcff" stroke="#122b3d" stroke-width="2"/>
        <rect x="677" y="${(368 - cylH).toFixed(1)}" width="126" height="${cylH.toFixed(1)}" fill="url(#oWater)"/>
        <g font-family="IBM Plex Mono" font-size="8.5" fill="#475569">
          <line x1="667" y1="368" x2="675" y2="368" stroke="#64748b"/><text x="663" y="371" text-anchor="end">0</text>
          <line x1="667" y1="323" x2="675" y2="323" stroke="#64748b"/><text x="663" y="326" text-anchor="end">10</text>
          <line x1="667" y1="278" x2="675" y2="278" stroke="#64748b"/><text x="663" y="281" text-anchor="end">20</text>
          <line x1="667" y1="232" x2="675" y2="232" stroke="#64748b"/><text x="663" y="235" text-anchor="end">30 cm</text>
        </g>
        <text x="740" y="388" text-anchor="middle" font-family="Space Grotesk" font-weight="600" font-size="10.5" fill="#0c4a6e">Measuring Tank (A = 900 cm²)</text>
      `;
    }

    return { render };
  }

  return { create };
})();
