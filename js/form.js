(function () {
  const TOTAL_STEPS = 3;
  let currentStep = 1;

  const form = document.getElementById('waveForm');
  if (!form) return;

  const formChrome = document.getElementById('formChrome');
  const backBtn = document.getElementById('backBtn');
  const nextBtn = document.getElementById('nextBtn');
  const submitBtn = document.getElementById('submitBtn');
  const resultsSection = document.getElementById('resultsSection');
  const maxTravelInput = document.getElementById('maxTravel');
  const maxTravelOut = document.getElementById('maxTravelOut');
  const locateBtn = document.getElementById('locateBtn');
  const locationInput = document.getElementById('location');
  const errLocation = document.getElementById('err-location');
  const locationPrompt = document.getElementById('locationPrompt');
  const dayList = document.getElementById('dayList');
  const pageTitle = document.getElementById('pageTitle');
  const pageLede = document.getElementById('pageLede');
  const FORM_TITLE = pageTitle.textContent;
  const FORM_LEDE = pageLede.textContent;

  function renderDayOptions() {
    if (!dayList) return;
    const weekdayFmt = new Intl.DateTimeFormat('en-AU', { weekday: 'short' });
    let html = '';
    for (let i = 0; i < 7; i++) {
      const d = new Date();
      d.setDate(d.getDate() + i);
      let label;
      if (i === 0) label = 'Today';
      else if (i === 1) label = 'Tomorrow';
      else label = `${weekdayFmt.format(d)} ${d.getDate()}`;
      const checked = i === 0 ? ' checked' : '';
      html += `<label class="choice"><input type="radio" name="dayOffset" value="${i}"${checked}><span>${label}</span></label>`;
    }
    dayList.innerHTML = html;
  }

  // "I don't mind" is exclusive: picking a size clears it, picking it clears the sizes,
  // and clearing everything falls back to it.
  (function wireWaveTypeChoices() {
    const boxes = Array.prototype.slice.call(form.querySelectorAll('input[name="waveType"]'));
    const anyBox = boxes.filter(function (b) { return b.value === 'any'; })[0];
    boxes.forEach(function (box) {
      box.addEventListener('change', function () {
        if (box === anyBox && box.checked) {
          boxes.forEach(function (b) { if (b !== anyBox) b.checked = false; });
        } else if (box.checked && anyBox) {
          anyBox.checked = false;
        }
        if (!boxes.some(function (b) { return b.checked; }) && anyBox) anyBox.checked = true;
      });
    });
  })();

  renderDayOptions();

  async function loadProfileAndPrefill() {
    const db = window.Wave4Me && window.Wave4Me.db;
    if (!db || !db.isConfigured()) return;
    const session = await db.getSession();
    if (!session) return;
    const profile = await db.getProfile();
    if (!profile) return;

    if (profile.skill) {
      const el = form.querySelector(`input[name="skill"][value="${profile.skill}"]`);
      if (el) el.checked = true;
    }
    if (profile.wave_type) {
      const saved = String(profile.wave_type).split(',').map(function (t) { return t.trim(); }).filter(function (t) { return t && t !== 'any'; });
      if (saved.length) {
        form.querySelectorAll('input[name="waveType"]').forEach(function (el) { el.checked = saved.indexOf(el.value) !== -1; });
      }
    }
    if (profile.boards && profile.boards.length) {
      profile.boards.forEach(function (b) {
        const el = form.querySelector(`input[name="boards"][value="${b}"]`);
        if (el) el.checked = true;
      });
    }
    if (profile.max_travel) {
      maxTravelInput.value = profile.max_travel;
      maxTravelOut.textContent = profile.max_travel;
    }
    if (profile.preferred_hour) {
      const hourInput = document.getElementById('preferredHour');
      hourInput.value = profile.preferred_hour;
      document.getElementById('preferredHourOut').textContent = formatHour(profile.preferred_hour);
    }
    if (profile.home_location_label) {
      locationInput.value = profile.home_location_label;
    }
  }

  loadProfileAndPrefill();

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function showStep(step) {
    document.querySelectorAll('.form-step').forEach(function (el) {
      el.classList.toggle('is-active', Number(el.dataset.step) === step);
    });
    document.querySelectorAll('.progress-step').forEach(function (el) {
      const n = Number(el.dataset.step);
      el.classList.toggle('is-active', n === step);
      el.classList.toggle('is-done', n < step);
    });
    document.querySelectorAll('.progress-labels span').forEach(function (el) {
      el.classList.toggle('is-current', Number(el.dataset.label) === step);
    });
    backBtn.disabled = step === 1;
    nextBtn.style.display = step < TOTAL_STEPS ? '' : 'none';
    submitBtn.style.display = step === TOTAL_STEPS ? '' : 'none';
  }

  function validateStep(step) {
    if (step === 1) {
      const ok = locationInput.value.trim().length > 0;
      errLocation.textContent = ok ? '' : 'Let us know where you\'re surfing from.';
      return ok;
    }
    return true;
  }

  nextBtn.addEventListener('click', function () {
    if (!validateStep(currentStep)) return;
    currentStep = Math.min(TOTAL_STEPS, currentStep + 1);
    showStep(currentStep);
  });

  backBtn.addEventListener('click', function () {
    currentStep = Math.max(1, currentStep - 1);
    showStep(currentStep);
  });

  maxTravelInput.addEventListener('input', function () {
    maxTravelOut.textContent = maxTravelInput.value;
  });

  const preferredHourInput = document.getElementById('preferredHour');
  const preferredHourOut = document.getElementById('preferredHourOut');
  preferredHourInput.addEventListener('input', function () {
    preferredHourOut.textContent = formatHour(Number(preferredHourInput.value));
  });

  function requestLocation(onStart, onSuccess, onError) {
    if (!('geolocation' in navigator)) {
      onError('Geolocation isn\'t available in this browser — type your location instead.');
      return;
    }
    onStart();
    navigator.geolocation.getCurrentPosition(
      function (pos) { onSuccess(pos.coords.latitude, pos.coords.longitude); },
      function () { onError('Couldn\'t get your location — type it in instead.'); }
    );
  }

  let userCoords = null;

  locationInput.addEventListener('input', function () {
    userCoords = null;
  });

  function fillLocationFromCoords(lat, lon) {
    locationInput.value = `Current location (${lat.toFixed(3)}, ${lon.toFixed(3)})`;
    userCoords = { lat: lat, lon: lon };
    errLocation.textContent = '';
  }

  const locationPromptIcons = {
    pin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21Z"/><circle cx="12" cy="9.5" r="2.4"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>',
    warn: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 8v5M12 16h.01"/></svg>'
  };

  function renderLocationPrompt(state, message) {
    if (!locationPrompt) return;
    if (state === 'dismissed') {
      locationPrompt.style.display = 'none';
      return;
    }
    locationPrompt.style.display = '';
    locationPrompt.className = 'location-prompt' + (state === 'success' ? ' is-success' : state === 'error' ? ' is-error' : '');

    if (state === 'idle') {
      locationPrompt.innerHTML = `
        <span class="location-prompt-icon">${locationPromptIcons.pin}</span>
        <div class="location-prompt-copy">
          <strong>Use your location for faster results</strong>
          <p>We'll find breaks near you automatically — you can still edit it or type a location instead.</p>
        </div>
        <div class="location-prompt-actions">
          <button type="button" class="btn btn-primary" id="locationPromptAllow">Use my location</button>
          <button type="button" class="btn btn-secondary" id="locationPromptDismiss">I'll type it in</button>
        </div>`;
      document.getElementById('locationPromptAllow').addEventListener('click', handleLocationPromptAllow);
      document.getElementById('locationPromptDismiss').addEventListener('click', function () { renderLocationPrompt('dismissed'); });
    } else if (state === 'loading') {
      locationPrompt.innerHTML = `
        <span class="location-prompt-icon">${locationPromptIcons.pin}</span>
        <div class="location-prompt-copy"><strong>Locating…</strong><p>Allow location access if your browser asks.</p></div>`;
    } else if (state === 'success') {
      locationPrompt.innerHTML = `
        <span class="location-prompt-icon">${locationPromptIcons.check}</span>
        <div class="location-prompt-copy"><strong>Using your current location</strong><p>Not you? Edit the field below or clear it to type a different location.</p></div>`;
    } else if (state === 'error') {
      locationPrompt.innerHTML = `
        <span class="location-prompt-icon">${locationPromptIcons.warn}</span>
        <div class="location-prompt-copy"><strong>Couldn't get your location</strong><p>${message}</p></div>
        <div class="location-prompt-actions"><button type="button" class="btn btn-secondary" id="locationPromptDismiss">Type it in instead</button></div>`;
      document.getElementById('locationPromptDismiss').addEventListener('click', function () { renderLocationPrompt('dismissed'); });
    }
  }

  function handleLocationPromptAllow() {
    requestLocation(
      function () { renderLocationPrompt('loading'); },
      function (lat, lon) {
        fillLocationFromCoords(lat, lon);
        renderLocationPrompt('success');
      },
      function (message) { renderLocationPrompt('error', message); }
    );
  }

  renderLocationPrompt('idle');

  locateBtn.addEventListener('click', function () {
    requestLocation(
      function () { errLocation.textContent = 'Locating…'; },
      function (lat, lon) {
        fillLocationFromCoords(lat, lon);
        renderLocationPrompt('success');
      },
      function (message) { errLocation.textContent = message; }
    );
  });

  function collectInput() {
    const skillEl = form.querySelector('input[name="skill"]:checked');
    const waveTypes = Array.prototype.slice.call(form.querySelectorAll('input[name="waveType"]:checked')).map(function (el) { return el.value; }).filter(function (v) { return v !== 'any'; });
    const boards = Array.prototype.slice.call(form.querySelectorAll('input[name="boards"]:checked')).map(function (el) { return el.value; });
    const preferredHour = Number(document.getElementById('preferredHour').value);
    const dayOffsetEl = form.querySelector('input[name="dayOffset"]:checked');
    const dayOffset = dayOffsetEl ? Number(dayOffsetEl.value) : 0;

    return {
      location: locationInput.value.trim(),
      userCoords: userCoords,
      maxTravel: Number(maxTravelInput.value),
      skill: skillEl ? skillEl.value : 'intermediate',
      waveTypes: waveTypes,
      waveType: waveTypes.length ? waveTypes.join(',') : 'any',
      dayOffset: dayOffset,
      preferredHour: preferredHour,
      preferredTime: hourToBucket(preferredHour),
      boards: boards,
      cleanOnly: !!(document.getElementById('cleanOnly') && document.getElementById('cleanOnly').checked)
    };
  }

  function hourToBucket(hour) {
    if (hour <= 6) return 'dawn';
    if (hour <= 9) return 'morning';
    if (hour <= 12) return 'midday';
    return 'afternoon';
  }

  function formatHour(hour) {
    const h12 = hour % 12 === 0 ? 12 : hour % 12;
    const ampm = hour < 12 ? 'am' : 'pm';
    return `${h12}${ampm}`;
  }

  function formatMinutes(mins) {
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    if (h === 0) return `${m} minute${m === 1 ? '' : 's'}`;
    if (m === 0) return `${h} hour${h === 1 ? '' : 's'}`;
    return `${h} hour${h === 1 ? '' : 's'} ${m} minute${m === 1 ? '' : 's'}`;
  }

  function dayLabel(dayOffset) {
    if (dayOffset === 0) return 'Today';
    if (dayOffset === 1) return 'Tomorrow';
    const d = new Date();
    d.setDate(d.getDate() + dayOffset);
    return d.toLocaleDateString('en-AU', { weekday: 'long' });
  }

  function skillLabel(key) {
    return {
      'first-timer': 'First-timer',
      'beginner': 'Beginner',
      'competent-chilla': 'Competent Chilla',
      'intermediate': 'Intermediate',
      'advanced': 'Advanced',
      'expert': 'Expert'
    }[key] || key;
  }

  function waveTypeLabel(types) {
    const labels = {
      tiny: 'tiny, knee-high waves',
      small: 'small, beginner waves',
      'chest-head': 'chest-to-head high waves',
      intermediate: 'intermediate-level waves',
      large: 'large, advanced waves'
    };
    const list = (types || []).map(function (t) { return labels[t]; }).filter(Boolean);
    return list.length ? list.join(' or ') : null;
  }

  function windQualityLabel(quality) {
    return {
      offshore: 'Offshore',
      cross: 'Cross-shore',
      onshore: 'Onshore'
    }[quality] || quality;
  }

  function clampPct(v) {
    return Math.max(4, Math.min(96, Math.round(v)));
  }

  function swellMeterPct(heightM) {
    return clampPct((heightM / 2.5) * 100);
  }

  function windMeterPct(quality, speedKn) {
    const base = { offshore: 85, cross: 55, onshore: 25 }[quality] || 50;
    const penalty = Math.max(0, speedKn - 5) * (quality === 'onshore' ? 2 : quality === 'cross' ? 1.5 : 1);
    return clampPct(base - penalty);
  }

  function tideMeterPct(phase, direction) {
    let base = 50;
    if (phase === 'low') base = 15;
    else if (phase === 'high') base = 85;
    if (direction === 'rising') base += 8;
    else if (direction === 'falling') base -= 8;
    return clampPct(base);
  }

  function tideLabel(phase, direction) {
    const phaseLabel = { low: 'Low tide', mid: 'Mid tide', high: 'High tide' }[phase] || 'Tide';
    const directionLabel = direction === 'rising' ? 'coming in' : 'going out';
    return `${phaseLabel}, ${directionLabel}`;
  }

  function waterTempMeterPct(tempC) {
    return clampPct(((tempC - 12) / 16) * 100);
  }

  function meterRow(label, rawText, pct, scaleLabels) {
    return `
      <div class="meter-row">
        <div class="meter-top"><strong>${label}</strong><span class="raw num">${rawText}</span></div>
        <div class="meter-track"><div class="meter-fill" style="width:${pct}%"></div><div class="meter-marker" style="left:${pct}%"></div></div>
        <div class="meter-scale">${scaleLabels.map(function (s) { return `<span>${s}</span>`; }).join('')}</div>
      </div>`;
  }

  const starIconSvg = '<svg viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2.5l2.9 6.6 7.1.7-5.4 4.8 1.6 7-6.2-3.7-6.2 3.7 1.6-7L2 9.8l7.1-.7L12 2.5Z"/></svg>';
  const directionsIconSvg = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11l18-8-8 18-2-8-8-2Z"/></svg>';
  const guideIconSvg = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4.5A2.5 2.5 0 0 1 6.5 2H20v17H6.5A2.5 2.5 0 0 0 4 21.5v-17Z"/><path d="M4 19a2.5 2.5 0 0 1 2.5-2.5H20"/></svg>';

  function directionsLink(spot) {
    return `<a class="star-toggle" href="${window.Wave4Me.googleMapsUrl(spot)}" target="_blank" rel="noopener" aria-label="Get directions to ${escapeHtml(spot.name)}" title="Get directions">${directionsIconSvg}</a>`;
  }

  function guideLink(spot) {
    return `<a class="star-toggle" href="spot-guide.html?name=${encodeURIComponent(spot.name)}" aria-label="View full guide for ${escapeHtml(spot.name)}" title="View full guide">${guideIconSvg}</a>`;
  }

  function starButton(spotName, isFav) {
    if (!(window.Wave4Me && window.Wave4Me.db && window.Wave4Me.db.isConfigured())) return '';
    return `<button type="button" class="star-toggle${isFav ? ' is-fav' : ''}" data-spot="${escapeHtml(spotName)}" aria-label="${isFav ? 'Remove from favourites' : 'Save as favourite'}" aria-pressed="${isFav}">${starIconSvg}</button>`;
  }

  function wireStarButtons(container) {
    container.querySelectorAll('.star-toggle').forEach(function (btn) {
      btn.addEventListener('click', async function () {
        const db = window.Wave4Me.db;
        const spotName = btn.dataset.spot;
        const wasFav = btn.classList.contains('is-fav');
        const session = await db.getSession();
        if (!session) {
          const msg = document.getElementById('saveDefaultsMsg');
          if (msg) {
            msg.style.color = '';
            msg.innerHTML = 'Sign in to save favourites — <a href="account.html">sign in here</a>.';
          }
          return;
        }
        btn.disabled = true;
        const result = wasFav ? await db.removeFavorite(spotName) : await db.addFavorite(spotName);
        btn.disabled = false;
        if (result.error) {
          const msg = document.getElementById('saveDefaultsMsg');
          if (msg) {
            msg.style.color = '';
            msg.textContent = result.error.message || 'Could not update favourites — try again.';
          }
          return;
        }
        btn.classList.toggle('is-fav', !wasFav);
        btn.setAttribute('aria-pressed', String(!wasFav));
        btn.setAttribute('aria-label', !wasFav ? 'Remove from favourites' : 'Save as favourite');
        container.querySelectorAll(`.star-toggle[data-spot="${cssEscape(spotName)}"]`).forEach(function (other) {
          other.classList.toggle('is-fav', !wasFav);
          other.setAttribute('aria-pressed', String(!wasFav));
        });
      });
    });
  }

  function cssEscape(str) {
    return String(str).replace(/["\\]/g, '\\$&');
  }

  function renderResults(result, input, favorites) {
    const favSet = favorites || [];
    const hasWarnings = result.warnings.length > 0;
    const badgeClass = hasWarnings ? 'badge-warn' : 'badge-good';
    const badgeText = hasWarnings ? 'Check conditions' : 'Good conditions';
    const top = result.top;
    const waveTypeText = waveTypeLabel(input.waveTypes);

    const meters = [
      meterRow('Wave size', `${top.swell.height}m @ ${top.swell.period}s`, swellMeterPct(top.swell.height), ['Flat', 'Ankle', 'Waist', 'Head-high', 'Huge']),
      meterRow('Cleanliness', `${top.wind.kmh} km/h ${top.wind.dir}, ${windQualityLabel(top.wind.quality)}`, windMeterPct(top.wind.quality, top.wind.speed), ['Blown out', 'Choppy', 'Textured', 'Clean', 'Glassy']),
      meterRow(result.usedRealTide ? 'Tide movement' : 'Tide movement (estimate)', `${tideLabel(top.tide, top.tideDirection)} &middot; turns ${top.tideTime}`, tideMeterPct(top.tide, top.tideDirection), ['Low', 'Rising', 'Mid', 'Filling', 'High']),
      meterRow('Water temp', `${top.waterTemp}&deg;C &middot; ${result.wetsuit.suit}`, waterTempMeterPct(top.waterTemp), ['Cold', 'Cool', 'Mild', 'Warm', 'Hot'])
    ].join('');

    const alternates = result.ranked.slice(0, 5).map(function (entry) {
      const s = entry.spot;
      const isTop = s.name === top.name;
      return `
        <div class="spot-row${isTop ? ' is-top' : ''}">
          <div>
            <div class="spot-name">${escapeHtml(s.name)}${isTop ? ' — recommended' : ''}</div>
            <div class="spot-meta">${formatMinutes(s.minutes)} away &middot; ${skillLabel(s.difficulty)} &middot; ${s.swell.height}m swell</div>
          </div>
          <div class="spot-row-actions">
            ${starButton(s.name, favSet.indexOf(s.name) !== -1)}
            ${directionsLink(s)}
            ${guideLink(s)}
            <span class="badge ${s.wind.quality === 'onshore' ? 'badge-warn' : 'badge-good'}">${windQualityLabel(s.wind.quality)}</span>
          </div>
        </div>`;
    }).join('');

    const warningsHtml = hasWarnings ? `
      <div class="report report-warning">
        <strong>Before you paddle out</strong>
        ${result.warnings.map(function (w) { return `<p style="margin:0.4rem 0 0; color:var(--ink-soft); font-size:0.92rem;">${w}</p>`; }).join('')}
      </div>` : '';

    const localKnowledgeHtml = (top.hazards && top.hazards.length) ? `
      <div class="report report-warning">
        <strong>Local knowledge</strong>
        ${top.hazards.map(function (h) { return `<p style="margin:0.4rem 0 0; color:var(--ink-soft); font-size:0.92rem;">${escapeHtml(h)}</p>`; }).join('')}
      </div>` : '';

    const cleanNote = input.cleanOnly ? (result.cleanFallback ? `
      <div class="report-note" style="margin-bottom:1.5rem;">
        <div>No spots near you had clean conditions at that time, so we've shown the best of what's available instead. Try a different day or time for cleaner options.</div>
      </div>` : `
      <div class="report-note" style="margin-bottom:1.5rem; border-color:var(--good);">
        <div>Showing clean conditions only &mdash; light or offshore wind.</div>
      </div>`) : '';

    const fallbackNote = result.usedFallback ? `
      <div class="report-note">
        <div>No spots were within ${input.maxTravel} minutes, so we've shown the closest options instead — try increasing your travel distance for more choice.</div>
      </div>` : '';

    const liveDataNote = !result.usedLiveData ? `
      <div class="report-note">
        <div>Live conditions were unavailable right now, so we've shown a reasonable estimate instead.</div>
      </div>` : '';

    const fallbackLocationNote = result.usedFallbackLocation ? `
      <div class="report-note">
        <div>We couldn't pin down your exact location, so distances shown are approximate.</div>
      </div>` : '';

    const routingEstimateNote = (!result.usedRealRouting && !result.usedFallbackLocation) ? `
      <div class="report-note">
        <div>Travel times are an estimate based on straight-line distance, not real driving directions.</div>
      </div>` : '';

    const checkIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>';
    const reasons = result.matchReasons;
    const checklistItems = [
      `<strong>${formatMinutes(top.minutes)} away</strong> — ${result.usedFallback ? 'closest option we found' : `within your ${input.maxTravel} minute limit`}`
    ];
    if (reasons.skillMatch) checklistItems.push(`Matches your ${skillLabel(input.skill)} level`);
    if (reasons.windOffshore) checklistItems.push('Wind is offshore right now — clean, not choppy');
    if (reasons.waveTypeMatch) checklistItems.push(`${top.swell.height}m swell — right in the "${waveTypeText}" range you asked for`);
    if (reasons.bestTimeMatch) checklistItems.push(`Good around ${formatHour(input.preferredHour)}, your preferred time`);
    const checklistHtml = `<div class="checklist">${checklistItems.map(function (item) {
      return `<div class="check-row">${checkIcon}<div>${item}</div></div>`;
    }).join('')}</div>`;

    const buoyNote = top.buoyVerified ? `
      <div class="report-note" style="border-color:var(--good);">
        <div><strong>Swell verified by a real buoy.</strong> The ${escapeHtml(top.buoyVerified.name)} wave buoy, ${top.buoyVerified.distanceKm}km away, measured this height and period directly just now — not modelled.</div>
      </div>` : '';

    const directionsHtml = `
      <div class="form-actions" style="justify-content:flex-start; margin-top:1.25rem; flex-wrap:wrap; gap:0.75rem;">
        <a class="btn btn-secondary" href="${window.Wave4Me.googleMapsUrl(top)}" target="_blank" rel="noopener">${directionsIconSvg} Get directions</a>
        <a class="btn btn-secondary" href="spot-guide.html?name=${encodeURIComponent(top.name)}">View full guide &rarr;</a>
      </div>`;

    resultsSection.innerHTML = `
      <div class="report">
        <div class="report-head">
          <div>
            <p class="report-spot">${escapeHtml(top.name)}</p>
            <p class="report-when">${dayLabel(input.dayOffset)} &middot; ${formatHour(input.preferredHour)} &middot; matched to your ${skillLabel(input.skill)} level${waveTypeText ? ' &middot; seeking ' + waveTypeText : ''}</p>
          </div>
          <div class="spot-row-actions">
            ${starButton(top.name, favSet.indexOf(top.name) !== -1)}
            <span class="badge ${badgeClass}">${badgeText}</span>
          </div>
        </div>

        ${checklistHtml}

        <div class="meter-stack">${meters}</div>

        ${buoyNote}
        ${directionsHtml}
      </div>

      ${warningsHtml}
      ${localKnowledgeHtml}
      ${liveDataNote}
      ${cleanNote}
      ${fallbackLocationNote}
      ${routingEstimateNote}
      ${fallbackNote}

      <div class="section-head" style="margin-top:2.5rem;">
        <span class="section-eyebrow">Gear for today</span>
        <h2 class="section-title" style="font-size:1.3rem;">Board, wax &amp; wetsuit</h2>
      </div>
      <div class="gear-grid">
        <div class="gear-card">
          <h4>Board — ${result.board.lengthFt}' ${result.board.type}</h4>
          <p>${result.board.note}</p>
        </div>
        <div class="gear-card">
          <h4>Wax — ${result.wax.band}</h4>
          <p>${result.wax.note}</p>
        </div>
        <div class="gear-card">
          <h4>Wetsuit — ${result.wetsuit.suit}</h4>
          <p>${result.wetsuit.note}</p>
        </div>
      </div>

      <div class="section-head" style="margin-top:2.5rem;">
        <span class="section-eyebrow">Other options nearby</span>
        <h2 class="section-title" style="font-size:1.3rem;">Within ${input.maxTravel} minutes</h2>
      </div>
      <div class="spot-list">${alternates}</div>

      <p style="color:var(--ink-soft); font-size:0.82rem; margin-top:2rem;">
        Swell, wind, and water temp are live from open marine and weather data sources.${result.usedRealRouting ? ' Travel times are real driving directions.' : ''}
      </p>

      <div class="form-actions" style="justify-content:flex-start; margin-top:1.5rem; flex-wrap:wrap; gap:0.75rem;">
        <button type="button" class="btn btn-secondary" id="editAnswersBtn">Adjust my preferences</button>
        ${(window.Wave4Me && window.Wave4Me.db && window.Wave4Me.db.isConfigured()) ? '<button type="button" class="btn btn-secondary" id="saveDefaultsBtn">Save as my defaults</button>' : ''}
      </div>
      <span class="error-text" id="saveDefaultsMsg"></span>
    `;

    wireStarButtons(resultsSection);

    document.getElementById('editAnswersBtn').addEventListener('click', function () {
      resultsSection.style.display = 'none';
      formChrome.style.display = '';
      form.style.display = '';
      pageTitle.textContent = FORM_TITLE;
      pageLede.textContent = FORM_LEDE;
      window.scrollTo({ top: form.offsetTop - 100, behavior: 'smooth' });
    });

    const saveDefaultsBtn = document.getElementById('saveDefaultsBtn');
    if (saveDefaultsBtn) {
      saveDefaultsBtn.addEventListener('click', async function () {
        const msg = document.getElementById('saveDefaultsMsg');
        msg.style.color = '';
        msg.textContent = 'Saving…';
        const res = await window.Wave4Me.db.saveProfile({
          skill: input.skill,
          wave_type: input.waveTypes && input.waveTypes.length ? input.waveTypes.join(',') : 'any',
          boards: input.boards,
          max_travel: input.maxTravel,
          preferred_hour: input.preferredHour,
          home_location_label: input.location
        });
        if (res.error) {
          msg.textContent = res.error.message || 'Could not save — try again.';
          return;
        }
        msg.style.color = 'var(--good)';
        msg.textContent = 'Saved as your defaults.';
      });
    }
  }

  form.addEventListener('submit', async function (e) {
    e.preventDefault();
    if (!validateStep(3)) return;
    const input = collectInput();

    const db = window.Wave4Me.db;

    formChrome.style.display = 'none';
    form.style.display = 'none';
    resultsSection.style.display = '';
    pageTitle.textContent = 'Finding your wave…';
    pageLede.textContent = 'Checking live swell, wind, and water temp for spots near you.';
    resultsSection.innerHTML = `
      <div class="report-note">
        <div><strong>Finding your wave…</strong> Checking live swell, wind, and water temp for spots near you.</div>
      </div>`;
    window.scrollTo({ top: resultsSection.offsetTop - 100, behavior: 'smooth' });

    const result = await window.Wave4Me.recommend(input);
    const favorites = (db && db.isConfigured()) ? await db.getFavorites() : [];
    pageTitle.textContent = 'Here are your recommendations';
    pageLede.textContent = `Matched to your ${skillLabel(input.skill)} level and where you told us you'd like to surf.`;
    renderResults(result, input, favorites);
  });

  showStep(currentStep);
})();
