// Shared surface, colour, font-class and look helpers used by gate.mjs, check-cohesion.mjs, check-rhythm.mjs,
// lint-tokens.mjs, check-distinct.mjs, cards.mjs and state.mjs so every script reads DESIGN.md and looks.json the same way.
import { existsSync, readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
export const LEGACY_FIVE = ['dark', 'light', 'tint', 'band', 'image'];
export const SURFACE_SUBS = ['text', 'muted', 'border', 'accent'];
export const BANNED_FONTS = ['inter', 'geist', 'poppins', 'space grotesk', 'plus jakarta sans', 'manrope', 'dm sans', 'outfit', 'sora', 'instrument serif'];

export function readRefJson(name) {
  // The copy installed next to the scripts wins; a project-level `references/` folder one level up is never trusted first.
  for (const p of [join(HERE, name), join(HERE, '..', 'references', name)]) {
    if (existsSync(p)) { try { return JSON.parse(readFileSync(p, 'utf8')); } catch {} }
  }
  return null;
}

export function loadLooks() {
  return readRefJson('looks.json') || { archetypes: [], enums: {} };
}

export function hexToRgb(hex) {
  let h = String(hex || '').trim().replace(/^#/, '');
  if (h.length === 3) h = h.split('').map(c => c + c).join('');
  if (h.length === 4) h = h.slice(0, 3).split('').map(c => c + c).join('');
  if (h.length === 8) h = h.slice(0, 6);
  if (!/^[0-9a-f]{6}$/i.test(h)) return null;
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}

export function hexLuminance(hex) {
  const rgb = hexToRgb(hex); if (!rgb) return null;
  const [r, g, b] = rgb.map(v => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function isDarkHex(hex) {
  const l = hexLuminance(hex);
  return l !== null && l < 0.14;
}

export function hexToHsl(hex) {
  const rgb = hexToRgb(hex); if (!rgb) return null;
  const [r, g, b] = rgb.map(v => v / 255);
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const d = max - min, l = (max + min) / 2;
  const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  let h = 0;
  if (d !== 0) {
    if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) * 60;
    else if (max === g) h = ((b - r) / d + 2) * 60;
    else h = ((r - g) / d + 4) * 60;
  }
  return { h: Math.round(h) % 360, s, l };
}

export const HUE_FAMILIES = {
  red: 0, vermilion: 12, coral: 10, terracotta: 14, rust: 18, copper: 24, orange: 28,
  amber: 40, ochre: 42, champagne: 45, gold: 46, mustard: 48, sunflower: 50, yellow: 54,
  olive: 75, lime: 84, sage: 135, forest: 145, green: 140, emerald: 152, mint: 160,
  teal: 175, cyan: 192, sky: 202, cerulean: 205, blue: 218, cobalt: 222, navy: 225,
  indigo: 242, purple: 270, violet: 275, magenta: 315, burgundy: 345, crimson: 348, rose: 350, pink: 340,
};

export function hueFromInput(val) {
  if (val === null || val === undefined || val === '') return null;
  if (typeof val === 'number' && Number.isFinite(val)) return ((Math.round(val) % 360) + 360) % 360;
  const s = String(val).trim();
  if (/^-?\d+(\.\d+)?°?$/.test(s)) return ((Math.round(parseFloat(s)) % 360) + 360) % 360;
  if (/^#[0-9a-f]{3,8}$/i.test(s)) { const hsl = hexToHsl(s); return hsl && hsl.s >= 0.08 ? hsl.h : null; }
  const k = s.toLowerCase().replace(/[^a-z]/g, '');
  if (k in HUE_FAMILIES) return HUE_FAMILIES[k];
  for (const [name, deg] of Object.entries(HUE_FAMILIES)) if (k.includes(name)) return deg;
  return null;
}

export function hueDiff(a, b) {
  if (a === null || a === undefined || b === null || b === undefined) return null;
  const d = Math.abs((((a - b) % 360) + 360) % 360);
  return Math.min(d, 360 - d);
}

export function normalizeRadiusStep(val) {
  if (val === null || val === undefined) return null;
  const s = String(val).trim().toLowerCase();
  if (['0', 'small', 'large', 'pill'].includes(s)) return s;
  if (/^(0|0px|0rem|none|sharp)$/.test(s)) return '0';
  if (/^(pill|full|999px|9999px|50%|100%)$/.test(s)) return 'pill';
  const m = s.match(/^(\d+(?:\.\d+)?)\s*(px|rem|em)?$/);
  if (!m) return null;
  const px = m[2] === 'rem' || m[2] === 'em' ? parseFloat(m[1]) * 16 : parseFloat(m[1]);
  if (px <= 0.5) return '0';
  if (px <= 8) return 'small';
  if (px <= 24) return 'large';
  return 'pill';
}

const FONT_CLASSES = {
  // serif
  'instrument serif': 'serif', 'fraunces': 'serif', 'newsreader': 'serif', 'source serif 4': 'serif',
  'source serif pro': 'serif', 'playfair display': 'serif', 'cormorant garamond': 'serif', 'cormorant': 'serif',
  'bodoni moda': 'serif', 'dm serif display': 'serif', 'lora': 'serif', 'merriweather': 'serif', 'libre baskerville': 'serif',
  'eb garamond': 'serif', 'crimson pro': 'serif', 'spectral': 'serif',
  // condensed-caps
  'saira': 'condensed-caps', 'saira condensed': 'condensed-caps', 'saira extra condensed': 'condensed-caps',
  'barlow condensed': 'condensed-caps', 'barlow semi condensed': 'condensed-caps', 'oswald': 'condensed-caps',
  'teko': 'condensed-caps', 'anton': 'condensed-caps', 'bebas neue': 'condensed-caps', 'antonio': 'condensed-caps',
  'fjalla one': 'condensed-caps', 'league gothic': 'condensed-caps', 'archivo narrow': 'condensed-caps',
  // slab
  'bitter': 'slab', 'zilla slab': 'slab', 'arvo': 'slab', 'rokkitt': 'slab', 'roboto slab': 'slab',
  'kreon': 'slab', 'alfa slab one': 'slab', 'museo slab': 'slab', 'josefin slab': 'slab',
  // rounded
  'fredoka': 'rounded', 'baloo 2': 'rounded', 'quicksand': 'rounded', 'nunito': 'rounded', 'varela round': 'rounded',
  'comfortaa': 'rounded', 'rubik': 'rounded', 'm plus rounded 1c': 'rounded', 'sniglet': 'rounded',
  // grotesque
  'bricolage grotesque': 'grotesque', 'archivo': 'grotesque', 'syne': 'grotesque', 'work sans': 'grotesque',
  'public sans': 'grotesque', 'ibm plex sans': 'grotesque', 'source sans 3': 'grotesque', 'barlow': 'grotesque',
  'karla': 'grotesque', 'nunito sans': 'grotesque', 'dm sans': 'grotesque', 'inter': 'grotesque',
  'plus jakarta sans': 'grotesque', 'space grotesk': 'grotesque', 'manrope': 'grotesque', 'outfit': 'grotesque',
  'sora': 'grotesque', 'poppins': 'grotesque', 'geist': 'grotesque', 'montserrat': 'grotesque', 'raleway': 'grotesque',
  // mono
  'jetbrains mono': 'mono', 'ibm plex mono': 'mono', 'space mono': 'mono', 'fira code': 'mono',
  'source code pro': 'mono', 'roboto mono': 'mono', 'inconsolata': 'mono', 'geist mono': 'mono', 'red hat mono': 'mono',
};

export function classifyFont(fontValue) {
  if (!fontValue) return null;
  const primary = String(fontValue).split(',')[0].replace(/["']/g, '').replace(/\s+variable$/i, '').trim().toLowerCase();
  if (FONT_CLASSES[primary]) return FONT_CLASSES[primary];
  const looks = loadLooks();
  for (const a of looks.archetypes || []) {
    for (const pair of a.exampleFontPairs || []) {
      if (pair.display && pair.display.toLowerCase() === primary) return a.displayFontClass;
    }
  }
  if (/condensed|narrow|compressed/i.test(primary)) return 'condensed-caps';
  if (/slab/i.test(primary)) return 'slab';
  if (/mono|code/i.test(primary)) return 'mono';
  if (/round/i.test(primary)) return 'rounded';
  if (/serif/i.test(primary) && !/sans-serif/i.test(primary)) return 'serif';
  return null;
}

// Parse YAML-like key: value lines inside a named frontmatter block (e.g. tokens:, colors:, rounded:, spacing:)
function extractYamlBlock(fm, blockName) {
  const m = fm.match(new RegExp(`(?:^|\\n)${blockName}:\\s*\\n((?:[ \\t]+.*\\n?)+)`));
  if (!m) return {};
  const out = {};
  for (const l of m[1].split('\n')) {
    const kv = l.match(/^\s*['"]?(--?[\w-]+|[\w-]+)['"]?\s*:\s*['"]?([^'"#\n]+?|#[0-9a-fA-F]{3,8})['"]?\s*(?:#.*)?$/);
    if (kv) out[kv[1].trim()] = kv[2].trim();
  }
  return out;
}

export function extractFrontmatter(designText) {
  const txt = String(designText || '').replace(/\r\n/g, '\n');
  return (txt.match(/^---\n([\s\S]*?)\n---/) || [])[1] || '';
}

// Reads DESIGN.md (path or raw text) and parses its surface definitions, default-surface, tokens, and legacy formats.
export function parseDesignSurfaces(designInput = 'DESIGN.md') {
  const isPath = typeof designInput === 'string' && !designInput.includes('\n') && existsSync(designInput);
  const raw = isPath ? readFileSync(designInput, 'utf8') : (typeof designInput === 'string' && designInput.includes('\n') ? designInput : '');
  const txt = raw.replace(/\r\n/g, '\n');
  const fm = extractFrontmatter(txt);
  const rawTokens = extractYamlBlock(fm, 'tokens');
  const tokens = {};
  let defaultSurface = null;

  const topDef = fm.match(/(?:^|\n)\s*['"]?(?:--)?default-surface['"]?\s*:\s*['"]?([^'"\n]+?)['"]?\s*$/im);
  if (topDef) defaultSurface = topDef[1].trim().replace(/^--s-/, '').replace(/^--/, '').toLowerCase();

  for (const [k0, v] of Object.entries(rawTokens)) {
    const clean = k0.replace(/^--/, '').toLowerCase();
    if (clean === 'default-surface') {
      defaultSurface = v.trim().replace(/^--s-/, '').replace(/^--/, '').toLowerCase();
      continue;
    }
    const key = k0.startsWith('--') ? k0.toLowerCase() : '--' + k0.toLowerCase();
    tokens[key] = v.trim();
  }

  // Extract --s-<name> surfaces from tokens: (and also detect legacy --s-dark..--s-image mentioned anywhere in DESIGN.md)
  const surfaces = new Map();
  const addSurf = (name) => {
    if (!surfaces.has(name)) surfaces.set(name, { bg: null, text: null, muted: null, border: null, accent: null, rawKeys: [] });
    return surfaces.get(name);
  };

  for (const [k, v] of Object.entries(tokens)) {
    const sub = k.match(/^--s-([a-z][a-z0-9-]*)-(text|muted|border|accent)$/);
    if (sub) { const e = addSurf(sub[1]); e[sub[2]] = v; e.rawKeys.push(k); continue; }
    const base = k.match(/^--s-([a-z][a-z0-9-]*)$/);
    if (base) { const e = addSurf(base[1]); e.bg = v; e.rawKeys.push(k); }
  }

  // Check if all 5 legacy surface names appear in DESIGN.md (either in tokens: or prose)
  // Prose mentions do not count: each legacy name needs a real definition (`--s-dark: #112233`), or it is not a surface.
  const isColorVal = v => /^\s*["']?\s*(#[0-9a-fA-F]{3,8}|rgba?\(|hsla?\(|oklch\(|oklab\(|color-mix\(|var\(--)/.test(String(v || ''));
  const legacyDefs = {}; for (const n of LEGACY_FIVE) { const m = txt.match(new RegExp(`--s-${n}\\s*:\\s*([^;\\n]+)`)); if (m && isColorVal(m[1])) legacyDefs[n] = m[1].trim().replace(/["',]+$/, ''); }
  const hasAllLegacyFive = LEGACY_FIVE.every(n => legacyDefs[n]);
  if (hasAllLegacyFive && surfaces.size === 0) {
    for (const n of LEGACY_FIVE) addSurf(n).bg = legacyDefs[n];
  }

  // Legacy pre-0.5.0 DESIGN.md (e.g., Dr Ranen Rambrij: colors: + typography: + spacing:, no tokens: block)
  const legacyColors = extractYamlBlock(fm, 'colors');
  const legacyRounded = extractYamlBlock(fm, 'rounded');
  const legacySpacing = extractYamlBlock(fm, 'spacing');
  const hasTypography = /(?:^|\n)typography:\s*\n/.test(fm);
  const isLegacyColors = !Object.keys(rawTokens).length && Object.keys(legacyColors).length >= 3 && hasTypography && Object.keys(legacySpacing).length >= 1;

  const problems = [];
  let mode = 'none';

  if (Object.keys(rawTokens).length > 0 || surfaces.size > 0) {
    // Determine whether this is the legacy 5-surface pattern (without requiring -muted or default-surface)
    const names = [...surfaces.keys()];
    const hasLegacyFiveBases = LEGACY_FIVE.every(n => surfaces.has(n) && isColorVal(surfaces.get(n).bg));
    const missingAnySubOrDefault = !defaultSurface || names.some(n => {
      const s = surfaces.get(n);
      return !s.bg || SURFACE_SUBS.some(sub => !s[sub]);
    });

    if (hasLegacyFiveBases && missingAnySubOrDefault) {
      mode = 'legacy-five';
      if (!defaultSurface) defaultSurface = 'light';
    } else {
      mode = 'surfaces';
      const definedBases = names.filter(n => surfaces.get(n).bg !== null);
      if (definedBases.length < 3) {
        problems.push(`DESIGN.md tokens: defines ${definedBases.length} surface(s) (${definedBases.join(', ') || 'none'}); at least 3 --s-<name> surfaces are required`);
      }
      for (const n of names) {
        const s = surfaces.get(n);
        if (!s.bg) problems.push(`DESIGN.md defines sub-tokens for --s-${n} but does not define --s-${n}`);
        for (const sub of SURFACE_SUBS) {
          if (!s[sub]) problems.push(`DESIGN.md surface --s-${n} is missing --s-${n}-${sub}`);
        }
      }
      if (!defaultSurface) {
        problems.push(`DESIGN.md has no default-surface: key naming the default page surface${definedBases.length ? ` (one of: ${definedBases.join(', ')})` : ''}`);
      } else if (!definedBases.includes(defaultSurface)) {
        problems.push(`DESIGN.md default-surface "${defaultSurface}" is not a defined surface (defined: ${definedBases.join(', ') || 'none'})`);
      }
    }
  } else if (isLegacyColors) {
    mode = 'legacy-colors';
    for (const [k, v] of Object.entries(legacyColors)) {
      const e = addSurf(k.toLowerCase());
      e.bg = v;
      e.text = legacyColors.ink || legacyColors.text || null;
      e.muted = legacyColors.muted || null;
      e.accent = legacyColors.accent || legacyColors['book-now'] || null;
    }
    // Keep legacy five aliases accepted alongside its own color token names
    for (const n of LEGACY_FIVE) {
      if (!surfaces.has(n)) {
        const mapped = n === 'dark' ? (legacyColors.deep || legacyColors.footer || legacyColors.ink)
          : n === 'light' ? (legacyColors.page || legacyColors.paper)
          : n === 'tint' ? (legacyColors.tint || legacyColors.page)
          : n === 'band' ? (legacyColors['light-teal'] || legacyColors.tint || legacyColors.deep)
          : null;
        const e = addSurf(n);
        e.bg = mapped || null;
      }
    }
    if (!defaultSurface) defaultSurface = legacyColors.page ? 'page' : (legacyColors.paper ? 'paper' : Object.keys(legacyColors)[0].toLowerCase());
  } else {
    problems.push('DESIGN.md has no frontmatter tokens: block defining at least 3 --s-<name> surfaces and a default-surface: key');
  }

  // Extract display font, accent hex, radius for check-distinct / state
  const dispFont = tokens['--font-display'] || tokens['--font-heading'] || tokens['--ff-display'] || tokens['--ff-heading']
    || ((fm.match(/typography:[\s\S]*?display:[\s\S]*?fontFamily:\s*["']?([^"'\n]+)["']?/i) || [])[1] || '').trim()
    || null;
  const bodyFont = tokens['--font-body'] || tokens['--font-sans'] || tokens['--ff-body']
    || ((fm.match(/typography:[\s\S]*?body:[\s\S]*?fontFamily:\s*["']?([^"'\n]+)["']?/i) || [])[1] || '').trim()
    || null;

  let accentHex = null;
  const defSurfObj = defaultSurface ? surfaces.get(defaultSurface) : null;
  const accentCandidates = [
    tokens['--accent'], tokens['--color-accent'], tokens['--cta'],
    defSurfObj && defSurfObj.accent,
    ...[...surfaces.values()].map(s => s.accent),
    legacyColors.accent, legacyColors['book-now'], legacyColors.cta,
  ].filter(Boolean);
  for (const c of accentCandidates) {
    if (/^#[0-9a-f]{3,8}$/i.test(c)) {
      const hsl = hexToHsl(c);
      if (hsl && hsl.s >= 0.08) { accentHex = c; break; }
      if (!accentHex) accentHex = c;
    }
  }

  const radiusRaw = tokens['--radius-surface'] || tokens['--radius-control'] || legacyRounded.surface || legacyRounded.control || null;
  const defaultBgHex = (defSurfObj && defSurfObj.bg) || tokens['--s-light'] || legacyColors.page || legacyColors.paper || null;

  return {
    mode,
    surfaces,
    names: [...surfaces.keys()],
    defaultSurface,
    tokens,
    legacyColors,
    legacySpacing,
    legacyRounded,
    dispFont,
    bodyFont,
    accentHex,
    radiusRaw,
    defaultBgHex,
    problems,
  };
}

// Collects written font exceptions from DESIGN.md, CONTEXT.md, and private/LOOK.json (so lint-tokens, state and audit agree).
export function readFontExceptions({ design = 'DESIGN.md', context = 'CONTEXT.md', look = 'private/LOOK.json' } = {}) {
  const allow = new Set();
  const scanText = (txt) => {
    const clean = txt.replace(/\r\n/g, '\n');
    // Frontmatter allow-fonts: or font-exceptions:
    const fm = extractFrontmatter(clean);
    for (const m of fm.matchAll(/(?:allow-fonts|font-exceptions?)\s*:\s*(.+)/gi)) {
      m[1].replace(/[\[\]"']/g, '').split(/[,;|]/).map(s => s.trim().toLowerCase()).filter(Boolean).forEach(f => allow.add(f));
    }
    // Prose lines stating a written exception naming banned fonts (e.g. "Fonts are a written client exception (Instrument Serif and DM Sans) in CONTEXT.md")
    for (const line of clean.split('\n')) {
      if (/exception|allow-fonts|written.*font/i.test(line)) {
        const low = line.toLowerCase();
        for (const bf of BANNED_FONTS) if (low.includes(bf)) allow.add(bf);
      }
    }
  };
  if (existsSync(design)) scanText(readFileSync(design, 'utf8'));
  if (existsSync(context)) scanText(readFileSync(context, 'utf8'));
  if (existsSync(look)) {
    try {
      const lk = JSON.parse(readFileSync(look, 'utf8'));
      for (const f of lk.allowFonts || []) allow.add(String(f).trim().toLowerCase());
      const looks = loadLooks();
      const arch = (looks.archetypes || []).find(a => a.id === lk.id);
      if (arch && Array.isArray(arch.allowFonts)) arch.allowFonts.forEach(f => allow.add(String(f).trim().toLowerCase()));
    } catch {}
  }
  return [...allow];
}
