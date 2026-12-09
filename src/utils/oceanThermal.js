// src/utils/oceanThermal.js

export const CYCLONE_FUEL_THRESHOLD_C = 26.5;

// In-memory session cache keyed by storm.id
const stormSstCache = new Map();

// Cache live point & corridor lookups for 15 minutes
const livePointSstCache = new Map();
const futureCorridorCache = new Map();
const LIVE_CACHE_TTL_MS = 15 * 60 * 1000;
const METERS_PER_DEG_LAT = 111320;

/**
 * Fetches daily mean Sea Surface Temperature (°C) along a historical storm's track
 * using a single batched Open-Meteo Marine request (1 sample per UTC day).
 */
export async function fetchStormTrackSST(storm) {
  if (!storm || !storm.id || !Array.isArray(storm.segments)) return null;

  if (stormSstCache.has(storm.id)) {
    return stormSstCache.get(storm.id);
  }

  const dailySamples = [];
  const seenDays = new Set();

  storm.segments.forEach((seg) => {
    (seg.coordinates || []).forEach((c) => {
      const dateStr = c[3] !== undefined ? c[3] : seg.startDate;
      if (!dateStr) return;
      const isoDay = new Date(dateStr).toISOString().slice(0, 10);
      if (!seenDays.has(isoDay)) {
        seenDays.add(isoDay);
        const lng = c[1] > 180 ? c[1] - 360 : c[1];
        dailySamples.push({
          isoDay,
          lat: Number(c[0]).toFixed(2),
          lng: Number(lng).toFixed(2)
        });
      }
    });
  });

  if (dailySamples.length === 0) return null;

  const startDate = dailySamples[0].isoDay;
  const endDate = dailySamples[dailySamples.length - 1].isoDay;
  const lats = dailySamples.map((s) => s.lat).join(',');
  const lngs = dailySamples.map((s) => s.lng).join(',');

  const url =
    `https://marine-api.open-meteo.com/v1/marine?latitude=${lats}&longitude=${lngs}` +
    `&daily=sea_surface_temperature_mean&start_date=${startDate}&end_date=${endDate}`;

  const res = await fetch(url);
  if (!res.ok) throw new Error(`Open-Meteo Marine HTTP ${res.status}`);

  const data = await res.json();
  const locations = Array.isArray(data) ? data : [data];

  const sstByDay = {};
  dailySamples.forEach((sample, idx) => {
    const loc = locations[idx];
    const dayIdx = loc?.daily?.time?.indexOf(sample.isoDay) ?? -1;
    const val = dayIdx >= 0 ? loc.daily.sea_surface_temperature_mean?.[dayIdx] : null;
    if (typeof val === 'number' && !Number.isNaN(val)) {
      sstByDay[sample.isoDay] = val;
    }
  });

  stormSstCache.set(storm.id, sstByDay);
  return sstByDay;
}

/**
 * Looks up SST (°C) for a given ISO timestamp string from a storm's daily SST map.
 */
export function getSSTForDate(sstByDay, dateStr) {
  if (!sstByDay || !dateStr) return null;
  const isoDay = new Date(dateStr).toISOString().slice(0, 10);
  return typeof sstByDay[isoDay] === 'number' ? sstByDay[isoDay] : null;
}

/**
 * Fetches current Sea Surface Temperature (°C) at a single active storm coordinate.
 */
export async function fetchLivePointSST(lat, lng) {
  const numLat = parseFloat(lat);
  let numLng = parseFloat(lng);
  if (Number.isNaN(numLat) || Number.isNaN(numLng)) return null;

  if (numLng > 180) numLng -= 360;
  if (numLng < -180) numLng += 360;

  const key = `${numLat.toFixed(2)},${numLng.toFixed(2)}`;
  const cached = livePointSstCache.get(key);
  if (cached && Date.now() - cached.ts < LIVE_CACHE_TTL_MS) {
    return cached.sst;
  }

  const url =
    `https://marine-api.open-meteo.com/v1/marine?latitude=${numLat.toFixed(2)}` +
    `&longitude=${numLng.toFixed(2)}&current=sea_surface_temperature`;

  const res = await fetch(url);
  if (!res.ok) throw new Error(`Open-Meteo Live Marine HTTP ${res.status}`);

  const data = await res.json();
  const sst = data?.current?.sea_surface_temperature;
  if (typeof sst === 'number' && !Number.isNaN(sst)) {
    livePointSstCache.set(key, { sst, ts: Date.now() });
    return sst;
  }

  return null;
}

function lerpHex(hexA, hexB, t) {
  const clamped = Math.max(0, Math.min(1, t));
  const a = parseInt(hexA.slice(1), 16);
  const b = parseInt(hexB.slice(1), 16);
  const r = Math.round(((a >> 16) & 255) + (((b >> 16) & 255) - ((a >> 16) & 255)) * clamped);
  const g = Math.round(((a >> 8) & 255) + (((b >> 8) & 255) - ((a >> 8) & 255)) * clamped);
  const bl = Math.round((a & 255) + ((b & 255) - (a & 255)) * clamped);
  return `#${((1 << 24) + (r << 16) + (g << 8) + bl).toString(16).slice(1)}`;
}

