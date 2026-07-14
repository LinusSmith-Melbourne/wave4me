(function () {
  const guideList = document.getElementById('guideList');
  const guideSearch = document.getElementById('guideSearch');
  const filtersEl = document.getElementById('shredderFilters');

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  const STATE_ORDER = ['NSW', 'QLD', 'VIC', 'SA', 'WA', 'TAS', 'NT'];
  const DIFFICULTY_LABELS = { beginner: 'Beginner-friendly', intermediate: 'Intermediate', advanced: 'Advanced' };
  const allSpots = window.Wave4Me.getAllSpots();

  const state = {
    difficulty: 'all',
    userCoords: null
  };

  function difficultyLabel(d) {
    return DIFFICULTY_LABELS[d] || d;
  }

  function formatMinutes(mins) {
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    if (h === 0) return `${m} minute${m === 1 ? '' : 's'}`;
    if (m === 0) return `${h} hour${h === 1 ? '' : 's'}`;
    return `${h} hour${h === 1 ? '' : 's'} ${m} minute${m === 1 ? '' : 's'}`;
  }

  function applyFilters(spots, query) {
    let out = spots;
    if (state.difficulty !== 'all') {
      out = out.filter(function (s) { return s.difficulty === state.difficulty; });
    }
    if (query) {
      out = out.filter(function (s) { return s.name.toLowerCase().indexOf(query) !== -1; });
    }
    return out;
  }

  function render(filterText) {
    const query = (filterText || '').trim().toLowerCase();
    const filtered = applyFilters(allSpots, query);

    if (!filtered.length) {
      guideList.innerHTML = '<div class="report-note"><div>No spots match that search.</div></div>';
      return;
    }

    if (state.userCoords) {
      const withDistance = filtered.map(function (spot) {
        const km = window.Wave4Me.haversineKm(state.userCoords.lat, state.userCoords.lon, spot.lat, spot.lon);
        return Object.assign({}, spot, { minutes: window.Wave4Me.estimateMinutes(km) });
      }).sort(function (a, b) { return a.minutes - b.minutes; });

      const rows = withDistance.map(function (spot) {
        return `
          <a href="spot-guide.html?name=${encodeURIComponent(spot.name)}" class="spot-row" style="text-decoration:none;">
            <div>
              <div class="spot-name">${escapeHtml(spot.name)}</div>
              <div class="spot-meta">${formatMinutes(spot.minutes)} away &middot; ${escapeHtml(difficultyLabel(spot.difficulty))} &middot; ${escapeHtml(spot.state)}</div>
            </div>
          </a>`;
      }).join('');

      guideList.innerHTML = `
        <div class="spot-list">${rows}</div>
        <p style="color:var(--ink-soft); font-size:0.82rem; margin-top:1rem;">Travel times are an estimate based on straight-line distance, not real driving directions.</p>`;
      return;
    }

    const byState = new Map();
    filtered.forEach(function (spot) {
      if (!byState.has(spot.state)) byState.set(spot.state, []);
      byState.get(spot.state).push(spot);
    });

    const html = STATE_ORDER.filter(function (state) { return byState.has(state); }).map(function (stateName) {
      const spots = byState.get(stateName).slice().sort(function (a, b) { return a.name.localeCompare(b.name); });
      const rows = spots.map(function (spot) {
        return `<a href="spot-guide.html?name=${encodeURIComponent(spot.name)}" class="spot-row" style="text-decoration:none;"><span class="spot-name">${escapeHtml(spot.name)}</span></a>`;
      }).join('');
      return `
        <div class="section-head" style="margin-top:2rem;">
          <h2 class="section-title" style="font-size:1.1rem;">${escapeHtml(stateName)}</h2>
        </div>
        <div class="spot-list">${rows}</div>`;
    }).join('');

    guideList.innerHTML = html;
  }

  function renderUpsell() {
    filtersEl.innerHTML = `
      <div class="report-note" style="margin-bottom:1.5rem;">
        <div><strong>Filter by skill level and find the closest spots to you</strong> — a Shredder perk. <a href="account.html">Upgrade to Shredder</a> to unlock skill filtering and distance sorting.</div>
      </div>`;
  }

  function renderShredderFilters() {
    filtersEl.innerHTML = `
      <div class="field" style="margin-bottom:1.25rem;">
        <label>Skill level</label>
        <div class="choice-grid">
          <label class="choice"><input type="radio" name="guideDifficulty" value="all" checked><span>All levels</span></label>
          <label class="choice"><input type="radio" name="guideDifficulty" value="beginner"><span>Beginner-friendly</span></label>
          <label class="choice"><input type="radio" name="guideDifficulty" value="intermediate"><span>Intermediate</span></label>
          <label class="choice"><input type="radio" name="guideDifficulty" value="advanced"><span>Advanced only</span></label>
        </div>
      </div>
      <div class="field" style="margin-bottom:1.5rem;">
        <label for="guideLocation">Find the closest spots to you</label>
        <div class="location-row">
          <input type="text" id="guideLocation" placeholder="Suburb, town, or postcode" autocomplete="off" maxlength="80">
          <button type="button" class="btn-locate" id="guideLocateBtn" aria-label="Use current location" title="Use current location">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/></svg>
          </button>
        </div>
        <span class="error-text" id="guideLocationErr"></span>
      </div>`;

    filtersEl.querySelectorAll('input[name="guideDifficulty"]').forEach(function (input) {
      input.addEventListener('change', function () {
        state.difficulty = input.value;
        render(guideSearch.value);
      });
    });

    const locationInput = document.getElementById('guideLocation');
    const locateBtn = document.getElementById('guideLocateBtn');
    const errEl = document.getElementById('guideLocationErr');

    async function geocodeAndApply() {
      const text = locationInput.value.trim();
      if (!text) {
        state.userCoords = null;
        errEl.textContent = '';
        render(guideSearch.value);
        return;
      }
      errEl.textContent = 'Locating…';
      const coords = await window.Wave4Me.geocodeLocation(text);
      if (!coords) {
        state.userCoords = null;
        errEl.textContent = "Couldn't find that location — try a different suburb or postcode.";
        render(guideSearch.value);
        return;
      }
      state.userCoords = coords;
      errEl.textContent = '';
      render(guideSearch.value);
    }

    locationInput.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); geocodeAndApply(); }
    });
    locationInput.addEventListener('blur', geocodeAndApply);
    locationInput.addEventListener('input', function () {
      if (!locationInput.value.trim()) { state.userCoords = null; errEl.textContent = ''; render(guideSearch.value); }
    });

    locateBtn.addEventListener('click', function () {
      if (!('geolocation' in navigator)) {
        errEl.textContent = "Geolocation isn't available in this browser — type your location instead.";
        return;
      }
      errEl.textContent = 'Locating…';
      navigator.geolocation.getCurrentPosition(
        function (pos) {
          state.userCoords = { lat: pos.coords.latitude, lon: pos.coords.longitude };
          locationInput.value = 'Current location';
          errEl.textContent = '';
          render(guideSearch.value);
        },
        function () {
          errEl.textContent = "Couldn't get your location — type it in instead.";
        }
      );
    });
  }

  guideSearch.addEventListener('input', function () { render(guideSearch.value); });

  async function init() {
    const db = window.Wave4Me.db;
    let isShredder = false;
    if (db && db.isConfigured()) {
      const session = await db.getSession();
      if (session) {
        const subscription = await db.getSubscription();
        isShredder = subscription.plan === 'shredder';
      }
    }
    if (isShredder) {
      renderShredderFilters();
    } else {
      renderUpsell();
    }
    render('');
  }

  init();
})();
