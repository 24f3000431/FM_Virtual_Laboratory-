// Observation storage (sessionStorage) & CSV exporter for Metacentric Height.
window.MetacentricObservations = (function () {
  const C = window.MetacentricConfig;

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
      // ignore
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

  function toCSV(rows, gmZero) {
    const headers = [
      'Trial',
      'Horizontal Weight w (kg)',
      'Vertical Weight mv (kg)',
      'Total System Mass W (kg)',
      'Horizontal Position x (m)',
      'Vertical Position zv (m)',
      'Measured Heel Angle theta (deg)',
      'Simulated Heel Angle (deg)',
      'Calculated GM (m)',
      'Zero-Angle Extrapolated GM (m)',
      'Stability Classification',
    ];
    const lines = rows.map((r) => [
      r.trial,
      Number(r.wKg).toFixed(3),
      Number(r.mvKg).toFixed(3),
      Number(r.WKg).toFixed(3),
      Number(r.xM).toFixed(4),
      Number(r.zvM).toFixed(3),
      Number(r.thetaDeg).toFixed(2),
      Number(r.simThetaDeg).toFixed(2),
      Number(r.gmExp).toFixed(4),
      gmZero !== null && isFinite(gmZero) ? Number(gmZero).toFixed(4) : '',
      r.stability,
    ].join(','));
    return [headers.join(','), ...lines].join('\n');
  }

  function downloadCSV(rows, gmZero, filename) {
    if (!rows || rows.length === 0) return false;
    const blob = new Blob([toCSV(rows, gmZero)], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename || 'Metacentric_Height_Observations.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    return true;
  }

  return { loadAll, saveAll, addRow, deleteRow, clearAll, toCSV, downloadCSV };
})();
