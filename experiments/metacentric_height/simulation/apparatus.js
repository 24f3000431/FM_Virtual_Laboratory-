// 2D Interactive Floating Pontoon, Sliding Weights, Heel Indicator, and Live G/B/M Geometry.
window.MetacentricApparatus = (function () {
  function create(svgEl) {
    const W = 780, H = 440;
    const scale = 680; // px per metre
    const waterY = 265;
    const cx = W / 2;

    function render(st, showGeometry) {
      const bwPx = st.Bw * scale;
      const dpPx = st.Dp * scale;
      const draftPx = st.draftM * scale;

      // Keel center sits at waterY + draftPx when upright (rotating about waterplane center)
      const keelOffsetFromWL = draftPx;
      const rotDeg = st.thetaDeg; // positive x -> clockwise tilt (right side dips)

      // Horizontal rail & weight
      const railY = -st.Dp * scale - 14;
      const xWeightPx = st.x * scale;
      const zvPx = -st.zv * scale;

      // G, B, M coordinates in pontoon-local frame (origin at keel center, +x right, -y up)
      const gx = st.yG * scale, gy = -st.KG * scale;
      const bx = st.yB * scale, by = -st.zB * scale;
      const mx = 0, my = -st.KM * scale;

      let geomOverlay = '';
      if (showGeometry) {
        const rad = (rotDeg * Math.PI) / 180;
        // Buoyancy vertical line upward in world frame from rotated B
        geomOverlay = `
          <!-- Original vertical centreline -->
          <line x1="0" y1="20" x2="0" y2="${(-st.KM * scale - 45).toFixed(1)}" stroke="#64748b" stroke-width="1.2" stroke-dasharray="5 3"/>
          <!-- Shifted B -> M vertical buoyancy line (approx vertical in world) -->
          <line x1="${bx.toFixed(1)}" y1="${by.toFixed(1)}" x2="${mx.toFixed(1)}" y2="${(my - 30).toFixed(1)}" stroke="#0284c7" stroke-width="1.5" stroke-dasharray="3 3"/>
          <!-- G, B, M Markers -->
          <circle cx="${bx.toFixed(1)}" cy="${by.toFixed(1)}" r="5" fill="#0284c7" stroke="#fff" stroke-width="1.5"/>
          <text x="${(bx + 8).toFixed(1)}" y="${(by + 4).toFixed(1)}" font-family="IBM Plex Mono" font-size="10" font-weight="700" fill="#0284c7">B</text>

          <circle cx="${gx.toFixed(1)}" cy="${gy.toFixed(1)}" r="5" fill="#dc2626" stroke="#fff" stroke-width="1.5"/>
          <text x="${(gx + 8).toFixed(1)}" y="${(gy + 4).toFixed(1)}" font-family="IBM Plex Mono" font-size="10" font-weight="700" fill="#dc2626">G</text>

          <circle cx="${mx.toFixed(1)}" cy="${my.toFixed(1)}" r="5" fill="#15803d" stroke="#fff" stroke-width="1.5"/>
          <text x="${(mx + 8).toFixed(1)}" y="${(my + 4).toFixed(1)}" font-family="IBM Plex Mono" font-size="10" font-weight="700" fill="#15803d">M</text>
        `;
      }

      // Heel indicator protractor ticks (-25 to +25 deg)
      let heelTicks = '';
      const indY = -st.Dp * scale - 155;
      for (let d = -25; d <= 25; d += 5) {
        const a = ((d - 90) * Math.PI) / 180;
        const r1 = 42, r2 = d % 10 === 0 ? 52 : 47;
        heelTicks += `<line x1="${(Math.cos(a) * r1).toFixed(1)}" y1="${(indY + Math.sin(a) * r1).toFixed(1)}" x2="${(Math.cos(a) * r2).toFixed(1)}" y2="${(indY + Math.sin(a) * r2).toFixed(1)}" stroke="#475569" stroke-width="1.2"/>`;
        if (d % 10 === 0) {
          heelTicks += `<text x="${(Math.cos(a) * 62).toFixed(1)}" y="${(indY + Math.sin(a) * 62 + 3).toFixed(1)}" text-anchor="middle" font-family="IBM Plex Mono" font-size="8.5" fill="#475569">${d}°</text>`;
        }
      }

      svgEl.setAttribute('viewBox', `0 0 ${W} ${H}`);
      svgEl.innerHTML = `
        <defs>
          <linearGradient id="mhWater" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stop-color="rgba(56,189,248,0.42)"/><stop offset="1" stop-color="rgba(14,165,233,0.65)"/>
          </linearGradient>
          <clipPath id="tankClip">
            <rect x="70" y="90" width="${W - 140}" height="${H - 120}"/>
          </clipPath>
        </defs>

        <!-- Transparent Water Tank -->
        <rect x="70" y="90" width="${W - 140}" height="${H - 120}" rx="6" fill="#f8fcff" stroke="#122b3d" stroke-width="2.4"/>
        <!-- Water Body -->
        <rect x="72" y="${waterY}" width="${W - 144}" height="${H - 32 - waterY}" fill="url(#mhWater)"/>
        <line x1="72" y1="${waterY}" x2="${W - 72}" y2="${waterY}" stroke="#0284c7" stroke-width="2"/>
        <text x="84" y="${waterY - 6}" font-family="IBM Plex Mono" font-size="9.5" fill="#0369a1">Waterline (WL)</text>

        <!-- Floating Pontoon Group (rotates around waterplane intersection) -->
        <g clip-path="url(#tankClip)">
          <g transform="translate(${cx}, ${waterY}) rotate(${rotDeg.toFixed(2)}) translate(0, ${keelOffsetFromWL.toFixed(1)})">
            <!-- Pontoon Hull -->
            <rect x="${(-bwPx / 2).toFixed(1)}" y="${(-dpPx).toFixed(1)}" width="${bwPx.toFixed(1)}" height="${dpPx.toFixed(1)}" rx="3" fill="#fef3c7" stroke="#122b3d" stroke-width="2.2"/>

            <!-- Graduated Horizontal Scale & Rail -->
            <line x1="${(-bwPx / 2 + 6).toFixed(1)}" y1="${railY}" x2="${(bwPx / 2 - 6).toFixed(1)}" y2="${railY}" stroke="#475569" stroke-width="3"/>
            <line x1="0" y1="${railY - 5}" x2="0" y2="${railY + 5}" stroke="#dc2626" stroke-width="1.5"/>
            <rect x="${(xWeightPx - 12).toFixed(1)}" y="${railY - 11}" width="24" height="16" rx="3" fill="#0c4a6e" stroke="#fff" stroke-width="1.2"/>
            <text x="${xWeightPx.toFixed(1)}" y="${railY - 15}" text-anchor="middle" font-family="IBM Plex Mono" font-size="8.5" font-weight="700" fill="#0c4a6e">w (${(st.x * 100).toFixed(1)} cm)</text>

            <!-- Vertical Mast & Sliding Weight -->
            <rect x="-3" y="${(-st.Dp * scale - 270).toFixed(1)}" width="6" height="270" fill="#94a3b8"/>
            <rect x="-14" y="${(zvPx - 9).toFixed(1)}" width="28" height="18" rx="3" fill="#b45309" stroke="#fff" stroke-width="1.2"/>
            <text x="20" y="${(zvPx + 4).toFixed(1)}" font-family="IBM Plex Mono" font-size="8.5" font-weight="700" fill="#b45309">m_v (${(st.zv * 100).toFixed(0)} cm)</text>

            <!-- Heel Indicator Protractor + Plumb Pointer (pointer stays vertical: rotate(-rotDeg)) -->
            <path d="M-44,${indY + 20} A44,44 0 0,1 44,${indY + 20}" fill="none" stroke="#94a3b8" stroke-width="1.5"/>
            ${heelTicks}
            <g transform="translate(0, ${indY}) rotate(${(-rotDeg).toFixed(2)})">
              <line x1="0" y1="0" x2="0" y2="-48" stroke="#dc2626" stroke-width="2.2"/>
              <circle cx="0" cy="0" r="4" fill="#dc2626"/>
            </g>
            <text x="0" y="${indY - 72}" text-anchor="middle" font-family="IBM Plex Mono" font-size="10" font-weight="700" fill="#0c4a6e">Heel Indicator</text>

            ${geomOverlay}
          </g>
        </g>

        <text x="${W / 2}" y="${H - 12}" text-anchor="middle" font-family="Space Grotesk" font-weight="600" font-size="11" fill="#0c4a6e">Transparent Water Tank &amp; Floating Rectangular Pontoon</text>
      `;
    }

    return { render };
  }

  return { create };
})();
