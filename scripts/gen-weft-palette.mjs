// Generates app/weft-palette.css: every hex colour in app/globals.css and app/reports.css,
// re-declared with its Weft (getblade/weft) equivalent under :root[data-palette="weft"].
// Toggle with <PaletteSwitch /> (app/PaletteSwitch.tsx). Run: node scripts/gen-weft-palette.mjs
import { readFileSync, writeFileSync } from 'node:fs';

// Weft palette (src/styles/globals.css in getblade/weft).
const WEFT = {
  'white-500': '#FFFFFF',
  'zinc-50': '#FAFAFA', 'zinc-100': '#F4F4F5', 'zinc-200': '#E4E4E7', 'zinc-300': '#D4D4D8', 'zinc-400': '#9F9FA9',
  'zinc-450': '#8A8A93', 'zinc-500': '#71717B', 'zinc-550': '#6B6B74', 'zinc-600': '#52525C', 'zinc-700': '#3F3F46',
  'zinc-800': '#27272A', 'zinc-900': '#18181B', 'zinc-1000': '#09090B',
  'lime-50': '#F7FCEB', 'lime-100': '#EEF8D6', 'lime-200': '#DCF0AE', 'lime-300': '#BFE672', 'lime-400': '#A3CC52',
  'lime-500': '#86AD3A', 'lime-600': '#688A2C', 'lime-700': '#4F6924', 'lime-800': '#3E521F', 'lime-900': '#33441D', 'lime-1000': '#1A250B',
  'green-50': '#F0FDF4', 'green-100': '#DCFCE7', 'green-200': '#B9F8CF', 'green-400': '#05DF72', 'green-600': '#00A63E',
  'green-700': '#008236', 'green-800': '#016630', 'green-900': '#0D542B', 'green-1000': '#032E15',
  'red-50': '#FEF2F2', 'red-100': '#FFE2E2', 'red-200': '#FFC9C9', 'red-400': '#FF6467', 'red-500': '#FB2C36',
  'red-600': '#E7000B', 'red-700': '#C10007', 'red-800': '#9F0712', 'red-900': '#82181A', 'red-1000': '#460809',
  'amber-50': '#FFFBEB', 'amber-200': '#FEE685', 'amber-400': '#FFB900', 'amber-600': '#E17100', 'amber-800': '#973C00', 'amber-1000': '#461901',
  'blue-50': '#EFF6FF', 'blue-200': '#BEDBFF', 'blue-400': '#51A2FF', 'blue-500': '#2B7FFF', 'blue-600': '#155DFC',
  'blue-700': '#1447E6', 'blue-800': '#193CB8', 'blue-1000': '#162456',
  'orange-600': '#E8590C',
};

// Explicit choices (the "Yours vs Weft" table in Paper); everything else uses the nearest Weft shade.
const CHOSEN = {
  '#bfe672': 'lime-300', '#b5de63': 'lime-400', '#a9d25a': 'lime-400', '#f3f9e4': 'lime-50', '#e3f2c4': 'lime-100',
  '#5f8f1c': 'lime-600', '#1a250b': 'lime-1000', '#008236': 'green-700', '#f0fdf4': 'green-50',
  '#bb4d00': 'amber-800', '#fffbeb': 'amber-50', '#fdf8ef': 'amber-50', '#d9622b': 'orange-600', '#dc2626': 'red-600',
  '#5e6ad2': 'blue-600', '#6d78d5': 'blue-500',
  '#efeff0': 'zinc-100', '#f9f9fa': 'zinc-50', '#f3f3f4': 'zinc-100', '#e1e1e2': 'zinc-200', '#e4e4e6': 'zinc-200',
  '#e8e8e8': 'zinc-200', '#ececed': 'zinc-200', '#dcdcde': 'zinc-300', '#1b1b1b': 'zinc-900', '#1a1a1a': 'zinc-900',
  '#2f2f31': 'zinc-800', '#5c5c5e': 'zinc-600', '#9b9b9c': 'zinc-550', '#6f6f74': 'zinc-550', '#8a8a8e': 'zinc-450',
  '#b9b9bc': 'zinc-400', '#0e0e0e': 'zinc-1000', '#ffffff': 'white-500', '#fff': 'white-500',
};
// Brand marks keep their own colours.
const KEEP = new Set(['#7ab55c', '#5e8e3e', '#003087', '#ff9900', '#635bff']);

