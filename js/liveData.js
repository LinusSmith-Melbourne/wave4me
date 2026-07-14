/*
 * All external I/O for Phase 2 lives here — geocoding, live marine/wind
 * data, and the wind-direction-to-shore classification. recommendations.js
 * stays focused on scoring and never touches the network directly.
 */
(function () {
  function haversineKm(lat1, lon1, lat2, lon2) {
    const R = 6371;
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = Math.sin(dLat / 2) ** 2 +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLon / 2) ** 2;
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  function googleMapsUrl(spot) {
    return `https://www.google.com/maps/dir/?api=1&destination=${spot.lat},${spot.lon}&destination_place_id=&travelmode=driving`;
  }

  function estimateMinutes(km) {
    // Straight-line distance converted to a rough driving-time estimate.
    // Used for the initial candidate-pool filter, and as a fallback when
    // real routing (below) is unavailable or unconfigured.
    return Math.round((km / 55) * 60 + 5);
  }

  // SETUP REQUIRED for real driving-time routing: create a free Mapbox
  // account at mapbox.com, then paste your default public token below.
  // Mapbox tokens are meant to be public client-side, like the Supabase
  // anon key — restrict it by URL in the Mapbox dashboard once there's a
  // real domain. Until set, the site falls back to the heuristic above.
  const MAPBOX_ACCESS_TOKEN = 'pk.eyJ1IjoibGludXM2NzY3IiwiYSI6ImNtcml3bjFkbTI2cHMzMW9kc2tydXZncHcifQ.lUE7cM7oYFSCL8qTiMuALg';

  function isMapboxConfigured() {
    return MAPBOX_ACCESS_TOKEN !== 'YOUR_MAPBOX_ACCESS_TOKEN' && !!MAPBOX_ACCESS_TOKEN;
  }

  async function fetchRealMinutes(userCoords, spots) {
    if (!userCoords || !isMapboxConfigured() || !spots.length) return null;
    try {
      const results = await Promise.all(spots.map(function (spot) {
        const url = `https://api.mapbox.com/directions/v5/mapbox/driving/${userCoords.lon},${userCoords.lat};${spot.lon},${spot.lat}?access_token=${MAPBOX_ACCESS_TOKEN}`;
        return fetch(url)
          .then(function (res) { return res.ok ? res.json() : null; })
          .catch(function () { return null; });
      }));
      const map = new Map();
      spots.forEach(function (spot, i) {
        const data = results[i];
        if (data && data.routes && data.routes[0]) {
          map.set(spot.name, Math.round(data.routes[0].duration / 60));
        }
      });
      return map.size ? map : null;
    } catch (e) {
      return null;
    }
  }

  async function geocodeLocation(text) {
    if (!text) return null;
    try {
      const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=au&q=${encodeURIComponent(text)}`;
      const res = await fetch(url, { headers: { Accept: 'application/json' } });
      if (!res.ok) return null;
      const data = await res.json();
      if (!data || !data.length) return null;
      return { lat: parseFloat(data[0].lat), lon: parseFloat(data[0].lon) };
    } catch (e) {
      return null;
    }
  }

  function classifyWind(windDirDeg, coastBearingDeg) {
    const offshoreSourceDir = (coastBearingDeg + 180) % 360;
    let diff = Math.abs(windDirDeg - offshoreSourceDir) % 360;
    if (diff > 180) diff = 360 - diff;
    if (diff <= 45) return 'offshore';
    if (diff >= 135) return 'onshore';
    return 'cross';
  }

  function degToCompass(deg) {
    const dirs = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
    return dirs[Math.round(deg / 22.5) % 16];
  }

  function hashSeed(str) {
    let h = 0;
    for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) >>> 0;
    return h;
  }

  function simulatedConditionsFor(spot) {
    const h = hashSeed(spot.name);
    const height = 0.5 + (h % 200) / 100;
    const period = 8 + (h % 7);
    const windSpeed = 4 + (h % 14);
    const windDir = h % 360;
    const waterTemp = 16 + (h % 10);
    return {
      swell: { height: Math.round(height * 10) / 10, period },
      wind: { speed: windSpeed, dir: degToCompass(windDir), quality: classifyWind(windDir, spot.coastBearing) },
      waterTemp,
      buoyVerified: null
    };
  }

  function hourIndexForTarget(timeArr, dayOffset, targetHour) {
    const target = new Date();
    target.setDate(target.getDate() + dayOffset);
    const pad = function (n) { return String(n).padStart(2, '0'); };
    const key = `${target.getFullYear()}-${pad(target.getMonth() + 1)}-${pad(target.getDate())}T${pad(targetHour)}:00`;
    const idx = timeArr.indexOf(key);
    return idx !== -1 ? idx : 0;
  }

  // Real BOM/state-agency wave buoy network, via the Australian Ocean Data
  // Network's public WFS (no key, CORS-open). Buoys measure current
  // conditions only — never a forecast — so this only ever applies when the
  // request is genuinely for "right now", not a future day/hour.
  const BUOY_WFS_URL = 'https://geoserver-123.aodn.org.au/geoserver/ows';
  const BUOY_MAX_KM = 25;
  const BUOY_MAX_AGE_HOURS = 3;

  function isRequestForNow(dayOffset, preferredHour) {
    if (dayOffset !== 0) return false;
    return Math.abs(preferredHour - new Date().getHours()) <= 2;
  }

  async function fetchBuoyReadings() {
    try {
      const cutoff = new Date(Date.now() - BUOY_MAX_AGE_HOURS * 3600 * 1000).toISOString().replace(/\.\d+Z$/, 'Z');
      const cql = encodeURIComponent(`TIME > '${cutoff}'`);
      const url = `${BUOY_WFS_URL}?service=WFS&version=2.0.0&request=GetFeature&typeName=aodn:aodn_wave_nrt_v2_timeseries_data&outputFormat=application/json&count=1000&sortBy=TIME+D&CQL_FILTER=${cql}`;
      const res = await fetch(url);
      if (!res.ok) return [];
      const data = await res.json();
      const seen = new Map();
      (data.features || []).forEach(function (f) {
        const p = f.properties;
        if (!p || seen.has(p.site_name)) return; // rows are sorted newest-first, so first hit per site is the latest
        const height = p.WSSH != null ? p.WSSH : p.WHTH;
        if (height == null) return;
        seen.set(p.site_name, {
          name: p.site_name,
          lat: p.LATITUDE,
          lon: p.LONGITUDE,
          time: p.TIME,
          height: height,
          period: (p.WPPE && p.WPPE > 0) ? p.WPPE : null
        });
      });
      return Array.from(seen.values());
    } catch (e) {
      return [];
    }
  }

  function findNearbyBuoy(spot, buoys) {
    let best = null;
    let bestDist = Infinity;
    buoys.forEach(function (b) {
      const d = haversineKm(spot.lat, spot.lon, b.lat, b.lon);
      if (d < bestDist) { bestDist = d; best = b; }
    });
    if (best && bestDist <= BUOY_MAX_KM) {
      return { name: best.name, distanceKm: Math.round(bestDist * 10) / 10, height: best.height, period: best.period };
    }
    return null;
  }

  async function fetchLiveConditions(spots, dayOffset, preferredHour) {
    if (!spots.length) return { data: new Map(), usedLiveData: true };
    try {
      const lats = spots.map(function (s) { return s.lat; }).join(',');
      const lons = spots.map(function (s) { return s.lon; }).join(',');
      const marineUrl = `https://marine-api.open-meteo.com/v1/marine?latitude=${lats}&longitude=${lons}&hourly=wave_height,wave_period,sea_surface_temperature&forecast_days=7&timezone=auto`;
      const windUrl = `https://api.open-meteo.com/v1/forecast?latitude=${lats}&longitude=${lons}&hourly=wind_speed_10m,wind_direction_10m&wind_speed_unit=kn&forecast_days=7&timezone=auto`;
      const wantsBuoys = isRequestForNow(dayOffset, preferredHour);

      const [marineRes, windRes, buoys] = await Promise.all([
        fetch(marineUrl),
        fetch(windUrl),
        wantsBuoys ? fetchBuoyReadings() : Promise.resolve([])
      ]);
      if (!marineRes.ok || !windRes.ok) throw new Error('Open-Meteo request failed');
      const marineData = await marineRes.json();
      const windData = await windRes.json();

      const marineArr = Array.isArray(marineData) ? marineData : [marineData];
      const windArr = Array.isArray(windData) ? windData : [windData];

      const dataMap = new Map();
      spots.forEach(function (spot, i) {
        const m = marineArr[i];
        const w = windArr[i];
        const mIdx = hourIndexForTarget(m.hourly.time, dayOffset, preferredHour);
        const wIdx = hourIndexForTarget(w.hourly.time, dayOffset, preferredHour);
        let height = m.hourly.wave_height[mIdx];
        let period = m.hourly.wave_period[mIdx];
        const waterTemp = m.hourly.sea_surface_temperature[mIdx];
        const windSpeed = w.hourly.wind_speed_10m[wIdx];
        const windDir = w.hourly.wind_direction_10m[wIdx];

        let buoyVerified = null;
        if (buoys.length) {
          const nearby = findNearbyBuoy(spot, buoys);
          if (nearby) {
            height = nearby.height;
            if (nearby.period) period = nearby.period;
            buoyVerified = { name: nearby.name, distanceKm: nearby.distanceKm };
          }
        }

        dataMap.set(spot.name, {
          swell: { height: Math.round(height * 10) / 10, period: Math.round(period) },
          wind: { speed: Math.round(windSpeed), dir: degToCompass(windDir), quality: classifyWind(windDir, spot.coastBearing) },
          waterTemp: Math.round(waterTemp),
          buoyVerified: buoyVerified
        });
      });
      return { data: dataMap, usedLiveData: true };
    } catch (e) {
      const dataMap = new Map();
      spots.forEach(function (spot) { dataMap.set(spot.name, simulatedConditionsFor(spot)); });
      return { data: dataMap, usedLiveData: false };
    }
  }

  // Real tide predictions (WorldTides, proxied through a Supabase Edge
  // Function since the API key is metered/paid and must stay server-side).
  // Only ever called for the single top-recommended spot — the alternates
  // list has never shown tide. Falls back to the simulated estimate in
  // recommendations.js if Supabase isn't configured, the function call
  // fails, or WorldTides errors.
  async function fetchRealTide(spot, dayOffset, preferredHour) {
    const db = window.Wave4Me && window.Wave4Me.db;
    if (!db || !db.isConfigured()) return null;
    try {
      const targetBase = new Date();
      targetBase.setDate(targetBase.getDate() + dayOffset);
      targetBase.setHours(preferredHour, 0, 0, 0);
      const pad = function (n) { return String(n).padStart(2, '0'); };
      const dateStr = `${targetBase.getFullYear()}-${pad(targetBase.getMonth() + 1)}-${pad(targetBase.getDate())}`;

      const result = await db.invokeFunction('get-tide', { lat: spot.lat, lon: spot.lon, date: dateStr });
      if (result.error || !result.data || !result.data.extremes || !result.data.extremes.length) return null;

      const targetTs = Math.floor(targetBase.getTime() / 1000);
      const sorted = result.data.extremes.slice().sort(function (a, b) { return a.dt - b.dt; });
      let prev = null;
      let next = null;
      sorted.forEach(function (e) {
        if (e.dt <= targetTs) prev = e;
        if (e.dt > targetTs && !next) next = e;
      });
      if (!prev || !next) return null;

      const cyclePos = (targetTs - prev.dt) / (next.dt - prev.dt);
      const towardHigh = next.type === 'High';
      const heightFraction = towardHigh
        ? (1 - Math.cos(cyclePos * Math.PI)) / 2
        : (1 + Math.cos(cyclePos * Math.PI)) / 2;
      let phase = 'mid';
      if (heightFraction < 0.3) phase = 'low';
      else if (heightFraction > 0.7) phase = 'high';

      const turnTime = new Date(next.dt * 1000);
      const tideTime = turnTime.toLocaleTimeString('en-AU', { hour: 'numeric', minute: '2-digit', hour12: true }).replace(' ', '').toLowerCase();

      return { phase: phase, direction: towardHigh ? 'rising' : 'falling', tideTime: tideTime };
    } catch (e) {
      return null;
    }
  }

  window.Wave4Me = window.Wave4Me || {};
  window.Wave4Me.haversineKm = haversineKm;
  window.Wave4Me.estimateMinutes = estimateMinutes;
  window.Wave4Me.googleMapsUrl = googleMapsUrl;
  window.Wave4Me.geocodeLocation = geocodeLocation;
  window.Wave4Me.classifyWind = classifyWind;
  window.Wave4Me.fetchLiveConditions = fetchLiveConditions;
  window.Wave4Me.isMapboxConfigured = isMapboxConfigured;
  window.Wave4Me.fetchRealMinutes = fetchRealMinutes;
  window.Wave4Me.fetchRealTide = fetchRealTide;
})();
