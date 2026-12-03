const warningIconCache = {};

// Shared taut high-frequency micro-tremor around the bottom apex (0, 0)
const buildTremorTransforms = () => ({
  jitterX: `<animateTransform attributeName="transform" type="translate" values="-0.7 0; 0.7 0; -0.5 0; 0.6 0; -0.7 0" dur="0.22s" repeatCount="indefinite" />`,
  jitterRot: `<animateTransform attributeName="transform" type="rotate" values="-1.4 0 0; 1.4 0 0; -1.0 0 0; 1.2 0 0; -1.4 0 0" dur="0.22s" repeatCount="indefinite" />`
});

// Shared authoritative inverted warning triangle + exclamation mark
const buildInvertedTriangle = (fill, stroke, innerBorder) => `
  <!-- Outer inverted warning triangle -->
  <polygon points="-13,-23 13,-23 0,0" fill="${fill}" stroke="${stroke}" stroke-width="1.6" stroke-linejoin="round" />
  <!-- Crisp inner safety border -->
  <polygon points="-10.6,-21.3 10.6,-21.3 0,-2.8" fill="none" stroke="${innerBorder}" stroke-width="0.7" stroke-linejoin="round" opacity="0.85" />
  <!-- Exclamation mark -->
  <rect x="-1.25" y="-18.2" width="2.5" height="8.2" rx="1.1" fill="#ffffff" />
  <circle cx="0" cy="-7.2" r="1.45" fill="#ffffff" />
`;

export function getAnimatedFloodWarningIcon(isFlash = false, google) {
  const cacheKey = isFlash ? 'FLOOD-FLASH' : 'FLOOD-RIVER';
  if (google && warningIconCache[cacheKey]) {
    return warningIconCache[cacheKey];
  }

  const size = 38;
  const half = size / 2;
  const tipY = 31;
  const tremor = buildTremorTransforms();

  // Flash Flood = Crimson triangle; Riverine Flood / Advisory = Royal Blue triangle
  const palette = isFlash
    ? { fill: '#dc2626', stroke: '#7f1d1d', inner: '#fecaca', rippleOuter: '#0284c7', rippleInner: '#38bdf8' }
    : { fill: '#2563eb', stroke: '#1e3a8a', inner: '#bfdbfe', rippleOuter: '#0284c7', rippleInner: '#bae6fd' };

  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
      <g transform="translate(${half}, ${tipY})">
        <!-- Expanding water ripple 1 at bottom apex -->
        <ellipse cx="0" cy="-0.5" rx="8.5" ry="3.2" fill="none" stroke="${palette.rippleOuter}" stroke-width="1.7" opacity="0.95">
          <animateTransform attributeName="transform" type="scale" from="0.55" to="1.55" dur="1.4s" repeatCount="indefinite" />
          <animate attributeName="opacity" values="0.95;0" dur="1.4s" repeatCount="indefinite" />
        </ellipse>

        <!-- Staggered water ripple 2 -->
        <ellipse cx="0" cy="-0.5" rx="8.5" ry="3.2" fill="none" stroke="${palette.rippleInner}" stroke-width="1.4" opacity="0">
          <animateTransform attributeName="transform" type="scale" from="0.55" to="1.55" begin="0.7s" dur="1.4s" repeatCount="indefinite" />
          <animate attributeName="opacity" values="0.9;0" begin="0.7s" dur="1.4s" repeatCount="indefinite" />
        </ellipse>

        <!-- Anchored waterline collar -->
        <ellipse cx="0" cy="-0.5" rx="5.2" ry="1.9" fill="${palette.rippleInner}" fill-opacity="0.35" stroke="${palette.rippleOuter}" stroke-width="1" />

        <!-- Trembling Inverted Warning Triangle -->
        <g>
          ${tremor.jitterX}
          <g>
            ${tremor.jitterRot}
            ${buildInvertedTriangle(palette.fill, palette.stroke, palette.inner)}
          </g>
        </g>
      </g>
    </svg>
  `.trim();

  const iconObj = {
    url: `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`,
    anchor: google ? new google.maps.Point(half, tipY) : null,
    isAnimated: true
  };

  if (google) {
    warningIconCache[cacheKey] = iconObj;
  }

  return iconObj;
}

export function getAnimatedTornadoWarningIcon(isWatch = false, google) {
  const cacheKey = isWatch ? 'TORNADO-WATCH' : 'TORNADO-WARN';
  if (google && warningIconCache[cacheKey]) {
    return warningIconCache[cacheKey];
  }

  const size = 38;
  const half = size / 2;
  const tipY = 31;
  const tremor = buildTremorTransforms();

  // Warning = High-alert Crimson; Watch = Amber-Gold
  const palette = isWatch
    ? { fill: '#d97706', stroke: '#78350f', inner: '#fef08a' }
    : { fill: '#dc2626', stroke: '#7f1d1d', inner: '#fecaca' };

  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
      <g transform="translate(${half}, ${tipY})">
        <!-- Ground alert shadow dot at apex -->
        <ellipse cx="0" cy="0" rx="4.5" ry="1.6" fill="${palette.stroke}" opacity="0.45" />

        <!-- Trembling Inverted Warning Triangle -->
        <g>
          ${tremor.jitterX}
          <g>
            ${tremor.jitterRot}
            ${buildInvertedTriangle(palette.fill, palette.stroke, palette.inner)}
          </g>
        </g>

        <!-- Sweeping Wind Gust 1 (Upper face) -->
        <g opacity="0">
          <path d="M -14,-16.5 Q -4,-18.2 5,-16.2 T 13,-17.8" fill="none" stroke="#ffffff" stroke-width="1.6" stroke-linecap="round" />
          <animateTransform attributeName="transform" type="translate" from="-4 0" to="5 0" dur="0.95s" repeatCount="indefinite" />
          <animate attributeName="opacity" values="0;0.95;0.95;0" keyTimes="0;0.2;0.75;1" dur="0.95s" repeatCount="indefinite" />
        </g>

        <!-- Sweeping Wind Gust 2 (Lower face, staggered) -->
        <g opacity="0">
          <path d="M -11,-10.5 Q -2,-9.2 6,-11.2 C 9,-12 10.5,-10.5 9.2,-9.2" fill="none" stroke="#bae6fd" stroke-width="1.4" stroke-linecap="round" />
          <animateTransform attributeName="transform" type="translate" from="-5 0" to="4 0" begin="0.45s" dur="0.95s" repeatCount="indefinite" />
          <animate attributeName="opacity" values="0;0.9;0.9;0" keyTimes="0;0.2;0.75;1" begin="0.45s" dur="0.95s" repeatCount="indefinite" />
        </g>
      </g>
    </svg>
  `.trim();

  const iconObj = {
    url: `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`,
    anchor: google ? new google.maps.Point(half, tipY) : null,
    isAnimated: true
  };

  if (google) {
    warningIconCache[cacheKey] = iconObj;
  }

  return iconObj;
}