const hexToRgb = (h) => {
  h = h.slice(1);
  if (h.length === 3) h = [...h].map((c) => c + c).join('');
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
};
const toLab = ([r, g, b]) => {
  const lin = (c) => ((c /= 255) <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  const [R, G, B] = [lin(r), lin(g), lin(b)];
  const f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const X = f((R * 0.4124 + G * 0.3576 + B * 0.1805) / 0.95047), Y = f(R * 0.2126 + G * 0.7152 + B * 0.0722), Z = f((R * 0.0193 + G * 0.1192 + B * 0.9505) / 1.08883);
  return [116 * Y - 16, 500 * (X - Y), 200 * (Y - Z)];
};
const weftLab = Object.entries(WEFT).map(([k, v]) => [k, v, toLab(hexToRgb(v))]);
const nearest = (hex) => {
  const l = toLab(hexToRgb(hex));
  let best = null;
  for (const [k, v, w] of weftLab) {
    const d = (l[0] - w[0]) ** 2 + (l[1] - w[1]) ** 2 + (l[2] - w[2]) ** 2;
    if (!best || d < best[2]) best = [k, v, d];
  }
  return best;
};
const mapHex = (hex) => {
  const k = hex.toLowerCase();
  if (KEEP.has(k)) return null;
  const chosen = CHOSEN[k];
  return chosen ? WEFT[chosen] : nearest(hex)[1];
};

const HEX = /#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3}\b/g;
const used = new Map();

// Minimal CSS walker: returns rules re-emitted for the weft palette.
function walk(css) {
  const out = [];
  let i = 0;
  while (i < css.length) {
    const open = css.indexOf('{', i);
    if (open < 0) break;
    const prelude = css.slice(i, open).trim();
    let depth = 1, j = open + 1;
    while (j < css.length && depth) { if (css[j] === '{') depth++; else if (css[j] === '}') depth--; j++; }
    const body = css.slice(open + 1, j - 1);
    i = j;
    if (!prelude) continue;
    if (prelude.startsWith('@')) {
      if (/^@(media|supports|layer|container)/.test(prelude)) {
        const inner = walk(body);
        if (inner.length) out.push(`${prelude} {\n${inner.join('\n')}\n}`);
      }
      continue; // skip @keyframes, @font-face, @custom-variant …
    }
    const decls = body.split(';').map((d) => d.trim()).filter((d) => d.includes(':') && !d.includes('{'));
    const changed = [];
    for (const d of decls) {
      // Shadows: Weft's control elevation, grey focus ring, zinc-1000 instead of pure black.
      if (/^--shadow-control\s*:/.test(d)) { changed.push('--shadow-control: 0 1px 1px #09090B0F'); used.set('shadow-control', '0 1px 1px #09090B0F'); continue; }
      if (/shadow\s*:/.test(d) && /rgba?\(/.test(d)) {
        const nd = d
          .replace(/rgba\(\s*191\s*,\s*230\s*,\s*114\s*,\s*[.\d]+\s*\)/g, '#8A8A93')
          .replace(/rgba?\(\s*0\s*,\s*0\s*,\s*0\s*,\s*([.\d]+)\s*\)/g, 'rgba(9, 9, 11, $1)')
          .replace(/rgb\(\s*0\s+0\s+0\s*\/\s*([.\d]+)\s*\)/g, 'rgb(9 9 11 / $1)')
          .replace(HEX, (m) => mapHex(m) || m);
        HEX.lastIndex = 0;
        if (nd !== d) { changed.push(nd); used.set('shadows', 'zinc-1000 base, grey focus ring'); }
        continue;
      }
      if (!HEX.test(d)) continue;
      HEX.lastIndex = 0;
      let any = false;
      const nd = d.replace(HEX, (m) => {
        const w = mapHex(m);
        if (!w || w.toLowerCase() === m.toLowerCase()) return m;
        any = true; used.set(m.toLowerCase(), w); return w;
      });
      if (any) changed.push(nd);
    }
    if (!changed.length) continue;
    const sel = prelude.split(',').map((s) => {
      s = s.trim();
      if (s === ':root' || s === 'html') return ':root[data-palette="weft"]';
      if (s.startsWith('html ')) return ':root[data-palette="weft"] ' + s.slice(5);
      return ':root[data-palette="weft"] ' + s;
    }).join(',\n');
    out.push(`${sel} {\n  ${changed.join(';\n  ')};\n}`);
  }
  return out;
}

// Weft elevation by role (getblade/weft components): Select/Combobox list 0 3px 0 · Popover 0 4px 6px ·
// DatePicker 0 4px 16px · Modal 0 10px 15px · Spotlight 0 8px 24px -4px · everything else flat.
const E = '#09090B1A'; // --elevation-mid-raised
// Weft's alpha shades only: #09090B0F (6%), #09090B1A (10%), #09090B29 (16%).
const S6 = '#09090B0F', S10 = '#09090B1A', S16 = '#09090B29';
const SHADOW_ROLES = {
  // ---- Controls: shadow by job. Raised = press me (more important = higher), recessed = type here, pressed-in = chosen.
  // Secondary buttons — slight lift (listed before primary so .btn.primary wins at equal specificity)
  [`0 1px 1px ${S6}`]: ['.btn', '.round-btn', '.icon-btn.lg', '.fsave', '.lp-btn', '.sb-compose', '.rp-ask', '.filter', '.lp-chip.lg',
    // Chips / view tabs — unselected: a key you can press
    '.vtab'],
  [`0 1px 2px ${S10}`]: ['.btn:hover', '.round-btn:hover', '.icon-btn.lg:hover', '.fsave:hover', '.lp-btn:hover', '.filter:hover', '.vtab:hover'],
  [`inset 0 1px 2px ${S10}`]: ['.btn:active', '.round-btn:active', '.icon-btn.lg:active', '.fsave:active', '.lp-btn:active', '.filter:active',
    // Selected chip / view tab — pressed in
    '.vtab.on', '.vtab.on:hover', '.lp-chip.lg.on'],
  // Primary button — the main action, highest lift
  [`0 1px 2px ${S10}, 0 2px 4px ${S6}`]: ['.btn.primary'],
  [`0 2px 4px ${S10}, 0 4px 8px ${S6}`]: ['.btn.primary:hover'],
  [`inset 0 1px 2px ${S16}`]: ['.btn.primary:active'],
  // Search / inputs — recessed: somewhere to type
  [`inset 0 1px 1px ${S6}`]: ['.search', '.lp-search', '.st-search', '.rp-compose-box'],
  // Segmented controls / tabs — the selected thumb is raised
  [`0 1px 2px ${S10}, 0 0 0 0.5px ${S6}`]: ['.tab.on', '.br-by button.on', '.bk-look button.on', '.ds-tabs button.on'],

  none: [
    '.gm-note', '.jd-prop',
    // Non-clickable cards and panels — flat (content resting on the page)
    '.jd-card', '.bb-card', '.ln-tile', '.wb-box', '.dk-main', '.rn-composer', '.gm',
  ],

  // ---- NN/g "flat 2.0" additions on top of Weft (nngroup.com/articles/flat-ui-less-attention-cause-uncertainty) ----
  // Clickable cards: a faint resting shadow says "tappable"; hover lifts it.
  [`0 1px 2px #09090B0F`]: ['button.bc-cell', '.newtab-card', '.cg-card', '.rp-tcard', '.rp-dcard .rp-dcard-prev', '.dk3-front', 'button.bc-cell:active'],
  [`0 4px 6px ${E}`]: [
    'button.bc-cell:hover', '.newtab-card:hover', '.cg-card:hover', '.rp-tcard:hover', '.rp-dcard:hover .rp-dcard-prev', '.dk3:hover .dk3-front',
    // Layers on top get a visible shadow so they read as a separate layer (Popover level):
    '.info-pop', '.bc-card', // Popover (Weft)
    '.menu', // Menu
    '.bm-tip', '.rp-tip', '.split-zone-label', '.sb-ws:hover::after', '.icon-btn:hover::after', '.round-btn:hover::after', // Tooltip
    '.sb-avatar:hover::after', '.wb-btn:hover:not(:disabled)::after', '.rail-btn:hover::after', '.rail-logo:hover::after',
    '.rail-avatar:hover::after', '.sb-icon:hover::after', '.sb-compose:hover::after',
    '.br-bulk', '.br-toast', // Toast / floating action bar
  ],
  [`0 3px 0 ${E}`]: ['.lm-menu'], // Select / Combobox list (Weft)
  // Layers that cover the page get the strongest shadow (Modal level). Light from above; the side nav slides in from the left.
  [`0 10px 15px ${E}`]: ['.st-modal', '.rp-modal', '.od'],
  [`inset -0.5px 0 0 #D4D4D8, 10px 0 15px ${E}`]: ['.sn.collapsed.hover .sn-l1', '.sidebar.sn.hidden.peek'],
};
const roleRules = () => Object.entries(SHADOW_ROLES).map(([value, sels]) =>
  `${sels.map((s) => `:root[data-palette="weft"] ${s}`).join(',\n')} {\n  box-shadow: ${value};\n}`);

const strip = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '');
const parts = [];
for (const f of ['app/globals.css', 'app/reports.css']) parts.push(`/* from ${f} */`, ...walk(strip(readFileSync(f, 'utf8'))));
parts.push('/* Weft elevation by component role (last, so it wins over the colour-mapped shadows above) */', ...roleRules());

const header = `/* GENERATED by scripts/gen-weft-palette.mjs — do not edit by hand.
   Weft palette preview: active when <html data-palette="weft">. ${used.size} colours remapped. */`;
writeFileSync('app/weft-palette.css', header + '\n\n' + parts.join('\n\n') + '\n');
console.log(`wrote app/weft-palette.css · ${used.size} colours remapped`);
for (const [a, b] of [...used].sort()) console.log(`  ${a} → ${b}`);
