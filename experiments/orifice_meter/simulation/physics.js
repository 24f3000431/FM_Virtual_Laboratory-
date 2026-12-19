// Orifice Meter Physics Engine (strictly SI units internally).
(function (root) {
  const C = root.OrificeConfig;

  function getWaterProperties(tempC) {
    const table = C.WATER_PROPS_TABLE;
    const t = Math.max(table[0].tempC, Math.min(table[table.length - 1].tempC, Number(tempC) || C.DEFAULT_TEMP_C));
    for (let i = 0; i < table.length - 1; i++) {
      const a = table[i], b = table[i + 1];
      if (t >= a.tempC && t <= b.tempC) {
        const frac = (t - a.tempC) / (b.tempC - a.tempC);
        const rho = a.rho + frac * (b.rho - a.rho);
        const mu = a.mu + frac * (b.mu - a.mu);
        return { tempC: t, rho, mu, nu: mu / rho };
      }
    }
    const last = table[table.length - 1];
    return { tempC: t, rho: last.rho, mu: last.mu, nu: last.mu / last.rho };
  }

  function circularArea(diameterM) {
    const d = Number(diameterM);
    if (!(d > 0)) return 0;
    return (Math.PI * d * d) / 4;
  }

  function betaRatio(d1M, d2M) {
    if (!(d1M > 0) || !(d2M > 0)) return 0;
    return d2M / d1M;
  }

  function manometerDifferenceM(h1Cm, h2Cm) {
    return Math.abs(Number(h1Cm) - Number(h2Cm)) * 0.01;
  }

  function differentialHeadM(R_m, rhoWater, rhoMercury) {
    const rw = Number(rhoWater) || C.WATER_DENSITY_20C;
    const rm = Number(rhoMercury) || C.MERCURY_DENSITY_20C;
    if (!(R_m >= 0) || !(rw > 0) || rm <= rw) return 0;
    return R_m * (rm / rw - 1);
  }

  function theoreticalDischarge(a1M2, a2M2, H_m, gVal) {
    const g = Number(gVal) || C.G;
    if (!(a1M2 > a2M2) || !(a2M2 > 0) || !(H_m > 0)) return 0;
    return (a1M2 * a2M2 * Math.sqrt(2 * g * H_m)) / Math.sqrt(a1M2 * a1M2 - a2M2 * a2M2);
  }

  function actualDischarge(tankAreaM2, riseM, timeS) {
    const At = Number(tankAreaM2);
    const dy = Number(riseM);
    const t = Number(timeS);
    if (!(At > 0) || !(dy > 0) || !(t > 0)) return 0;
    return (At * dy) / t;
  }

  function coefficientOfDischarge(Qact, Qth) {
    if (!(Qact > 0) || !(Qth > 0)) return 0;
    return Qact / Qth;
  }

  // Consistent operating point driven by valve opening & assumed reference Cd
  function computeOperatingPoint(params) {
    const {
      pumpOn,
      valvePct,
      d1M,
      d2M,
      rhoWater,
      rhoMercury,
      gVal,
      referenceCd,
    } = params;

    const a1 = circularArea(d1M);
    const a2 = circularArea(d2M);
    const beta = betaRatio(d1M, d2M);

    if (!pumpOn || valvePct <= 0 || !(a1 > a2)) {
      return {
        a1, a2, beta,
        Qact: 0, Qth: 0, H_m: 0, R_m: 0, R_cm: 0,
        h1Cm: C.MANOMETER_BASELINE_CM,
        h2Cm: C.MANOMETER_BASELINE_CM,
      };
    }

    const f = valvePct / 100;
    const Qact = C.MAX_FLOW_M3S * Math.pow(f, 1.25);
    const cdRef = Number(referenceCd) || C.ASSUMED_REFERENCE_CD;
    const Qth = Qact / cdRef;
    const g = Number(gVal) || C.G;

    // Invert Qth = a1*a2*sqrt(2gH)/sqrt(a1^2-a2^2) -> H
    const K = (a1 * a2) / Math.sqrt(a1 * a1 - a2 * a2);
    const H_m = Math.pow(Qth / K, 2) / (2 * g);
    const sgRatioMinus1 = (Number(rhoMercury) / Number(rhoWater)) - 1;
    const R_m = sgRatioMinus1 > 0 ? H_m / sgRatioMinus1 : 0;
    const R_cm = R_m * 100;

    // Equal-bore U-tube conservation: one limb rises R/2, other falls R/2
    const halfR = Math.min(C.MANOMETER_BASELINE_CM - 0.5, R_cm / 2);
    const h1Cm = C.MANOMETER_BASELINE_CM + halfR;
    const h2Cm = C.MANOMETER_BASELINE_CM - halfR;

    return { a1, a2, beta, Qact, Qth, H_m, R_m, R_cm: h1Cm - h2Cm, h1Cm, h2Cm };
  }

  // Computes a complete student trial strictly from their manual readings
  function computeTrialFromManualReadings(input) {
    const {
      h1Cm, h2Cm, initialLevelCm, finalLevelCm, timeS,
      d1M, d2M, tankAreaM2, tempC, rhoWater, rhoMercury, gVal,
    } = input;

    const a1 = circularArea(d1M);
    const a2 = circularArea(d2M);
    const beta = betaRatio(d1M, d2M);
    const R_cm = Math.abs(Number(h1Cm) - Number(h2Cm));
    const R_m = R_cm * 0.01;
    const H_m = differentialHeadM(R_m, rhoWater, rhoMercury);
    const riseCm = Number(finalLevelCm) - Number(initialLevelCm);
    const riseM = riseCm * 0.01;
    const Qact = actualDischarge(tankAreaM2, riseM, timeS);
    const Qth = theoreticalDischarge(a1, a2, H_m, gVal);
    const Cd = coefficientOfDischarge(Qact, Qth);

    return {
      d1M: Number(d1M),
      d2M: Number(d2M),
      a1M2: a1,
      a2M2: a2,
      beta,
      h1Cm: Number(h1Cm),
      h2Cm: Number(h2Cm),
      R_cm,
      R_m,
      H_m,
      initialLevelCm: Number(initialLevelCm),
      finalLevelCm: Number(finalLevelCm),
      riseCm,
      riseM,
      timeS: Number(timeS),
      Qact,
      Qth,
      Cd,
      tempC: Number(tempC),
      rhoWater: Number(rhoWater),
      rhoMercury: Number(rhoMercury),
    };
  }

  const api = {
    getWaterProperties,
    circularArea,
    betaRatio,
    manometerDifferenceM,
    differentialHeadM,
    theoreticalDischarge,
    actualDischarge,
    coefficientOfDischarge,
    computeOperatingPoint,
    computeTrialFromManualReadings,
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    root.OrificePhysics = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
