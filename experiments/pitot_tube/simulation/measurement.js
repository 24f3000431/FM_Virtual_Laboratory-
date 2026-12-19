// Manual collecting tank (default 10 cm rise, configurable area) & stopwatch.
window.PitotMeasurement = (function () {
  function create(opts) {
    let tankAreaM2 = opts.tankAreaM2 || 0.09;
    let targetRiseCm = opts.targetRiseCm || 10.0;
    const maxLevelCm = opts.maxLevelCm || 30.0;
    let levelCm = 0;
    let initialLevelCm = 0;
    let elapsedS = 0;
    let running = false;
    let lastTick = 0;
    let currentQ = 0;

    function setTankArea(a) { tankAreaM2 = Math.max(0.01, Number(a) || 0.09); }
    function setTargetRise(r) { targetRiseCm = Math.max(2, Math.min(25, Number(r) || 10.0)); }
    function setDischarge(q) { currentQ = Math.max(0, Number(q) || 0); }

    function start() {
      if (currentQ <= 0) return { ok: false, reason: 'Start the pump and open the flow-control valve first.' };
      if (levelCm >= maxLevelCm) return { ok: false, reason: 'Collecting tank is full. Reset before collecting.' };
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
        targetRiseCm,
        elapsedS,
        tankAreaM2,
        fillRatio: Math.min(1, levelCm / maxLevelCm),
      };
    }

    return { setTankArea, setTargetRise, setDischarge, start, stop, reset, tick, getState };
  }

  return { create };
})();
