import { COLORS } from './catalog.js';

const icons = {
  speed: '<path d="M4 11h17l-6 6H7zm3 0 3-5h5l3 5M2 20q3-2 6 0t6 0 6 0M2 7h3M2 4h6"/>',
  bubbles: '<circle cx="9" cy="14" r="7"/><circle cx="17" cy="5" r="3"/><circle cx="20" cy="16" r="2"/><path d="M6 14q0-3 3-3"/>',
  ice: '<path d="m2 11 7-7 9 2 4 7-8 7-9-2zM2 11l12 3 8-1m-8 1v6M9 4l2 4-2 2 5 4"/>',
  shoal: '<path d="M9 7q6-8 13 0-7 8-13 0l-5 3V4zM6 17q5-6 11 0-6 6-11 0l-4 2v-4zM17 7h.1M13 17h.1"/>',
  beacons: '<path d="M5 21h14m-11 0 2-12h4l2 12M8 9h8V5l-4-3-4 3zm-5-4 2 2-3 2m19-4-2 2 3 2M9 13l6 3"/>',
  signal: '<rect x="5" y="9" width="14" height="12" rx="3"/><path d="M8 5h8m-6-3h4m-5 13 2 2 4-4"/>',
  rope: '<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="3"/><path d="M2 12h3m14 0h3M7 7l3 3m4 4 3 3m0-10-3 3m-4 4-3 3"/>',
  compass: '<circle cx="12" cy="12" r="10"/><path d="m17 7-3 7-7 3 3-7zM10 10l4 4M12 2v2m0 16v2"/>',
  doodle: '<rect x="3" y="3" width="18" height="18" rx="4"/><path d="M7 15q3-12 6-8c2 3-6 12 0 9l4-3m0 4h.1"/>',
  sail: '<path d="M3 16h18l-4 5H7zM12 2v14m-2-3H4l6-9zm5-6 5 6h-5z"/>',
  reef: '<path d="M10 21v-8C3 16 2 10 3 7m11 14v-7c8-1 7-6 7-9m-11 5V3m4 7V2M5 21h14M7 8 3 11m14-5v4"/>',
  spiral: '<path d="M5 18C-5 5 17-5 21 8s-15 16-15 5C6 5 18 5 17 12s-8 4-5 0"/>',
  spark: '<path d="m14 2-11 12h8l-1 8 11-13h-8zM4 4l2 2m13 12 2 2"/>',
  tiles: '<path d="m5 4 14 1 2 15H2ZM4 11l16 1m-8-7-1 15M16 8l2 1M6 15l2 2"/>',
  mask: '<path d="M2 6q5-1 10 2 5-3 10-2c1 10-5 15-10 9C7 21 1 16 2 6Zm4 5 3 1m6 0 3-1"/>',
  trail: '<path d="M4 5h12c6 0 6 7 0 7H8c-6 0-6 7 0 7h9m-2-3 4 3-4 3"/><circle cx="4" cy="5" r="2"/>',
  paint: '<path d="M20 3c-3-2-9 5-12 10l4 4c5-5 11-12 8-14ZM8 13q-5-1-5 8 8 0 9-4m0-9 4 4"/>',
  flag: '<path d="M5 22V3m0 1c6-6 9 5 16 0v10c-9 4-8-6-16-1"/>',
  ball: '<circle cx="12" cy="12" r="10"/><circle cx="9" cy="9" r="2.4"/><path d="M7 8 4 6m6 1 3-5M9 12q-2 6 4 10M12 10q8 0 9 6"/>',
  jump: '<path d="M2 18q4-4 8 0t8 0h4M4 14Q14-7 20 12l-6-3m6 3 2-6"/>',
  orbit: '<circle cx="12" cy="12" r="4"/><path d="M19 5A10 10 0 1 0 22 12M3 14c-8 10 20 0 18-6"/><circle cx="19" cy="5" r="3"/>',
  castle: '<path d="M3 21V4h4v4h3V4h4v4h3V4h4v17Zm6 0v-5a3 3 0 0 1 6 0v5"/>',
  camera: '<path d="M2 7h5l2-3h6l2 3h5v13H2z"/><circle cx="12" cy="13" r="4"/>',
  flash: '<rect x="6" y="2" width="12" height="20" rx="5"/><circle cx="12" cy="7" r="2"/><circle cx="12" cy="16" r="2"/>',
  watch: '<circle cx="12" cy="14" r="8"/><path d="M9 2h6M12 2v3m6 3 3-3m-9 9 3-4"/>',
  paddle: '<path d="M3 6 6 3l4 4-1 2-2 1Zm6 3 12 12M18 3l3 3-4 4-2-1-1-2ZM15 9 3 21"/>',
  wheel: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2"/><path d="M1 12h9m4 0h9M12 1v9m0 4v9M4 4l16 16M4 20 20 4"/>',
  estimate: '<path d="m3 15 12-12 6 6L9 21Zm4-4 3 3m1-7 3 3m1-7 3 3"/>',
  pen: '<path d="m4 15 12-12q2-2 5 2l-1 3L9 19l-7 2Zm10-9 4 4m-14 5 5 4m4 2h9"/>',
  map: '<path d="m2 5 6-3 8 3 6-3v17l-6 3-8-3-6 3Zm6-3v17m8-14v17M4 9l2 2m-2 0 2-2"/>',
  play: '<path fill="currentColor" d="M6 4v16l14-8Z"/>',
  pause: '<path stroke-width="5" d="M7 5v14M17 5v14"/>',
  tv: '<rect x="2" y="3" width="20" height="15" rx="3"/><path d="M7 21h10M12 18v3M10 8l5 3-5 3z"/>',
  phone: '<rect x="5" y="2" width="14" height="20" rx="3"/><path d="M10 5h4M11 19h2"/>',
  sound: '<path d="M3 9h4l5-5v16l-5-5H3ZM16 9q3 3 0 6m3-9q6 6 0 12"/>',
  mute: '<path d="M3 9h4l5-5v16l-5-5H3ZM16 10l6 6m0-6-6 6"/>',
  help: '<circle cx="12" cy="12" r="10"/><path d="M9 9a3 3 0 1 1 4 3l-1 1v1m0 3.2h.01"/>',
  max: '<path d="M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5"/>',
  min: '<path d="M4 9h5V4m6 0v5h5m0 6h-5v5m-6 0v-5H4"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>',
  right: '<path d="M3 12h17M13 5l7 7-7 7"/>',
  back: '<path d="M21 12H4m7-7-7 7 7 7"/>',
  close: '<path d="m5 5 14 14M19 5 5 19"/>',
  check: '<path d="m4 12 5 5L20 6" stroke-width="3"/>',
  add: '<path d="M5 12h14M12 5v14"/>',
  people: '<circle cx="9" cy="8" r="4"/><path d="M2 20v-1a7 6 0 0 1 14 0v1M16 4a4 4 0 0 1 0 8m3 2q3 1 3 6"/>',
  gamepad: '<path d="M7 6h10q3 0 4 5l1 6q0 4-4 2l-3-3H9l-3 3q-4 2-4-2l1-6q1-5 4-5Z"/><path d="M6 11h4M8 9v4m7-1h.01M18 10h.01"/>',
  settings: '<path d="M3 7h5m4 0h9M3 17h9m4 0h5"/><circle cx="10" cy="7" r="2.5"/><circle cx="14" cy="17" r="2.5"/>',
  link: '<path d="m10 8 3-3a5 5 0 0 1 7 7l-3 3m-3 1-3 3a5 5 0 0 1-7-7l3-3m1 7 8-8"/>',
  crown: '<path d="M4 17 2 6l5 4 5-7 5 7 5-4-2 11ZM5 21h14"/>',
  trophy: '<path d="M6 3h12v7a6 6 0 0 1-12 0Zm0 2H2q0 7 4 7m12-7h4q0 7-4 7m-6 4v5m-4 0h8"/>',
  again: '<path d="M3 11a9 9 0 1 1 2 7M3 4v7h7"/>',
  exit: '<path d="M10 4H3v16h7m-1-8h12m-5-5 5 5-5 5"/>',
  bot: '<rect x="3" y="7" width="18" height="13" rx="4"/><path d="M12 7V3M7.5 12v2m9-2v2M10 17h4M1 12v3m22-3v3"/>',
  pearl: '<path d="M3 13c-3-9 4-8 5-8q4-6 8 0 7-1 5 8l-5 7H8ZM8 5l1 5m7-5-1 5"/><circle cx="12" cy="15" r="4"/>',
  quiz: '<path d="M7 18H4a2 2 0 0 1-2-2V5q0-2 3-2h14q3 0 3 3v9q0 3-3 3h-6l-6 4Z"/><path d="M10 8a2.3 2.3 0 1 1 3 2.4L12 12m0 3h.01"/>',
  island: '<path d="M2 20q9-7 20 0M12 16q2-6-2-10M2 10q0-5 8-4 6-7 11 3l-11-3M3 3q4-2 7 3-3 1-4 6m4-6q5 0 7 6"/>',
  note: '<path d="M9 17V5l12-3v13M9 9l12-3"/><ellipse cx="5.5" cy="18" rx="3.5" ry="3"/><ellipse cx="17.5" cy="15" rx="3.5" ry="3"/>',
  box: '<path d="m2 7 10-5 10 5v11l-10 5-10-5ZM2 7l10 5 10-5m-10 5v10M7 5l10 5v4"/>',
  glass: '<path d="M4 8h16l-2 13H6ZM11 12l4-9h5M7 13h10"/><circle cx="6" cy="5" r="3"/>',
  letters: '<path d="M2 18 8 5l6 13M4 14h8m3-5q7-3 7 2v7m0-5q-8-1-7 3 1 4 7 0"/>',
  light: '<path d="m8 12-2 9h12l-2-9M6 12h12m-9 0V6h6v6m-8-6 5-4 5 4M5 8 1 10m18-2 4 2M8 16h8"/>',
  fish: '<path d="M17 9Q8 1 2 12q6 11 15 3l5 3V6ZM7 11h.01m4-4q-3 4 0 10"/>',
  pulse: '<path d="M2 12h4L9 3l5 18 3-9h5"/>',
  arrows: '<path d="M3 7h17l-4-4m4 4-4 4M21 17H4l4-4m-4 4 4 4"/>',
  treasure: '<path d="M3 11V9a5 5 0 0 1 5-5h8q5 0 5 5v11H3Zm0 0h18m-13 0V5m8 6V5"/><rect x="10" y="10" width="4" height="5" rx="1" fill="currentColor"/>',
  sun: '<circle cx="12" cy="12" r="5" fill="currentColor"/><path d="M12 1v2m0 18v2M1 12h2m18 0h2M4 4l2 2m12 12 2 2m0-16-2 2M6 18l-2 2"/>',
  star: '<path d="m12 2 3.1 6.1 6.9 1-5 4.8 1.2 7.1-6.2-3.4L5.8 21 7 14 2 9.1l6.9-1Z" fill="currentColor"/>',
  moon: '<path d="M20 16a9.6 9.6 0 0 1-11-13 10 10 0 1 0 11 13Z" fill="currentColor"/>',
  heart: '<path d="M12 21 4 13C-3 5 7 0 12 7 17 0 27 5 20 13Z" fill="currentColor"/>'
};

