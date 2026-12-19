// Manual measuring cylinder & manual stopwatch module.
// Strictly manual: starts only on START, stops only on STOP, never auto-records.
window.ReynoldsMeasurement = (function () {
  function create(opts) {
    let capacityML = opts.capacityML || 1000;
    let volumeML = 0;
    let elapsedS = 0;
    let running = false;
    let lastTick = 0;
    let currentQ_m3s = 0;

    function setCapacity(capML) {
      capacityML = Math.max(100, Number(capML) || 1000);
      volumeML = Math.min(volumeML, capacityML);
    }

    function setDischarge(qM3s) {
      currentQ_m3s = Math.max(0, Number(qM3s) || 0);
    }

    function start() {
      if (currentQ_m3s <= 0) return { ok: false, reason: 'Establish water flow through the outlet valve before starting collection.' };
      if (volumeML >= capacityML) return { ok: false, reason: 'Measuring cylinder is full. Reset it before starting a new collection.' };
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
      volumeML = 0;
      elapsedS = 0;
      lastTick = 0;
    }

    function tick(now) {
      if (!running) return false;
      const dt = Math.max(0, (now - lastTick) / 1000);
      lastTick = now;
      if (currentQ_m3s > 0 && volumeML < capacityML) {
        const addedML = currentQ_m3s * 1e6 * dt; // m^3/s -> mL/s
        const nextVol = volumeML + addedML;
        if (nextVol >= capacityML) {
          // Proportionally cap elapsed time if cylinder hits capacity
          const fraction = (capacityML - volumeML) / Math.max(1e-9, addedML);
          elapsedS += dt * fraction;
          volumeML = capacityML;
          running = false;
          return true; // hit capacity
        }
        volumeML = nextVol;
        elapsedS += dt;
      }
      return false;
    }

    function getState() {
      return {
        running,
        volumeML,
        volumeL: volumeML / 1000,
        elapsedS,
        capacityML,
        fillRatio: Math.min(1, volumeML / capacityML),
      };
    }

    return { setCapacity, setDischarge, start, stop, reset, tick, getState };
  }

  return { create };
})();
