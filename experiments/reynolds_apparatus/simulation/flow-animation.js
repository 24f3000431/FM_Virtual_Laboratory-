// Qualitative dye filament animation inside the horizontal glass tube (HTML5 Canvas).
// Driven directly by calculated Reynolds number (Re), mean velocity, and dye controls.
window.ReynoldsFlowAnimation = (function () {
  function create(canvasEl) {
    const ctx = canvasEl.getContext('2d');
    let animId = null;
    let lastTime = performance.now();
    let phase = 0;
    const eddies = Array.from({ length: 75 }, (_, i) => ({
      xFrac: (i * 0.0137) % 1,
      yNorm: (Math.sin(i * 7.3) * 0.65),
      r: 1.8 + (i % 4) * 0.9,
      wobble: i * 0.9,
    }));

    let state = {
      flowing: false,
      dyeOn: false,
      dyeIntensity: 60, // 0..100
      Re: 0,
      velocity: 0,
      thresholds: { laminarMax: 2300, turbulentMin: 4000 },
    };

    function updateState(next) {
      state = { ...state, ...next };
    }

    function drawFrame(now) {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const W = canvasEl.width;
      const H = canvasEl.height;
      ctx.clearRect(0, 0, W, H);

      // Glass tube interior bounds (clipped cleanly inside the tube)
      const padY = 4;
      const tubeTop = padY;
      const tubeH = H - padY * 2;
      const midY = H / 2;

      ctx.save();
      ctx.beginPath();
      ctx.rect(0, tubeTop, W, tubeH);
      ctx.clip();

      // Subtle water flow streaks when water is flowing
      if (state.flowing && state.velocity > 0) {
        const speedPx = Math.max(28, Math.min(340, state.velocity * 420));
        phase = (phase + speedPx * dt) % 10000;

        ctx.strokeStyle = 'rgba(14, 165, 233, 0.25)';
        ctx.lineWidth = 1.4;
        ctx.setLineDash([12, 16]);
        ctx.lineDashOffset = -phase;
        for (const frac of [0.22, 0.5, 0.78]) {
          ctx.beginPath();
          ctx.moveTo(0, tubeTop + tubeH * frac);
          ctx.lineTo(W, tubeTop + tubeH * frac);
          ctx.stroke();
        }
        ctx.setLineDash([]);
      }

      // Dye filament & eddies
      if (state.flowing && state.dyeOn && state.dyeIntensity > 0 && state.Re > 0) {
        const alphaBase = Math.max(0.25, Math.min(0.95, state.dyeIntensity / 100));
        const { laminarMax, turbulentMin } = state.thresholds;
        const Re = state.Re;

        // Continuous regime factor: 0 = laminar, 0..1 = transitional, >1 = turbulent
        const transFactor = Re <= laminarMax
          ? 0
          : Re <= turbulentMin
            ? (Re - laminarMax) / Math.max(1, turbulentMin - laminarMax)
            : 1 + Math.min(1.5, (Re - turbulentMin) / 3000);

        const needleTipX = 24;
        const maxAmp = (tubeH * 0.42);

        if (transFactor <= 1.05) {
          // Laminar -> Transitional continuous filament
          const segments = 90;
          ctx.beginPath();
          ctx.moveTo(needleTipX, midY);

          for (let i = 1; i <= segments; i++) {
            const xFrac = i / segments;
            const x = needleTipX + xFrac * (W - needleTipX);

            let yOffset = 0;
            if (transFactor > 0) {
              // Oscillations grow downstream and with transFactor, plus intermittent bursts
              const burst = 0.65 + 0.35 * Math.sin(phase * 0.035 + xFrac * 3.1);
              const env = Math.pow(xFrac, 0.85) * transFactor * burst;
              const wave1 = Math.sin(xFrac * 18 - phase * 0.09);
              const wave2 = 0.45 * Math.sin(xFrac * 37 - phase * 0.14 + 1.2);
              yOffset = (wave1 + wave2) * maxAmp * 0.55 * env;
            }
            ctx.lineTo(x, midY + yOffset);
          }

          ctx.strokeStyle = `rgba(220, 38, 38, ${alphaBase * (1 - 0.3 * Math.min(1, transFactor))})`;
          ctx.lineWidth = Math.max(1.8, (state.dyeIntensity / 100) * 3.2 + transFactor * 1.4);
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          ctx.stroke();
        }

        // Turbulent dispersion & eddies (appear gradually in upper transition, dominant in turbulent)
        if (transFactor > 0.35) {
          const eddyStrength = Math.min(1, (transFactor - 0.35) / 0.85);
          const speedNorm = Math.max(0.12, Math.min(1.8, state.velocity * 1.9));

          // Short intact core near the needle tip that breaks up quickly
          const coreLen = Math.max(18, (1 - eddyStrength * 0.78) * 110);
          ctx.beginPath();
          ctx.moveTo(needleTipX, midY);
          ctx.lineTo(needleTipX + coreLen, midY + Math.sin(phase * 0.12) * 3 * eddyStrength);
          ctx.strokeStyle = `rgba(220, 38, 38, ${alphaBase * 0.75})`;
          ctx.lineWidth = 2.4;
          ctx.stroke();

          for (let i = 0; i < eddies.length; i++) {
            const p = eddies[i];
            p.xFrac = (p.xFrac + dt * 0.35 * speedNorm) % 1;
            const px = needleTipX + p.xFrac * (W - needleTipX);
            const spread = Math.min(1, p.xFrac * 2.4) * eddyStrength;
            const swirl = Math.sin(phase * 0.07 + p.wobble + p.xFrac * 14);
            const py = midY + (p.yNorm * spread + swirl * 0.25 * spread) * maxAmp;

            ctx.beginPath();
            ctx.arc(px, py, p.r * (0.7 + 0.6 * eddyStrength), 0, Math.PI * 2);
            ctx.fillStyle = `rgba(220, 38, 38, ${alphaBase * eddyStrength * (0.28 + 0.35 * (1 - p.xFrac * 0.4))})`;
            ctx.fill();
          }
        }
      }

      ctx.restore();
      animId = requestAnimationFrame(drawFrame);
    }

    function start() {
      if (animId === null) {
        lastTime = performance.now();
        animId = requestAnimationFrame(drawFrame);
      }
    }

    function stop() {
      if (animId !== null) {
        cancelAnimationFrame(animId);
        animId = null;
      }
    }

    return { updateState, start, stop };
  }

  return { create };
})();
