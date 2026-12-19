// Naval Architecture & Floating-Body Stability Physics Engine (SI units internally).
(function (root) {
  const C = root.MetacentricConfig;

  function computeStabilityState(params) {
    const L = Number(params.lengthM) || C.PONTOON_LENGTH_M;
    const Bw = Number(params.widthM) || C.PONTOON_WIDTH_M;
    const Dp = Number(params.depthM) || C.PONTOON_DEPTH_M;
    const mp = Number(params.pontoonMassKg) || C.PONTOON_MASS_KG;
    const zp = Number(params.pontoonCgZM) || C.PONTOON_CG_Z_M;

    const w = Number(params.horizMassKg) || C.HORIZ_WEIGHT_KG;
    const zh = Number(params.horizZM) || C.HORIZ_WEIGHT_Z_M;
    const x = Number(params.xM) || 0;

    const mv = Number(params.vertMassKg) || C.VERT_WEIGHT_KG;
    const zv = Number(params.zvM) || C.VERT_Z_DEFAULT_M;

    const rho = Number(params.rho) || C.WATER_DENSITY_KG_M3;
    const g = Number(params.g) || C.G;

    // 1. Total mass & vertical/horizontal Centre of Gravity (G)
    const W = mp + w + mv;
    const KG = (mp * zp + w * zh + mv * zv) / W;
    const yG = (w * x) / W;

    // 2. Archimedes' principle: Buoyant force = Weight -> V_disp = W / rho
    const Vdisp = W / rho;
    const buoyantForceN = rho * g * Vdisp;
    const weightForceN = W * g;

    // 3. Draft d & vertical Centre of Buoyancy (KB)
    const waterplaneArea = L * Bw;
    const draftM = Vdisp / waterplaneArea;
    const freeboardM = Dp - draftM;
    const KB = draftM / 2;

    // 4. Transverse waterplane second moment of area I_T = L * Bw^3 / 12
    const I_T = (L * Math.pow(Bw, 3)) / 12;
    const BM = I_T / Vdisp;
    const KM = KB + BM;
    const BG = KG - KB;
    const GM = KM - KG;

    // 5. Stability classification based on calculated GM
    let stability = 'Neutral';
    if (GM > C.NEUTRAL_GM_TOL_M) stability = 'Stable';
    else if (GM < -C.NEUTRAL_GM_TOL_M) stability = 'Unstable';

    // 6. Equilibrium heel angle solver
    let thetaRad = 0;
    let thetaDeg = 0;
    let exceedingSmallAngle = false;
    let overturning = false;

    if (stability === 'Stable') {
      const tanTheta = (w * x) / (W * GM);
      thetaRad = Math.atan(tanTheta);
      thetaDeg = (thetaRad * 180) / Math.PI;
      if (Math.abs(thetaDeg) > C.SMALL_ANGLE_LIMIT_DEG) {
        exceedingSmallAngle = true;
      }
      if (Math.abs(thetaDeg) > C.MAX_HEEL_DISPLAY_DEG) {
        thetaDeg = Math.sign(thetaDeg) * C.MAX_HEEL_DISPLAY_DEG;
        thetaRad = (thetaDeg * Math.PI) / 180;
      }
    } else {
      // Neutral or Unstable: any non-zero disturbance produces overturning tendency
      if (Math.abs(x) > 1e-5) {
        overturning = true;
        thetaDeg = Math.sign(x) * C.MAX_HEEL_DISPLAY_DEG;
        thetaRad = (thetaDeg * Math.PI) / 180;
      }
    }

    // 7. Shifted Centre of Buoyancy B(theta) in body-fixed coordinates
    const tanT = Math.tan(thetaRad);
    const yB = (Bw * Bw * tanT) / (12 * draftM);
    const zB = KB + (Bw * Bw * tanT * tanT) / (24 * draftM);

    // 8. Moments (N*m)
    const heelingMomentNm = w * g * x;
    const restoringMomentNm = W * g * GM * Math.sin(thetaRad);

    return {
      L, Bw, Dp, W, w, mv, x, zv, rho, g,
      Vdisp, buoyantForceN, weightForceN,
      draftM, freeboardM,
      KB, yB, zB,
      KG, yG,
      I_T, BM, KM, BG, GM,
      stability,
      thetaRad, thetaDeg,
      exceedingSmallAngle,
      overturning,
      heelingMomentNm,
      restoringMomentNm,
    };
  }

  function computeExperimentalGM({ wKg, WKg, xM, thetaDeg }) {
    const w = Number(wKg);
    const W = Number(WKg);
    const x = Number(xM);
    const deg = Number(thetaDeg);

    if (!(W > 0) || !(w > 0)) return { ok: false, reason: 'Weights w and W must be positive.' };
    if (!isFinite(x) || x === 0) return { ok: false, reason: 'Horizontal displacement x must be non-zero.' };
    if (!isFinite(deg) || deg === 0) return { ok: false, reason: 'Direct formula GM = wx/(W tanθ) is undefined at θ = 0°.' };
    if (Math.abs(deg) > C.MAX_HEEL_DISPLAY_DEG) {
      return { ok: false, reason: `Heel angle must be within ±${C.MAX_HEEL_DISPLAY_DEG}°.` };
    }

    const rad = (deg * Math.PI) / 180;
    const gm = (w * x) / (W * Math.tan(rad));
    if (!(gm > -1 && gm < 2)) return { ok: false, reason: 'Computed GM is outside physical bounds; check signs of x and θ.' };

    return { ok: true, gm };
  }

  // Graph 1: Linear fit GM(|theta|) = a*|theta| + b -> GM at theta=0 is intercept b
  function computeZeroAngleExtrapolation(rows) {
    const pts = rows
      .map((r) => ({ x: Math.abs(Number(r.thetaDeg)), y: Number(r.gmExp) }))
      .filter((p) => p.x > 0 && isFinite(p.y));

    if (pts.length < 2) {
      return { valid: false, count: pts.length, slope: 0, gmZero: 0, r2: 0 };
    }

    const n = pts.length;
    const meanX = pts.reduce((s, p) => s + p.x, 0) / n;
    const meanY = pts.reduce((s, p) => s + p.y, 0) / n;
    const sxx = pts.reduce((s, p) => s + Math.pow(p.x - meanX, 2), 0);
    const sxy = pts.reduce((s, p) => s + (p.x - meanX) * (p.y - meanY), 0);
    const syy = pts.reduce((s, p) => s + Math.pow(p.y - meanY, 2), 0);

    const slope = sxx > 0 ? sxy / sxx : 0;
    const gmZero = meanY - slope * meanX;
    const r2 = (sxx > 0 && syy > 0) ? Math.pow(sxy, 2) / (sxx * syy) : 1;

    return { valid: true, count: n, slope, gmZero, r2 };
  }

  const api = {
    computeStabilityState,
    computeExperimentalGM,
    computeZeroAngleExtrapolation,
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    root.MetacentricPhysics = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
