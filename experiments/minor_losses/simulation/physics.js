// Physics Engine for Minor Losses in Pipe Fittings (SI units internally).
(function (root) {
  const C = root.MinorLossesConfig;

  function circularArea(dM) {
    const d = Number(dM);
    if (!(d > 0)) return 0;
    return (Math.PI * d * d) / 4;
  }

  function actualDischarge(tankAreaM2, riseM, timeS) {
    const At = Number(tankAreaM2);
    const dy = Number(riseM);
    const t = Number(timeS);
    if (!(At > 0) || !(dy > 0) || !(t > 0)) return 0;
    return (At * dy) / t;
  }

  function getFittingById(id) {
    return C.FITTINGS.find((f) => f.id === id) || C.FITTINGS[0];
  }

  function getEffectiveRefK(fitting, gateOpeningPct) {
    if (fitting.id === 'gate_valve') {
      const openFrac = Math.max(0.20, Math.min(1.0, (Number(gateOpeningPct) || 100) / 100));
      // Gate valve K increases strongly as gate closes
      return 0.25 + 5.0 * Math.pow(1 - openFrac, 2.2);
    }
    return fitting.refK;
  }

  // Computes circuit flow and fitting-specific differential manometer levels
  function computeCircuitState(params) {
    const {
      pumpOn,
      flowValvePct,
      fittingId,
      tapsOpen,
      gateOpeningPct,
      dMainM,
      dLargeM,
      sgFactor,
      gVal,
      customRefK,
    } = params;

    const g = Number(gVal) || C.G;
    const sg = Number(sgFactor) || C.SG_FACTOR;
    const fitting = getFittingById(fittingId);
    const d1 = fitting.type === 'contraction' ? dLargeM : dMainM;
    const d2 = fitting.type === 'enlargement' ? dLargeM : dMainM;
    const a1 = circularArea(d1);
    const a2 = circularArea(d2);

    if (!pumpOn || flowValvePct <= 0) {
      return {
        fitting, d1, d2, a1, a2,
        Q: 0, V1: 0, V2: 0, Vref: 0,
        hp_m: 0, hL_m: 0, x_cm: 0,
        h1Cm: C.MANOMETER_BASELINE_CM,
        h2Cm: C.MANOMETER_BASELINE_CM,
        refK: customRefK ?? getEffectiveRefK(fitting, gateOpeningPct),
      };
    }

    // Circuit Q depends on main flow valve (and slightly on gate valve resistance in series)
    const gateFactor = 0.72 + 0.28 * Math.max(0.2, (Number(gateOpeningPct) || 100) / 100);
    const Q = C.MAX_FLOW_M3S * Math.pow(flowValvePct / 100, 1.15) * gateFactor;

    const V1 = Q / a1;
    const V2 = Q / a2;
    const refK = customRefK ?? getEffectiveRefK(fitting, gateOpeningPct);

    let hL_m = 0;
    let p1MinusP2HeadM = 0;
    let Vref = V1;

    if (fitting.type === 'enlargement') {
      // Borda-Carnot: hL = K * (V1 - V2)^2 / (2g); p2 > p1 (pressure recovery)
      Vref = V1 - V2;
      hL_m = refK * Math.pow(V1 - V2, 2) / (2 * g);
      p1MinusP2HeadM = hL_m - (V1 * V1 - V2 * V2) / (2 * g); // negative (pressure rises)
    } else if (fitting.type === 'contraction') {
      // Contraction: Vref = V2 (small pipe); p1 > p2
      Vref = V2;
      hL_m = refK * (V2 * V2) / (2 * g);
      p1MinusP2HeadM = hL_m - (V1 * V1 - V2 * V2) / (2 * g); // positive
    } else {
      // Constant diameter: V1 = V2 -> hp = hL
      Vref = V1;
      hL_m = refK * (V1 * V1) / (2 * g);
      p1MinusP2HeadM = hL_m;
    }

    const absHpM = Math.abs(p1MinusP2HeadM);
    const x_m = tapsOpen ? absHpM / sg : 0;
    const x_cm = x_m * 100;

    // Equal-bore U-tube: if p1 > p2, left limb (h1) depressed & right limb (h2) rises; reversed if p2 > p1
    const halfX = Math.min(C.MANOMETER_BASELINE_CM - 0.5, x_cm / 2);
    const sign = p1MinusP2HeadM >= 0 ? 1 : -1;
    const h1Cm = C.MANOMETER_BASELINE_CM - sign * halfX;
    const h2Cm = C.MANOMETER_BASELINE_CM + sign * halfX;

    return {
      fitting, d1, d2, a1, a2,
      Q, V1, V2, Vref,
      hp_m: absHpM,
      hL_m,
      x_cm: Math.abs(h1Cm - h2Cm),
      h1Cm,
      h2Cm,
      refK,
    };
  }

  // Computes student's experimental trial strictly from manual readings
  function computeTrialFromManualReadings(input) {
    const {
      fittingId, h1Cm, h2Cm, initialLevelCm, finalLevelCm, timeS,
      tankAreaM2, dMainM, dLargeM, sgFactor, gVal,
    } = input;

    const g = Number(gVal) || C.G;
    const sg = Number(sgFactor) || C.SG_FACTOR;
    const fitting = getFittingById(fittingId);

    const d1 = fitting.type === 'contraction' ? dLargeM : dMainM;
    const d2 = fitting.type === 'enlargement' ? dLargeM : dMainM;
    const a1 = circularArea(d1);
    const a2 = circularArea(d2);

    const riseCm = Number(finalLevelCm) - Number(initialLevelCm);
    const Q = actualDischarge(tankAreaM2, riseCm * 0.01, timeS);

    const V1 = Q / a1;
    const V2 = Q / a2;

    const x_cm = Math.abs(Number(h1Cm) - Number(h2Cm));
    const x_m = x_cm * 0.01;
    const hp_m = sg * x_m;

    let hL_m = 0;
    let hL_ideal_m = null;
    let Vref = V1;
    let K = 0;

    if (fitting.type === 'enlargement') {
      // Full energy equation: hL_exp = (V1^2 - V2^2)/(2g) - hp (since p2 > p1)
      Vref = V1 - V2;
      hL_ideal_m = Math.pow(V1 - V2, 2) / (2 * g);
      hL_m = Math.max(0.0001, (V1 * V1 - V2 * V2) / (2 * g) - hp_m);
      K = (2 * g * hL_m) / Math.pow(Math.max(1e-6, V1 - V2), 2);
    } else if (fitting.type === 'contraction') {
      // Contraction: Vref = V2 (small downstream pipe)
      Vref = V2;
      hL_m = Math.max(0.0001, hp_m + (V1 * V1 - V2 * V2) / (2 * g));
      K = (2 * g * hL_m) / Math.pow(Math.max(1e-6, V2), 2);
    } else {
      // Constant diameter: V1 = V2 -> hL = hp
      Vref = V1;
      hL_m = hp_m;
      K = (2 * g * hL_m) / Math.pow(Math.max(1e-6, V1), 2);
    }

    return {
      fittingId: fitting.id,
      fittingName: fitting.name,
      fittingType: fitting.type,
      d1M: d1,
      d2M: d2,
      a1M2: a1,
      a2M2: a2,
      tankAreaM2: Number(tankAreaM2),
      initialLevelCm: Number(initialLevelCm),
      finalLevelCm: Number(finalLevelCm),
      riseCm,
      timeS: Number(timeS),
      Q_m3s: Q,
      Q_cm3s: Q * 1e6,
      h1Cm: Number(h1Cm),
      h2Cm: Number(h2Cm),
      x_cm,
      hp_m,
      hp_cm: hp_m * 100,
      V1_ms: V1,
      V2_ms: V2,
      V1_cms: V1 * 100,
      V2_cms: V2 * 100,
      Vref_ms: Vref,
      velHead_m: (Vref * Vref) / (2 * g),
      hL_m,
      hL_cm: hL_m * 100,
      hL_ideal_m,
      hL_ideal_cm: hL_ideal_m !== null ? hL_ideal_m * 100 : null,
      K,
      refVelocityLabel: fitting.refVelocityLabel,
    };
  }

  const api = {
    circularArea,
    actualDischarge,
    getFittingById,
    getEffectiveRefK,
    computeCircuitState,
    computeTrialFromManualReadings,
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    root.MinorLossesPhysics = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
