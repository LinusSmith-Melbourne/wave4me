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

    const liveNote = !liveResult.usedLiveData
      ? `<div class="report-note" style="margin-bottom:1.5rem;"><div>Live conditions were unavailable right now, so we've shown a reasonable estimate instead.</div></div>`
      : '';

    favShell.innerHTML = `${liveNote}<div class="contact-grid">${spots.map(spotCard).join('')}</div>`;
    wireRemoveButtons();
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
