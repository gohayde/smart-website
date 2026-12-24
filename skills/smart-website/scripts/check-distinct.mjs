#!/usr/bin/env node
// Distance check (phase 3, receipt id "look-distinct").
// Compares the current project's DESIGN.md tokens + private/LOOK.json against references/builds-registry.json
// and (if present) docs/previous-looks.json across five axes:
//   1. display font class (serif | grotesque | condensed-caps | rounded | slab | mono)
//   2. accent hue family (hue angle differs by >= 60 degrees)
//   3. neutral temperature (warm | cool | neutral | dark | saturated)
//   4. radius step (0 | small | large | pill)
//   5. hero shape (split | full-bleed-illustration | full-bleed-photo | centered-type | type-only | asymmetric)
// FAILS when fewer than 3 axes differ from ANY earlier entry, unless private/LOOK.json has "sameFamily": true
// with Hadi's recorded card and quote (set via `node scripts/cards.mjs same-family` or `cards.mjs look --same-family`).
// On success, appends the new look to project-level docs/previous-looks.json (never to the skill's registry)
// and prints the registry line to add to references/builds-registry.json in 0.6.2.
//
// Usage:
//   node check-distinct.mjs [--design DESIGN.md] [--look private/LOOK.json]
//        [--registry <path>] [--previous docs/previous-looks.json] [--project <name>] [--no-append]
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, basename, resolve } from 'node:path';
import {
  parseDesignSurfaces, readRefJson, loadLooks,
  hueFromInput, hueDiff, normalizeRadiusStep, classifyFont, hexToHsl, hexLuminance, extractFrontmatter,
} from './surface-lib.mjs';

const arg = (n, d) => { const i = process.argv.indexOf(n); return i > -1 && process.argv[i + 1] && !process.argv[i + 1].startsWith('--') ? process.argv[i + 1] : d; };
const has = n => process.argv.includes(n);
const jr = f => { try { return JSON.parse(readFileSync(f, 'utf8')); } catch { return null; } };

const designPath = arg('--design', 'DESIGN.md');
const lookPath = arg('--look', 'private/LOOK.json');
const registryArg = arg('--registry', null);
const prevPath = arg('--previous', 'docs/previous-looks.json');

const problems = [];
if (!existsSync(designPath)) problems.push(`${designPath} is missing (run /smart-website:style to write DESIGN.md first)`);
if (!existsSync(lookPath)) problems.push(`${lookPath} is missing (choose a look archetype card and run \`node scripts/cards.mjs look --archetype <id> --card <id>\`)`);
if (problems.length) { console.log('LOOK-DISTINCT FAIL\n- ' + problems.join('\n- ')); process.exit(1); }

const look = jr(lookPath);
if (!look || !look.id) { console.log(`LOOK-DISTINCT FAIL\n- ${lookPath} is not valid JSON or has no archetype "id"`); process.exit(1); }

const looksData = loadLooks();
const arch = (looksData.archetypes || []).find(a => a.id === look.id);
if (!arch) { console.log(`LOOK-DISTINCT FAIL\n- ${lookPath} archetype "${look.id}" is not in references/looks.json`); process.exit(1); }

