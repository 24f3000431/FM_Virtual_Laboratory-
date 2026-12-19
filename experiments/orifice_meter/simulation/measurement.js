// Manual measuring tank (30 x 30 cm, At = 0.09 m^2) and manual stopwatch.
window.OrificeMeasurement = (function () {
  function create(opts) {
    let tankAreaM2 = opts.tankAreaM2 || 0.09;
    const maxLevelCm = opts.maxLevelCm || 30.0;
    let levelCm = 0;
    let initialLevelCm = 0;
    let elapsedS = 0;
    let running = false;
    let lastTick = 0;
    let currentQ = 0;

    function setTankArea(areaM2) {
      tankAreaM2 = Math.max(0.01, Number(areaM2) || 0.09);
    }

    function setDischarge(qM3s) {
      currentQ = Math.max(0, Number(qM3s) || 0);
    }

    function start() {
      if (currentQ <= 0) {
        return { ok: false, reason: 'Open the regulating valve and establish water flow before starting collection.' };
      }
      if (levelCm >= maxLevelCm) {
        return { ok: false, reason: 'Measuring tank is full. Reset the tank before collecting.' };
      }
      initialLevelCm = levelCm;
      elapsedS = 0;
      running = true;
      lastTick = performance.now();
      return { ok: true };
    }

    function stop() {
      if (!running) return;
      tick(performance.now());
      running = false;
    }

    function reset() {
      running = false;
      levelCm = 0;
      initialLevelCm = 0;
      elapsedS = 0;
      lastTick = 0;
    }

    function tick(now) {
      if (!running) return false;
      const dt = Math.max(0, (now - lastTick) / 1000);
      lastTick = now;
      if (currentQ > 0 && levelCm < maxLevelCm) {
        // dH(m) = Q * dt / At -> dH(cm) = (Q * dt / At) * 100
        const dHCm = ((currentQ * dt) / tankAreaM2) * 100;
        const nextCm = levelCm + dHCm;
        if (nextCm >= maxLevelCm) {
          const frac = (maxLevelCm - levelCm) / Math.max(1e-9, dHCm);
          elapsedS += dt * frac;
          levelCm = maxLevelCm;
          running = false;
          return true;
        }
        levelCm = nextCm;
        elapsedS += dt;
      }
      return false;
    }

    function getState() {
      return {
        running,
        levelCm,
        initialLevelCm,
        finalLevelCm: levelCm,
        riseCm: Math.max(0, levelCm - initialLevelCm),
        elapsedS,
        tankAreaM2,
        fillRatio: Math.min(1, levelCm / maxLevelCm),
      };
    }

    return { setTankArea, setDischarge, start, stop, reset, tick, getState };
  }

  return { create };
})();
