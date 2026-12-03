const seismicIconCache = {};

export function getAnimatedEarthquakeIcon(mag, hoursPassed, isPlayhead = false, google) {
  let magTier = 'S';
  if (mag >= 7.5) {
    magTier = 'X';
  } else if (mag >= 6.5) {
    magTier = 'L';
  } else if (mag >= 5.0) {
    magTier = 'M';
  }

  let ageTier = 'SETTLED';
  if (isPlayhead) {
    ageTier = 'PLAY';
  } else if (hoursPassed < 6) {
    ageTier = 'FRESH';
  } else if (hoursPassed < 24) {
    ageTier = 'RECENT';
  } else if (hoursPassed < 48) {
    ageTier = 'FADING';
  }

  const cacheKey = `${magTier}-${ageTier}`;
  if (google && seismicIconCache[cacheKey]) {
    return seismicIconCache[cacheKey];
  }

  const isAnimated = ageTier !== 'SETTLED';

  // Kinetic parameters driven by freshness / timeline playhead
  const kinetic = {
    PLAY:    { dur: '0.20s', amp: 1.15, waveDur: '0.80s', wavePush: 4.5, waveOp: 0.95 },
    FRESH:   { dur: '0.24s', amp: 1.00, waveDur: '0.95s', wavePush: 4.0, waveOp: 0.88 },
    RECENT:  { dur: '0.50s', amp: 0.55, waveDur: '1.75s', wavePush: 2.5, waveOp: 0.55 },
    FADING:  { dur: '1.15s', amp: 0.25, waveDur: '0s',    wavePush: 0,   waveOp: 0.30 },
    SETTLED: { dur: '0s',    amp: 0,    waveDur: '0s',    wavePush: 0,   waveOp: 0.25 }
  }[ageTier];

  // Combined base shear (horizontal jolt) + upper-story structural sway around ground pivot (0, 0)
  const buildingShake = (baseDx, maxDeg, dir = 1, durOffset = 0) => {
    if (!isAnimated || kinetic.amp === 0) return { jolt: '', sway: '' };
    const dx = (baseDx * kinetic.amp * dir).toFixed(2);
    const negDx = (-baseDx * kinetic.amp * dir).toFixed(2);
    const deg = (maxDeg * kinetic.amp * dir).toFixed(2);
    const negDeg = (-maxDeg * kinetic.amp * dir).toFixed(2);
    const dur = (parseFloat(kinetic.dur) + durOffset).toFixed(2);

    return {
      jolt: `<animateTransform attributeName="transform" type="translate" values="${negDx} 0; ${dx} 0; ${negDx} 0" dur="${dur}s" repeatCount="indefinite" />`,
      sway: `<animateTransform attributeName="transform" type="rotate" values="${negDeg} 0 0; ${deg} 0 0; ${negDeg} 0 0" dur="${dur}s" repeatCount="indefinite" />`
    };
  };

  // Outward lateral shake arcs (( )) flanking the building
  const lateralArc = (pathD, stroke, width, dir = 1, delay = 0) => {
    if (ageTier === 'SETTLED' || ageTier === 'FADING') {
      return `<path d="${pathD}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" opacity="${kinetic.waveOp}" />`;
    }
    const push = (kinetic.wavePush * dir).toFixed(2);
    return `
      <g opacity="0">
        <path d="${pathD}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" />
        <animateTransform attributeName="transform" type="translate" from="0 0" to="${push} 0" begin="${delay}s" dur="${kinetic.waveDur}" repeatCount="indefinite" />
        <animate attributeName="opacity" values="${kinetic.waveOp};0" begin="${delay}s" dur="${kinetic.waveDur}" repeatCount="indefinite" />
      </g>
    `;
  };

  let size = 28;
  let groundY = 24;
  let innerSvg = '';

  if (magTier === 'S') {
    // Tier 1 (M < 5.0): Green Pitched-Roof House
    size = 28;
    groundY = 24;
    const motion = buildingShake(1.4, 5.0, 1);
    innerSvg = `
      ${lateralArc('M -9,-11 A 9,9 0 0,0 -9,-2', '#22c55e', 1.4, -1, 0)}
      ${lateralArc('M 9,-11 A 9,9 0 0,1 9,-2', '#22c55e', 1.4, 1, 0)}

      <!-- Shaking House -->
      <g>
        ${motion.jolt}
        <g>
          ${motion.sway}
          <!-- House body -->
          <rect x="-5.5" y="-8.5" width="11" height="8.5" fill="#16a34a" stroke="#ffffff" stroke-width="1.1" />
          <!-- Pitched roof -->
          <polygon points="-7.2,-8.5 0,-14.5 7.2,-8.5" fill="#22c55e" stroke="#ffffff" stroke-width="1.1" stroke-linejoin="round" />
          <!-- Lit windows -->
          <rect x="-3.6" y="-6.2" width="2.5" height="2.6" fill="#fef08a" />
          <rect x="1.1" y="-6.2" width="2.5" height="2.6" fill="#fef08a" />
        </g>
      </g>

      <!-- Stationary Ground Line -->
      <line x1="-9.5" y1="0" x2="9.5" y2="0" stroke="#14532d" stroke-width="1.8" stroke-linecap="round" />
    `;
  } else if (magTier === 'M') {
    // Tier 2 (5.0 <= M < 6.5): Yellow 3-Story Mid-Rise Apartment / Office Block
    size = 38;
    groundY = 33;
    const motion = buildingShake(1.9, 5.5, 1);
    innerSvg = `
      ${lateralArc('M -11.5,-19 A 14,14 0 0,0 -11.5,-4', '#eab308', 1.6, -1, 0)}
      ${lateralArc('M 11.5,-19 A 14,14 0 0,1 11.5,-4', '#eab308', 1.6, 1, 0)}

      <!-- Shaking 3-Story Building -->
      <g>
        ${motion.jolt}
        <g>
          ${motion.sway}
          <!-- Main block -->
          <rect x="-6.8" y="-21" width="13.6" height="21" rx="0.8" fill="#ca8a04" stroke="#ffffff" stroke-width="1.2" />
          <!-- Roof cornice -->
          <rect x="-7.8" y="-22.6" width="15.6" height="2" fill="#facc15" stroke="#ffffff" stroke-width="0.9" />
          <!-- 3 stories of dark-slate windows for high contrast -->
          <rect x="-4.4" y="-18.5" width="3.2" height="3.2" fill="#1e293b" />
          <rect x="1.2" y="-18.5" width="3.2" height="3.2" fill="#1e293b" />
          <rect x="-4.4" y="-13.2" width="3.2" height="3.2" fill="#1e293b" />
          <rect x="1.2" y="-13.2" width="3.2" height="3.2" fill="#1e293b" />
          <rect x="-4.4" y="-7.9" width="3.2" height="3.2" fill="#1e293b" />
          <rect x="1.2" y="-7.9" width="3.2" height="3.2" fill="#1e293b" />
        </g>
      </g>

      <!-- Stationary Ground Line + Foundation Crack -->
      <line x1="-12.5" y1="0" x2="12.5" y2="0" stroke="#713f12" stroke-width="2" stroke-linecap="round" />
      <polyline points="-2,0 0.5,1.8 -1,3.2" fill="none" stroke="#eab308" stroke-width="1.2" stroke-linecap="round" />
    `;
  } else if (magTier === 'L') {
    // Tier 3 (6.5 <= M < 7.5): Red Stepped High-Rise Skyscraper
    size = 50;
    groundY = 44;
    const motion = buildingShake(2.3, 6.0, 1);
    const halfWave = (parseFloat(kinetic.waveDur) / 2 || 0).toFixed(2);
    innerSvg = `
      ${lateralArc('M -14.5,-28 A 20,20 0 0,0 -14.5,-6', '#dc2626', 1.8, -1, 0)}
      ${lateralArc('M 14.5,-28 A 20,20 0 0,1 14.5,-6', '#dc2626', 1.8, 1, 0)}
      ${ageTier === 'PLAY' || ageTier === 'FRESH' || ageTier === 'RECENT' ? `
        ${lateralArc('M -14.5,-28 A 20,20 0 0,0 -14.5,-6', '#f87171', 1.3, -1, halfWave)}
        ${lateralArc('M 14.5,-28 A 20,20 0 0,1 14.5,-6', '#f87171', 1.3, 1, halfWave)}
      ` : ''}

      <!-- Shaking Skyscraper -->
      <g>
        ${motion.jolt}
        <g>
          ${motion.sway}
          <!-- Spire -->
          <line x1="0" y1="-31" x2="0" y2="-36.5" stroke="#ffffff" stroke-width="1.4" stroke-linecap="round" />
          <!-- Upper stepped tier -->
          <rect x="-5.2" y="-31" width="10.4" height="9" fill="#ef4444" stroke="#ffffff" stroke-width="1.2" />
          <!-- Lower main shaft -->
          <rect x="-8" y="-22" width="16" height="22" fill="#dc2626" stroke="#ffffff" stroke-width="1.3" />
          <!-- Upper tier windows -->
          <rect x="-3.2" y="-28.8" width="2.4" height="2.6" fill="#fef08a" />
          <rect x="0.8" y="-28.8" width="2.4" height="2.6" fill="#fef08a" />
          <rect x="-3.2" y="-25" width="2.4" height="2.4" fill="#fef08a" />
          <rect x="0.8" y="-25" width="2.4" height="2.4" fill="#fef08a" />
          <!-- Main shaft windows (3 cols x 3 rows) -->
          <rect x="-5.6" y="-19.5" width="2.6" height="3" fill="#fef08a" />
          <rect x="-1.3" y="-19.5" width="2.6" height="3" fill="#fef08a" />
          <rect x="3.0" y="-19.5" width="2.6" height="3" fill="#fef08a" />
          <rect x="-5.6" y="-14.2" width="2.6" height="3" fill="#fef08a" />
          <rect x="-1.3" y="-14.2" width="2.6" height="3" fill="#fef08a" />
          <rect x="3.0" y="-14.2" width="2.6" height="3" fill="#fef08a" />
          <rect x="-5.6" y="-8.9" width="2.6" height="3" fill="#fef08a" />
          <rect x="-1.3" y="-8.9" width="2.6" height="3" fill="#fef08a" />
          <rect x="3.0" y="-8.9" width="2.6" height="3" fill="#fef08a" />
        </g>
      </g>

      <!-- Foundation Dust Puffs -->
      ${ageTier === 'PLAY' || ageTier === 'FRESH' ? `
        <circle cx="-10" cy="-1.5" r="2.2" fill="#cbd5e1" opacity="0.75">
          <animate attributeName="r" values="1.5;3.4;1.5" dur="${kinetic.waveDur}" repeatCount="indefinite" />
          <animate attributeName="opacity" values="0.8;0.15;0.8" dur="${kinetic.waveDur}" repeatCount="indefinite" />
        </circle>
        <circle cx="10" cy="-1.5" r="2.2" fill="#cbd5e1" opacity="0.75">
          <animate attributeName="r" values="1.5;3.4;1.5" dur="${kinetic.waveDur}" repeatCount="indefinite" />
          <animate attributeName="opacity" values="0.8;0.15;0.8" dur="${kinetic.waveDur}" repeatCount="indefinite" />
        </circle>
      ` : ''}

      <!-- Stationary Ground Line + Fault Crack -->
      <line x1="-16" y1="0" x2="16" y2="0" stroke="#7f1d1d" stroke-width="2.2" stroke-linecap="round" />
      <polyline points="-3,0 0,2.2 -1.8,4.2" fill="none" stroke="#dc2626" stroke-width="1.4" stroke-linecap="round" />
    `;
  } else {
    // Tier 4 (M >= 7.5): Black Twin-Tower Skyline Complex Swaying Out of Phase
    size = 64;
    groundY = 56;
    const tallMotion = buildingShake(2.6, 6.5, 1, 0);
    const shortMotion = buildingShake(2.4, 6.0, -1, 0.03);
    const thirdWave = (parseFloat(kinetic.waveDur) / 3 || 0).toFixed(2);
    const twoThirdWave = ((parseFloat(kinetic.waveDur) * 2) / 3 || 0).toFixed(2);
    innerSvg = `
      ${lateralArc('M -19,-38 A 27,27 0 0,0 -19,-8', '#0f172a', 2.1, -1, 0)}
      ${lateralArc('M 19,-38 A 27,27 0 0,1 19,-8', '#0f172a', 2.1, 1, 0)}
      ${ageTier === 'PLAY' || ageTier === 'FRESH' || ageTier === 'RECENT' ? `
        ${lateralArc('M -19,-38 A 27,27 0 0,0 -19,-8', '#334155', 1.6, -1, thirdWave)}
        ${lateralArc('M 19,-38 A 27,27 0 0,1 19,-8', '#334155', 1.6, 1, thirdWave)}
        ${lateralArc('M -19,-38 A 27,27 0 0,0 -19,-8', '#64748b', 1.3, -1, twoThirdWave)}
        ${lateralArc('M 19,-38 A 27,27 0 0,1 19,-8', '#64748b', 1.3, 1, twoThirdWave)}
      ` : ''}

      <!-- Secondary Right Tower (swaying out of phase for structural whiplash) -->
      <g>
        ${shortMotion.jolt}
        <g>
          ${shortMotion.sway}
          <rect x="2" y="-29" width="11.5" height="29" fill="#1e293b" stroke="#ffffff" stroke-width="1.3" />
          <rect x="4.2" y="-26" width="2.6" height="3.2" fill="#fef08a" />
          <rect x="8.6" y="-26" width="2.6" height="3.2" fill="#fef08a" />
          <rect x="4.2" y="-20" width="2.6" height="3.2" fill="#fef08a" />
          <rect x="8.6" y="-20" width="2.6" height="3.2" fill="#fef08a" />
          <rect x="4.2" y="-14" width="2.6" height="3.2" fill="#fef08a" />
          <rect x="8.6" y="-14" width="2.6" height="3.2" fill="#fef08a" />
          <rect x="4.2" y="-8" width="2.6" height="3.2" fill="#fef08a" />
          <rect x="8.6" y="-8" width="2.6" height="3.2" fill="#fef08a" />
        </g>
      </g>

      <!-- Primary Tall Skyscraper -->
      <g>
        ${tallMotion.jolt}
        <g>
          ${tallMotion.sway}
          <line x1="-4.5" y1="-41" x2="-4.5" y2="-48" stroke="#facc15" stroke-width="1.6" stroke-linecap="round" />
          <rect x="-11.5" y="-41" width="14" height="41" fill="#090d16" stroke="#ffffff" stroke-width="1.4" />
          <!-- 2 cols x 5 rows of glowing windows -->
          <rect x="-8.8" y="-37.5" width="3.2" height="3.6" fill="#fef08a" />
          <rect x="-3.4" y="-37.5" width="3.2" height="3.6" fill="#fef08a" />
          <rect x="-8.8" y="-31" width="3.2" height="3.6" fill="#fef08a" />
          <rect x="-3.4" y="-31" width="3.2" height="3.6" fill="#fef08a" />
          <rect x="-8.8" y="-24.5" width="3.2" height="3.6" fill="#fef08a" />
          <rect x="-3.4" y="-24.5" width="3.2" height="3.6" fill="#fef08a" />
          <rect x="-8.8" y="-18" width="3.2" height="3.6" fill="#fef08a" />
          <rect x="-3.4" y="-18" width="3.2" height="3.6" fill="#fef08a" />
          <rect x="-8.8" y="-11.5" width="3.2" height="3.6" fill="#fef08a" />
          <rect x="-3.4" y="-11.5" width="3.2" height="3.6" fill="#fef08a" />
        </g>
      </g>

      <!-- Foundation Dust Clouds -->
      ${ageTier === 'PLAY' || ageTier === 'FRESH' ? `
        <circle cx="-13.5" cy="-2" r="2.8" fill="#e2e8f0" opacity="0.8">
          <animate attributeName="r" values="1.8;4.4;1.8" dur="${kinetic.waveDur}" repeatCount="indefinite" />
          <animate attributeName="opacity" values="0.85;0.1;0.85" dur="${kinetic.waveDur}" repeatCount="indefinite" />
        </circle>
        <circle cx="15" cy="-2" r="2.8" fill="#e2e8f0" opacity="0.8">
          <animate attributeName="r" values="1.8;4.4;1.8" dur="${kinetic.waveDur}" repeatCount="indefinite" />
          <animate attributeName="opacity" values="0.85;0.1;0.85" dur="${kinetic.waveDur}" repeatCount="indefinite" />
        </circle>
      ` : ''}

      <!-- Stationary Ground Line + Deep Rupture Fissure -->
      <line x1="-21" y1="0" x2="21" y2="0" stroke="#000000" stroke-width="2.5" stroke-linecap="round" />
      <polyline points="-2,0 1.5,2.6 -1.5,5.2" fill="none" stroke="#facc15" stroke-width="1.6" stroke-linecap="round" />
    `;
  }

  const half = size / 2;
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
      <g transform="translate(${half}, ${groundY})">
        ${innerSvg}
      </g>
    </svg>
  `.trim();

  const iconObj = {
    url: `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`,
    anchor: google ? new google.maps.Point(half, groundY) : null,
    isAnimated
  };

  if (google) {
    seismicIconCache[cacheKey] = iconObj;
  }

  return iconObj;
}
