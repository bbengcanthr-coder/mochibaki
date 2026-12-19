// Hand-tuned SVG icons for the UI (no emoji → consistent on every device)

const INK = '#3b2a2d';

export function mochiSVG(color = '#fff6ea', { eyes = 'none', mouth = 'none', blush = 'none', size = 64, shine = true } = {}) {
  return `<svg viewBox="0 0 64 64" width="${size}" height="${size}" aria-hidden="true">
    <ellipse cx="32" cy="53" rx="22" ry="4.5" fill="rgba(80,40,40,.12)"/>
    <path d="M8 44c0-17 10.7-29 24-29s24 12 24 29c0 6-5 9-24 9S8 50 8 44z" fill="${color}" stroke="rgba(60,30,30,.10)" stroke-width="1.2"/>
    ${shine ? '<ellipse cx="22" cy="25" rx="6" ry="3.2" fill="#fff" opacity=".7" transform="rotate(-25 22 25)"/>' : ''}
    ${faceSVG(eyes, mouth, blush, 32, 38, 1)}
  </svg>`;
}

export function dangoSVG(colors = ['#f9b7c9', '#fff6ea', '#a9cf8c'], { size = 64, glaze = null, cap = null } = {}) {
  const balls = colors.map((c, i) => {
    const cx = 15 + i * 17;
    return `<circle cx="${cx}" cy="34" r="10.5" fill="${c}" stroke="rgba(60,30,30,.10)" stroke-width="1.2"/>
      ${glaze ? `<path d="M${cx - 10} 32a10.5 10.5 0 0 1 21 0c-3 2-6 0-8 2s-4 1-5-1-5 1-8-1z" fill="${glaze}" opacity=".85"/>` : ''}
      ${cap ? `<path d="M${cx - 9} 30a10 10 0 0 1 18 0c-3 1.5-5-.5-9 .8s-6-.3-9-.8z" fill="${cap}"/>` : ''}
      <ellipse cx="${cx - 4}" cy="29" rx="3" ry="1.8" fill="#fff" opacity=".7"/>`;
  }).join('');
  return `<svg viewBox="0 0 64 64" width="${size}" height="${size}" aria-hidden="true">
    <ellipse cx="32" cy="50" rx="25" ry="3.5" fill="rgba(80,40,40,.12)"/>
    <rect x="2" y="32.6" width="62" height="2.8" rx="1.4" fill="#e3c590"/>
    ${balls}
  </svg>`;
}