const ds = parseDesignSurfaces(designPath);
const designRaw = readFileSync(designPath, 'utf8');
const fm = extractFrontmatter(designRaw);
const nameFromDesign = ((fm.match(/(?:^|\n)name:\s*["']?([^"'\n]+)["']?/i) || [])[1] || '').trim();
const projectId = arg('--project', look.project || (nameFromDesign ? nameFromDesign.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') : basename(resolve('.'))));

// Infer neutral temperature from default background hex when LOOK.json omits it
function inferNeutralTemp(hex) {
  const hsl = hexToHsl(hex); const lum = hexLuminance(hex);
  if (!hsl || lum === null) return null;
  if (lum < 0.12) return 'dark';
  if (hsl.s >= 0.35) return 'saturated';
  if (hsl.s < 0.06) return 'neutral';
  return (hsl.h <= 70 || hsl.h >= 320) ? 'warm' : 'cool';
}

// Derive the 5 axes and cross-check LOOK.json against DESIGN.md so LOOK.json cannot lie
const designFontClass = classifyFont(ds.dispFont);
const displayFontClass = designFontClass || look.displayFontClass || arch.displayFontClass;
if (designFontClass && look.displayFontClass && designFontClass !== look.displayFontClass) {
  problems.push(`display font mismatch: DESIGN.md display font "${ds.dispFont}" is ${designFontClass}, but ${lookPath} claims ${look.displayFontClass}`);
}

const designAccentHue = ds.accentHex ? hueFromInput(ds.accentHex) : null;
const lookAccentHue = hueFromInput(look.accentHex || look.accentHue || look.accentFamily);
const accentHue = designAccentHue !== null ? designAccentHue : (lookAccentHue !== null ? lookAccentHue : hueFromInput((arch.accentFamilies || [])[0]));
if (designAccentHue !== null && lookAccentHue !== null && hueDiff(designAccentHue, lookAccentHue) >= 45) {
  problems.push(`accent hue mismatch: DESIGN.md accent ${ds.accentHex} is ${designAccentHue}deg, but ${lookPath} claims ${lookAccentHue}deg`);
}

const neutralTemperature = (look.neutralTemperature || inferNeutralTemp(ds.defaultBgHex) || arch.neutralTemperature || '').toLowerCase();
const designRadius = normalizeRadiusStep(ds.radiusRaw);
const lookRadius = normalizeRadiusStep(look.radius);
const radius = designRadius || lookRadius || arch.radius;
if (designRadius && lookRadius && designRadius !== lookRadius) {
  problems.push(`radius mismatch: DESIGN.md radius "${ds.radiusRaw}" (${designRadius}) differs from ${lookPath} (${lookRadius})`);
}

const heroShape = (look.heroShape || (arch.heroShapes || [])[0] || '').toLowerCase();

if (!displayFontClass) problems.push('could not determine displayFontClass from DESIGN.md or private/LOOK.json');
if (accentHue === null) problems.push('could not determine accentHue from DESIGN.md or private/LOOK.json');
if (!neutralTemperature) problems.push('could not determine neutralTemperature from DESIGN.md or private/LOOK.json');
if (!radius) problems.push('could not determine radius step from DESIGN.md or private/LOOK.json');
if (!heroShape) problems.push('could not determine heroShape from private/LOOK.json');
if (problems.length) { console.log('LOOK-DISTINCT FAIL\n- ' + problems.join('\n- ')); process.exit(1); }

const current = {
  project: projectId,
  archetype: look.id,
  tone: look.tone || arch.tone,
  displayFont: ds.dispFont ? ds.dispFont.split(',')[0].replace(/["']/g, '').trim() : undefined,
  bodyFont: ds.bodyFont ? ds.bodyFont.split(',')[0].replace(/["']/g, '').trim() : undefined,
  displayFontClass,
  accentHex: ds.accentHex || look.accentHex || undefined,
  accentHue,
  accentFamily: look.accentFamily || undefined,
  neutralTemperature,
  radius,
  heroShape,
};

// Load skill registry (always compared) and project previous-looks.json (compared against other projects)
const loadEntries = (raw) => {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw;
  if (Array.isArray(raw.builds)) return raw.builds;
  if (Array.isArray(raw.looks)) return raw.looks;
  return [];
};

const regRaw = registryArg ? jr(registryArg) : readRefJson('builds-registry.json');
if (registryArg && !regRaw) { console.log(`LOOK-DISTINCT FAIL\n- registry file "${registryArg}" is missing or invalid JSON`); process.exit(1); }
if (!registryArg && (!regRaw || loadEntries(regRaw).length < 1)) { console.log('LOOK-DISTINCT FAIL\n- the shipped builds-registry.json is missing, invalid or empty; reinstall the skill scripts (node install-hooks.mjs)'); process.exit(1); }
const regEntries = loadEntries(regRaw).map(e => ({ ...e, _source: 'builds-registry.json' }));
const prevRaw = existsSync(prevPath) ? jr(prevPath) : null;
const prevEntries = loadEntries(prevRaw)
  .filter(e => !e.project || e.project !== current.project)
  .map(e => ({ ...e, _source: prevPath }));
// A project that already shipped before this check existed has its own entry in the skill registry (e.g. the chiropractor).
// Its approved look is grandfathered: it must still MATCH its own entry (no silent redesign, at most 1 of 5 axes drifted),
// and it is not compared against builds that were made after it.
const seedCandidate = regEntries.find(e => e.project && e.project === current.project);
// The exception is bound to the recorded identity: the same display font and accent colour as the shipped entry, not just the same name.
const sameId = e => e && String(e.displayFont || '').toLowerCase() === String(current.displayFont || '').toLowerCase() && String(e.accentHex || '').toLowerCase() === String(current.accentHex || '').toLowerCase();
const ownSeed = sameId(seedCandidate) ? seedCandidate : undefined;
const allEarlier = ownSeed ? [...prevEntries] : [...regEntries, ...prevEntries];

function compareAxes(a, b) {
  const bFont = b.displayFontClass || classifyFont(b.displayFont);
  const bHue = hueFromInput(b.accentHue !== undefined ? b.accentHue : (b.accentHex || b.accentFamily));
  const bTemp = (b.neutralTemperature || '').toLowerCase();
  const bRad = normalizeRadiusStep(b.radius);
  const bHero = (b.heroShape || '').toLowerCase();

  const hDiff = hueDiff(a.accentHue, bHue);
  const axes = [
    { axis: 'displayFontClass', differs: a.displayFontClass !== bFont, cur: a.displayFontClass, prev: bFont },
    { axis: 'accentHue', differs: hDiff === null ? (a.accentHue !== bHue) : hDiff >= 60, cur: `${a.accentHue}deg`, prev: `${bHue}deg${hDiff !== null ? ` (diff ${hDiff}deg)` : ''}` },
    { axis: 'neutralTemperature', differs: a.neutralTemperature !== bTemp, cur: a.neutralTemperature, prev: bTemp },
    { axis: 'radius', differs: a.radius !== bRad, cur: a.radius, prev: bRad },
    { axis: 'heroShape', differs: a.heroShape !== bHero, cur: a.heroShape, prev: bHero },
  ];
  const diffCount = axes.filter(x => x.differs).length;
  return { diffCount, axes };
}

const tooClose = [];
let grandfatheredNote = '';
if (ownSeed) {
  const own = compareAxes(current, ownSeed);
  if (own.diffCount > 1) {
    console.log(`LOOK-DISTINCT FAIL\n- "${current.project}" is a shipped project listed in builds-registry.json, but its look drifted from the approved one on ${own.diffCount}/5 axes (${own.axes.filter(x => x.differs).map(x => `${x.axis}: ${x.prev} -> ${x.cur}`).join('; ')}). An existing client keeps their approved look: restore it, or start a new project name for a real redesign.`);
    process.exit(1);
  }
  grandfatheredNote = ` (shipped project: approved look in builds-registry.json kept, ${own.diffCount}/5 axes drifted)`;
}
for (const prev of allEarlier) {
  const cmp = compareAxes(current, prev);
  if (cmp.diffCount < 3) {
    const sameList = cmp.axes.filter(x => !x.differs).map(x => `${x.axis}=${x.cur}`).join(', ');
    const diffList = cmp.axes.filter(x => x.differs).map(x => x.axis).join(', ') || 'none';
    tooClose.push({ prev, cmp, summary: `too close to "${prev.project || prev.archetype || 'earlier build'}" (${prev._source}): only ${cmp.diffCount}/5 axes differ (differs: ${diffList}; same: ${sameList})` });
  }
}

let waiverNote = '';
if (tooClose.length) {
  if (look.sameFamily === true) {
    const cardId = look.sameFamilyCard;
    const card = cardId ? jr(`private/cards/${cardId}.json`) : null;
    const quote = look.sameFamilyQuote || (card && card.quote) || '';
    const reason = (look.sameFamilyReason || '').trim();
    const cardProblems = [];
    if (!reason) cardProblems.push('missing sameFamilyReason');
    if (!card || !card.answer || !/sibling/i.test(card.answer)) cardProblems.push(`no answered approval card private/cards/${cardId || '<id>'}.json`);
    if (!quote || /\b(hold|pause|don.t do anything|not yet)\b/i.test(quote)) cardProblems.push('missing Hadi\'s recorded quote (or quote is a hold)');
    if (cardProblems.length) {
      console.log('LOOK-DISTINCT FAIL\n- ' + tooClose.map(x => x.summary).join('\n- ') + `\n- sameFamily waiver in ${lookPath} is invalid (${cardProblems.join('; ')}). Record it properly: node scripts/cards.mjs same-family --card <id> --reason "<why>" --quote "<his words>"`);
      process.exit(1);
    }
    waiverNote = ` (sameFamily waiver accepted: card ${cardId}, reason "${reason}")`;
  } else {
    console.log('LOOK-DISTINCT FAIL\n- ' + tooClose.map(x => x.summary).join('\n- ') + '\n- Need at least 3 of 5 axes to differ (displayFontClass, accentHue >= 60deg, neutralTemperature, radius, heroShape). Change the look archetype/tokens, or if the client asked for a sibling site, ask ONE card and run: node scripts/cards.mjs same-family --card <id> --reason "<why>" --quote "<his words>"');
    process.exit(1);
  }
}

// Success: append/update project-level docs/previous-looks.json (never mutate the skill's builds-registry.json)
if (!has('--no-append')) {
  const existing = existsSync(prevPath) ? loadEntries(jr(prevPath)) : [];
  const nextList = existing.filter(e => !e.project || e.project !== current.project);
  const entryWithDate = { ...current, recordedAt: new Date().toISOString() };
  nextList.push(entryWithDate);
  mkdirSync(dirname(prevPath), { recursive: true });
  writeFileSync(prevPath, JSON.stringify({ looks: nextList }, null, 2) + '\n');
}

const registryLine = JSON.stringify(current);
console.log(`look-distinct ok: "${current.project}" (${current.archetype}, ${current.tone}) checked against ${allEarlier.length} earlier build(s)${grandfatheredNote}${waiverNote}`);
console.log(`Registry line for 0.6.2 (add to references/builds-registry.json):\n${registryLine}`);
