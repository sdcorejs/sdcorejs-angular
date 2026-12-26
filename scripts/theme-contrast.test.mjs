import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';

// Contrast matrix for the Core UI themes (R-020, AC-031, VAL-003): the default preset and every named
// preset in light mode, and the default preset in dark mode. Colours are read from the compiled
// `sd.theme()` output and resolved the way the browser does — `var()` references and
// `color-mix(in srgb, …)` — so a formula change is checked, not just the hex values.

const require = createRequire(new URL('../versions/v19/package.json', import.meta.url));
const sass = require('sass');
const loadPaths = [
  fileURLToPath(new URL('../versions/v19/projects/sdcorejs-angular/assets/scss', import.meta.url)),
  fileURLToPath(new URL('../versions/v19/node_modules', import.meta.url)),
];

const PRESETS = ['default', 'ocean', 'indigo', 'teal', 'copper', 'slate', 'forest', 'plum', 'rose', 'graphite'];
const STATES = ['info', 'success', 'warning', 'error'];

/** [foreground token, background token, minimum ratio] — names without the `--sd-` prefix. */
const PAIRS = [
  ['text', 'surface', 4.5],
  ['text', 'surface-muted', 4.5],
  ['text-secondary', 'surface', 4.5],
  ['text-secondary', 'surface-muted', 4.5],
  ['border-strong', 'surface', 3],
  ['border-strong', 'surface-muted', 3],
  ['focus-ring-color', 'surface', 3],
  ['focus-ring-color', 'surface-muted', 3],
  // The outline of a control at rest. Deliberately under the 3:1 of WCAG 1.4.11 so forms are not heavier than
  // cards and dividers: the label identifies the field and hover / focus reach 3:1 (border-strong and
  // focus-ring-color above). It must also stay above `border`, see the separate test below.
  ['control-border', 'surface', 2],
  ['link', 'surface', 4.5],
  ['primary-contrast', 'primary', 4.5],
  ['view-label-color', 'surface', 4.5],
  ['view-label-color', 'surface-muted', 4.5],
  ['view-value-color', 'surface', 4.5],
  ['view-value-color', 'surface-muted', 4.5],
  ...STATES.map(state => [`status-${state}-fg`, `status-${state}-bg`, 4.5]),
  // Sidebar V4 text on primary tints: the active item label and the account avatar initials. A preset
  // whose primary is too light for its own tint darkens the ink through its `components` map.
  ['sidebar-v4-active-ink', 'sidebar-v4-active-bg', 4.5],
  ['sidebar-v4-avatar-ink', 'sidebar-v4-avatar-bg', 4.5],
  // Sidebar V4 states (WCAG 1.4.11): the 3px active marker is primary, on the drawer and on the white flyout; the
  // hovered active item keeps its label contrast; child labels are text-secondary; the keyboard focus ring reaches 3:1
  // on every background it can sit on (drawer, hovered row, active item at rest and hovered, flyout and search field).
  ['primary', 'sidebar-v4-bg', 3],
  ['primary', 'surface', 3],
  ['sidebar-v4-active-ink', 'sidebar-v4-active-hover-bg', 4.5],
  ['text-secondary', 'sidebar-v4-bg', 4.5],
  ['sidebar-v4-focus-ring-color', 'sidebar-v4-bg', 3],
  ['sidebar-v4-focus-ring-color', 'sidebar-v4-hover-bg', 3],
  ['sidebar-v4-focus-ring-color', 'sidebar-v4-active-bg', 3],
  ['sidebar-v4-focus-ring-color', 'sidebar-v4-active-hover-bg', 3],
  ['sidebar-v4-focus-ring-color', 'surface', 3],
  // The header of sd-page and the panels of Sidebar V1–V3 and the account menu: titles, menu items and descriptions.
  ...['page-header-bg', 'sidebar-bg'].flatMap(surface => ['text', 'text-secondary'].map(ink => [ink, surface, 4.5])),
  // sd-table: header text on the header band and body text on a selected or activated row, all derived
  // from the palette and --sd-table-bg.
  ['table-header-text', 'table-header-bg', 4.5],
  ['text', 'table-row-selected-bg', 4.5],
  ['text', 'table-row-activated-bg', 4.5],
  // sd-kanban: card titles and the secondary count sit on the neutral lane.
  ['text', 'kanban-lane-bg', 4.5],
  ['text-secondary', 'kanban-lane-bg', 4.5],
  // sd-chip and sd-chip-calendar: the text of a locked chip, and the “+N” count on its hover background.
  ['text', 'chip-locked-bg', 4.5],
  ['text-secondary', 'chip-more-hover-bg', 4.5],
  ['text', 'chip-calendar-chip-locked-bg', 4.5],
  ['text-secondary', 'chip-calendar-more-hover-bg', 4.5],
  // sd-badge: `*-dark` text on the `*-light` tint (round, tag, the value of pair, the secondary label of pair)
  // and `*-contrast` text on the base colour (solid).
  ...['primary', 'secondary', ...STATES].map(color => [`${color}-dark`, `${color}-light`, 4.5]),
  ...['secondary', ...STATES].map(color => [`${color}-contrast`, color, 4.5]),
  // sd-tab-router: tab names on the bar, on a hovered tab and on the open tab.
  ['tab-router-item-text', 'tab-router-nav-bg', 4.5],
  ['tab-router-item-text', 'tab-router-item-hover-bg', 4.5],
  ['text', 'tab-router-item-active-bg', 4.5],
  // sd-upload-file (wave 3 · 4b/4d): the dark viewer — name and secondary text, the accent (icons, focus, text buttons),
  // the text of the filled button, the error icon, the extension labels on a filmstrip tile — and the "Chưa có tệp" text.
  ['upload-file-viewer-fg', 'upload-file-viewer-bg', 4.5],
  ['upload-file-viewer-fg-muted', 'upload-file-viewer-bg', 4.5],
  ['upload-file-viewer-fg-muted', 'upload-file-viewer-thumb-bg', 4.5],
  ['upload-file-viewer-accent', 'upload-file-viewer-bg', 4.5],
  ['upload-file-viewer-on-accent', 'upload-file-viewer-accent', 4.5],
  ['upload-file-viewer-error', 'upload-file-viewer-bg', 3],
  ['upload-file-viewer-ext-pdf', 'upload-file-viewer-thumb-bg', 4.5],
  ['upload-file-viewer-ext-word', 'upload-file-viewer-thumb-bg', 4.5],
  ['upload-file-viewer-ext-excel', 'upload-file-viewer-thumb-bg', 4.5],
  ['upload-file-empty-text', 'surface', 4.5],
  // Operations components (#178): message text on the scan flash, job cards and counts on the dispatch queue, the
  // capacity fill on its track, the selected view-tab underline and the count chips, the print-preview ground.
  ['text', 'input-scan-flash-success', 4.5],
  ['text', 'input-scan-flash-error', 4.5],
  ['text', 'dispatch-queue-bg', 4.5],
  ['text-secondary', 'dispatch-queue-bg', 4.5],
  ['dispatch-capacity-fill', 'dispatch-capacity-track', 3],
  ['view-tabs-indicator', 'surface', 3],
  ['text-secondary', 'view-tabs-count-bg', 4.5],
  ['text', 'view-tabs-count-active-bg', 4.5],
  ['text', 'print-sheet-ground', 4.5],
  ['ai-chat-text', 'ai-chat-surface', 4.5],
  ['ai-chat-text-2', 'ai-chat-raised', 4.5],
  ['ai-chat-text-3', 'ai-chat-canvas', 4.5],
  ['ai-chat-text-4', 'ai-chat-surface', 4.5],
  ['ai-chat-ai', 'ai-chat-ai-soft', 4.5],
  ['ai-chat-on-primary', 'ai-chat-primary', 4.5],
  ['ai-chat-success', 'ai-chat-raised', 4.5],
  ['ai-chat-danger', 'ai-chat-danger-bg', 4.5],
  ['ai-chat-warn-text', 'ai-chat-warn-bg', 4.5],
];

