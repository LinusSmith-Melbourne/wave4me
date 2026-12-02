(function () {
  const db = window.Wave4Me.db;
  const titleEl = document.getElementById('guideTitle');
  const ledeEl = document.getElementById('guideLede');
  const shell = document.getElementById('guideShell');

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

  function degToCompass(deg) {
    const dirs = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
    return dirs[Math.round((((deg % 360) + 360) % 360) / 22.5) % 16];
  }

  function bestTimesLabel(bestTimes) {
    const labels = { dawn: 'Dawn', morning: 'Morning', midday: 'Midday', afternoon: 'Afternoon' };
    return bestTimes.map(function (t) { return labels[t] || t; }).join(', ');
  }

  function tideLabel(phase, direction) {
    const phaseLabel = { low: 'Low tide', mid: 'Mid tide', high: 'High tide' }[phase] || 'Tide';
    const directionLabel = direction === 'rising' ? 'coming in' : 'going out';
    return `${phaseLabel}, ${directionLabel}`;
  }

  const params = new URLSearchParams(window.location.search);
  const spotName = params.get('name') || '';

  function renderNotFound() {
    titleEl.textContent = 'Spot not found';
    ledeEl.textContent = '';
    shell.innerHTML = `<div class="report-note"><div>We couldn't find that spot. <a href="guides.html">Browse all spot guides</a>.</div></div>`;
  }

  function renderLocked(spot) {
    titleEl.textContent = spot.name;
    ledeEl.textContent = `${spot.state} · ${skillLabel(spot.difficulty)}`;
    shell.innerHTML = `
      <div class="report-note">
        <div><strong>Full spot guides are a Shredder perk.</strong> A written spot overview, live conditions, real tide, and driving directions for ${escapeHtml(spot.name)} are available on the Shredder plan ($10/month). <a href="account.html">Upgrade to Shredder</a>.</div>
      </div>`;
  }

  async function renderUnlocked(spot) {
    shell.innerHTML = `<div class="report-note"><div>Loading live conditions…</div></div>`;
    const currentHour = new Date().getHours();

    const [liveResult, realTide] = await Promise.all([
      window.Wave4Me.fetchLiveConditions([spot], 0, currentHour),
      window.Wave4Me.fetchRealTide(spot, 0, currentHour)
    ]);
    const conditions = liveResult.data.get(spot.name);

    titleEl.textContent = spot.name;
    ledeEl.textContent = `${spot.state} · ${skillLabel(spot.difficulty)}`;

    const buoyNote = conditions.buoyVerified ? `
      <div class="report-note" style="border-color:var(--good); margin-top:1rem;">
        <div><strong>Swell verified by a real buoy.</strong> The ${escapeHtml(conditions.buoyVerified.name)} wave buoy, ${conditions.buoyVerified.distanceKm}km away, measured this directly just now.</div>
      </div>` : '';

    const tide = realTide || window.Wave4Me.simulateTide(spot.name, 0, currentHour);
    const tideText = tideLabel(tide.phase, tide.direction) + ` · turns ${tide.tideTime}`;

    const localKnowledgeHtml = (spot.hazards && spot.hazards.length) ? `
      <div class="report-note" style="border-color:var(--warn); margin-top:1rem;">
        <div><strong>Local knowledge</strong>
          ${spot.hazards.map(function (h) { return `<p style="margin:0.4rem 0 0;">${escapeHtml(h)}</p>`; }).join('')}
        </div>
      </div>` : '';

    shell.innerHTML = `
      <div class="report">
        <p style="color:var(--ink-soft); font-size:1.02rem; line-height:1.6; max-width:42rem; margin:0 0 1.25rem;">${escapeHtml(window.Wave4Me.describeSpot(spot))}</p>
        <div class="gear-grid">
          <div class="gear-card">
            <h4>Best conditions</h4>
            <p>Ideal wind: ${degToCompass((spot.coastBearing + 180) % 360)} (offshore) &middot; Best times: ${bestTimesLabel(spot.bestTimes)}</p>
          </div>
          <div class="gear-card">
            <h4>Right now</h4>
            <p><strong>${conditions.swell.height}m @ ${conditions.swell.period}s</strong> swell &middot; ${conditions.wind.speed}kn ${conditions.wind.dir} (${windQualityLabel(conditions.wind.quality)}) &middot; ${conditions.waterTemp}&deg;C water</p>
          </div>
          <div class="gear-card">
            <h4>Tide</h4>
            <p>${tideText}</p>
          </div>
        </div>
        ${buoyNote}
        ${localKnowledgeHtml}
        <div class="form-actions" style="justify-content:flex-start; margin-top:1.5rem;">
          <a class="btn btn-secondary" href="${window.Wave4Me.googleMapsUrl(spot)}" target="_blank" rel="noopener">Get directions</a>
          <a class="btn btn-secondary" href="guides.html">Back to all guides</a>
        </div>
      </div>`;
  }

  async function render() {
    const matches = window.Wave4Me.getSpotByNames([spotName]);
    const spot = matches[0];
    if (!spot) {
      renderNotFound();
      return;
    }

    if (!db.isConfigured()) {
      renderLocked(spot);
      return;
    }
    const subscription = await db.getSubscription();
    if (subscription.plan !== 'shredder') {
      renderLocked(spot);
      return;
    }
    await renderUnlocked(spot);
  }

  render();
})();
