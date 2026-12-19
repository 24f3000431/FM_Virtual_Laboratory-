// Fitting-specific observation store & CSV exporter for Minor Losses in Pipe Fittings.
window.MinorLossesObservations = (function () {
  const C = window.MinorLossesConfig;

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
    const fittingTrials = rows.filter((r) => r.fittingId === row.fittingId).length + 1;
    rows.push({ id: Date.now() + Math.random(), trial: fittingTrials, ...row });
    saveAll(rows);
    return rows;
  }

  function deleteById(id) {
    const rows = loadAll().filter((r) => r.id !== id);
    // Re-number per fitting
    const counters = {};
    rows.forEach((r) => {
      counters[r.fittingId] = (counters[r.fittingId] || 0) + 1;
      r.trial = counters[r.fittingId];
    });
    saveAll(rows);
    return rows;
  }

  function clearFitting(fittingId) {
    const rows = loadAll().filter((r) => r.fittingId !== fittingId);
    saveAll(rows);
    return rows;
  }

  function clearAll() {
    saveAll([]);
    return [];
  }

  function toCSV(rows) {
    const headers = [
      'Fitting Name',
      'Trial',
      'Pipe Diameter d1 (m)',
      'Outlet Diameter d2 (m)',
      'Pipe Area a1 (m^2)',
      'Tank Area (m^2)',
      'Initial Level (cm)',
      'Final Level (cm)',
      'Tank Rise (cm)',
      'Collection Time (s)',
      'Actual Discharge Q (cm^3/s)',
      'Left Manometer h1 (cm)',
      'Right Manometer h2 (cm)',
      'Differential Reading x (cm)',
      'Pressure Head hp (cm H2O)',
      'Velocity V1 (cm/s)',
      'Velocity V2 (cm/s)',
      'Velocity Head (m)',
      'Experimental Head Loss hL (cm)',
      'Reference Velocity Convention',
      'Loss Coefficient K',
    ];
    const lines = rows.map((r) => [
      `"${r.fittingName}"`,
      r.trial,
      Number(r.d1M).toFixed(4),
      Number(r.d2M).toFixed(4),
      Number(r.a1M2).toExponential(4),
      Number(r.tankAreaM2).toFixed(4),
      Number(r.initialLevelCm).toFixed(2),
      Number(r.finalLevelCm).toFixed(2),
      Number(r.riseCm).toFixed(2),
      Number(r.timeS).toFixed(2),
      Number(r.Q_cm3s).toFixed(2),
      Number(r.h1Cm).toFixed(2),
      Number(r.h2Cm).toFixed(2),
      Number(r.x_cm).toFixed(2),
      Number(r.hp_cm).toFixed(2),
      Number(r.V1_cms).toFixed(2),
      Number(r.V2_cms).toFixed(2),
      Number(r.velHead_m).toFixed(4),
      Number(r.hL_cm).toFixed(2),
      `"${r.refVelocityLabel}"`,
      Number(r.K).toFixed(3),
    ].join(','));
    return [headers.join(','), ...lines].join('\n');
  }

  function downloadCSV(rows, filename) {
    if (!rows || rows.length === 0) return false;
    const blob = new Blob([toCSV(rows)], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename || 'Minor_Losses_All_Fittings.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    return true;
  }

  return { loadAll, saveAll, addRow, deleteById, clearFitting, clearAll, toCSV, downloadCSV };
})();
