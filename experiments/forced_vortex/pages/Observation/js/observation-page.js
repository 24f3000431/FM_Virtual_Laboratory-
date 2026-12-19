// Observation Table, Graph (Delta h vs omega^2), CSV Export, and Knowledge Check Quiz for Forced Vortex.
(function () {
  const P = window.ForcedVortexPhysics;
  const Obs = window.ForcedVortexObservations;

  const el = (id) => document.getElementById(id);
  const mOmega = el('mOmega'), mR = el('mR'), mH0 = el('mH0'), mZc = el('mZc'), mZw = el('mZw');
  const addTrialBtn = el('addTrialBtn'), exportCsvBtn = el('exportCsvBtn'), clearAllBtn = el('clearAllBtn');
  const obsMsg = el('obsMsg'), obsBody = el('obsTableBody'), graphSvg = el('fvGraph');

  function flash(msg, cls) {
    obsMsg.textContent = msg;
    obsMsg.className = 'msg-inline show ' + cls;
    clearTimeout(obsMsg._t);
    obsMsg._t = setTimeout(() => obsMsg.classList.remove('show'), 3600);
  }

  function renderGraph(rows) {
    const W = 540, H = 240;
    const pad = { top: 20, right: 20, bottom: 38, left: 54 };
    const plotW = W - pad.left - pad.right;
    const plotH = H - pad.top - pad.bottom;

    const pts = rows.map((r) => ({ x: r.omega * r.omega, y: r.dhMeas, theo: r.dhTheo, label: `Trial ${r.trial}: ω=${r.omega}, Δh=${r.dhMeas.toFixed(3)} m` }));
    const maxX = Math.max(100, ...(pts.length ? pts.map((p) => p.x * 1.15) : [0]));
    const maxY = Math.max(2.5, ...(pts.length ? pts.map((p) => Math.max(p.y, p.theo) * 1.15) : [0]));

    const mapX = (v) => pad.left + (v / maxX) * plotW;
    const mapY = (v) => pad.top + plotH - (Math.min(v, maxY) / maxY) * plotH;

    let html = `
      <line x1="${pad.left}" y1="${pad.top}" x2="${pad.left}" y2="${pad.top + plotH}" stroke="#122b3d" stroke-width="1.4"/>
      <line x1="${pad.left}" y1="${pad.top + plotH}" x2="${pad.left + plotW}" y2="${pad.top + plotH}" stroke="#122b3d" stroke-width="1.4"/>
    `;
    for (let i = 0; i <= 4; i++) {
      const yv = (maxY / 4) * i, y = mapY(yv);
      html += `<line x1="${pad.left}" y1="${y}" x2="${pad.left + plotW}" y2="${y}" stroke="#e2edf5"/>`;
      html += `<text x="${pad.left - 6}" y="${y + 3}" text-anchor="end" font-family="IBM Plex Mono" font-size="8.5" fill="#5b7285">${yv.toFixed(2)}</text>`;
      const xv = (maxX / 4) * i, x = mapX(xv);
      html += `<text x="${x}" y="${pad.top + plotH + 14}" text-anchor="middle" font-family="IBM Plex Mono" font-size="8.5" fill="#5b7285">${Math.round(xv)}</text>`;
    }
    html += `<text x="${pad.left + plotW / 2}" y="${H - 4}" text-anchor="middle" font-family="Space Grotesk" font-size="10" font-weight="600" fill="#0c4a6e">ω² (rad²/s²)</text>`;
    html += `<text x="14" y="${pad.top + plotH / 2}" text-anchor="middle" transform="rotate(-90 14 ${pad.top + plotH / 2})" font-family="Space Grotesk" font-size="10" font-weight="600" fill="#0c4a6e">Δh (m)</text>`;

    // Theoretical line for R = 1.0 m
    const rRef = rows.length ? rows[rows.length - 1].R : 1.0;
    const theoEnd = (maxX * rRef * rRef) / (2 * P.DEFAULTS.g);
    html += `<line x1="${mapX(0).toFixed(1)}" y1="${mapY(0).toFixed(1)}" x2="${mapX(maxX).toFixed(1)}" y2="${mapY(theoEnd).toFixed(1)}" stroke="#94a3b8" stroke-width="1.8" stroke-dasharray="5 4"/>`;

    if (pts.length === 0) {
      html += `<text x="${pad.left + plotW / 2}" y="${pad.top + plotH / 2}" text-anchor="middle" font-family="Inter" font-size="11" fill="#5b7285" font-style="italic">Add observations above to plot Δh vs. ω²</text>`;
    } else {
      pts.forEach((p) => {
        html += `<circle cx="${mapX(p.x).toFixed(1)}" cy="${mapY(p.y).toFixed(1)}" r="4.5" fill="#0ea5e9" stroke="#fff" stroke-width="1.4"><title>${p.label}</title></circle>`;
      });
    }
    graphSvg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    graphSvg.innerHTML = html;
  }

  function renderAll() {
    const rows = Obs.loadAll();
    if (rows.length === 0) {
      obsBody.innerHTML = '<tr><td colspan="10" style="color:var(--muted); font-style:italic; padding:16px;">No observations recorded yet.</td></tr>';
    } else {
      obsBody.innerHTML = rows.map((r, idx) => `
        <tr>
          <td>${r.trial}</td>
          <td>${r.omega.toFixed(2)}</td>
          <td>${r.R.toFixed(2)}</td>
          <td>${r.h0.toFixed(2)}</td>
          <td>${r.zc.toFixed(4)}</td>
          <td>${r.zw.toFixed(4)}</td>
          <td>${r.dhMeas.toFixed(4)}</td>
          <td>${r.dhTheo.toFixed(4)}</td>
          <td>${r.errPct.toFixed(2)}%</td>
          <td><button class="btn" style="padding:3px 8px; font-size:0.75rem;" data-del="${idx}">✕</button></td>
        </tr>`).join('');
      obsBody.querySelectorAll('[data-del]').forEach((btn) => {
        btn.addEventListener('click', () => {
          Obs.deleteRow(Number(btn.dataset.del));
          renderAll();
        });
      });
    }
    renderGraph(rows);
  }

  addTrialBtn.addEventListener('click', () => {
    const omega = Number(mOmega.value), R = Number(mR.value), h0 = Number(mH0.value);
    const zc = Number(mZc.value), zw = Number(mZw.value);
    if (!(omega >= 0) || !(R > 0) || !(h0 > 0) || !(zw >= zc)) {
      flash('Enter valid ω ≥ 0, R > 0, h₀ > 0, and z_w ≥ z_c.', 'warn');
      return;
    }
    Obs.addRow({ omega, R, h0, zc, zw, g: P.DEFAULTS.g });
    flash('Observation added.', 'ok');
    renderAll();
  });

  exportCsvBtn.addEventListener('click', () => {
    if (!Obs.downloadCSV(Obs.loadAll(), 'Forced_Vortex_Observations.csv')) {
      flash('No observations to export yet.', 'warn');
    }
  });

  clearAllBtn.addEventListener('click', () => {
    if (Obs.loadAll().length === 0) return;
    if (window.confirm('Clear all Forced Vortex observations?')) {
      Obs.clearAll();
      renderAll();
    }
  });

  renderAll();

  // ===== 8-Question Knowledge Check Quiz (from Cylindrical-Forced-Vortex) =====
  const QUESTIONS = [
    { q: 'In a forced vortex, the tangential velocity v of a fluid particle at radius r is given by:', options: ['v = ω / r', 'v = ω · r', 'v = ω² · r', 'v = r / ω'], correct: 1 },
    { q: 'The equation describing the free-surface profile of a forced vortex is:', options: ['z(r) = z_c + ω²r² / 2g', 'z(r) = z_c − ω²r² / 2g', 'z(r) = z_c + ωr / g', 'z(r) = z_c + 2g / ω²r²'], correct: 0 },
    { q: 'The height difference between the wall and the centre of a rotating cylindrical vessel is:', options: ['Δh = ωR / g', 'Δh = ω²R / 2g', 'Δh = ω²R² / 2g', 'Δh = ω²R² / g'], correct: 2 },
    { q: 'In a forced vortex, the angular velocity of every fluid particle is:', options: ['Inversely proportional to its radius', 'The same for all particles', 'Zero at the wall', 'Independent of the drive motor'], correct: 1 },
    { q: 'If the angular velocity ω is doubled while the radius R stays constant, the height difference Δh becomes:', options: ['2 times larger', '4 times larger', 'Unchanged', 'Half as large'], correct: 1 },
    { q: 'A forced vortex differs from a free vortex mainly because a forced vortex:', options: ['Has zero tangential velocity everywhere', 'Is produced without any external torque', 'Requires an external torque to sustain rotation', 'Only occurs in the atmosphere'], correct: 2 },
    { q: 'Which of these is the best real-world example of a forced vortex?', options: ['Water spiraling into a bathtub drain', 'A rotating cylindrical tank driven by a motor', 'A tornado', 'Water flowing over a weir'], correct: 1 },
    { q: 'If the vessel radius R is doubled while ω stays constant, the height difference Δh becomes:', options: ['2 times larger', '4 times larger', 'Unchanged', 'Half as large'], correct: 1 },
  ];

  const quizList = el('quizList');
  const scoreBadge = el('quizScoreBadge');
  let answers = new Array(QUESTIONS.length).fill(null);

  function renderQuiz() {
    quizList.innerHTML = '';
    QUESTIONS.forEach((item, qi) => {
      const div = document.createElement('div');
      div.className = 'q-item';
      div.id = 'q-' + qi;
      div.innerHTML = `
        <div class="q-title"><b>Q${qi + 1}.</b> ${item.q}</div>
        <div class="q-options">
          ${item.options.map((opt, oi) => `
            <label class="q-option" data-qi="${qi}" data-oi="${oi}">
              <input type="radio" name="q${qi}" value="${oi}">
              <span>${opt}</span>
            </label>`).join('')}
        </div>
        <div class="q-feedback" id="fb-${qi}"></div>
      `;
      quizList.appendChild(div);
    });

    quizList.querySelectorAll('.q-option').forEach((opt) => {
      opt.addEventListener('click', () => {
        const qi = Number(opt.dataset.qi), oi = Number(opt.dataset.oi);
        answers[qi] = oi;
        document.querySelectorAll(`.q-option[data-qi="${qi}"]`).forEach((g) => g.classList.remove('picked'));
        opt.classList.add('picked');
        opt.querySelector('input').checked = true;
        scoreBadge.textContent = `${answers.filter((a) => a !== null).length} / ${QUESTIONS.length} answered`;
      });
    });
    scoreBadge.textContent = `0 / ${QUESTIONS.length} answered`;
  }

  el('btnCheck').addEventListener('click', () => {
    let score = 0;
    QUESTIONS.forEach((item, qi) => {
      const card = el('q-' + qi), fb = el('fb-' + qi);
      const opts = card.querySelectorAll('.q-option');
      const picked = answers[qi];
      card.classList.remove('correct', 'incorrect');
      fb.classList.remove('show', 'ok', 'bad');
      opts.forEach((o) => o.classList.remove('reveal-correct'));
      if (picked === item.correct) {
        score++;
        card.classList.add('correct');
        fb.textContent = 'Correct!';
        fb.classList.add('show', 'ok');
      } else {
        card.classList.add('incorrect');
        fb.textContent = 'Correct answer: ' + item.options[item.correct];
        fb.classList.add('show', 'bad');
        opts[item.correct].classList.add('reveal-correct');
      }
    });
    scoreBadge.textContent = `Score: ${score} / ${QUESTIONS.length}`;
  });

  el('btnRetry').addEventListener('click', () => {
    answers = new Array(QUESTIONS.length).fill(null);
    renderQuiz();
  });

  renderQuiz();
})();