export function icon(name, size = 24) {
  return `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${icons[name]}</svg>`;
}

export function esc(text) {
  return String(text).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#39;');
}

const hats = [
  '<path fill="#ffd54c" d="m34 33-7-21 17 8 6-15 8 14 16-8-6 23Z"/>',
  '<path fill="#57e5ca" d="M43 32q-4-13-19-20 27-4 30 17Q59 5 80 8 63 19 61 34Z"/>',
  '<g fill="#ff716c"><path d="M28 42q-8-27 22-27 26 0 28 27Z"/><path d="M32 39q34-13 58-3-4 11-58 8Z"/></g>',
  '<path fill="#fff5da" d="M23 37q-16-5-6-16 6-6 13 0 0-18 18-15 13 0 14 11 18-13 23 3 3 14-10 15l-3 8-49-2Z"/>',
  '<g fill="#67b7ff"><path d="M24 39Q0 36 14 8q16 4 24 22m14 1Q80 0 87 16q7 22-17 28Z"/><path fill="#ffd852" d="m54 34 4-18 13-4-2 21Z"/></g>',
  '<path fill="#ffb34a" d="M37 25Q24 1 48 13l7 5Q83-4 73 23L62 34Z"/><path fill="#ff716e" d="M14 43q35-17 70 0l-1 7q-30-13-69 0Z"/>',
  '<path fill="#9174f5" d="M30 32q0-24 21-21 22-1 22 24Z"/><g fill="#fff6d5"><circle cx="26" cy="33" r="12"/><circle cx="74" cy="33" r="12"/></g>',
  '<path fill="#7cd85e" d="M37 31 23 16l21 2L55 4l5 16 20 4-21 11Z"/><path fill="#fff7c1" d="m22 34 10-8 9 10-11 9Z"/>'
];

