// Bernoulli's Theorem 1D Steady-Flow Physics Engine (educational approximation, SI units).
(function (root) {
  const C = root.BernoulliConfig;
  const G = root.BernoulliGeometry;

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

  function dischargeFromTank(riseM, timeS, tankAreaM2) {
    const A_t = Number(tankAreaM2) || C.MEASURING_TANK_AREA_M2;
    const dy = Number(riseM);
    const t = Number(timeS);
    if (!(dy > 0) || !(t > 0)) return 0;
    return (A_t * dy) / t;
  }

  // Computes instantaneous discharge from pump, bypass, and gate valve
  function computeFlowRate({ pumpOn, supplyHeadM, gateValvePct, bypassValvePct }) {
    if (!pumpOn || gateValvePct <= 0 || supplyHeadM <= 0.02) return 0;
    const gateFactor = Math.pow(gateValvePct / 100, 1.15);
    // Bypass open slightly reduces pressure head available at channel inlet, realistic to lab rig
    const bypassFactor = 1 - 0.25 * (bypassValvePct / 100);
    const qMax = 0.0020; // 2.0 L/s max
    return qMax * Math.sqrt(Math.min(1, supplyHeadM / 0.38)) * gateFactor * bypassFactor;
  }

  // Computes consistent 1D Bernoulli quantities across all 11 stations
  function computeChannelProfile({ Q, stations, widthM, headLossFactor, baseTotalHeadM, gVal }) {
    const g = gVal || C.G;
    const lossK = Math.max(0, Number(headLossFactor ?? C.DEFAULT_HEAD_LOSS_FACTOR));
    const geom = G.computeStationAreas(stations, widthM);
    const H0 = Number(baseTotalHeadM) || 0.36;

    let cumLoss = 0;
    const results = geom.map((st, idx) => {
      const v = Q > 0 ? Q / st.areaM2 : 0;
      const hv = (v * v) / (2 * g);

      if (idx > 0 && Q > 0) {
        const prevV = Q / geom[idx - 1].areaM2;
        const fricLoss = 0.08 * hv;
        const expLoss = prevV > v ? 0.35 * Math.pow(prevV - v, 2) / (2 * g) : 0;
        cumLoss += lossK * (fricLoss + expLoss);
      }

      const H_ideal = Q > 0 ? H0 : st.zM + 0.12;
      const H_actual = Q > 0 ? Math.max(st.zM + hv + 0.01, H0 - cumLoss) : st.zM + 0.12;
      const hp_actual = Math.max(0.005, H_actual - hv - st.zM);
      const hp_ideal = Math.max(0.005, H_ideal - hv - st.zM);
      const stagHead_actual = hp_actual + hv; // above centreline

      return {
        ...st,
        dischargeM3s: Q,
        velocityMS: v,
        velocityHeadM: hv,
        elevationHeadM: st.zM,
        pressureHeadM: hp_actual,
        idealPressureHeadM: hp_ideal,
        stagnationHeadM: stagHead_actual,
        totalHeadM: hp_actual + hv + st.zM,
        idealTotalHeadM: H_ideal,
        headLossM: H_ideal - (hp_actual + hv + st.zM),
        // Source manual printed column P/w - V^2/(2g) preserved separately for reference
        manualPrintedExprM: hp_actual - hv,
      };
    });

    const totalHeads = results.map((r) => r.totalHeadM);
    const maxH = Math.max(...totalHeads);
    const minH = Math.min(...totalHeads);
    const meanH = totalHeads.reduce((a, b) => a + b, 0) / totalHeads.length;
    const variationM = maxH - minH;
    const variationPct = meanH > 0 ? (variationM / meanH) * 100 : 0;
    const verified = Q > 0 && variationPct <= C.VERIFICATION_TOLERANCE_PCT;

    return {
      stations: results,
      summary: {
        Q,
        meanH,
        maxH,
        minH,
        variationM,
        variationPct,
        totalLossM: results[results.length - 1].headLossM,
        verified,
        tolerancePct: C.VERIFICATION_TOLERANCE_PCT,
      },
    };
  }

  const api = {
    getWaterProperties,
    dischargeFromTank,
    computeFlowRate,
    computeChannelProfile,
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    root.BernoulliPhysics = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
