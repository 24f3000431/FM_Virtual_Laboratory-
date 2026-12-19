// Pitot Tube Physics Engine (SI units internally, single source of truth).
(function (root) {
  const C = root.PitotConfig;

  function pipeArea(dM) {
    const d = Number(dM);
    if (!(d > 0)) return 0;
    return (Math.PI * d * d) / 4;
  }

  function velocityHeadFromReading(xM, manometerType, Sm, Sf) {
    const x = Math.abs(Number(xM));
    const sm = Number(Sm);
    const sf = Number(Sf) || 1.0;
    if (!(x >= 0)) return 0;

    if (manometerType === 'inverted_utube') {
      // Light manometric liquid (Sm < Sf)
      const factor = Math.max(0.01, 1 - sm / sf);
      return x * factor;
    }
    if (manometerType === 'direct_piezometer') {
      return x; // Direct water column difference
    }
    // Conventional heavier-fluid U-tube (Sm > Sf)
    const factor = Math.max(0.01, sm / sf - 1);
    return x * factor;
  }

  function theoreticalVelocity(hM, gVal) {
    const g = Number(gVal) || C.G;
    if (!(hM > 0)) return 0;
    return Math.sqrt(2 * g * hM);
  }

  function actualDischarge(tankAreaM2, riseM, timeS) {
    const At = Number(tankAreaM2);
    const H = Number(riseM);
    const T = Number(timeS);
    if (!(At > 0) || !(H > 0) || !(T > 0)) return 0;
    return (At * H) / T;
  }

  function actualVelocity(QaM3s, areaM2) {
    if (!(QaM3s > 0) || !(areaM2 > 0)) return 0;
    return QaM3s / areaM2;
  }

  function coefficientOfVelocity(Va, Vth) {
    if (!(Va > 0) || !(Vth > 0)) return 0;
    return Va / Vth;
  }

  // Educational 1/7th power-law velocity profile across pipe radius: v_max = (60/49) * v_bulk
  function localVelocityAtProbe(bulkV, radialFrac) {
    const r = Math.min(0.88, Math.abs(Number(radialFrac) || 0));
    const vMax = (60 / 49) * bulkV;
    return vMax * Math.pow(1 - r, 1 / 7);
  }

  function computeOperatingPoint(params) {
    const {
      pumpOn, valvePct, pipeDiaM, radialFrac,
      manometerType, Sm, Sf, gVal, referencePhi,
    } = params;

    const a = pipeArea(pipeDiaM);
    const g = Number(gVal) || C.G;

    if (!pumpOn || valvePct <= 0 || !(a > 0)) {
      return {
        a, Qa: 0, Va: 0, Vlocal: 0, Vth: 0, h_m: 0, x_cm: 0,
        h1Cm: 15.0, h2Cm: 15.0,
      };
    }

    const Qa = C.MAX_FLOW_M3S * Math.pow(valvePct / 100, 1.2);
    const Va = actualVelocity(Qa, a);
    const Vlocal = localVelocityAtProbe(Va, radialFrac);
    const phiRef = Number(referencePhi) || C.ASSUMED_REFERENCE_PHI;

    // Consistent stagnation-static velocity head at probe tip
    const Vth = Vlocal / phiRef;
    const h_m = (Vth * Vth) / (2 * g);

    let x_m = h_m;
    if (manometerType === 'heavy_utube') {
      const f = Math.max(0.01, Number(Sm) / Number(Sf) - 1);
      x_m = h_m / f;
    } else if (manometerType === 'inverted_utube') {
      const f = Math.max(0.01, 1 - Number(Sm) / Number(Sf));
      x_m = h_m / f;
    }

    const x_cm = x_m * 100;
    let h1Cm = 15.0, h2Cm = 15.0;

    if (manometerType === 'direct_piezometer') {
      // Total head column (h1) above static column (h2)
      const staticBase = 10.0;
      const diff = Math.min(38.0, x_cm);
      h2Cm = staticBase;
      h1Cm = staticBase + diff;
    } else {
      // Equal-bore U-tube symmetry around 15.0 cm baseline
      const halfX = Math.min(14.0, x_cm / 2);
      h1Cm = 15.0 + halfX;
      h2Cm = 15.0 - halfX;
    }

    return { a, Qa, Va, Vlocal, Vth, h_m, x_cm: Math.abs(h1Cm - h2Cm), h1Cm, h2Cm };
  }

  function computeTrialFromManualReadings(input) {
    const {
      arrangementId, manometerType, pipeDiaM, probeRadialFrac,
      Sm, Sf, h1Cm, h2Cm, initialLevelCm, finalLevelCm, timeS,
      tankAreaM2, gVal,
    } = input;

    const g = Number(gVal) || C.G;
    const a = pipeArea(pipeDiaM);
    const x_cm = Math.abs(Number(h1Cm) - Number(h2Cm));
    const h_m = velocityHeadFromReading(x_cm * 0.01, manometerType, Sm, Sf);
    const Vth = theoreticalVelocity(h_m, g);

    const riseCm = Number(finalLevelCm) - Number(initialLevelCm);
    const Qa = actualDischarge(tankAreaM2, riseCm * 0.01, timeS);
    const Va = actualVelocity(Qa, a);
    const phi = coefficientOfVelocity(Va, Vth);

    return {
      arrangementId,
      manometerType,
      pipeDiaM: Number(pipeDiaM),
      areaM2: a,
      probeRadialFrac: Number(probeRadialFrac) || 0,
      Sm: Number(Sm),
      Sf: Number(Sf),
      h1Cm: Number(h1Cm),
      h2Cm: Number(h2Cm),
      x_cm,
      h_m,
      h_cm: h_m * 100,
      Vth_ms: Vth,
      Vth_cms: Vth * 100,
      initialLevelCm: Number(initialLevelCm),
      finalLevelCm: Number(finalLevelCm),
      riseCm,
      timeS: Number(timeS),
      Qa_m3s: Qa,
      Qa_cm3s: Qa * 1e6,
      Va_ms: Va,
      Va_cms: Va * 100,
      phi,
    };
  }

  // Linear regression: Va (cm/s) vs sqrt(h) (cm^0.5) -> Phi_graph = slope / sqrt(2g_cm)
  function computeGraphRegression(rows, gVal) {
    const gCm = (Number(gVal) || C.G) * 100; // 981 cm/s^2
    const denomSqrt2g = Math.sqrt(2 * gCm);
    const pts = rows
      .map((r) => ({ x: Math.sqrt(Math.max(0, Number(r.h_cm))), y: Number(r.Va_cms) }))
      .filter((p) => p.x > 0 && p.y > 0);

    if (pts.length < 2) {
      return { valid: false, count: pts.length, slopeOrigin: 0, phiGraph: 0, slopeOls: 0, interceptOls: 0, r2: 0 };
    }

    // Origin-forced regression: m = sum(x*y) / sum(x^2)
    const sumXY = pts.reduce((s, p) => s + p.x * p.y, 0);
    const sumXX = pts.reduce((s, p) => s + p.x * p.x, 0);
    const slopeOrigin = sumXX > 0 ? sumXY / sumXX : 0;
    const phiGraph = slopeOrigin / denomSqrt2g;

    // Unconstrained OLS diagnostic + R^2
    const n = pts.length;
    const meanX = pts.reduce((s, p) => s + p.x, 0) / n;
    const meanY = pts.reduce((s, p) => s + p.y, 0) / n;
    const sxx = pts.reduce((s, p) => s + Math.pow(p.x - meanX, 2), 0);
    const sxy = pts.reduce((s, p) => s + (p.x - meanX) * (p.y - meanY), 0);
    const syy = pts.reduce((s, p) => s + Math.pow(p.y - meanY, 2), 0);
    const slopeOls = sxx > 0 ? sxy / sxx : 0;
    const interceptOls = meanY - slopeOls * meanX;
    const r2 = (sxx > 0 && syy > 0) ? Math.pow(sxy, 2) / (sxx * syy) : 0;

    return { valid: true, count: n, slopeOrigin, phiGraph, slopeOls, interceptOls, r2 };
  }

  const api = {
    pipeArea,
    velocityHeadFromReading,
    theoreticalVelocity,
    actualDischarge,
    actualVelocity,
    coefficientOfVelocity,
    localVelocityAtProbe,
    computeOperatingPoint,
    computeTrialFromManualReadings,
    computeGraphRegression,
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    root.PitotPhysics = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