export function avatar(skin) {
  const color = COLORS[skin];
  const eyes = skin === 4 || skin === 5
    ? '<path fill="#19204a" d="M22 52h56l-4 11q-9 10-20 0l-4-7-4 7q-10 10-21 0Z"/><path stroke="white" stroke-width="3" d="m31 60 4-4m24 4 4-4"/>'
    : '<g fill="#181d46" stroke="none"><ellipse cx="35" cy="56" rx="6" ry="9"/><ellipse cx="65" cy="56" rx="6" ry="9"/></g><path stroke="white" stroke-width="4" d="M37 53h.1m30 0h.1"/>';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" class="avatar" aria-hidden="true">
    <g stroke="#151c49" stroke-width="4.6" stroke-linecap="round" stroke-linejoin="round">
      <path fill="${color}" d="M13 59Q13 24 50 24t37 35q0 10 5 16c11 13-7 21-18 10q-8 16-24 3-14 13-24-3C14 97-1 86 8 76q5-6 5-17Z"/>
      <path stroke="white" opacity=".55" stroke-width="6" d="M22 48q3-9 10-11"/>
      ${hats[skin]}${eyes}
      <path d="M42 69q8 11 16 0" fill="none"/>
      <path d="M24 67h5m42 0h5" stroke="#e74b65" opacity=".58" stroke-width="5"/>
    </g></svg>`;
}

export const shapes = [COLORS[2], COLORS[1], COLORS[3], COLORS[0]];
export const logo = `<img class="brand-icon" src="/logo.svg" alt=""><span class="brand-text">Talas!</span>`;