const tokensOf = args => {
  const css = sass.compileString(`@use 'themes/default' as sd; .x { @include sd.theme(${args}); }`, { loadPaths }).css;
  return Object.fromEntries([...css.matchAll(/(--[\w-]+):\s*([^;]+);/g)].map(m => [m[1], m[2].trim()]));
};

/** Splits on commas that are not nested inside parentheses. */
const splitArgs = value => {
  const parts = [];
  let depth = 0;
  let current = '';
  for (const char of value) {
    if (char === '(') depth++;
    if (char === ')') depth--;
    if (char === ',' && depth === 0) {
      parts.push(current.trim());
      current = '';
    } else current += char;
  }
  parts.push(current.trim());
  return parts;
};

const NAMED = { white: [255, 255, 255], black: [0, 0, 0] };

/** Resolves a CSS colour value to [r, g, b] (0–255). */
const resolve = (tokens, value, depth = 0) => {
  assert.ok(depth < 20, `circular value: ${value}`);
  const v = value.trim();
  if (v.startsWith('var(')) {
    const [name, fallback] = splitArgs(v.slice(4, -1));
    const next = tokens[name] ?? fallback;
    assert.ok(next !== undefined, `undefined custom property ${name}`);
    return resolve(tokens, next, depth + 1);
  }
  if (v.startsWith('color-mix(')) {
    const [space, first, second] = splitArgs(v.slice('color-mix('.length, -1));
    assert.equal(space, 'in srgb', `unsupported colour space in ${v}`);
    const m = /^(.*)\s+(\d+(?:\.\d+)?)%$/.exec(first);
    assert.ok(m, `color-mix needs a percentage on the first colour: ${v}`);
    const share = Number(m[2]) / 100;
    const a = resolve(tokens, m[1], depth + 1);
    const b = resolve(tokens, second, depth + 1);
    return a.map((channel, i) => channel * share + b[i] * (1 - share));
  }
  if (v in NAMED) return NAMED[v];
  const hex = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(v);
  assert.ok(hex, `unsupported colour value: ${v}`);
  const full = hex[1].length === 3 ? [...hex[1]].map(c => c + c).join('') : hex[1];
  return [0, 2, 4].map(i => parseInt(full.slice(i, i + 2), 16));
};

