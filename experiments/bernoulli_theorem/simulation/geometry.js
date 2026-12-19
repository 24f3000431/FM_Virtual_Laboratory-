// Channel geometry manager for Bernoulli's Theorem (11 configurable stations).
(function (root) {
  const C = root.BernoulliConfig;

  function cloneDefaultStations() {
    return C.ASSUMED_STATIONS.map((s) => ({ ...s }));
  }

  function computeStationAreas(stations, widthM) {
    const b = Number(widthM) > 0 ? Number(widthM) : C.CHANNEL_WIDTH_M;
    return stations.map((s) => ({
      ...s,
      widthM: b,
      areaM2: b * Number(s.heightM),
    }));
  }

  const api = { cloneDefaultStations, computeStationAreas };
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    root.BernoulliGeometry = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
