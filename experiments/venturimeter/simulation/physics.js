// Pure physics constants and equations for the Venturimeter simulation (cm - s system).
window.VenturiPhysics = (function () {
  const g = 981;                        // cm/s^2
  const D1 = 5;                         // inlet diameter (cm)
  const D2 = 2;                         // throat diameter (cm)
  const A1 = (Math.PI / 4) * D1 * D1;   // inlet area (cm^2)
  const A2 = (Math.PI / 4) * D2 * D2;   // throat area (cm^2)
  const K = (A1 * A2) / Math.sqrt(A1 * A1 - A2 * A2);
  const SG_FACTOR = 12.6;               // (S_Hg / S_w) - 1 = 13.6 - 1
  const A_TANK = 900;                   // cm^2 (0.09 m^2)
  const Q_MAX = 1200;                   // cm^3/s at 100% valve
  const GAUGE_MAX = 30;                 // cm
  const RISE_TARGET = 2;                // cm, time for 2 cm rise
  const BASELINE = 14.5;                // cm, average manometer level

  function computeCdTrue(pct) {
    return 0.94 + 0.03 * (pct / 100);
  }

  function computeQtrue(pumpOn, pct) {
    return pumpOn ? (pct / 100) * Q_MAX : 0;
  }

  function computeHm(pct) {
    if (pct <= 0) return 0;
    const Qtrue = (pct / 100) * Q_MAX;
    const cdTrue = computeCdTrue(pct);
    const Qth = Qtrue / cdTrue;
    const hWater = Math.pow(Qth / K, 2) / (2 * g);
    return hWater / SG_FACTOR;
  }

  function computeTrialFromReadings(x1Val, x2Val, timeSec) {
    const x = x1Val - x2Val;
    const hWaterCm = x * SG_FACTOR;
    const Qth = K * Math.sqrt(2 * g * Math.max(hWaterCm, 0.0001));
    const Qact = (A_TANK * RISE_TARGET) / timeSec;
    const Cd = Qact / Qth;
    return {
      x1: x1Val.toFixed(1),
      x2: x2Val.toFixed(1),
      x: x.toFixed(1),
      head: (hWaterCm / 100).toFixed(4),
      t: timeSec.toFixed(2),
      qact: Qact.toFixed(1),
      qth: Qth.toFixed(1),
      cd: Cd.toFixed(3),
    };
  }

  return {
    g, D1, D2, A1, A2, K, SG_FACTOR, A_TANK, Q_MAX, GAUGE_MAX, RISE_TARGET, BASELINE,
    computeCdTrue,
    computeQtrue,
    computeHm,
    computeTrialFromReadings,
  };
})();
