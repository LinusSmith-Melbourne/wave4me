(function () {
  const db = window.Wave4Me.db;
  const shell = document.getElementById('sessShell');
  const BOARD_OPTIONS = ['Shortboard', 'Fish', 'Funboard / mid-length', 'Longboard', 'Soft-top', 'Other'];

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function todayIso() {
    const d = new Date();
    const pad = function (n) { return String(n).padStart(2, '0'); };
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }

  function formatDate(iso) {
    const parts = String(iso).split('-').map(Number);
    return new Date(parts[0], parts[1] - 1, parts[2]).toLocaleDateString('en-AU', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
  }

  function stars(n) {
    if (!n) return '';
    return '<span aria-label="' + n + ' out of 5" style="color:var(--warn); letter-spacing:0.08em;">' + '★'.repeat(n) + '<span style="opacity:0.3;">' + '★'.repeat(5 - n) + '</span></span>';
  }

  function computeStats(sessions) {
    const total = sessions.length;
    const rated = sessions.filter(function (s) { return s.rating; });
    const avg = rated.length ? (rated.reduce(function (a, s) { return a + s.rating; }, 0) / rated.length) : null;
    const bySpot = {};
    sessions.forEach(function (s) {
      const e = bySpot[s.spot_name] || (bySpot[s.spot_name] = { n: 0, sum: 0, rated: 0 });
      e.n += 1;
      if (s.rating) { e.sum += s.rating; e.rated += 1; }
    });
    let most = null, best = null;
    Object.keys(bySpot).forEach(function (name) {
      const e = bySpot[name];
      if (!most || e.n > bySpot[most].n) most = name;
      if (e.rated >= 2) {
        const a = e.sum / e.rated;
        if (!best || a > best.avg) best = { name: name, avg: a };
      }
    });
    return { total: total, avg: avg, most: most, mostCount: most ? bySpot[most].n : 0, best: best };
  }

  function statCard(label, value, sub) {
    return '<div class="contact-card"><p style="margin:0; font-size:0.78rem; letter-spacing:0.1em; text-transform:uppercase; color:var(--ink-soft);">' + label +
      '</p><h3 style="font-size:1.35rem;">' + value + '</h3>' + (sub ? '<p>' + sub + '</p>' : '') + '</div>';
  }

  function statsHtml(sessions) {
    if (!sessions.length) return '';
    const s = computeStats(sessions);
    return '<div class="contact-grid" style="margin-bottom:2rem;">' +
      statCard('Sessions logged', String(s.total), '') +
      statCard('Average rating', s.avg ? s.avg.toFixed(1) + ' / 5' : '—', s.avg ? 'across rated sessions' : 'rate a session to see this') +
      statCard('Most surfed', s.most ? escapeHtml(s.most) : '—', s.most ? s.mostCount + ' session' + (s.mostCount === 1 ? '' : 's') : '') +
      statCard('Best rated', s.best ? escapeHtml(s.best.name) : '—', s.best ? s.best.avg.toFixed(1) + ' / 5 average' : 'needs 2+ rated sessions at a spot') +
      '</div>';
  }

  function sessionRow(s) {
    const bits = [formatDate(s.surfed_on)];
    if (s.board) bits.push(escapeHtml(s.board));
    return '<div class="spot-row" data-id="' + escapeHtml(s.id) + '" style="align-items:flex-start;">' +
      '<div style="min-width:0;">' +
        '<div class="spot-name">' + escapeHtml(s.spot_name) + ' ' + stars(s.rating) + '</div>' +
        '<div class="spot-meta">' + bits.join(' &middot; ') + '</div>' +
        (s.notes ? '<p style="margin:0.5rem 0 0; color:var(--ink-soft); font-size:0.92rem; white-space:pre-wrap;">' + escapeHtml(s.notes) + '</p>' : '') +
      '</div>' +
      '<button type="button" class="btn btn-secondary delete-session-btn" data-id="' + escapeHtml(s.id) + '" style="flex-shrink:0; padding:0.4rem 0.8rem; font-size:0.8rem;">Delete</button>' +
    '</div>';
  }

  function formHtml(spotNames, profileBoards) {
    const boardOptions = BOARD_OPTIONS.map(function (b) { return '<option value="' + escapeHtml(b) + '">' + escapeHtml(b) + '</option>'; }).join('');
    return '<form id="sessionForm" class="form-card" novalidate style="margin-bottom:2rem;">' +
      '<h2 class="section-title" style="font-size:1.2rem; margin-bottom:1rem;">Log a session</h2>' +
      '<div class="field" style="margin-bottom:1rem;"><label for="sessSpot">Where did you surf?</label>' +
        '<input type="text" id="sessSpot" list="sessSpotList" autocomplete="off" maxlength="120" placeholder="Start typing a spot…" required>' +
        '<datalist id="sessSpotList">' + spotNames.map(function (n) { return '<option value="' + escapeHtml(n) + '"></option>'; }).join('') + '</datalist></div>' +
      '<div class="field-row" style="margin-bottom:1rem;">' +
        '<div class="field"><label for="sessDate">Date</label><input type="date" id="sessDate" value="' + todayIso() + '" max="' + todayIso() + '" required></div>' +
        '<div class="field"><label for="sessBoard">Board</label><select id="sessBoard"><option value="">—</option>' + boardOptions + '</select></div>' +
      '</div>' +
      '<div class="field" style="margin-bottom:1rem;"><label>How was it?</label><div class="choice-grid" id="sessRating">' +
        [1, 2, 3, 4, 5].map(function (n) { return '<label class="choice"><input type="radio" name="sessRating" value="' + n + '"><span>' + '★'.repeat(n) + '</span></label>'; }).join('') +
      '</div></div>' +
      '<div class="field" style="margin-bottom:1rem;"><label for="sessNotes">Notes (optional)</label>' +
        '<textarea id="sessNotes" rows="3" maxlength="1000" placeholder="Swell, wind, crowd, what you worked on…"></textarea></div>' +
      '<span class="error-text" id="sessError"></span>' +
      '<div class="form-actions" style="justify-content:flex-start; margin-top:0.5rem;"><button type="submit" class="btn btn-primary" id="sessSubmit">Save session</button></div>' +
    '</form>';
  }

  let sessions = [];

  function renderList() {
    const listEl = document.getElementById('sessList');
    const statsEl = document.getElementById('sessStats');
    statsEl.innerHTML = statsHtml(sessions);
    if (!sessions.length) {
      listEl.innerHTML = '<div class="report-note"><div>No sessions yet. Log your first one above.</div></div>';
      return;
    }
    listEl.innerHTML = '<div class="spot-list">' + sessions.map(sessionRow).join('') + '</div>';
    listEl.querySelectorAll('.delete-session-btn').forEach(function (btn) {
      btn.addEventListener('click', async function () {
        btn.disabled = true;
        const res = await db.deleteSession(btn.dataset.id);
        if (res.error) { btn.disabled = false; return; }
        sessions = sessions.filter(function (s) { return s.id !== btn.dataset.id; });
        renderList();
      });
    });
  }

  async function renderSignedIn() {
    const spotNames = window.Wave4Me.getAllSpots().map(function (s) { return s.name; }).sort(function (a, b) { return a.localeCompare(b); });
    const profile = await db.getProfile();
    shell.innerHTML = formHtml(spotNames, profile && profile.boards) +
      '<div id="sessStats"></div><h2 class="section-title" style="font-size:1.2rem; margin-bottom:1rem;">Your sessions</h2><div id="sessList"></div>';
    sessions = await db.getSessions();
    renderList();

    const form = document.getElementById('sessionForm');
    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      const err = document.getElementById('sessError');
      const submit = document.getElementById('sessSubmit');
      err.textContent = '';
      const spot = document.getElementById('sessSpot').value.trim();
      const date = document.getElementById('sessDate').value;
      if (!spot) { err.textContent = 'Tell us where you surfed.'; return; }
      if (!date || date > todayIso()) { err.textContent = 'Pick a date that is today or earlier.'; return; }
      const ratingEl = form.querySelector('input[name="sessRating"]:checked');
      submit.disabled = true;
      const res = await db.addSession({
        spot_name: spot,
        surfed_on: date,
        rating: ratingEl ? Number(ratingEl.value) : null,
        board: document.getElementById('sessBoard').value,
        notes: document.getElementById('sessNotes').value.trim()
      });
      submit.disabled = false;
      if (res.error || !res.data) {
        err.textContent = (res.error && res.error.message) || 'Could not save that session — try again.';
        return;
      }
      sessions.unshift(res.data);
      sessions.sort(function (a, b) { return a.surfed_on < b.surfed_on ? 1 : a.surfed_on > b.surfed_on ? -1 : 0; });
      renderList();
      form.reset();
      document.getElementById('sessDate').value = todayIso();
    });
  }

  async function render() {
    if (!db.isConfigured()) {
      shell.innerHTML = '<div class="report-note"><div>Accounts aren\'t switched on right now.</div></div>';
      return;
    }
    const session = await db.getSession();
    if (!session) {
      document.getElementById('sessTitle').textContent = 'Sign in to log sessions';
      shell.innerHTML = '<div class="report-note"><div>Your surf log is saved to your free account. <a href="account.html">Sign in or create an account</a>.</div></div>';
      return;
    }
    await renderSignedIn();
  }

  render();
})();
