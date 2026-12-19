// Manual measuring tank (0.5 x 0.4 x 0.4 m, At = 0.20 m^2) and manual stopwatch.
window.BernoulliMeasurement = (function () {
  function create(opts) {
    const tankAreaM2 = opts.tankAreaM2 || 0.20;
    const maxLevelM = opts.maxLevelM || 0.35;
    let targetRiseM = opts.targetRiseM || 0.10;
    let levelM = 0;
    let elapsedS = 0;
    let running = false;
    let lastTick = 0;
    let currentQ = 0;

    function setDischarge(qM3s) {
      currentQ = Math.max(0, Number(qM3s) || 0);
    }

    function setTargetRise(riseM) {
      targetRiseM = Math.max(0.02, Math.min(0.30, Number(riseM) || 0.10));
    }

    function start() {
      if (currentQ <= 0) {
        return { ok: false, reason: 'Establish steady water flow through the gate valve before starting collection.' };
      }
      if (levelM >= maxLevelM) {
        return { ok: false, reason: 'Measuring tank is full. Reset the tank before collecting.' };
      }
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
      levelM = 0;
      elapsedS = 0;
      lastTick = 0;
    }

    function tick(now) {
      if (!running) return false;
      const dt = Math.max(0, (now - lastTick) / 1000);
      lastTick = now;
      if (currentQ > 0 && levelM < maxLevelM) {
        const dH = (currentQ / tankAreaM2) * dt;
        const nextH = levelM + dH;
        if (nextH >= maxLevelM) {
          const frac = (maxLevelM - levelM) / Math.max(1e-9, dH);
          elapsedS += dt * frac;
          levelM = maxLevelM;
          running = false;
          return true;
        }
        levelM = nextH;
        elapsedS += dt;
      }
      return false;
    }

    function getState() {
      const volumeM3 = levelM * tankAreaM2;
      return {
        running,
        levelM,
        levelMM: levelM * 1000,
        targetRiseM,
        volumeM3,
        volumeL: volumeM3 * 1000,
        elapsedS,
        tankAreaM2,
        fillRatio: Math.min(1, levelM / 0.40),
        reachedTarget: levelM >= targetRiseM,
      };
    }

    return { setDischarge, setTargetRise, start, stop, reset, tick, getState };
  }

  return { create };
})();
