const iconCache = {};

export function getAnimatedCycloneIcon(statusOrClass, google) {
  let stage = 'TD';

  if (statusOrClass === 'Hurricane' || statusOrClass === 'HU' || statusOrClass === 'TY') {
    stage = 'HU';
  } else if (statusOrClass === 'Tropical Storm' || statusOrClass === 'TS' || statusOrClass === 'STS') {
    stage = 'TS';
  } else if (
    statusOrClass === 'Low' ||
    statusOrClass === 'PTC' ||
    statusOrClass === 'PC' ||
    statusOrClass === 'LO'
  ) {
    stage = 'LOW';
  }

  // Return cached icon reference so 60ms position ticks do not trigger setIcon() and reset SVG rotation
  if (google && iconCache[stage]) {
    return iconCache[stage];
  }

  let size = 30;
  let svg = '';

  if (stage === 'LOW') {
    // 22x22: Unchanged rotating dashed circles
    size = 22;
    svg = `
      <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 22 22">
        <g>
          <animateTransform attributeName="transform" type="rotate" from="360 11 11" to="0 11 11" dur="6s" repeatCount="indefinite" />
          <circle cx="11" cy="11" r="8.5" fill="none" stroke="#64748b" stroke-width="1.4" stroke-dasharray="5 4.5" stroke-linecap="round" opacity="0.85" />
          <circle cx="11" cy="11" r="5.3" fill="none" stroke="#38bdf8" stroke-width="1.5" stroke-dasharray="4 3.5" stroke-linecap="round" opacity="0.9" />
        </g>
        <circle cx="11" cy="11" r="2.3" fill="#64748b">
          <animate attributeName="opacity" values="0.55;0.95;0.55" dur="2.4s" repeatCount="indefinite" />
        </circle>
      </svg>
    `.trim();
  } else if (stage === 'TD') {
    // 30x30: 4 curved spiral fins + outer feeder arcs around a solid core
    size = 30;
    const fin = `<path d="M 15 11.5 C 18.8 9, 24.5 10.5, 26.8 15.5" fill="none" stroke="#3b82f6" stroke-width="2" stroke-linecap="round" />`;
    svg = `
      <svg xmlns="http://www.w3.org/2000/svg" width="30" height="30" viewBox="0 0 30 30">
        <g>
          <animateTransform attributeName="transform" type="rotate" from="360 15 15" to="0 15 15" dur="3.0s" repeatCount="indefinite" />
          <g transform="rotate(0 15 15)">${fin}</g>
          <g transform="rotate(90 15 15)">${fin}</g>
          <g transform="rotate(180 15 15)">${fin}</g>
          <g transform="rotate(270 15 15)">${fin}</g>
          <path d="M 8.5 6 A 11 11 0 0 1 22.5 6.8" fill="none" stroke="#60a5fa" stroke-width="1.3" stroke-linecap="round" opacity="0.8" />
          <path d="M 21.5 24 A 11 11 0 0 1 7.5 23.2" fill="none" stroke="#60a5fa" stroke-width="1.3" stroke-linecap="round" opacity="0.8" />
        </g>
        <circle cx="15" cy="15" r="3.6" fill="#2563eb" stroke="#dbeafe" stroke-width="0.9" />
      </svg>
    `.trim();
  } else if (stage === 'TS') {
    // 40x40: 5 energetic spiral fins + outer feeder bands into a pulsing orange core
    size = 40;
    const fin = `<path d="M 20 15.5 C 24.8 12, 32.5 14, 35.8 21" fill="none" stroke="#f97316" stroke-width="2.3" stroke-linecap="round" />`;
    svg = `
      <svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 40 40">
        <g>
          <animateTransform attributeName="transform" type="rotate" from="360 20 20" to="0 20 20" dur="1.6s" repeatCount="indefinite" />
          <g transform="rotate(0 20 20)">${fin}</g>
          <g transform="rotate(72 20 20)">${fin}</g>
          <g transform="rotate(144 20 20)">${fin}</g>
          <g transform="rotate(216 20 20)">${fin}</g>
          <g transform="rotate(288 20 20)">${fin}</g>
          <path d="M 9 8 A 15.5 15.5 0 0 1 30 7.5" fill="none" stroke="#fb923c" stroke-width="1.5" stroke-linecap="round" opacity="0.85" />
          <path d="M 31 32 A 15.5 15.5 0 0 1 10 32.5" fill="none" stroke="#fb923c" stroke-width="1.5" stroke-linecap="round" opacity="0.85" />
        </g>
        <circle cx="20" cy="20" r="4.8" fill="#ea580c" stroke="#ffedd5" stroke-width="1.1">
          <animate attributeName="r" values="4.5;5.1;4.5" dur="1.1s" repeatCount="indefinite" />
        </circle>
      </svg>
    `.trim();
  } else {
    // 54x54: Hurricane / Typhoon — 6 sweeping pinwheel fins + 3 outer rainbands + clear eye
    size = 54;
    const fin = `<path d="M 27 20.5 C 33.2 15.5, 43.5 18, 48 27.5" fill="none" stroke="#dc2626" stroke-width="2.6" stroke-linecap="round" />`;
    const band = `<path d="M 13.5 9.5 A 22 22 0 0 1 38.5 8.5" fill="none" stroke="#ef4444" stroke-width="1.6" stroke-linecap="round" opacity="0.85" />`;
    svg = `
      <svg xmlns="http://www.w3.org/2000/svg" width="54" height="54" viewBox="0 0 54 54">
        <g>
          <animateTransform attributeName="transform" type="rotate" from="360 27 27" to="0 27 27" dur="1.0s" repeatCount="indefinite" />
          <g transform="rotate(0 27 27)">${fin}</g>
          <g transform="rotate(60 27 27)">${fin}</g>
          <g transform="rotate(120 27 27)">${fin}</g>
          <g transform="rotate(180 27 27)">${fin}</g>
          <g transform="rotate(240 27 27)">${fin}</g>
          <g transform="rotate(300 27 27)">${fin}</g>
          <g transform="rotate(0 27 27)">${band}</g>
          <g transform="rotate(120 27 27)">${band}</g>
          <g transform="rotate(240 27 27)">${band}</g>
        </g>
        <!-- Intense eyewall ring -->
        <circle cx="27" cy="27" r="6.5" fill="none" stroke="#991b1b" stroke-width="3.2">
          <animate attributeName="r" values="6.2;6.8;6.2" dur="0.9s" repeatCount="indefinite" />
        </circle>
        <!-- Crisp clear pinhole eye -->
        <circle cx="27" cy="27" r="3.8" fill="#ffffff" stroke="#dc2626" stroke-width="1" />
      </svg>
    `.trim();
  }

  const half = size / 2;
  const iconObj = {
    url: `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`,
    anchor: google ? new google.maps.Point(half, half) : null
  };

  if (google) {
    iconCache[stage] = iconObj;
  }

  return iconObj;
}