/**
 * Smoothly interpolates RGB color along SST with clear separation between
 * yellow (marginal), orange (strong), and deep crimson (peak) fuel zones.
 */
function getSmoothThermalColor(sst) {
  if (sst < CYCLONE_FUEL_THRESHOLD_C) {
    // Cool water (< 26.5°C): Deep blue (24.0°C) -> Sky blue (26.4°C)
    const t = (sst - 24.0) / (CYCLONE_FUEL_THRESHOLD_C - 24.0);
    return lerpHex('#1d4ed8', '#38bdf8', t);
  }
  if (sst < 27.5) {
    // Marginal fuel (26.5°C -> 27.5°C): Bright lemon yellow -> Vivid orange
    const t = (sst - CYCLONE_FUEL_THRESHOLD_C) / (27.5 - CYCLONE_FUEL_THRESHOLD_C);
    return lerpHex('#facc15', '#f97316', t);
  }
  if (sst < 28.5) {
    // Strong to peak fuel (27.5°C -> 28.5°C): Vivid orange -> Crimson red
    const t = (sst - 27.5) / (28.5 - 27.5);
    return lerpHex('#f97316', '#dc2626', t);
  }
  // Extreme fuel (>= 28.5°C): Crimson -> Deep carmine
  const t = (sst - 28.5) / (29.5 - 28.5);
  return lerpHex('#dc2626', '#991b1b', t);
}

/**
 * Subdivides a sparse forecast polyline into evenly spaced sample points (~0.4° apart,
 * capped at maxSamples) for smooth gradient transitions along the path.
 */
function resampleTrackPoints(trackPoints, maxSamples = 36) {
  const clean = trackPoints
    .map((p) => {
      let lng = parseFloat(p.lng);
      if (lng > 180) lng -= 360;
      if (lng < -180) lng += 360;
      return { lat: parseFloat(p.lat), lng };
    })
    .filter((p) => !Number.isNaN(p.lat) && !Number.isNaN(p.lng));

  if (clean.length < 2) return clean;

  const cumDist = [0];
  for (let i = 1; i < clean.length; i++) {
    let dLng = clean[i].lng - clean[i - 1].lng;
    if (dLng > 180) dLng -= 360;
    if (dLng < -180) dLng += 360;
    const dLat = clean[i].lat - clean[i - 1].lat;
    cumDist.push(cumDist[i - 1] + Math.hypot(dLat, dLng));
  }

  const totalDeg = cumDist[cumDist.length - 1];
  if (totalDeg <= 0) return clean;

  const targetSteps = Math.min(maxSamples - 1, Math.max(clean.length - 1, Math.round(totalDeg / 0.4)));
  const stepDeg = totalDeg / targetSteps;
  const sampled = [clean[0]];

  let segIdx = 1;
  for (let s = 1; s < targetSteps; s++) {
    const target = s * stepDeg;
    while (segIdx < cumDist.length - 1 && cumDist[segIdx] < target) {
      segIdx++;
    }
    const prevD = cumDist[segIdx - 1];
    const nextD = cumDist[segIdx];
    const span = nextD - prevD;
    const t = span > 0 ? (target - prevD) / span : 0;

    const a = clean[segIdx - 1];
    const b = clean[segIdx];
    let dLng = b.lng - a.lng;
    if (dLng > 180) dLng -= 360;
    if (dLng < -180) dLng += 360;

    let lng = a.lng + dLng * t;
    if (lng > 180) lng -= 360;
    if (lng < -180) lng += 360;

    sampled.push({
      lat: a.lat + (b.lat - a.lat) * t,
      lng
    });
  }

  sampled.push(clean[clean.length - 1]);
  return sampled;
}

function buildEndCapPoints(center, axialDir, normalDir, halfWidthMeters, isStartCap) {
  const mPerDegLng = METERS_PER_DEG_LAT * Math.max(0.2, Math.cos((center.lat * Math.PI) / 180));
  const steps = 6;
  const pts = [];

  // Start cap sweeps from -90° (rightEdge) through 0° (nose) to +90° (leftEdge)
  // End cap sweeps from +90° (leftEdge) through 0° (tail) to -90° (rightEdge)
  for (let s = 1; s < steps; s++) {
    const frac = s / steps;
    const theta = isStartCap
      ? -Math.PI / 2 + frac * Math.PI
      : Math.PI / 2 - frac * Math.PI;

    const ax = Math.cos(theta) * halfWidthMeters;
    const nm = Math.sin(theta) * halfWidthMeters;

    const eastMeters = ax * axialDir.x + nm * normalDir.x;
    const northMeters = ax * axialDir.y + nm * normalDir.y;

    pts.push({
      lat: center.lat + northMeters / METERS_PER_DEG_LAT,
      lng: center.lng + eastMeters / mPerDegLng
    });
  }

  return pts;
}

