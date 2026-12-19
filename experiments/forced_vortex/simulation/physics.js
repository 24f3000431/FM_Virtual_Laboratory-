// Physics Engine for Cylindrical Forced Vortex (SI units).
(function (root) {
  const DEFAULTS = {
    R: 1.00,     // m (0.20 - 2.00 m)
    omega: 5.00, // rad/s (0 - 15 rad/s)
    h0: 1.50,    // m (0.10 - 2.20 m)
    g: 9.81,     // m/s^2
    STORAGE_KEY: 'forced_vortex_observations_v1',
  };

  function computeForcedVortex({ omega, R, h0, g }) {
    const w = Number(omega) || 0;
    const rad = Number(R) || DEFAULTS.R;
    const hZero = Number(h0) || DEFAULTS.h0;
    const grav = Number(g) || DEFAULTS.g;

    const deltaH = (w * w * rad * rad) / (2 * grav);
    const zc = hZero - deltaH / 2;
    const zw = hZero + deltaH / 2;
    const vMax = w * rad;

    return { omega: w, R: rad, h0: hZero, g: grav, deltaH, zc, zw, vMax };
  }

  function surfaceHeightAt(r, zc, omega, g) {
    return zc + (omega * omega * r * r) / (2 * (g || DEFAULTS.g));
  }

  const api = { DEFAULTS, computeForcedVortex, surfaceHeightAt };
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    root.ForcedVortexPhysics = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
