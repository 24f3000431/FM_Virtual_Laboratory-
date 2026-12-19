// Reynolds Apparatus Physics Engine (SI units internally, single source of truth).
(function (root) {
  const C = root.ReynoldsConfig;

  function getWaterProperties(tempC) {
    const table = C.WATER_PROPS_TABLE;
    const t = Math.max(table[0].tempC, Math.min(table[table.length - 1].tempC, Number(tempC) || C.DEFAULT_TEMP_C));
    for (let i = 0; i < table.length - 1; i++) {
      const a = table[i];
      const b = table[i + 1];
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

  function pipeArea(diameterM) {
    const D = Number(diameterM);
    if (!(D > 0)) return 0;
    return (Math.PI * D * D) / 4;
  }

  function dischargeFromVolume(volumeL, timeS) {
    const V = Number(volumeL) * 0.001; // L -> m^3
    const t = Number(timeS);
    if (!(V > 0) || !(t > 0)) return 0;
    return V / t;
  }

  function meanVelocity(Q, A) {
    if (!(Q > 0) || !(A > 0)) return 0;
    return Q / A;
  }

  function reynoldsNumber(rho, v, D, mu) {
    if (!(rho > 0) || !(v >= 0) || !(D > 0) || !(mu > 0)) return 0;
    return (rho * v * D) / mu;
  }

  function classifyFlow(Re, thresholds) {
    const th = thresholds || C.DEFAULT_THRESHOLDS;
    if (Re <= 0) return 'No Flow';
    if (Re < th.laminarMax) return 'Laminar';
    if (Re <= th.turbulentMin) return 'Transitional';
    return 'Turbulent';
  }

  // Instantaneous hydraulic discharge through the glass tube based on head level & outlet valve
  function computeInstantaneousFlow(params) {
    const {
      headLevel,       // 0..1 normalized constant-head tank level
      outletValvePct,  // 0..100
      diameterM,
      tempC,
      thresholds,
    } = params;

    const props = getWaterProperties(tempC);
    const A = pipeArea(diameterM);
    if (headLevel <= 0.05 || outletValvePct <= 0) {
      return {
        Q: 0,
        v: 0,
        Re: 0,
        regime: 'No Flow',
        A,
        props,
      };
    }

    // Smooth valve curve so laminar (low Re), transitional, and turbulent regimes are all easy to reach.
    // Scaled with (D / 0.01)^2 so changing pipe diameter affects Q/v realistically.
    const f = outletValvePct / 100;
    const valveCurve = 0.04 * f + 0.96 * Math.pow(f, 1.45);
    const qMaxM3s = 6.5e-5 * Math.pow(diameterM / 0.01, 2); // ~65 mL/s at D=0.01m, full head
    const Q = qMaxM3s * Math.sqrt(headLevel) * valveCurve;
    const v = meanVelocity(Q, A);
    const Re = reynoldsNumber(props.rho, v, diameterM, props.mu);
    const regime = classifyFlow(Re, thresholds);

    return { Q, v, Re, regime, A, props };
  }

  function computeObservationRow({ volumeL, timeS, tempC, diameterM, observedFlow, thresholds }) {
    const props = getWaterProperties(tempC);
    const A = pipeArea(diameterM);
    const Q = dischargeFromVolume(volumeL, timeS);
    const v = meanVelocity(Q, A);
    const Re = reynoldsNumber(props.rho, v, diameterM, props.mu);
    const calculatedFlow = classifyFlow(Re, thresholds);
    return {
      volumeL: Number(volumeL),
      timeS: Number(timeS),
      Q,
      A,
      v,
      D: Number(diameterM),
      tempC: props.tempC,
      rho: props.rho,
      mu: props.mu,
      Re,
      calculatedFlow,
      observedFlow: observedFlow || calculatedFlow,
    };
  }

  const api = {
    getWaterProperties,
    pipeArea,
    dischargeFromVolume,
    meanVelocity,
    reynoldsNumber,
    classifyFlow,
    computeInstantaneousFlow,
    computeObservationRow,
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    root.ReynoldsPhysics = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