/**
 * Fetches current SST (°C) along an active storm's resampled forecast track points
 * and returns seamless gradient slices plus a single rounded outer perimeter polygon.
 */
export async function fetchFutureThermalCorridor(trackPoints, halfWidthKm = 85) {
  if (!Array.isArray(trackPoints) || trackPoints.length < 2) return { slices: [], outline: [] };

  const pts = resampleTrackPoints(trackPoints, 36);
  if (pts.length < 2) return { slices: [], outline: [] };

  const cacheKey = `${halfWidthKm}|` + pts.map((p) => `${p.lat.toFixed(2)},${p.lng.toFixed(2)}`).join(';');
  const cached = futureCorridorCache.get(cacheKey);
  if (cached && Date.now() - cached.ts < LIVE_CACHE_TTL_MS) {
    return cached.corridor;
  }

  const lats = pts.map((p) => p.lat.toFixed(2)).join(',');
  const lngs = pts.map((p) => p.lng.toFixed(2)).join(',');
  const url =
    `https://marine-api.open-meteo.com/v1/marine?latitude=${lats}&longitude=${lngs}` +
    `&current=sea_surface_temperature`;

  const res = await fetch(url);
  if (!res.ok) throw new Error(`Open-Meteo Future Corridor HTTP ${res.status}`);

  const data = await res.json();
  const list = Array.isArray(data) ? data : [data];

  const enrichedPts = pts.map((p, idx) => ({
    ...p,
    sst: list[idx]?.current?.sea_surface_temperature ?? null
  }));

  const halfWidthMeters = halfWidthKm * 1000;
  const leftEdge = [];
  const rightEdge = [];
  const tangents = [];
  const normals = [];
  let lastTangent = { x: 1, y: 0 };
  let lastNormal = { x: 0, y: 1 };

  for (let i = 0; i < enrichedPts.length; i++) {
    const curr = enrichedPts[i];
    const prev = enrichedPts[Math.max(0, i - 1)];
    const next = enrichedPts[Math.min(enrichedPts.length - 1, i + 1)];

    let dLngDeg = next.lng - prev.lng;
    if (dLngDeg > 180) dLngDeg -= 360;
    if (dLngDeg < -180) dLngDeg += 360;

    const mPerDegLng = METERS_PER_DEG_LAT * Math.max(0.2, Math.cos((curr.lat * Math.PI) / 180));
    const dx = dLngDeg * mPerDegLng;
    const dy = (next.lat - prev.lat) * METERS_PER_DEG_LAT;
    const len = Math.hypot(dx, dy);

    if (len > 0) {
      lastTangent = { x: dx / len, y: dy / len };
      lastNormal = { x: -dy / len, y: dx / len };
    }

    tangents.push(lastTangent);
    normals.push(lastNormal);

    const dLat = (lastNormal.y * halfWidthMeters) / METERS_PER_DEG_LAT;
    const dLng = (lastNormal.x * halfWidthMeters) / mPerDegLng;

    leftEdge.push({ lat: curr.lat + dLat, lng: curr.lng + dLng });
    rightEdge.push({ lat: curr.lat - dLat, lng: curr.lng - dLng });
  }

  const lastIdx = enrichedPts.length - 1;
  const startCap = buildEndCapPoints(
    enrichedPts[0],
    { x: -tangents[0].x, y: -tangents[0].y },
    normals[0],
    halfWidthMeters,
    true
  );
  const endCap = buildEndCapPoints(
    enrichedPts[lastIdx],
    tangents[lastIdx],
    normals[lastIdx],
    halfWidthMeters,
    false
  );

  const slices = [];
  for (let i = 0; i < lastIdx; i++) {
    const a = enrichedPts[i];
    const b = enrichedPts[i + 1];
    const validTemps = [a.sst, b.sst].filter((v) => typeof v === 'number' && !Number.isNaN(v));
    if (validTemps.length === 0) continue;

    const legAvgSst = validTemps.reduce((sum, v) => sum + v, 0) / validTemps.length;
    const fillColor = getSmoothThermalColor(legAvgSst);

    let slicePath = [leftEdge[i], leftEdge[i + 1], rightEdge[i + 1], rightEdge[i]];
    if (i === 0) {
      slicePath = [...startCap, leftEdge[0], leftEdge[1], rightEdge[1], rightEdge[0]];
    } else if (i === lastIdx - 1) {
      slicePath = [leftEdge[i], leftEdge[i + 1], ...endCap, rightEdge[i + 1], rightEdge[i]];
    }

    slices.push({
      path: slicePath,
      fillColor,
      avgSst: legAvgSst,
      isFuel: legAvgSst >= CYCLONE_FUEL_THRESHOLD_C
    });
  }

  const outline = [
    ...startCap,
    ...leftEdge,
    ...endCap,
    ...rightEdge.slice().reverse()
  ];

  const corridor = { slices, outline };
  futureCorridorCache.set(cacheKey, { corridor, ts: Date.now() });
  return corridor;
}
