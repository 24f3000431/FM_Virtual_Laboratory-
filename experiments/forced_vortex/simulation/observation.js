// Observation store & CSV exporter for Cylindrical Forced Vortex.
window.ForcedVortexObservations = (function () {
  const P = window.ForcedVortexPhysics;

  function loadAll() {
    try {
      const raw = sessionStorage.getItem(P.DEFAULTS.STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch (_) {
      return [];
    }
  }

  function saveAll(rows) {
    try {
      sessionStorage.setItem(P.DEFAULTS.STORAGE_KEY, JSON.stringify(rows));
    } catch (_) {
      // ignore
    }
  }

  function addRow({ omega, R, h0, zc, zw, g }) {
    const theo = P.computeForcedVortex({ omega, R, h0, g });
    const dhMeas = Number(zw) - Number(zc);
    const errPct = theo.deltaH > 0 ? (Math.abs(dhMeas - theo.deltaH) / theo.deltaH) * 100 : 0;
    const rows = loadAll();
    rows.push({
      trial: rows.length + 1,
      omega: Number(omega),
      R: Number(R),
      h0: Number(h0),
      zc: Number(zc),
      zw: Number(zw),
      dhMeas,
      dhTheo: theo.deltaH,
      vMax: theo.vMax,
      errPct,
    });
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
      'Trial', 'Angular Velocity omega (rad/s)', 'Radius R (m)', 'Initial Height h0 (m)',
      'Centre Height zc (m)', 'Wall Height zw (m)', 'Measured Delta h (m)', 'Theoretical Delta h (m)',
      'Max Velocity v_max (m/s)', 'Error (%)',
    ];
    const lines = rows.map((r) => [
      r.trial, r.omega.toFixed(2), r.R.toFixed(2), r.h0.toFixed(2),
      r.zc.toFixed(4), r.zw.toFixed(4), r.dhMeas.toFixed(4), r.dhTheo.toFixed(4),
      r.vMax.toFixed(2), r.errPct.toFixed(2),
    ].join(','));
    return [headers.join(','), ...lines].join('\n');
  }

  function downloadCSV(rows, filename) {
    if (!rows || rows.length === 0) return false;
    const blob = new Blob([toCSV(rows)], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename || 'Forced_Vortex_Observations.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    return true;
  }

  return { loadAll, saveAll, addRow, deleteRow, clearAll, toCSV, downloadCSV };
})();
