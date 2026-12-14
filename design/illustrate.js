// Isometric illustrations for the concept designs, drawn in SPFI's own style from each variant's real
// dimensions (heights, row pitch, module size). Pure string output: no DOM, testable in Node.
// Schematic drawings for explanation, not for construction.
import { MODULE } from './layout.js';

const e = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const f1 = n => (Math.round(n * 10) / 10).toString();
const CX = Math.cos(Math.PI / 6), SY = 0.5;
const proj = ([x, y, z]) => [(x - y) * CX, (x + y) * SY - z];
const rad = d => d * Math.PI / 180;

/** Collects 3D primitives, sorts them back to front (depth = x + y + z) and fits them into a viewBox. */
function makeScene() {
  const items = [], labels = [];
  const add = (kind, pts, cls, extra = {}) => {
    const c = pts.reduce((s, p) => [s[0] + p[0], s[1] + p[1], s[2] + p[2]], [0, 0, 0]).map(v => v / pts.length);
    items.push({ kind, pts, cls, depth: extra.depth ?? (c[0] + c[1] + c[2] * 0.6), ...extra });
  };
  return {
    poly: (pts, cls, extra) => add('poly', pts, cls, extra),
    line: (pts, cls, extra) => add('line', pts, cls, extra),
    dot: (pt, r, cls, extra) => add('dot', [pt], cls, { r, ...extra }),
    label: (pt, text, opts = {}) => labels.push({ pt, text, ...opts }),
    reserve: pt => labels.push({ pt, reserve: true }),
    render({ width = 640, pad = 14, cls = '', aria = '', rtl = false } = {}) {
      const all = items.flatMap(i => i.pts).concat(labels.map(l => l.pt));
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      for (const p of all) { const [x, y] = proj(p); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
      const k = (width - 2 * pad) / (x1 - x0 || 1), H = (y1 - y0) * k + 2 * pad;
      const P = p => { const [x, y] = proj(p); return [(x - x0) * k + pad, (y - y0) * k + pad]; };
      const S = p => P(p).map(f1).join(',');
      const body = items.sort((a, b) => a.depth - b.depth).map(i => {
        if (i.kind === 'poly') return `<path class="${i.cls}" d="M${i.pts.map(S).join('L')}Z"/>`;
        if (i.kind === 'line') return `<path class="${i.cls}" d="M${i.pts.map(S).join('L')}"/>`;
        const [cx, cy] = P(i.pts[0]);
        return `<ellipse class="${i.cls}" cx="${f1(cx)}" cy="${f1(cy)}" rx="${f1(i.r * k)}" ry="${f1(i.r * k * (i.flat ?? 1))}"/>`;
      }).join('');
      const lab = labels.filter(l => !l.reserve).map(l => {
        const [x, y] = P(l.pt), anchor = l.anchor ?? 'start';
        const a = rtl ? ({ start: 'end', end: 'start' }[anchor] ?? anchor) : anchor;
        const dx = l.dx ?? 0;
        return `<text class="${l.cls || 'il-label'}" x="${f1(x + dx)}" y="${f1(y + (l.dy ?? 0))}" text-anchor="${a}">${l.html ?? e(l.text)}</text>`;
      }).join('');
      return `<svg class="il ${cls}" viewBox="0 0 ${width} ${f1(H)}" role="img" aria-label="${e(aria)}"${rtl ? ' direction="rtl"' : ''}>${body}${lab}</svg>`;
    },
  };
}

/** Which crop drawing to use: trees for orchards and citrus, low bushes for vegetables, flowers and roots, tufts for grain. */
export function cropKind(category, group) {
  if (!/גד"ש|גידולי שדה|פרחים/.test(category || '')) return 'tree';
  if (/פרחים/.test(category || '') || ['leafy_vegetables', 'fruiting_vegetables', 'tubers_roots', 'berries'].includes(group)) return 'veg';
  return 'grain';
}

function crop(sc, kind, x, y, scale = 1) {
  if (kind === 'tree') {
    sc.line([[x, y, 0], [x, y, 1.6 * scale]], 'il-trunk', { depth: x + y + 0.2 });
    sc.dot([x, y, 2.4 * scale], 1.25 * scale, 'il-canopy', { depth: x + y + 1.6 });
    sc.dot([x - 0.35, y - 0.35, 2.75 * scale], 0.55 * scale, 'il-canopy-hi', { depth: x + y + 1.61 });
  } else if (kind === 'veg') {
    sc.dot([x, y, 0.28], 0.42, 'il-veg', { flat: 0.75, depth: x + y + 0.1 });
  } else {
    for (const d of [-0.18, 0, 0.18]) sc.line([[x + d, y, 0], [x + d * 1.8, y + d, 0.85]], 'il-grain', { depth: x + y + 0.1 });
  }
}

/** A flat module table as a quad with module division lines. corners: [a, b, c, d] going round; nu along a→b, nv along b→c. */
function table(sc, [a, b, c, d], nu, nv, depthBias = 0) {
  const lerp = (p, q, t) => p.map((v, i) => v + (q[i] - v) * t);
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const segs = Math.max(1, Math.round(len / 3)); // split long tables so they sort correctly against crops and posts
  for (let sgi = 0; sgi < segs; sgi++) {
    const s0 = sgi / segs, s1 = (sgi + 1) / segs;
    const A = lerp(a, b, s0), B = lerp(a, b, s1), C = lerp(d, c, s1), D = lerp(d, c, s0);
    const cent = [A, B, C, D].reduce((s, p) => s.map((v, i) => v + p[i] / 4), [0, 0, 0]);
    const depth = cent[0] + cent[1] + cent[2] * 0.6 + depthBias;
    sc.poly([A, B, C, D], 'il-panel', { depth });
    for (let i = 1; i < nu; i++) { const u = i / nu; if (u > s0 + 1e-9 && u < s1 - 1e-9) sc.line([lerp(a, b, u), lerp(d, c, u)], 'il-cell', { depth: depth + 0.001 }); }
    for (let j = 1; j < nv; j++) sc.line([lerp(A, D, j / nv), lerp(B, C, j / nv)], 'il-cell', { depth: depth + 0.001 });
    sc.line([A, B], 'il-panel-edge', { depth: depth + 0.002 });
    sc.line([D, C], 'il-panel-edge', { depth: depth + 0.002 });
    if (sgi === 0) sc.line([A, D], 'il-panel-edge', { depth: depth + 0.002 });
    if (sgi === segs - 1) sc.line([B, C], 'il-panel-edge', { depth: depth + 0.002 });
  }
}

function slab(sc, Lx, Ly, strip) {
  sc.poly([[0, 0, 0], [Lx, 0, 0], [Lx, Ly, 0], [0, Ly, 0]], 'il-ground', { depth: -1e6 });
  sc.poly([[0, Ly, 0], [Lx, Ly, 0], [Lx, Ly, -0.9], [0, Ly, -0.9]], 'il-soil', { depth: -1e6 + 1 });
  sc.poly([[Lx, 0, 0], [Lx, Ly, 0], [Lx, Ly, -0.9], [Lx, 0, -0.9]], 'il-soil-side', { depth: -1e6 + 1 });
  if (strip) sc.poly([[0, 0, 0], [strip, 0, 0], [strip, Ly, 0], [0, Ly, 0]], 'il-strip', { depth: -1e6 + 2 });
}

/**
 * Isometric scene of one variant over a small block of the field (three rows, real pitch and heights).
 * opts: { kind, labels, t, rtl, width, thumb }
 */
export function variantScene(v, sec, pitch, opts = {}) {
  const { kind = 'grain', labels = false, t = (a) => a, rtl = false, width = 640, thumb = false } = opts;
  const sc = makeScene(), m = t(' m', ' מ׳');
  const k = v.key, strip = labels ? 4 : 0;
  const nRows = k === 'C' ? 4 : k === 'D' || k === 'E' ? 2 : 3;
  const Lx = k === 'D' ? 26 : 24, Ly = nRows * pitch, x0 = strip + 1.2, x1 = Lx - 1;
  const step = thumb ? 2.6 : 1.7;
  const kindHere = k === 'E' ? 'veg' : kind;
  slab(sc, Lx, Ly, strip);
  const yc = i => pitch * (i + 0.5);

  // crops first (sorted with the structures by depth)
  const lane = y => { // keep crops off the structure lines where they would stand in the way
    if (k === 'C') return [...Array(nRows).keys()].every(i => Math.abs(y - yc(i)) > 0.7);
    return true;
  };
  if (kindHere === 'tree') {
    const ys = k === 'B' ? [...Array(nRows).keys()].map(yc) : [...Array(nRows * 2).keys()].map(i => pitch * (i / 2 + 0.25)).filter(y => y < Ly - 1);
    const sp = thumb ? 5 : 4;
    for (const y of ys) for (let x = x0 + 1.5; x < x1; x += sp) crop(sc, 'tree', x, y, k === 'B' || k === 'D' ? 0.85 : 0.75);
  } else {
    for (let y = 0.8; y < Ly - 0.4; y += step) if (lane(y)) for (let x = x0 + 0.4; x < x1; x += step) {
      if (k === 'E' && [...Array(nRows).keys()].some(i => Math.abs(y - (yc(i) - pitch / 2)) < 0.5)) continue;
      crop(sc, kindHere, x, y);
    }
  }

  if (k === 'A') {
    const d = sec.depth / 2;
    for (let i = 0; i < nRows; i++) {
      const y = yc(i), lo = sec.lowerEdge, hi = sec.top;
      for (let x = x0; x <= x1 + 0.01; x += (x1 - x0) / 3) {
        sc.line([[x, y + d, 0], [x, y + d, lo]], 'il-post', { depth: x + y + d });
        sc.line([[x, y - d, 0], [x, y - d, hi]], 'il-post', { depth: x + y - d });
      }
      table(sc, [[x0, y + d, lo], [x1, y + d, lo], [x1, y - d, hi], [x0, y - d, hi]], Math.round((x1 - x0) / MODULE.short / 2), v.modulesUp ?? 2, 2);
    }
  } else if (k === 'B') {
    const half = MODULE.long / 2, a = rad(30);
    for (let i = 0; i < nRows; i++) {
      const y = yc(i), z = sec.axis;
      for (let x = x0; x <= x1 + 0.01; x += (x1 - x0) / 3) sc.line([[x, y, 0], [x, y, z]], 'il-post', { depth: x + y });
      sc.line([[x0 - 0.3, y, z], [x1 + 0.3, y, z]], 'il-axis', { depth: x0 + y + z });
      table(sc, [[x0, y + half * Math.cos(a), z - half * Math.sin(a)], [x1, y + half * Math.cos(a), z - half * Math.sin(a)], [x1, y - half * Math.cos(a), z + half * Math.sin(a)], [x0, y - half * Math.cos(a), z + half * Math.sin(a)]], Math.round((x1 - x0) / MODULE.short / 2), 1, 3);
    }
  } else if (k === 'C') {
    for (let i = 0; i < nRows; i++) {
      const y = yc(i);
      sc.poly([[x0, y - 0.3, 0.01], [x1, y - 0.3, 0.01], [x1, y + 0.3, 0.01], [x0, y + 0.3, 0.01]], 'il-strip', { depth: x0 + y - 50 });
      for (let x = x0; x <= x1 + 0.01; x += (x1 - x0) / 4) sc.line([[x, y, 0], [x, y, sec.top + 0.1]], 'il-post', { depth: x + y + 0.05 });
      table(sc, [[x0, y, sec.lowerEdge], [x1, y, sec.lowerEdge], [x1, y, sec.top], [x0, y, sec.top]], Math.round((x1 - x0) / MODULE.long), v.modulesUp ?? 2, 0.02);
    }
  } else if (k === 'D') {
    const w = sec.tableWidth / 2, half = sec.depth / 2, a = rad(30), along = v.along ?? 12;
    for (let i = 0; i < nRows; i++) {
      const y = yc(i);
      for (let x = x0 + w + 0.5; x + w <= x1 + 0.6; x += along) {
        const z = sec.axis;
        sc.line([[x, y, 0], [x, y, z]], 'il-post', { depth: x + y });
        table(sc, [[x - w, y + half * Math.cos(a), z - half * Math.sin(a)], [x + w, y + half * Math.cos(a), z - half * Math.sin(a)], [x + w, y - half * Math.cos(a), z + half * Math.sin(a)], [x - w, y - half * Math.cos(a), z + half * Math.sin(a)]], v.tableModulesWide ?? 6, v.tableModulesHigh ?? 2, 3);
      }
    }
  } else if (k === 'E') {
    const g = v.gutter, r = v.ridge;
    for (let i = 0; i < nRows; i++) {
      const ya = i * pitch, yb = ya + pitch, ym = ya + pitch / 2;
      for (let x = x0; x <= x1 + 0.01; x += (x1 - x0) / 4) {
        sc.line([[x, ya, 0], [x, ya, g], [x, ym, r], [x, yb, g], [x, yb, 0]], 'il-frame', { depth: x + ym + 2 });
      }
      sc.poly([[x0, ya, g], [x1, ya, g], [x1, ym, r], [x0, ym, r]], 'il-glass', { depth: x1 + ya + r });
      // south-facing slope (toward the viewer) carries modules on part of its width, from the ridge down
      const pv = Math.min(1, (v.roofCover ?? 0.25) * 2), yp = ym + (yb - ym) * pv, zp = r - (r - g) * pv;
      sc.poly([[x0, yp, zp], [x1, yp, zp], [x1, yb, g], [x0, yb, g]], 'il-glass', { depth: x1 + yb + g + 3 });
      table(sc, [[x0, yp, zp], [x1, yp, zp], [x1, ym, r], [x0, ym, r]], Math.round((x1 - x0) / MODULE.short / 2), 1, 4);
      if (i === nRows - 1) sc.poly([[x0, yb, 0], [x1, yb, 0], [x1, yb, g], [x0, yb, g]], 'il-glass-wall', { depth: x1 + yb + 6 });
    }
    sc.poly([[x1, 0, 0], [x1, Ly, 0], [x1, Ly, g], [x1, Ly - pitch / 2, r], [x1, pitch * (nRows - 1), g], [x1, pitch / 2, r], [x1, 0, g]], 'il-glass-wall', { depth: x1 + Ly + 7 });
  }

  if (labels) {
    const ref = 2.1, xm = x0 - 0.6, yf = Ly - 0.3;
    // height of the lowest panel edge (axis for trackers), with the 2.1 m reference line
    const hv = k === 'B' || k === 'D' ? sec.axis : sec.lowerEdge;
    const hName = k === 'B' || k === 'D' ? t('axis', 'ציר') : k === 'E' ? t('gutter', 'מרזב') : t('lowest edge', 'קצה תחתון');
    const yh = k === 'A' ? yc(nRows - 1) + sec.depth / 2 : k === 'E' ? Ly : yc(nRows - 1);
    sc.line([[xm, yh, 0], [xm, yh, hv]], 'il-dim', { depth: 1e6 });
    sc.line([[xm - 0.5, yh, hv], [xm + 0.5, yh, hv]], 'il-dim', { depth: 1e6 });
    sc.label([xm, yh, hv / 2 + 0.3], `${hName} ${f1(hv)}${m}`, { anchor: 'end', dx: -6, cls: 'il-label il-strong' });
    sc.line([[xm - 0.4, yh + 0.4, ref], [x1, yh + 0.4, ref]], 'il-ref', { depth: 1e6 });
    sc.label([x1, yh + 0.4, ref], `2.1${m}`, { dx: 6, dy: 4, cls: 'il-label il-ref-text' });
    // row pitch at the right-hand edge
    const ya = yc(nRows - 2), yb = yc(nRows - 1);
    sc.line([[Lx + 0.8, ya, 0], [Lx + 0.8, yb, 0]], 'il-dim', { depth: 1e6 });
    sc.line([[Lx + 0.4, ya, 0], [Lx + 1.2, ya, 0]], 'il-dim', { depth: 1e6 });
    sc.line([[Lx + 0.4, yb, 0], [Lx + 1.2, yb, 0]], 'il-dim', { depth: 1e6 });
    sc.reserve([Lx + 7.5, (ya + yb) / 2 - 6, 0]);
    sc.reserve([xm - 9, yh + 9, hv / 2]);
    sc.reserve([Lx / 2, Ly, -1.5]);
    sc.reserve([x1 + 3, yh - 3, ref]);
    sc.label([Lx + 1.2, (ya + yb) / 2, 0], `${k === 'E' ? t('span', 'מפתח') : t('pitch', 'מרווח')} ${f1(pitch)}${m}`, { dx: 8, dy: 12, cls: 'il-label il-strong' });
    // An / Ai
    const area = (sub, word) => `A<tspan class="il-sub" dy="4">${sub}</tspan><tspan class="il-area-word" dy="-4"> ${e(word)}</tspan>`;
    sc.label([strip / 2, Ly * 0.45, 0], '', { html: area('i', t('not cultivated', 'לא מעובד')), anchor: 'end', dx: -4, dy: 22, cls: 'il-label il-area' });
    sc.reserve([strip / 2 - 6, Ly * 0.45 + 6, 0]);
    sc.label([Lx * 0.55, Ly, 0], '', { html: area('n', t('cultivated', 'מעובד')), anchor: 'start', dx: 4, dy: 22, cls: 'il-label il-area' });
  }
  return sc.render({ width, cls: thumb ? 'il-thumb' : 'il-scene', rtl, aria: labels ? t(`Illustration of ${v.name[0]}: heights, row pitch and areas`, `איור של ${v.name[1]}: גבהים, מרווח שורות ושטחים`) : (rtl ? v.name[1] : v.name[0]) });
}

/** Exploded view of a generic bifacial glass–glass module. */
export function moduleExploded(t, rtl = false) {
  const sc = makeScene();
  const W = 2.2, D = 1.05, gap = 0.62; // drawn proportions close to a 2.382 × 1.134 m module
  const layer = (z, cls) => sc.poly([[0, 0, z], [W, 0, z], [W, D, z], [0, D, z]], cls, { depth: z * 100 });
  const layers = [
    { z: 6 * gap, cls: 'il-m-frame', name: t('Aluminium frame', 'מסגרת אלומיניום'), note: t('stiffens the module, carries the clamps', 'מקשיחה את הפאנל ומחזיקה את התפסים') },
    { z: 5 * gap, cls: 'il-m-glass', name: t('Front glass, tempered', 'זכוכית קדמית מחוסמת'), note: t('low-iron, with an anti-reflective coating', 'דלת ברזל, עם ציפוי נגד החזרה') },
    { z: 4 * gap, cls: 'il-m-eva', name: t('Encapsulant (EVA or POE)', 'שכבת כימוס (EVA או POE)'), note: t('bonds the layers, keeps out moisture', 'מדביקה את השכבות ומונעת לחות') },
    { z: 3 * gap, cls: 'il-m-cells', name: t('Solar cells and busbars', 'תאים סולאריים ופסי צבירה'), note: t('silicon cells in strings, joined by copper ribbons', 'תאי סיליקון במחרוזות, מחוברים בסרטי נחושת') },
    { z: 2 * gap, cls: 'il-m-eva', name: t('Encapsulant (EVA or POE)', 'שכבת כימוס (EVA או POE)'), note: '' },
    { z: gap, cls: 'il-m-glass', name: t('Rear glass', 'זכוכית אחורית'), note: t('lets light from the ground reach the cells', 'מאפשרת לאור מהקרקע להגיע לתאים') },
  ];
  for (const l of layers) {
    if (l.cls === 'il-m-frame') {
      const f = 0.07, z = l.z, bar = (a, b, c, d) => sc.poly([[a, b, z], [c, b, z], [c, d, z], [a, d, z]], 'il-m-frame', { depth: z * 100 });
      bar(0, 0, W, f); bar(0, D - f, W, D); bar(0, 0, f, D); bar(W - f, 0, W, D);
    } else layer(l.z, l.cls);
    if (l.cls === 'il-m-cells') {
      const nx = 12, ny = 6, cw = W / nx, ch = D / ny;
      for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
        const a = i * cw + 0.012, b = j * ch + 0.012;
        sc.poly([[a, b, l.z], [a + cw - 0.024, b, l.z], [a + cw - 0.024, b + ch - 0.024, l.z], [a, b + ch - 0.024, l.z]], 'il-m-cell', { depth: l.z * 100 + 1 });
      }
      for (let j = 0; j < ny; j++) for (const q of [0.3, 0.7]) sc.line([[0.02, (j + q) * ch, l.z], [W - 0.02, (j + q) * ch, l.z]], 'il-m-ribbon', { depth: l.z * 100 + 2 });
      sc.line([[0.03, 0.02, l.z], [0.03, D - 0.02, l.z]], 'il-m-bus', { depth: l.z * 100 + 3 });
      sc.line([[W - 0.03, 0.02, l.z], [W - 0.03, D - 0.02, l.z]], 'il-m-bus', { depth: l.z * 100 + 3 });
    }
  }
  // junction box under the rear glass, with two cables
  const jx = W * 0.45, jy = 0.12, jz = gap - 0.42;
  sc.poly([[jx, jy, jz], [jx + 0.3, jy, jz], [jx + 0.3, jy + 0.14, jz], [jx, jy + 0.14, jz]], 'il-m-jbox', { depth: 0.5 });
  sc.poly([[jx, jy + 0.14, jz], [jx + 0.3, jy + 0.14, jz], [jx + 0.3, jy + 0.14, jz - 0.1], [jx, jy + 0.14, jz - 0.1]], 'il-m-jbox-side', { depth: 0.6 });
  sc.line([[jx + 0.08, jy + 0.14, jz - 0.05], [jx + 0.05, jy + 0.7, jz - 0.5]], 'il-m-cable', { depth: 0.7 });
  sc.line([[jx + 0.22, jy + 0.14, jz - 0.05], [jx + 0.3, jy + 0.7, jz - 0.5]], 'il-m-cable', { depth: 0.7 });
  // labels: leader from the right-hand corner of each layer to a column on the right
    for (const l of layers) {
    const from = [W, 0, l.z], at = [W + 0.5, -0.5, l.z];
    sc.line([from, at], 'il-leader', { depth: 1e6 });
    sc.label(at, l.name, { dx: 6, dy: l.note ? -2 : 4, cls: 'il-label il-strong' });
    if (l.note) sc.label(at, l.note, { dx: 6, dy: 13, cls: 'il-label il-small' });
  }
  const end = [jx + 0.3, jy + 0.7, jz - 0.5];
  sc.label(end, t('Junction box', 'תיבת חיבורים'), { dx: 8, dy: -2, cls: 'il-label il-strong' });
  sc.label(end, t('cables run from here to the inverter', 'מכאן הכבלים יוצאים לממיר'), { dx: 8, dy: 13, cls: 'il-label il-small' });
  sc.reserve([W + 0.5 + 2.2, -0.5 - 2.2, 3 * gap]);
  sc.reserve([jx, jy + 1.2, jz - 0.9]);
  return sc.render({ width: 640, cls: 'il-module', rtl, aria: t('Exploded view of a bifacial solar module', 'מבט מפורק של פאנל סולארי דו-פני') });
}

/** A small water, energy and food illustration: panel row → pump → tank → drip line on the crop. */
export function waterScene(t, kind, rtl = false) {
  const sc = makeScene();
  const Lx = 18, Ly = 10;
  slab(sc, Lx, Ly, 0);
  for (let y = 5.2; y < Ly - 0.4; y += 1.5) for (let x = 6.5; x < Lx - 0.5; x += 1.6) crop(sc, kind === 'tree' ? 'veg' : kind, x, y);
  // a short PV row on the left
  table(sc, [[1, 4.2, 2.2], [5.5, 4.2, 2.2], [5.5, 2.4, 3.2], [1, 2.4, 3.2]], 4, 2, 2);
  for (const x of [1.2, 5.3]) { sc.line([[x, 4.2, 0], [x, 4.2, 2.2]], 'il-post'); sc.line([[x, 2.4, 0], [x, 2.4, 3.2]], 'il-post'); }
  // pump house and tank
  sc.poly([[7, 1, 0], [8.4, 1, 0], [8.4, 1, 1.4], [7, 1, 1.4]], 'il-box-front', { depth: 12 });
  sc.poly([[8.4, 0, 0], [8.4, 1, 0], [8.4, 1, 1.4], [8.4, 0, 1.4]], 'il-box-side', { depth: 12 });
  sc.poly([[7, 0, 1.4], [8.4, 0, 1.4], [8.4, 1, 1.4], [7, 1, 1.4]], 'il-box-top', { depth: 12.5 });
  const tx = 14, ty = 0.4, r = 1.2, h = 3, a = r * 0.577;
  sc.dot([tx, ty, 0], r, 'il-tank', { flat: 0.58, depth: tx + ty + 0.5 });
  sc.poly([[tx - a, ty + a, 0], [tx + a, ty - a, 0], [tx + a, ty - a, h], [tx - a, ty + a, h]], 'il-tank-body', { depth: tx + ty + 1 });
  sc.dot([tx, ty, h], r, 'il-tank-top', { flat: 0.58, depth: tx + ty + 2 });
  // cable from the row to the pump, pipe from the pump to the tank and on to the drip lines
  sc.line([[5.5, 3.3, 0.05], [7.7, 1, 0.05]], 'il-cable', { depth: 1e5 });
  sc.line([[8.4, 0.5, 0.3], [tx, ty, 0.3]], 'il-pipe', { depth: 1e5 });
  sc.line([[tx, ty + 0.8, 0.05], [tx, 4.8, 0.05], [6.2, 4.8, 0.05]], 'il-pipe', { depth: 1e5 });
  for (let y = 5.2; y < Ly - 0.4; y += 1.5) sc.line([[6.2, y - 0.4, 0.04], [Lx - 0.4, y - 0.4, 0.04]], 'il-drip', { depth: 1e5 });
  sc.line([[6.2, 4.8, 0.04], [6.2, Ly - 0.6, 0.04]], 'il-drip', { depth: 1e5 });
  sc.label([3.2, 3.3, 3.4], t('Panels', 'פאנלים'), { anchor: 'middle', dy: -8, cls: 'il-label il-strong' });
  sc.label([7.7, 0.5, 1.5], t('Pump', 'משאבה'), { anchor: 'end', dx: -14, dy: -2, cls: 'il-label il-strong' });
  sc.label([tx, ty, h + 0.6], t('Water storage', 'אגירת מים'), { anchor: 'middle', dy: -8, cls: 'il-label il-strong' });
  sc.label([Lx - 2, Ly, 0], t('Drip lines', 'קווי טפטוף'), { anchor: 'end', dy: 22, cls: 'il-label il-strong' });
  return sc.render({ width: 520, cls: 'il-water', rtl, aria: t('Panels powering an irrigation pump and water storage', 'פאנלים המפעילים משאבת השקיה ואגירת מים') });
}
