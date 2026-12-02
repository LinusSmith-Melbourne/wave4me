(function () {
  const db = window.Wave4Me.db;
  const favShell = document.getElementById('favShell');
  const favTitle = document.getElementById('favTitle');
  const favLede = document.getElementById('favLede');

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function skillLabel(key) {
    return {
      beginner: 'Beginner-friendly',
      intermediate: 'Intermediate',
      advanced: 'Advanced'
    }[key] || key;
  }

  function windQualityLabel(quality) {
    return {
      offshore: 'Offshore',
      cross: 'Cross-shore',
      onshore: 'Onshore'
    }[quality] || quality;
  }

  let alertsBySpot = {};

  function alertMatches(spot, a) {
    if (!a) return false;
    if (a.min_swell != null && spot.swell.height < Number(a.min_swell)) return false;
    if (a.max_wind_kmh != null && spot.wind.kmh > a.max_wind_kmh) return false;
    if (a.offshore_only && spot.wind.quality !== 'offshore') return false;
    return true;
  }

  function describeAlert(a) {
    const parts = [];
    if (a.min_swell != null) parts.push('swell ' + String.fromCharCode(8805) + ' ' + Number(a.min_swell).toFixed(1) + 'm');
    if (a.max_wind_kmh != null) parts.push('wind ' + String.fromCharCode(8804) + ' ' + a.max_wind_kmh + ' km/h');
    if (a.offshore_only) parts.push('offshore only');
    return parts.length ? parts.join(' &middot; ') : 'any conditions';
  }

  function alertBlock(spot) {
    const a = alertsBySpot[spot.name];
    const name = escapeHtml(spot.name);
    const status = a
      ? (alertMatches(spot, a)
          ? '<span class="badge badge-good">Working now</span>'
          : '<span class="badge">Not right now</span>')
      : '';
    const summary = a
      ? `<p style="margin:0.6rem 0 0; font-size:0.88rem;"><strong>Alert:</strong> ${describeAlert(a)} ${status}</p>`
      : '';
    const minVal = a && a.min_swell != null ? Number(a.min_swell) : '';
    const windVal = a && a.max_wind_kmh != null ? a.max_wind_kmh : '';
    return `
      ${summary}
      <div style="margin-top:0.6rem; display:flex; gap:0.5rem; flex-wrap:wrap;">
        <button type="button" class="btn btn-secondary toggle-alert-btn" data-spot="${name}" style="padding:0.4rem 0.8rem; font-size:0.8rem;">${a ? 'Edit alert' : 'Set alert'}</button>
      </div>
      <form class="alert-form" data-spot="${name}" novalidate style="display:none; margin-top:0.75rem;">
        <div class="field-row">
          <div class="field"><label>Swell at least (m)</label><input type="number" class="alert-min" min="0" max="15" step="0.1" value="${minVal}" placeholder="e.g. 1.0"></div>
          <div class="field"><label>Wind up to (km/h)</label><input type="number" class="alert-wind" min="0" max="200" step="1" value="${windVal}" placeholder="e.g. 25"></div>
        </div>
        <label class="board-check" style="margin-top:0.6rem;"><input type="checkbox" class="alert-offshore"${a && a.offshore_only ? ' checked' : ''}> Offshore wind only</label>
        <span class="error-text alert-error"></span>
        <div style="margin-top:0.6rem; display:flex; gap:0.5rem; flex-wrap:wrap;">
          <button type="submit" class="btn btn-primary" style="padding:0.4rem 0.9rem; font-size:0.85rem;">Save alert</button>
          ${a ? `<button type="button" class="btn btn-secondary remove-alert-btn" data-spot="${name}" style="padding:0.4rem 0.9rem; font-size:0.85rem;">Remove alert</button>` : ''}
        </div>
      </form>`;
  }

  function spotCard(spot) {
    const buoyNote = spot.buoyVerified
      ? `<p style="margin:0.5rem 0 0; font-size:0.82rem; color:var(--good);">Verified by the ${escapeHtml(spot.buoyVerified.name)} buoy, ${spot.buoyVerified.distanceKm}km away.</p>`
      : '';
    return `
      <div class="contact-card" data-spot="${escapeHtml(spot.name)}">
        <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:0.75rem;">
          <div>
            <h3>${escapeHtml(spot.name)}</h3>
            <p style="margin:0; color:var(--ink-soft); font-size:0.85rem;">${escapeHtml(spot.state)} &middot; ${skillLabel(spot.difficulty)}</p>
          </div>
          <button type="button" class="btn btn-secondary remove-fav-btn" data-spot="${escapeHtml(spot.name)}" style="flex-shrink:0; padding:0.4rem 0.8rem; font-size:0.8rem;">Remove</button>
        </div>
        <p style="margin:0.75rem 0 0;"><strong>${spot.swell.height}m @ ${spot.swell.period}s</strong> swell &middot; ${spot.wind.kmh} km/h ${spot.wind.dir} (${windQualityLabel(spot.wind.quality)}) &middot; ${spot.waterTemp}&deg;C water</p>
        ${buoyNote}
        ${alertBlock(spot)}
      </div>`;
  }

  function renderSetupNote() {
    favTitle.textContent = 'My Favourites';
    favLede.textContent = 'Save your favourite spots and see live conditions for all of them in one place.';
    favShell.innerHTML = `<div class="report-note"><div>Accounts aren't switched on yet — this page is ready to go as soon as the backend is connected.</div></div>`;
  }

  function renderSignedOut() {
    favTitle.textContent = 'Sign in to see your favourites';
    favLede.textContent = 'Save your favourite spots and see live conditions for all of them in one place.';
    favShell.innerHTML = `<div class="report-note"><div>You need to be signed in to have favourites. <a href="account.html">Sign in or create an account</a>.</div></div>`;
  }

  function renderEmpty() {
    favShell.innerHTML = `<div class="report-note"><div>You haven't saved any favourites yet — star a spot from your <a href="find-my-wave.html">results page</a> to see it here.</div></div>`;
  }

  async function removeFavorite(spotName, card) {
    const result = await db.removeFavorite(spotName);
    if (result.error) return;
    card.remove();
    if (!favShell.querySelector('.contact-card')) renderEmpty();
  }

  function wireRemoveButtons() {
    favShell.querySelectorAll('.remove-fav-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const card = btn.closest('.contact-card');
        removeFavorite(btn.dataset.spot, card);
      });
    });
  }

  function wireAlertControls(spots) {
    favShell.querySelectorAll('.toggle-alert-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const form = btn.closest('.contact-card').querySelector('.alert-form');
        form.style.display = form.style.display === 'none' ? '' : 'none';
      });
    });
    favShell.querySelectorAll('.alert-form').forEach(function (form) {
      form.addEventListener('submit', async function (e) {
        e.preventDefault();
        const err = form.querySelector('.alert-error');
        err.textContent = '';
        const minRaw = form.querySelector('.alert-min').value.trim();
        const windRaw = form.querySelector('.alert-wind').value.trim();
        const offshore = form.querySelector('.alert-offshore').checked;
        const minSwell = minRaw === '' ? null : Number(minRaw);
        const maxWind = windRaw === '' ? null : Math.round(Number(windRaw));
        if ((minSwell != null && (isNaN(minSwell) || minSwell < 0 || minSwell > 15)) || (maxWind != null && (isNaN(maxWind) || maxWind < 0 || maxWind > 200))) {
          err.textContent = 'Enter a swell between 0 and 15 m and wind between 0 and 200 km/h.';
          return;
        }
        if (minSwell == null && maxWind == null && !offshore) {
          err.textContent = 'Set at least one condition for the alert.';
          return;
        }
        const res = await db.saveAlert(form.dataset.spot, { min_swell: minSwell, max_wind_kmh: maxWind, offshore_only: offshore });
        if (res.error || !res.data) { err.textContent = (res.error && res.error.message) || 'Could not save — try again.'; return; }
        alertsBySpot[form.dataset.spot] = res.data;
        rerender(spots);
      });
    });
    favShell.querySelectorAll('.remove-alert-btn').forEach(function (btn) {
      btn.addEventListener('click', async function () {
        const res = await db.deleteAlert(btn.dataset.spot);
        if (res.error) return;
        delete alertsBySpot[btn.dataset.spot];
        rerender(spots);
      });
    });
  }

  function alertsBanner(spots) {
    const active = spots.filter(function (sp) { return alertMatches(sp, alertsBySpot[sp.name]); });
    if (!active.length) return '';
    return `<div class="report-note" style="margin-bottom:1.5rem; border-color:var(--good);"><div><strong>${active.length === 1 ? '1 alert is' : active.length + ' alerts are'} on right now:</strong> ${active.map(function (sp) { return escapeHtml(sp.name); }).join(', ')}.</div></div>`;
  }

  function rerender(spots) {
    favShell.innerHTML = `${liveNoteHtml}${alertsBanner(spots)}<div class="contact-grid">${spots.map(spotCard).join('')}</div>`;
    wireRemoveButtons();
    wireAlertControls(spots);
  }

  let liveNoteHtml = '';

  async function renderSignedIn() {
    favShell.innerHTML = `<div class="report-note"><div>Loading live conditions for your favourites…</div></div>`;
    const names = await db.getFavorites();
    if (!names.length) {
      renderEmpty();
      return;
    }
    const spots = window.Wave4Me.getSpotByNames(names);
    const currentHour = new Date().getHours();
    const liveResult = await window.Wave4Me.fetchLiveConditions(spots, 0, currentHour);
    spots.forEach(function (spot) {
      const conditions = liveResult.data.get(spot.name);
      spot.swell = conditions.swell;
      spot.wind = conditions.wind;
      spot.waterTemp = conditions.waterTemp;
      spot.buoyVerified = conditions.buoyVerified || null;
    });

    liveNoteHtml = !liveResult.usedLiveData
      ? `<div class="report-note" style="margin-bottom:1.5rem;"><div>Live conditions were unavailable right now, so we've shown a reasonable estimate instead.</div></div>`
      : '';

    const alerts = await db.getAlerts();
    alertsBySpot = {};
    alerts.forEach(function (a) { alertsBySpot[a.spot_name] = a; });

    rerender(spots);
  }

  async function render() {
    if (!db.isConfigured()) {
      renderSetupNote();
      return;
    }
    const session = await db.getSession();
    if (!session) {
      renderSignedOut();
      return;
    }
    await renderSignedIn();
  }

  render();
})();