export function faceSVG(eyes, mouth, blush, cx = 32, cy = 38, s = 1) {
  const ex = 7.5 * s, ey = cy - 3 * s;
  const eye = (x, side) => {
    switch (eyes) {
      case 'none': return '';
      case 'sparkle': return `<ellipse cx="${x}" cy="${ey}" rx="${3.4 * s}" ry="${4 * s}" fill="${INK}"/><circle cx="${x - 1.1 * s}" cy="${ey - 1.5 * s}" r="${1.3 * s}" fill="#fff"/><circle cx="${x + 1.1 * s}" cy="${ey + 1.4 * s}" r="${0.6 * s}" fill="#fff"/>`;
      case 'happy': return `<path d="M${x - 3 * s} ${ey + 1 * s}q${3 * s} ${-4.5 * s} ${6 * s} 0" stroke="${INK}" stroke-width="${1.7 * s}" fill="none" stroke-linecap="round"/>`;
      case 'sleepy': return `<path d="M${x - 3 * s} ${ey}q${3 * s} ${2.6 * s} ${6 * s} 0" stroke="${INK}" stroke-width="${1.6 * s}" fill="none" stroke-linecap="round"/>`;
      case 'wink': return side < 0 ? `<ellipse cx="${x}" cy="${ey}" rx="${2.4 * s}" ry="${2.8 * s}" fill="${INK}"/><circle cx="${x - 0.8 * s}" cy="${ey - 1 * s}" r="${0.8 * s}" fill="#fff"/>` : `<path d="M${x - 3 * s} ${ey + 1 * s}q${3 * s} ${-4.5 * s} ${6 * s} 0" stroke="${INK}" stroke-width="${1.7 * s}" fill="none" stroke-linecap="round"/>`;
      case 'cross': return side < 0
        ? `<path d="M${x - 2.6 * s} ${ey - 2.8 * s}l${4.6 * s} ${2.8 * s}l${-4.6 * s} ${2.8 * s}" stroke="${INK}" stroke-width="${1.7 * s}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`
        : `<path d="M${x + 2.6 * s} ${ey - 2.8 * s}l${-4.6 * s} ${2.8 * s}l${4.6 * s} ${2.8 * s}" stroke="${INK}" stroke-width="${1.7 * s}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
      default: return `<ellipse cx="${x}" cy="${ey}" rx="${2.4 * s}" ry="${2.8 * s}" fill="${INK}"/><circle cx="${x - 0.8 * s}" cy="${ey - 1 * s}" r="${0.8 * s}" fill="#fff"/>`;
    }
  };
  const my = cy + 2.5 * s;
  let m = '';
  switch (mouth) {
    case 'cat': m = `<path d="M${cx - 3.4 * s} ${my - 0.4 * s}q${1.7 * s} ${2.4 * s} ${3.4 * s} 0q${1.7 * s} ${2.4 * s} ${3.4 * s} 0" stroke="${INK}" stroke-width="${1.3 * s}" fill="none" stroke-linecap="round"/>`; break;
    case 'smile': m = `<path d="M${cx - 3 * s} ${my - 0.6 * s}q${3 * s} ${3.4 * s} ${6 * s} 0" stroke="${INK}" stroke-width="${1.4 * s}" fill="none" stroke-linecap="round"/>`; break;
    case 'open': m = `<path d="M${cx - 2.8 * s} ${my - 1 * s}h${5.6 * s}q0 ${4.4 * s} ${-2.8 * s} ${4.4 * s}t${-2.8 * s} ${-4.4 * s}z" fill="#8e2f3e"/><circle cx="${cx}" cy="${my + 2.4 * s}" r="${1.4 * s}" fill="#ff8fa3"/>`; break;
    case 'tongue': m = `<path d="M${cx - 3 * s} ${my - 0.6 * s}q${3 * s} ${3.2 * s} ${6 * s} 0" stroke="${INK}" stroke-width="${1.3 * s}" fill="none" stroke-linecap="round"/><ellipse cx="${cx + 0.6 * s}" cy="${my + 2 * s}" rx="${1.5 * s}" ry="${1.9 * s}" fill="#ff8fa3"/>`; break;
    case 'tiny': m = `<ellipse cx="${cx}" cy="${my}" rx="${1.3 * s}" ry="${1 * s}" fill="#8e2f3e"/>`; break;
    default: m = '';
  }
  let b = '';
  if (blush === 'round') b = `<ellipse cx="${cx - 13 * s}" cy="${cy + 1.5 * s}" rx="${3.6 * s}" ry="${2.3 * s}" fill="#ff8eaa" opacity=".55"/><ellipse cx="${cx + 13 * s}" cy="${cy + 1.5 * s}" rx="${3.6 * s}" ry="${2.3 * s}" fill="#ff8eaa" opacity=".55"/>`;
  if (blush === 'lines') b = [-1, 1].map((sd) => [-1, 0, 1].map((k) => `<path d="M${cx + sd * 13 * s + k * 1.8 * s - 0.6 * s} ${cy + 3 * s}l${1.2 * s} ${-2.6 * s}" stroke="#ff6f8f" stroke-width="${0.9 * s}" stroke-linecap="round"/>`).join('')).join('');
  return `${b}${eye(cx - ex, -1)}${eye(cx + ex, 1)}${m}`;
}

export const TOPPING_SVG = {
  sakura: `<svg viewBox="0 0 48 48"><g transform="translate(24 24)">${[0, 1, 2, 3, 4].map((i) => `<path transform="rotate(${i * 72})" d="M0 0C-7-5-8-14-3.5-17.5L0-14.5 3.5-17.5C8-14 7-5 0 0z" fill="#ffc3d4" stroke="#ff9fbc" stroke-width="1"/>`).join('')}<circle r="3.6" fill="#ff86a8"/>${[0, 1, 2, 3, 4].map((i) => `<circle transform="rotate(${i * 72 + 36})" cy="-6" r="1.4" fill="#ffd45e"/>`).join('')}</g></svg>`,
  strawberry: '<svg viewBox="0 0 48 48"><path d="M24 43C14 36 10 27 11.5 20.5 13 15 18 13.5 24 13.5S35 15 36.5 20.5C38 27 34 36 24 43z" fill="#ff4f64"/><g fill="#ffe08a">' + [[18, 22], [24, 20], [30, 22], [16, 28], [22, 27], [28, 27], [33, 28], [19, 33], [25, 33], [30, 33], [22, 38], [26, 38]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="1" ry="1.5"/>`).join('') + '</g><path d="M24 15l-6-4 4 .5-3-5 5 3.5 0-5 2 5 4-4-1 5 5-1z" fill="#5dbb63"/><ellipse cx="17" cy="21" rx="2.5" ry="1.4" fill="#fff" opacity=".55" transform="rotate(-30 17 21)"/></svg>',
  heart: '<svg viewBox="0 0 48 48"><path d="M24 40C10 31 6 23 8.5 16.5 11 10 19 9.5 24 16c5-6.5 13-6 15.5.5C42 23 38 31 24 40z" fill="#ff7aa2"/><ellipse cx="15.5" cy="17" rx="3.2" ry="2" fill="#fff" opacity=".6" transform="rotate(-35 15.5 17)"/></svg>',
  star: '<svg viewBox="0 0 48 48"><path d="M24 6l5.3 11.6 12.6 1.4-9.4 8.6 2.6 12.4L24 33.7 12.9 40l2.6-12.4L6.1 19l12.6-1.4z" fill="#ffd45c" stroke="#f3b93a" stroke-width="1.5" stroke-linejoin="round"/><circle cx="19" cy="20" r="1.8" fill="#fff" opacity=".7"/></svg>',
  bow: '<svg viewBox="0 0 48 48"><path d="M24 24C18 15 7 13 7.5 20.5 8 28 18 29 24 24zM24 24c6-9 17-11 16.5-3.5C40 28 30 29 24 24z" fill="#ff8fb5" stroke="#f06d99" stroke-width="1.2"/><path d="M22 25l-6 13 4-1.5 2 3 3-14zM26 25l6 13-4-1.5-2 3-3-14z" fill="#ff8fb5" stroke="#f06d99" stroke-width="1.2" stroke-linejoin="round"/><circle cx="24" cy="24" r="4" fill="#ff7aa6"/></svg>',
  leaf: '<svg viewBox="0 0 48 48"><path d="M10 38C10 20 22 9 40 8c-1 18-12 30-30 30z" fill="#7cc46a"/><path d="M12 36C20 27 27 20 36 12" stroke="#4f9a48" stroke-width="1.8" fill="none" stroke-linecap="round"/></svg>',
  sprinkles: '<svg viewBox="0 0 48 48">' + [['#ff8fab', 12, 14, 30], ['#ffd45c', 26, 10, -20], ['#8fd3ff', 35, 18, 60], ['#9ee29a', 18, 26, -50], ['#c9a5ff', 30, 30, 20], ['#ff8fab', 14, 36, 80], ['#ffd45c', 36, 36, -30], ['#8fd3ff', 23, 40, 10]].map(([c, x, y, r]) => `<rect x="${x - 4}" y="${y - 1.6}" width="8" height="3.2" rx="1.6" fill="${c}" transform="rotate(${r} ${x} ${y})"/>`).join('') + '</svg>',
  gold: '<svg viewBox="0 0 48 48"><defs><linearGradient id="gg" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#fff0b3"/><stop offset=".5" stop-color="#f3c84f"/><stop offset="1" stop-color="#d9a12a"/></linearGradient></defs><path d="M10 14l9-4 6 6-5 7-9-1z" fill="url(#gg)"/><path d="M27 22l10-3 2 9-7 5-6-4z" fill="url(#gg)"/><path d="M14 30l7 1 2 7-8 2-3-5z" fill="url(#gg)"/></svg>',
  sesame: '<svg viewBox="0 0 48 48">' + [[14, 14, 20, '#fff6e2'], [24, 11, -30, '#2b2324'], [34, 16, 50, '#fff6e2'], [18, 25, -60, '#2b2324'], [29, 24, 10, '#fff6e2'], [12, 34, 40, '#2b2324'], [23, 36, -10, '#fff6e2'], [35, 33, 70, '#2b2324']].map(([x, y, r, c]) => `<ellipse cx="${x}" cy="${y}" rx="2.4" ry="4" fill="${c}" stroke="#bfae95" stroke-width=".7" transform="rotate(${r} ${x} ${y})"/>`).join('') + '</svg>',
};

export const UI = {
  music: '<svg viewBox="0 0 24 24" width="22" height="22"><path d="M9 18.5a2.5 2.5 0 1 1-2.5-2.5H9V5.5l10-2v12a2.5 2.5 0 1 1-2.5-2.5H19" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  musicOff: '<svg viewBox="0 0 24 24" width="22" height="22"><path d="M9 18.5a2.5 2.5 0 1 1-2.5-2.5H9V5.5l10-2v12a2.5 2.5 0 1 1-2.5-2.5H19" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" opacity=".45"/><path d="M4 4l16 16" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>',
  home: '<svg viewBox="0 0 24 24" width="22" height="22"><path d="M3.5 11L12 4l8.5 7M6 9.5V19a1 1 0 0 0 1 1h3.5v-5h3v5H17a1 1 0 0 0 1-1V9.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  undo: '<svg viewBox="0 0 24 24" width="18" height="18"><path d="M9 7L4 12l5 5M4.5 12H15a5 5 0 0 1 0 10h-2" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" transform="translate(0 -3)"/></svg>',
  trash: '<svg viewBox="0 0 24 24" width="18" height="18"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  dice: '<svg viewBox="0 0 24 24" width="18" height="18"><rect x="3.5" y="3.5" width="17" height="17" rx="4" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="8.5" cy="8.5" r="1.5" fill="currentColor"/><circle cx="15.5" cy="15.5" r="1.5" fill="currentColor"/><circle cx="12" cy="12" r="1.5" fill="currentColor"/><circle cx="15.5" cy="8.5" r="1.5" fill="currentColor"/><circle cx="8.5" cy="15.5" r="1.5" fill="currentColor"/></svg>',
  rotate: '<svg viewBox="0 0 24 24" width="18" height="18"><path d="M20 12a8 8 0 1 1-2.3-5.6M20 4v4.5h-4.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  download: '<svg viewBox="0 0 24 24" width="20" height="20"><path d="M12 4v11m0 0l-4.5-4.5M12 15l4.5-4.5M5 19.5h14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  replay: '<svg viewBox="0 0 24 24" width="20" height="20"><path d="M4 12a8 8 0 1 0 2.3-5.6M4 4v4.5h4.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  user: '<svg viewBox="0 0 24 24" width="20" height="20"><circle cx="12" cy="8.5" r="4" fill="none" stroke="currentColor" stroke-width="2"/><path d="M4.5 20c1.2-3.8 4-5.5 7.5-5.5s6.3 1.7 7.5 5.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  arrow: '<svg viewBox="0 0 24 24" width="18" height="18"><path d="M5 12h13m-5-5l5 5-5 5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  back: '<svg viewBox="0 0 24 24" width="18" height="18"><path d="M19 12H6m5-5l-5 5 5 5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  scroll: '<svg viewBox="0 0 24 24" width="20" height="20"><rect x="3" y="8" width="18" height="8" rx="4" fill="#fffaf0" stroke="currentColor" stroke-width="1.8"/><rect x="10.5" y="7.2" width="3" height="9.6" fill="#e5484d"/></svg>',
  close: '<svg viewBox="0 0 24 24" width="20" height="20"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>',
};
