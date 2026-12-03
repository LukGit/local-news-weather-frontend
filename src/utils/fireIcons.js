const fireIconCache = {};

export function getAnimatedFireIcon(activeAcres, containment = 0, isMostExpensive = false, google) {
  let tier = 1;
  if (activeAcres >= 100000) {
    tier = 5;
  } else if (activeAcres >= 30000) {
    tier = 4;
  } else if (activeAcres >= 10000) {
    tier = 3;
  } else if (activeAcres >= 3000) {
    tier = 2;
  }

  // Matches MapFireReports.getOpacity (1.0 at 0% contained -> 0.30 at 100% contained)
  const pct = containment ?? 0;
  const flameOpacity = parseFloat((1.0 - (pct / 100) * 0.70).toFixed(2));

  // Standard fires use <Marker opacity={...}> (5 cached SVGs total);
  // Most expensive fire applies flameOpacity internally so its '$' beacon stays at 1.0
  const cacheKey = isMostExpensive ? `T${tier}-EXP-${flameOpacity}` : `T${tier}-STD`;

  if (google && fireIconCache[cacheKey]) {
    return fireIconCache[cacheKey];
  }

  // Constant flame tongue sway anchored at base (0, 0)
  const flameSway = (maxDeg, dur, delay = 0) => {
    return `<animateTransform attributeName="transform" type="rotate" values="${-maxDeg} 0 0; ${maxDeg} 0 0; ${-maxDeg} 0 0" begin="${delay}s" dur="${dur}s" repeatCount="indefinite" />`;
  };

  // Constant vertical flame stretch/flicker
  const coreFlicker = (minScaleY, maxScaleY, dur) => {
    return `<animateTransform attributeName="transform" type="scale" values="1 ${minScaleY}; 1 ${maxScaleY}; 1 ${minScaleY}" dur="${dur}s" repeatCount="indefinite" />`;
  };

  // Constant rising glowing ember spark
  const emberSpark = (x, startY, risePx, driftX, dur, delay) => {
    return `
      <circle cx="${x}" cy="${startY}" r="1.4" fill="#facc15" stroke="#7f1d1d" stroke-width="0.4" opacity="0">
        <animateTransform attributeName="transform" type="translate" from="0 0" to="${driftX} ${-risePx}" begin="${delay}s" dur="${dur}s" repeatCount="indefinite" />
        <animate attributeName="opacity" values="0;0.95;0" begin="${delay}s" dur="${dur}s" repeatCount="indefinite" />
      </circle>
    `;
  };

  // Full-opacity ground shockwaves + floating '$' cost medallion for the most expensive fire
  const renderExpensiveBeacon = (rx, ry, badgeY, badgeR) => {
    if (!isMostExpensive) return '';
    const fontSize = Math.round(badgeR * 1.45);
    const textOffsetY = (badgeR * 0.48).toFixed(1);

    return `
      <!-- Wave 1: Dark crimson contrast ring + bright gold core -->
      <g opacity="0.95">
        <ellipse cx="0" cy="0" rx="${rx}" ry="${ry}" fill="none" stroke="#991b1b" stroke-width="3.8" />
        <ellipse cx="0" cy="0" rx="${rx}" ry="${ry}" fill="none" stroke="#facc15" stroke-width="1.8" />
        <animateTransform attributeName="transform" type="scale" from="0.8" to="1.85" dur="1.4s" repeatCount="indefinite" />
        <animate attributeName="opacity" values="0.95;0" dur="1.4s" repeatCount="indefinite" />
      </g>

      <!-- Wave 2: Staggered secondary shockwave -->
      <g opacity="0">
        <ellipse cx="0" cy="0" rx="${rx}" ry="${ry}" fill="none" stroke="#dc2626" stroke-width="2.6" />
        <ellipse cx="0" cy="0" rx="${rx}" ry="${ry}" fill="none" stroke="#fef08a" stroke-width="1.3" />
        <animateTransform attributeName="transform" type="scale" from="0.8" to="1.85" begin="0.7s" dur="1.4s" repeatCount="indefinite" />
        <animate attributeName="opacity" values="0.9;0" begin="0.7s" dur="1.4s" repeatCount="indefinite" />
      </g>

      <!-- Anchored high-contrast base collar -->
      <ellipse cx="0" cy="0" rx="${(rx * 0.9).toFixed(1)}" ry="${(ry * 0.9).toFixed(1)}" fill="#facc15" fill-opacity="0.32" stroke="#7f1d1d" stroke-width="1.8" />

      <!-- Bobbing '$' Priority Cost Medallion above flame tip -->
      <g transform="translate(0, ${badgeY})">
        <g>
          <animateTransform attributeName="transform" type="translate" values="0 0; 0 -3; 0 0" dur="1.15s" repeatCount="indefinite" />
          <circle cx="0" cy="0" r="${badgeR + 2.5}" fill="none" stroke="#dc2626" stroke-width="1.6" opacity="0.85">
            <animate attributeName="r" values="${badgeR + 1.5};${badgeR + 4.5};${badgeR + 1.5}" dur="1.15s" repeatCount="indefinite" />
            <animate attributeName="opacity" values="0.9;0.15;0.9" dur="1.15s" repeatCount="indefinite" />
          </circle>
          <circle cx="0" cy="0" r="${badgeR}" fill="#0f172a" stroke="#facc15" stroke-width="2" />
          <text x="0" y="${textOffsetY}" text-anchor="middle" font-family="Arial, sans-serif" font-weight="bold" font-size="${fontSize}" fill="#facc15">$</text>
        </g>
      </g>
    `;
  };

  let size = 32;
  let groundY = 26;
  let beaconSvg = '';
  let flameSvg = '';

  if (tier === 1) {
    // Tier 1 (< 3,000 active acres): Golden-Amber Single Brush Flame
    size = isMostExpensive ? 54 : 32;
    groundY = isMostExpensive ? 42 : 26;
    beaconSvg = renderExpensiveBeacon(11, 5, -27, 7.5);
    flameSvg = `
      <ellipse cx="0" cy="0" rx="6" ry="2" fill="#78350f" opacity="0.85" />
      <g>
        ${flameSway(5.5, 0.65, 0)}
        <path d="M 0,0 C -7,-2.2 -6.5,-10.5 0,-17 C 6.5,-10.5 7,-2.2 0,0 Z" fill="#f59e0b" stroke="#450a0a" stroke-width="1.15" stroke-linejoin="round" />
        <g>
          ${coreFlicker(0.9, 1.12, 0.5)}
          <path d="M 0,0 C -3.6,-1.3 -3.3,-6.5 0,-10.8 C 3.3,-6.5 3.6,-1.3 0,0 Z" fill="#fef08a" />
        </g>
      </g>
    `;
  } else if (tier === 2) {
    // Tier 2 (3,000 - 9,999 active acres): Amber-Orange Twin-Tongue Timber Fire
    size = isMostExpensive ? 62 : 40;
    groundY = isMostExpensive ? 48 : 33;
    beaconSvg = renderExpensiveBeacon(13, 6, -33, 8);
    flameSvg = `
      <ellipse cx="0" cy="0" rx="8" ry="2.4" fill="#78350f" opacity="0.88" />
      <g>
        ${flameSway(6.5, 0.72, 0.15)}
        <path d="M -2.5,0 C -8.5,-2.5 -8.5,-11 -3.5,-17 C -0.5,-12.5 1,-5 -2.5,0 Z" fill="#f59e0b" stroke="#450a0a" stroke-width="1.05" stroke-linejoin="round" />
      </g>
      <g>
        ${flameSway(5.0, 0.6, 0)}
        <path d="M 0.5,0 C -7,-2.5 -6.5,-13.5 0.5,-21 C 7.5,-13.5 8,-2.5 0.5,0 Z" fill="#ea580c" stroke="#450a0a" stroke-width="1.2" stroke-linejoin="round" />
        <g>
          ${coreFlicker(0.88, 1.14, 0.48)}
          <path d="M 0.5,0 C -3.8,-1.5 -3.5,-8.5 0.5,-13.5 C 4.5,-8.5 4.8,-1.5 0.5,0 Z" fill="#fef08a" />
        </g>
      </g>
    `;
  } else if (tier === 3) {
    // Tier 3 (10,000 - 29,999 active acres): Deep Orange-Red Triple-Tongue Crown Fire
    size = isMostExpensive ? 72 : 50;
    groundY = isMostExpensive ? 56 : 42;
    beaconSvg = renderExpensiveBeacon(15, 7, -40, 8.5);
    flameSvg = `
      <ellipse cx="0" cy="0" rx="10.5" ry="3" fill="#7f1d1d" opacity="0.9" />
      <g>
        ${flameSway(7.0, 0.7, 0.1)}
        <path d="M -4,0 C -11.5,-3 -11.5,-13.5 -5.5,-21 C -1.5,-15 0,-6 -4,0 Z" fill="#f97316" stroke="#450a0a" stroke-width="1.1" stroke-linejoin="round" />
      </g>
      <g>
        ${flameSway(7.0, 0.68, 0.28)}
        <path d="M 4,0 C 11.5,-3 11.5,-13.5 5.5,-21 C 1.5,-15 0,-6 4,0 Z" fill="#f97316" stroke="#450a0a" stroke-width="1.1" stroke-linejoin="round" />
      </g>
      <g>
        ${flameSway(4.8, 0.58, 0)}
        <path d="M 0,0 C -8.5,-3.5 -8,-17.5 0,-27.5 C 8,-17.5 8.5,-3.5 0,0 Z" fill="#dc2626" stroke="#450a0a" stroke-width="1.25" stroke-linejoin="round" />
        <g>
          ${coreFlicker(0.88, 1.15, 0.45)}
          <path d="M 0,0 C -4.8,-2 -4.5,-11 0,-18 C 4.5,-11 4.8,-2 0,0 Z" fill="#facc15" />
          <path d="M 0,0 C -2.4,-1 -2.2,-6 0,-10.5 C 2.2,-6 2.4,-1 0,0 Z" fill="#fef9c3" />
        </g>
      </g>
      ${emberSpark(-3, -20, 12, -3.5, 1.2, 0.2)}
    `;
  } else if (tier === 4) {
    // Tier 4 (30,000 - 99,999 active acres): Crimson-Orange 4-Tongue Conflagration
    size = isMostExpensive ? 84 : 62;
    groundY = isMostExpensive ? 66 : 52;
    beaconSvg = renderExpensiveBeacon(18, 8, -48, 9);
    flameSvg = `
      <ellipse cx="0" cy="0" rx="13.5" ry="3.8" fill="#450a0a" opacity="0.92" />
      <g>
        ${flameSway(7.5, 0.68, 0.12)}
        <path d="M -5.5,0 C -15,-4 -15,-17.5 -7.5,-26.5 C -2,-19 0,-8 -5.5,0 Z" fill="#dc2626" stroke="#450a0a" stroke-width="1.15" stroke-linejoin="round" />
      </g>
      <g>
        ${flameSway(7.5, 0.66, 0.3)}
        <path d="M 5.5,0 C 15,-4 15,-17.5 7.5,-26.5 C 2,-19 0,-8 5.5,0 Z" fill="#dc2626" stroke="#450a0a" stroke-width="1.15" stroke-linejoin="round" />
      </g>
      <g>
        ${flameSway(4.5, 0.55, 0)}
        <path d="M 0,0 C -11,-4.5 -10,-22.5 0,-34.5 C 10,-22.5 11,-4.5 0,0 Z" fill="#ef4444" stroke="#450a0a" stroke-width="1.3" stroke-linejoin="round" />
        <g>
          ${coreFlicker(0.88, 1.15, 0.42)}
          <path d="M 0,0 C -6.8,-2.8 -6.2,-15 0,-24 C 6.2,-15 6.8,-2.8 0,0 Z" fill="#f97316" />
          <path d="M 0,0 C -3.6,-1.5 -3.4,-9 0,-15 C 3.4,-9 3.6,-1.5 0,0 Z" fill="#fef08a" />
        </g>
      </g>
      ${emberSpark(-5, -24, 15, -4.5, 1.15, 0.1)}
      ${emberSpark(4.5, -26, 16, 4.0, 1.25, 0.55)}
    `;
  } else {
    // Tier 5 (>= 100,000 active acres): Towering Carmine & White-Hot Mega-Fire
    size = isMostExpensive ? 98 : 76;
    groundY = isMostExpensive ? 78 : 64;
    beaconSvg = renderExpensiveBeacon(21, 9, -58, 9.5);
    flameSvg = `
      <ellipse cx="0" cy="0" rx="17.5" ry="4.8" fill="#450a0a" stroke="#f97316" stroke-width="1" opacity="0.95" />
      <g>
        ${flameSway(8.0, 0.66, 0.08)}
        <path d="M -8,0 C -20,-5 -19.5,-21 -10.5,-32 C -3.5,-22 -1,-9 -8,0 Z" fill="#991b1b" stroke="#450a0a" stroke-width="1.15" stroke-linejoin="round" />
      </g>
      <g>
        ${flameSway(8.0, 0.64, 0.26)}
        <path d="M 8,0 C 20,-5 19.5,-21 10.5,-32 C 3.5,-22 1,-9 8,0 Z" fill="#991b1b" stroke="#450a0a" stroke-width="1.15" stroke-linejoin="round" />
      </g>
      <g>
        ${flameSway(6.0, 0.58, 0.18)}
        <path d="M -4,0 C -14,-5 -13,-24 -4.5,-37 C 1,-26 2,-10 -4,0 Z" fill="#dc2626" stroke="#450a0a" stroke-width="1.2" stroke-linejoin="round" />
      </g>
      <g>
        ${flameSway(6.0, 0.56, 0.34)}
        <path d="M 4,0 C 14,-5 13,-24 4.5,-37 C -1,-26 -2,-10 4,0 Z" fill="#dc2626" stroke="#450a0a" stroke-width="1.2" stroke-linejoin="round" />
      </g>
      <g>
        ${flameSway(4.2, 0.5, 0)}
        <path d="M 0,0 C -12.5,-5.5 -11.5,-29 0,-44 C 11.5,-29 12.5,-5.5 0,0 Z" fill="#ef4444" stroke="#450a0a" stroke-width="1.35" stroke-linejoin="round" />
        <g>
          ${coreFlicker(0.88, 1.16, 0.38)}
          <path d="M 0,0 C -8.2,-3.5 -7.5,-20 0,-32 C 7.5,-20 8.2,-3.5 0,0 Z" fill="#f97316" />
          <path d="M 0,0 C -5,-2.2 -4.6,-13.5 0,-22.5 C 4.6,-13.5 5,-2.2 0,0 Z" fill="#facc15" />
          <path d="M 0,0 C -2.5,-1.1 -2.3,-7.5 0,-13.5 C 2.3,-7.5 2.5,-1.1 0,0 Z" fill="#ffffff" />
        </g>
      </g>
      ${emberSpark(-7, -30, 18, -5.5, 1.1, 0.05)}
      ${emberSpark(0, -37, 20, 2.0, 1.0, 0.4)}
      ${emberSpark(7, -30, 18, 5.5, 1.15, 0.72)}
    `;
  }

  const half = size / 2;
  const flameGroupOpacity = isMostExpensive ? flameOpacity : 1;
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
      <g transform="translate(${half}, ${groundY})">
        ${beaconSvg}
        <g opacity="${flameGroupOpacity}">
          ${flameSvg}
        </g>
      </g>
    </svg>
  `.trim();

  const iconObj = {
    url: `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`,
    anchor: google ? new google.maps.Point(half, groundY) : null,
    isAnimated: true
  };

  if (google) {
    fireIconCache[cacheKey] = iconObj;
  }

  return iconObj;
}
