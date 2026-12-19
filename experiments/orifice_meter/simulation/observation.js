// Observation storage (sessionStorage) & CSV exporter for Orifice Meter.
window.OrificeObservations = (function () {
  const C = window.OrificeConfig;

  function loadAll() {
    try {
      const raw = sessionStorage.getItem(C.STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch (_) {
      return [];
    }
  }

  function saveAll(rows) {
    try {
      sessionStorage.setItem(C.STORAGE_KEY, JSON.stringify(rows));
    } catch (_) {
      // ignore storage errors
    }
  }

  function addRow(row) {
    const rows = loadAll();
    rows.push({ trial: rows.length + 1, ...row });
    saveAll(rows);
    return rows;
  }

  function deleteRow(idx) {
    const rows = loadAll();
    rows.splice(idx, 1);
    rows.forEach((r, i) => { r.trial = i + 1; });
    saveAll(rows);
    return rows;
  }

  function clearAll() {
    saveAll([]);
    return [];
  }

  function toCSV(rows) {
    const headers = [
      'Trial',
      'Pipe Diameter d1 (m)',
      'Orifice Diameter d2 (m)',
      'Pipe Area a1 (m^2)',
      'Orifice Area a2 (m^2)',
      'Beta Ratio (d2/d1)',
      'h1 (cm Hg)',
      'h2 (cm Hg)',
      'R = |h1 - h2| (cm Hg)',
      'Equivalent Head H (m H2O)',
      'Initial Tank Level (cm)',
      'Final Tank Level (cm)',
      'Tank Rise (cm)',
      'Collection Time (s)',
      'Actual Discharge Qact (m^3/s)',
      'Theoretical Discharge Qth (m^3/s)',
      'Coefficient of Discharge Cd',
      'Water Temperature (C)',
      'Water Density (kg/m^3)',
      'Mercury Density (kg/m^3)',
    ];
    const lines = rows.map((r) => [
      r.trial,
      Number(r.d1M).toFixed(4),
      Number(r.d2M).toFixed(4),
      Number(r.a1M2).toExponential(4),
      Number(r.a2M2).toExponential(4),
      Number(r.beta).toFixed(3),
      Number(r.h1Cm).toFixed(2),
      Number(r.h2Cm).toFixed(2),
      Number(r.R_cm).toFixed(2),
      Number(r.H_m).toFixed(4),
      Number(r.initialLevelCm).toFixed(2),
      Number(r.finalLevelCm).toFixed(2),
      Number(r.riseCm).toFixed(2),
      Number(r.timeS).toFixed(2),
      Number(r.Qact).toExponential(4),
      Number(r.Qth).toExponential(4),
      Number(r.Cd).toFixed(3),
      Number(r.tempC).toFixed(1),
      Number(r.rhoWater).toFixed(1),
      Number(r.rhoMercury).toFixed(1),
    ].join(','));
    return [headers.join(','), ...lines].join('\n');
  }

  function downloadCSV(rows, filename) {
    if (!rows || rows.length === 0) return false;
    const blob = new Blob([toCSV(rows)], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename || 'Orifice_Meter_Observations.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    return true;
  }

  return { loadAll, saveAll, addRow, deleteRow, clearAll, toCSV, downloadCSV };
})();
