// Arrangement-aware observation store & CSV exporter for Pitot Tube.
window.PitotObservations = (function () {
  const C = window.PitotConfig;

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

  function toCSV(rows) {
    const headers = [
      'Trial',
      'Pitot Arrangement',
      'Manometer Type',
      'Pipe Diameter (m)',
      'Pipe Area (m^2)',
      'Probe Radial Position (r/R)',
      'Manometer Fluid SG (Sm)',
      'h1 (cm)',
      'h2 (cm)',
      'Differential Reading x (cm)',
      'Equivalent Velocity Head h (cm)',
      'Theoretical Velocity Vth (cm/s)',
      'Initial Tank Level (cm)',
      'Final Tank Level (cm)',
      'Tank Rise (cm)',
      'Collection Time (s)',
      'Actual Discharge Qa (cm^3/s)',
      'Actual Velocity Va (cm/s)',
      'Coefficient of Velocity (Phi)',
    ];
    const lines = rows.map((r) => [
      r.trial,
      r.arrangementId,
      r.manometerType,
      Number(r.pipeDiaM).toFixed(4),
      Number(r.areaM2).toExponential(4),
      Number(r.probeRadialFrac).toFixed(2),
      Number(r.Sm).toFixed(2),
      Number(r.h1Cm).toFixed(2),
      Number(r.h2Cm).toFixed(2),
      Number(r.x_cm).toFixed(2),
      Number(r.h_cm).toFixed(2),
      Number(r.Vth_cms).toFixed(2),
      Number(r.initialLevelCm).toFixed(2),
      Number(r.finalLevelCm).toFixed(2),
      Number(r.riseCm).toFixed(2),
      Number(r.timeS).toFixed(2),
      Number(r.Qa_cm3s).toFixed(2),
      Number(r.Va_cms).toFixed(2),
      Number(r.phi).toFixed(3),
    ].join(','));
    return [headers.join(','), ...lines].join('\n');
  }

  function downloadCSV(rows, filename) {
    if (!rows || rows.length === 0) return false;
    const blob = new Blob([toCSV(rows)], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename || 'Pitot_Tube_Observations.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    return true;
  }

  return { loadAll, saveAll, addRow, deleteRow, clearAll, toCSV, downloadCSV };
})();
