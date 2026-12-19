// SVG 2D Pipe Circuit + 6 Clickable Fittings + Pressure-Tap Isolation + U-Tube Hg Manometer + Collecting Tank.
window.MinorLossesApparatus = (function () {
  function create(svgEl, onSelectFitting) {
    const W = 900, H = 430;

    // Coordinates of the 6 fittings in the series circuit
    const nodes = {
      large_bend:         { x: 205, y: 65,  tap1: [185, 85],  tap2: [225, 65]  },
      gate_valve:         { x: 365, y: 65,  tap1: [332, 65],  tap2: [398, 65]  },
      sudden_enlargement: { x: 545, y: 65,  tap1: [510, 65],  tap2: [580, 65]  },
      globe_valve:        { x: 645, y: 155, tap1: [645, 122], tap2: [645, 188] },
      sudden_contraction: { x: 515, y: 215, tap1: [550, 215], tap2: [480, 215] },
      small_bend:         { x: 335, y: 215, tap1: [358, 215], tap2: [335, 192] },
    };

    function render(state) {
      const {
        pumpOn,
        flowValvePct,
        selectedFittingId,
        tapsOpen,
        gateOpeningPct,
        h1Cm,
        h2Cm,
        showScale,
        measFillRatio,
        phase,
      } = state;

      const flowing = pumpOn && flowValvePct > 0;
      const dashOffset = -(phase * (1 + flowValvePct / 28)) % 32;

      // Manometer scale: 0..30 cm -> y = 390..265 (4.16 px/cm)
      const scaleBotY = 390;
      const pxPerCm = 4.16;
      const y1 = scaleBotY - Math.max(0, Math.min(30, h1Cm)) * pxPerCm;
      const y2 = scaleBotY - Math.max(0, Math.min(30, h2Cm)) * pxPerCm;

      let scaleTicks = '';
      if (showScale) {
        for (let cm = 0; cm <= 30; cm += 5) {
          const ty = scaleBotY - cm * pxPerCm;
          scaleTicks += `<line x1="168" y1="${ty.toFixed(1)}" x2="178" y2="${ty.toFixed(1)}" stroke="#475569" stroke-width="1"/>`;
          scaleTicks += `<text x="164" y="${(ty + 3).toFixed(1)}" text-anchor="end" font-family="IBM Plex Mono" font-size="8" fill="#475569">${cm}</text>`;
          scaleTicks += `<line x1="252" y1="${ty.toFixed(1)}" x2="262" y2="${ty.toFixed(1)}" stroke="#475569" stroke-width="1"/>`;
          scaleTicks += `<text x="266" y="${(ty + 3).toFixed(1)}" text-anchor="start" font-family="IBM Plex Mono" font-size="8" fill="#475569">${cm}</text>`;
        }
      }

      const activeNode = nodes[selectedFittingId] || nodes.large_bend;
      const cylH = measFillRatio * 126;

      // Helper to render pressure taps for each fitting
      function tapDots(id) {
        const n = nodes[id];
        const isSel = id === selectedFittingId;
        const fill = isSel ? (tapsOpen ? '#15803d' : '#b45309') : '#94a3b8';
        const r = isSel ? 5 : 3.2;
        return `
          <circle cx="${n.tap1[0]}" cy="${n.tap1[1]}" r="${r}" fill="${fill}" stroke="#fff" stroke-width="1.2"/>
          <circle cx="${n.tap2[0]}" cy="${n.tap2[1]}" r="${r}" fill="${fill}" stroke="#fff" stroke-width="1.2"/>
        `;
      }

      svgEl.setAttribute('viewBox', `0 0 ${W} ${H}`);
      svgEl.innerHTML = `
        <defs>
          <linearGradient id="mWater" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stop-color="#bae6fd"/><stop offset="1" stop-color="#38bdf8"/>
          </linearGradient>
          <linearGradient id="mMercury" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stop-color="#64748b"/><stop offset="0.5" stop-color="#475569"/><stop offset="1" stop-color="#64748b"/>
          </linearGradient>
        </defs>

        <!-- Supply Tank & Centrifugal Pump -->
        <rect x="20" y="295" width="120" height="110" rx="4" fill="#e0f2fe" stroke="#122b3d" stroke-width="2"/>
        <rect x="22" y="325" width="116" height="78" fill="url(#mWater)" opacity="0.85"/>
        <text x="80" y="366" text-anchor="middle" font-family="Space Grotesk" font-weight="600" font-size="10.5" fill="#0c4a6e">Supply Tank</text>

        <!-- Main Pipe Circuit (15 mm) -->
        <path d="M80,295 L80,145 Q80,65 160,65 L520,65" fill="none" stroke="#122b3d" stroke-width="16"/>
        <path d="M80,295 L80,145 Q80,65 160,65 L520,65" fill="none" stroke="${flowing ? '#bae6fd' : '#f1f5f9'}" stroke-width="10"/>

        <!-- Sudden Enlargement -> 25 mm section -> Globe Valve -> Sudden Contraction -->
        <path d="M520,65 L645,65 L645,215 L525,215" fill="none" stroke="#122b3d" stroke-width="26"/>
        <path d="M520,65 L645,65 L645,215 L525,215" fill="none" stroke="${flowing ? '#bae6fd' : '#f1f5f9'}" stroke-width="19"/>

        <!-- Contraction -> Small Bend -> Collecting Tank -->
        <path d="M525,215 L335,215 L335,165 L755,165 L755,255" fill="none" stroke="#122b3d" stroke-width="16"/>
        <path d="M525,215 L335,215 L335,165 L755,165 L755,255" fill="none" stroke="${flowing ? '#bae6fd' : '#f1f5f9'}" stroke-width="10"/>

        <!-- Animated flow streamlines -->
        ${flowing ? `
          <g stroke="#0284c7" stroke-width="2" fill="none" stroke-dasharray="8 8" stroke-dashoffset="${dashOffset.toFixed(1)}">
            <path d="M80,280 L80,145 Q80,65 160,65 L645,65 L645,215 L335,215 L335,165 L755,165 L755,250"/>
          </g>
        ` : ''}

        <!-- Pump & Flow-Control Valve -->
        <circle cx="80" cy="240" r="16" fill="#fff" stroke="#122b3d" stroke-width="2"/>
        <circle cx="80" cy="240" r="7" fill="${pumpOn ? '#0ea5e9' : '#cbd5e1'}"/>
        <text x="58" y="244" text-anchor="end" font-family="IBM Plex Mono" font-size="9" fill="#0c4a6e">Pump</text>
        <rect x="68" y="170" width="24" height="20" fill="#e2e8f0" stroke="#122b3d" stroke-width="1.6"/>
        <text x="58" y="184" text-anchor="end" font-family="IBM Plex Mono" font-size="8.5" fill="#0c4a6e">Flow (${flowValvePct}%)</text>

        <!-- 6 Clickable Fittings -->
        <g class="fit-node" data-id="large_bend" style="cursor:pointer;">
          <rect x="165" y="34" width="84" height="48" rx="6" fill="${selectedFittingId === 'large_bend' ? 'rgba(14,165,233,0.18)' : 'transparent'}" stroke="${selectedFittingId === 'large_bend' ? '#0369a1' : 'transparent'}" stroke-width="1.8"/>
          <text x="205" y="26" text-anchor="middle" font-family="IBM Plex Mono" font-size="9" font-weight="700" fill="#0c4a6e">1. Large Bend</text>
          ${tapDots('large_bend')}
        </g>

        <g class="fit-node" data-id="gate_valve" style="cursor:pointer;">
          <rect x="322" y="34" width="86" height="48" rx="6" fill="${selectedFittingId === 'gate_valve' ? 'rgba(14,165,233,0.18)' : 'transparent'}" stroke="${selectedFittingId === 'gate_valve' ? '#0369a1' : 'transparent'}" stroke-width="1.8"/>
          <rect x="353" y="54" width="24" height="22" fill="#cbd5e1" stroke="#122b3d" stroke-width="1.6"/>
          <line x1="365" y1="42" x2="365" y2="54" stroke="#122b3d" stroke-width="2.2"/>
          <text x="365" y="26" text-anchor="middle" font-family="IBM Plex Mono" font-size="9" font-weight="700" fill="#0c4a6e">2. Gate (${gateOpeningPct}%)</text>
          ${tapDots('gate_valve')}
        </g>

        <g class="fit-node" data-id="sudden_enlargement" style="cursor:pointer;">
          <rect x="495" y="34" width="102" height="52" rx="6" fill="${selectedFittingId === 'sudden_enlargement' ? 'rgba(14,165,233,0.18)' : 'transparent'}" stroke="${selectedFittingId === 'sudden_enlargement' ? '#0369a1' : 'transparent'}" stroke-width="1.8"/>
          <line x1="520" y1="50" x2="520" y2="80" stroke="#dc2626" stroke-width="2.2"/>
          <text x="545" y="26" text-anchor="middle" font-family="IBM Plex Mono" font-size="9" font-weight="700" fill="#dc2626">3. Enlargement (15→25)</text>
          ${tapDots('sudden_enlargement')}
        </g>

        <g class="fit-node" data-id="globe_valve" style="cursor:pointer;">
          <rect x="612" y="114" width="66" height="82" rx="6" fill="${selectedFittingId === 'globe_valve' ? 'rgba(14,165,233,0.18)' : 'transparent'}" stroke="${selectedFittingId === 'globe_valve' ? '#0369a1' : 'transparent'}" stroke-width="1.8"/>
          <circle cx="645" cy="155" r="14" fill="#fef3c7" stroke="#122b3d" stroke-width="1.8"/>
          <text x="684" y="158" font-family="IBM Plex Mono" font-size="9" font-weight="700" fill="#0c4a6e">4. Globe Valve</text>
          ${tapDots('globe_valve')}
        </g>

        <g class="fit-node" data-id="sudden_contraction" style="cursor:pointer;">
          <rect x="466" y="190" width="98" height="52" rx="6" fill="${selectedFittingId === 'sudden_contraction' ? 'rgba(14,165,233,0.18)' : 'transparent'}" stroke="${selectedFittingId === 'sudden_contraction' ? '#0369a1' : 'transparent'}" stroke-width="1.8"/>
          <line x1="525" y1="200" x2="525" y2="230" stroke="#b45309" stroke-width="2.2"/>
          <text x="515" y="256" text-anchor="middle" font-family="IBM Plex Mono" font-size="9" font-weight="700" fill="#b45309">5. Contraction (25→15)</text>
          ${tapDots('sudden_contraction')}
        </g>

        <g class="fit-node" data-id="small_bend" style="cursor:pointer;">
          <rect x="305" y="180" width="68" height="52" rx="6" fill="${selectedFittingId === 'small_bend' ? 'rgba(14,165,233,0.18)' : 'transparent'}" stroke="${selectedFittingId === 'small_bend' ? '#0369a1' : 'transparent'}" stroke-width="1.8"/>
          <text x="335" y="248" text-anchor="middle" font-family="IBM Plex Mono" font-size="9" font-weight="700" fill="#0c4a6e">6. Small Bend</text>
          ${tapDots('small_bend')}
        </g>

        <!-- Active Manometer Tap Connection Lines (isolated to selected fitting) -->
        ${tapsOpen ? `
          <path d="M${activeNode.tap1[0]},${activeNode.tap1[1]} L182,250 L182,265" fill="none" stroke="#0284c7" stroke-width="1.6" stroke-dasharray="4 3"/>
          <path d="M${activeNode.tap2[0]},${activeNode.tap2[1]} L248,250 L248,265" fill="none" stroke="#dc2626" stroke-width="1.6" stroke-dasharray="4 3"/>
        ` : ''}

        <!-- Differential U-Tube Mercury Manometer -->
        <path d="M182,265 L182,398 Q182,412 196,412 L234,412 Q248,412 248,398 L248,265" fill="none" stroke="#122b3d" stroke-width="12"/>
        <path d="M182,265 L182,398 Q182,412 196,412 L234,412 Q248,412 248,398 L248,265" fill="none" stroke="#bae6fd" stroke-width="8"/>
        <path d="M178,390 L178,398 Q178,416 196,416 L234,416 Q252,416 252,398 L252,390 Z" fill="url(#mMercury)"/>
        <rect x="178" y="${y1.toFixed(1)}" width="8" height="${Math.max(0, scaleBotY - y1).toFixed(1)}" fill="url(#mMercury)"/>
        <rect x="244" y="${y2.toFixed(1)}" width="8" height="${Math.max(0, scaleBotY - y2).toFixed(1)}" fill="url(#mMercury)"/>
        <line x1="172" y1="${y1.toFixed(1)}" x2="188" y2="${y1.toFixed(1)}" stroke="#dc2626" stroke-width="1.5"/>
        <line x1="242" y1="${y2.toFixed(1)}" x2="258" y2="${y2.toFixed(1)}" stroke="#dc2626" stroke-width="1.5"/>
        ${scaleTicks}
        <text x="215" y="426" text-anchor="middle" font-family="Space Grotesk" font-weight="600" font-size="10" fill="#0c4a6e">Hg Manometer (h₁, h₂ cm)</text>

        <!-- Collecting Tank -->
        ${flowing ? `<line x1="755" y1="255" x2="755" y2="398" stroke="#38bdf8" stroke-width="4" stroke-dasharray="6 4"/>` : ''}
        <rect x="690" y="268" width="130" height="134" rx="4" fill="#f7fcff" stroke="#122b3d" stroke-width="2"/>
        <rect x="692" y="${(400 - cylH).toFixed(1)}" width="126" height="${cylH.toFixed(1)}" fill="url(#mWater)"/>
        <g font-family="IBM Plex Mono" font-size="8" fill="#475569">
          <line x1="682" y1="400" x2="690" y2="400" stroke="#64748b"/><text x="678" y="403" text-anchor="end">0</text>
          <line x1="682" y1="358" x2="690" y2="358" stroke="#64748b"/><text x="678" y="361" text-anchor="end">10</text>
          <line x1="682" y1="316" x2="690" y2="316" stroke="#64748b"/><text x="678" y="319" text-anchor="end">20</text>
          <line x1="682" y1="274" x2="690" y2="274" stroke="#64748b"/><text x="678" y="277" text-anchor="end">30 cm</text>
        </g>
        <text x="755" y="420" text-anchor="middle" font-family="Space Grotesk" font-weight="600" font-size="10" fill="#0c4a6e">Collecting Tank (Aₜ)</text>
      `;

      svgEl.querySelectorAll('.fit-node').forEach((g) => {
        g.addEventListener('click', () => onSelectFitting(g.dataset.id));
      });
    }

    return { render };
  }

  return { create };
})();
