const floodIconCache = {};
let cachedGaugeIcon = null;

export function getAnimatedFloodIcon(alertLevel = 'Green', hoursPassed = 0, google) {
  let tier = 'GREEN';
  if (alertLevel === 'Red') {
    tier = 'RED';
  } else if (alertLevel === 'Orange') {
    tier = 'ORANGE';
  }

  // Keep all displayed GDACS floods animated so faint/older icons remain easy to spot
  const cacheKey = `${tier}-ACTIVE`;
  if (google && floodIconCache[cacheKey]) {
    return floodIconCache[cacheKey];
  }

  // Pronounced vertical sink/rise + buoyancy roll inside the water clip region
  const houseBuoyancy = (risePx, sinkPx, tiltDeg, dur) => {
    return {
      bob: `<animateTransform attributeName="transform" type="translate" values="0 ${-risePx}; 0 ${sinkPx}; 0 ${-risePx}" dur="${dur}s" repeatCount="indefinite" />`,
      tilt: `<animateTransform attributeName="transform" type="rotate" values="${-tiltDeg} 0 -8; ${tiltDeg} 0 -8; ${-tiltDeg} 0 -8" dur="${(dur * 1.15).toFixed(2)}s" repeatCount="indefinite" />`
    };
  };

  // Horizontal wave crest surge
  const waveSurge = (shiftPx, dur, dir = 1) => {
    const dx = (shiftPx * dir).toFixed(2);
    return `<animateTransform attributeName="transform" type="translate" values="${-dx} 0; ${dx} 0; ${-dx} 0" dur="${dur}s" repeatCount="indefinite" />`;
  };

  let size = 32;
  let groundY = 27;
  let innerSvg = '';

  if (tier === 'GREEN') {
    // Minor Flood (Green): Foundation-deep bobbing house
    size = 32;
    groundY = 27;
    const motion = houseBuoyancy(1.4, 2.2, 5.5, 1.35);
    innerSvg = `
      <!-- Back water swell -->
      <path d="M -12,-4.5 Q -6,-7.5 0,-4.5 T 12,-4.5 L 12,0 L -12,0 Z" fill="#0369a1" opacity="0.88" />

      <!-- Floating House (clipped cleanly at y=0 waterline as it dips) -->
      <g clip-path="url(#flood-clip-GREEN)">
        <g>
          ${motion.bob}
          <g>
            ${motion.tilt}
            <rect x="-5.8" y="-12" width="11.6" height="12" fill="#16a34a" stroke="#14532d" stroke-width="1" />
            <polygon points="-7.6,-12 0,-18.5 7.6,-12" fill="#22c55e" stroke="#14532d" stroke-width="1" stroke-linejoin="round" />
            <rect x="-3.6" y="-9.6" width="2.5" height="2.8" fill="#fef9c3" />
            <rect x="1.1" y="-9.6" width="2.5" height="2.8" fill="#fef9c3" />
          </g>
        </g>
      </g>

      <!-- Foreground water wave -->
      <g>
        ${waveSurge(1.5, 1.35, 1)}
        <path d="M -12.5,-3.6 Q -6.2,-6.4 0,-3.6 T 12.5,-3.6 L 12.5,0 L -12.5,0 Z" fill="#0284c7" stroke="#bae6fd" stroke-width="0.9" />
      </g>
    `;
  } else if (tier === 'ORANGE') {
    // Moderate Flood (Orange): Window-sill deep, pitching in rolling waves
    size = 42;
    groundY = 35;
    const motion = houseBuoyancy(1.8, 3.0, 8.0, 1.05);
    innerSvg = `
      <!-- Back water swell -->
      <g>
        ${waveSurge(1.8, 1.15, -1)}
        <path d="M -15.5,-7 Q -7.8,-11 0,-7 T 15.5,-7 L 15.5,0 L -15.5,0 Z" fill="#0369a1" opacity="0.92" />
      </g>

      <!-- Floating House (submerged up to window sills on each dip) -->
      <g clip-path="url(#flood-clip-ORANGE)">
        <g>
          ${motion.bob}
          <g>
            ${motion.tilt}
            <rect x="-7.2" y="-14.5" width="14.4" height="14.5" fill="#ea580c" stroke="#7c2d12" stroke-width="1.1" />
            <polygon points="-9.5,-14.5 0,-22.5 9.5,-14.5" fill="#f97316" stroke="#7c2d12" stroke-width="1.1" stroke-linejoin="round" />
            <rect x="-4.6" y="-12" width="3.3" height="3.6" fill="#fef08a" />
            <rect x="1.3" y="-12" width="3.3" height="3.6" fill="#fef08a" />
          </g>
        </g>
      </g>

      <!-- Foreground rolling wave -->
      <g>
        ${waveSurge(2.1, 1.05, 1)}
        <path d="M -16,-6 Q -8,-9.8 0,-6 T 16,-6 L 16,0 L -16,0 Z" fill="#0284c7" stroke="#bae6fd" stroke-width="1.05" />
      </g>
    `;
  } else {
    // Severe Flood (Red): Eaves-deep submersion + outward water surge ring
    size = 54;
    groundY = 45;
    const motion = houseBuoyancy(2.2, 3.8, 10.5, 0.85);
    innerSvg = `
      <ellipse cx="0" cy="-2" rx="16.5" ry="4.6" fill="none" stroke="#38bdf8" stroke-width="1.7" opacity="0.9">
        <animateTransform attributeName="transform" type="scale" from="0.85" to="1.45" dur="1.3s" repeatCount="indefinite" />
        <animate attributeName="opacity" values="0.9;0" dur="1.3s" repeatCount="indefinite" />
      </ellipse>

      <!-- Back surging wave -->
      <g>
        ${waveSurge(2.3, 0.95, -1)}
        <path d="M -19,-10 Q -9.5,-15 0,-10 T 19,-10 L 19,0 L -19,0 Z" fill="#0369a1" opacity="0.94" />
      </g>

      <!-- Sinking / Bobbing House (submerged up to roofline on each dip) -->
      <g clip-path="url(#flood-clip-RED)">
        <g>
          ${motion.bob}
          <g>
            ${motion.tilt}
            <!-- Chimney -->
            <rect x="3.8" y="-25" width="2.8" height="5.5" fill="#991b1b" stroke="#450a0a" stroke-width="0.9" />
            <!-- Submerged upper wall -->
            <rect x="-8.8" y="-16" width="17.6" height="16" fill="#b91c1c" stroke="#450a0a" stroke-width="1.1" />
            <!-- Pitched roof emerging above floodwater -->
            <polygon points="-11.8,-16 0,-26 11.8,-16" fill="#dc2626" stroke="#450a0a" stroke-width="1.2" stroke-linejoin="round" />
            <!-- Attic gable vent -->
            <circle cx="0" cy="-20" r="1.9" fill="#fef08a" />
            <!-- Submerged windows -->
            <rect x="-5.5" y="-13.5" width="3.8" height="3.6" fill="#fef08a" />
            <rect x="1.7" y="-13.5" width="3.8" height="3.6" fill="#fef08a" />
          </g>
        </g>
      </g>

      <!-- High foreground flood crest reaching the eaves -->
      <g>
        ${waveSurge(2.5, 0.85, 1)}
        <path d="M -20,-9 Q -10,-14.2 0,-9 T 20,-9 L 20,0 L -20,0 Z" fill="#0284c7" stroke="#e0f2fe" stroke-width="1.2" />
      </g>
    `;
  }

  const half = size / 2;
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
      <defs>
        <clipPath id="flood-clip-${tier}">
          <rect x="-30" y="-45" width="60" height="45" />
        </clipPath>
      </defs>
      <g transform="translate(${half}, ${groundY})">
        ${innerSvg}
      </g>
    </svg>
  `.trim();

  const iconObj = {
    url: `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`,
    anchor: google ? new google.maps.Point(half, groundY) : null,
    isAnimated: true
  };

  if (google) {
    floodIconCache[cacheKey] = iconObj;
  }

  return iconObj;
}

export function getAnimatedGaugeIcon(google) {
  if (google && cachedGaugeIcon) {
    return cachedGaugeIcon;
  }

  const size = 34;
  const half = size / 2;
  const groundY = 29;

  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
      <g transform="translate(${half}, ${groundY})">
        <!-- Expanding water-level pulse ring at gauge base -->
        <ellipse cx="0" cy="0" rx="7.5" ry="3" fill="none" stroke="#0284c7" stroke-width="1.6" opacity="0.9">
          <animateTransform attributeName="transform" type="scale" from="0.7" to="1.75" dur="1.6s" repeatCount="indefinite" />
          <animate attributeName="opacity" values="0.9;0" dur="1.6s" repeatCount="indefinite" />
        </ellipse>
        <ellipse cx="0" cy="0" rx="5.5" ry="2.2" fill="#38bdf8" fill-opacity="0.35" stroke="#0369a1" stroke-width="1.1" />

        <!-- Vertical USGS Staff Gauge Post -->
        <rect x="-4.2" y="-22" width="8.4" height="22" rx="1.4" fill="#f8fafc" stroke="#0f172a" stroke-width="1.3" />

        <!-- Rising / Oscillating Water Column inside the staff gauge -->
        <g>
          <animateTransform attributeName="transform" type="scale" values="1 0.82; 1 1.15; 1 0.82" dur="1.8s" repeatCount="indefinite" />
          <rect x="-3.4" y="-12.5" width="6.8" height="12.5" fill="#0284c7" />
          <line x1="-3.4" y1="-12.5" x2="3.4" y2="-12.5" stroke="#7dd3fc" stroke-width="1.4" />
        </g>

        <!-- Staff Gauge Calibration Tick Marks -->
        <g stroke="#0f172a" stroke-width="1.1" stroke-linecap="round">
          <line x1="-4.2" y1="-18.5" x2="-1.0" y2="-18.5" />
          <line x1="-4.2" y1="-15.0" x2="-1.8" y2="-15.0" />
          <line x1="-4.2" y1="-11.5" x2="-0.8" y2="-11.5" />
          <line x1="-4.2" y1="-8.0" x2="-1.8" y2="-8.0" />
          <line x1="-4.2" y1="-4.5" x2="-1.0" y2="-4.5" />
        </g>

        <!-- Top Hydro Beacon Cap -->
        <rect x="-4.8" y="-24.2" width="9.6" height="2.6" rx="1" fill="#0369a1" stroke="#0f172a" stroke-width="1" />
      </g>
    </svg>
  `.trim();

  const iconObj = {
    url: `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`,
    anchor: google ? new google.maps.Point(half, groundY) : null,
    isAnimated: true
  };

  if (google) {
    cachedGaugeIcon = iconObj;
  }

  return iconObj;
}