const luminance = rgb =>
  rgb
    .map(c => c / 255)
    .map(c => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
    .reduce((sum, c, i) => sum + c * [0.2126, 0.7152, 0.0722][i], 0);

const contrast = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

/** Pairs below their minimum, as readable strings. */
const failures = tokens =>
  PAIRS.flatMap(([fg, bg, min]) => {
    const ratio = contrast(resolve(tokens, `var(--sd-${fg})`), resolve(tokens, `var(--sd-${bg})`));
    return ratio >= min ? [] : [`${fg} on ${bg}: ${ratio.toFixed(3)} < ${min}`];
  });

for (const preset of PRESETS) {
  test(`light — ${preset}: every text, boundary, focus, link and status pair meets its minimum`, () => {
    assert.deepEqual(failures(tokensOf(`$preset: '${preset}'`)), []);
  });
}

test('dark — default: every text, boundary, focus, link and status pair meets its minimum', () => {
  assert.deepEqual(failures(tokensOf("$mode: 'dark'")), []);
});

/**
 * The rest outline of a control against the outlines it must stay darker than, on `surface`: `border` and the
 * disabled outline (`control-border-disabled`, which is `border` today). Equal or lighter would make an empty
 * field look disabled, whatever the absolute ratio.
 */
const restOutlineFailures = tokens => {
  const onSurface = fg => contrast(resolve(tokens, `var(--sd-${fg})`), resolve(tokens, 'var(--sd-surface)'));
  const rest = onSurface('control-border');
  return ['border', 'control-border-disabled'].flatMap(other => {
    const ratio = onSurface(other);
    return rest > ratio ? [] : [`control-border ${rest.toFixed(3)} is not above ${other} ${ratio.toFixed(3)} on surface`];
  });
};

for (const [scope, args] of [...PRESETS.map(preset => [`light — ${preset}`, `$preset: '${preset}'`]), ['dark — default', "$mode: 'dark'"]]) {
  test(`${scope}: the rest outline of a control is darker than border and the disabled outline`, () => {
    assert.deepEqual(restOutlineFailures(tokensOf(args)), []);
  });
}

test('the rest-outline check fails when border is as dark as the rest outline', () => {
  const failed = restOutlineFailures(tokensOf('(border: #9a9a9a)'));
  assert.ok(failed.some(f => f.includes('not above border ')), failed.join('\n'));
  assert.ok(failed.some(f => f.includes('not above control-border-disabled ')), failed.join('\n'));
});

test('the matrix fails when a pair is pushed below its threshold', () => {
  const lowered = failures(tokensOf('(text-secondary: #9a9a9a, border-strong: #dcdcdc)'));
  assert.ok(lowered.some(f => f.startsWith('text-secondary on surface:')), lowered.join('\n'));
  assert.ok(lowered.some(f => f.startsWith('border-strong on surface:')), lowered.join('\n'));
  const loweredDark = failures(tokensOf("(text: #3a3b3f), $mode: 'dark'"));
  assert.ok(loweredDark.some(f => f.startsWith('text on surface:')), loweredDark.join('\n'));
});

test('the resolver follows var() chains and color-mix() like the browser', () => {
  const tokens = { '--a': '#000000', '--b': 'var(--a)', '--c': 'color-mix(in srgb, var(--b) 50%, white)' };
  assert.deepEqual(resolve(tokens, 'var(--c)').map(Math.round), [128, 128, 128]);
  assert.deepEqual(resolve(tokens, 'var(--missing, #fff)'), [255, 255, 255]);
});
