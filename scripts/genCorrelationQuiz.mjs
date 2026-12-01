// Builds examples/correlation-quiz.datadeck.json: a rapid-fire "guess the
// correlation" quiz. 12 questions, each a question slide (scatter plot with the
// line of best fit, r hidden) followed by an answer slide (same plot, r shown,
// and an interpretation). 10 linear cases plus 2 tricky ones (curved; outlier).
//
//   node scripts/genCorrelationQuiz.mjs
//
// Deterministic (seeded). Strength words use |r| ≥ 0.7 strong, ≥ 0.3 moderate,
// otherwise weak, and are derived from each computed r so text and number agree.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'examples', 'correlation-quiz.datadeck.json');
const N = 200;
const FRAME = { width: 1280, height: 720 };

// ---------------------------------------------------------------------------
// Random numbers and statistics

function mulberry32(seed) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = mulberry32(20261201);
const normal = (mu = 0, sd = 1) => {
  const u = 1 - rand();
  const v = rand();
  return mu + sd * Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
};
const uniform = (lo, hi) => lo + (hi - lo) * rand();
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const roundTo = (v, step) => Number((Math.round(v / step) * step).toFixed(4));
const mean = (xs) => xs.reduce((s, v) => s + v, 0) / xs.length;
const sd = (xs) => Math.sqrt(mean(xs.map((v) => (v - mean(xs)) ** 2)));
function pearson(xs, ys) {
  const mx = mean(xs);
  const my = mean(ys);
  let sxx = 0;
  let syy = 0;
  let sxy = 0;
  for (let i = 0; i < xs.length; i++) {
    sxx += (xs[i] - mx) ** 2;
    syy += (ys[i] - my) ** 2;
    sxy += (xs[i] - mx) * (ys[i] - my);
  }
  return sxy / Math.sqrt(sxx * syy);
}
function shuffle(xs) {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** y with exactly correlation r to x (before rounding): noise made uncorrelated with x. */
function correlated(xs, r, yMean, ySd) {
  const n = xs.length;
  const mx = mean(xs);
  const sx = sd(xs);
  let e = xs.map(() => normal());
  const me = mean(e);
  e = e.map((v) => v - me);
  const beta = e.reduce((s, v, i) => s + v * (xs[i] - mx), 0) / xs.reduce((s, x) => s + (x - mx) ** 2, 0);
  e = e.map((v, i) => v - beta * (xs[i] - mx));
  const se = Math.sqrt(mean(e.map((v) => v * v)));
  const b = (r * ySd) / sx;
  return Array.from(
    { length: n },
    (_, i) => yMean + b * (xs[i] - mx) + (e[i] / se) * ySd * Math.sqrt(1 - r * r),
  );
}

/** Your cut-offs: |r| ≥ 0.7 strong, ≥ 0.3 moderate, otherwise weak. */
const strength = (r) => (Math.abs(r) >= 0.7 ? 'Strong' : Math.abs(r) >= 0.3 ? 'Moderate' : 'Weak');
const fmt2 = (v) => {
  const s = (Math.abs(v) < 0.005 ? 0 : v).toFixed(2);
  return s.startsWith('-') ? `−${s.slice(1)}` : s;
};

const failures = [];
const check = (label, ok) => {
  if (!ok) failures.push(label);
};

// ---------------------------------------------------------------------------
// Questions. Each fills only its own n rows; the rest are blank (hidden in the plot).

const questions = [];
/** A linear question: x drawn by `xGen`, y built to correlation `r` with x. */
function linear({ x, y, n, r, xGen, yMean, ySd, yStep = 1, yRange = [-Infinity, Infinity], meaning }) {
  const rows = shuffle([...Array(N).keys()])
    .slice(0, n)
    .sort((a, b) => a - b);
  const xs = rows.map(() => xGen());
  const ys = correlated(xs, r, yMean, ySd).map((v) => roundTo(clamp(v, ...yRange), yStep));
  questions.push({ x, y, rows, xs, ys, target: r, meaning });
}

linear({
  x: 'Practice tests taken',
  y: 'Final exam (%)',
  n: 200,
  r: 0.92,
  xGen: () => Math.round(clamp(normal(6, 2.5), 0, 12)),
  yMean: 72,
  ySd: 10,
  yRange: [0, 100],
  meaning: 'Students who took more practice tests tended to score higher on the final exam.',
});
linear({
  x: 'Days absent',
  y: 'Course grade (%)',
  n: 100,
  r: -0.75,
  xGen: () => Math.round(clamp(Math.abs(normal(0, 6)) + rand() * 2, 0, 24)),
  yMean: 76,
  ySd: 9,
  yRange: [0, 100],
  meaning: 'Students with more absences tended to have lower course grades.',
});
linear({
  x: 'Hours of sleep',
  y: 'Reaction time (ms)',
  n: 200,
  r: -0.45,
  xGen: () => roundTo(clamp(normal(7.2, 1.1), 4.5, 10), 0.25),
  yMean: 300,
  ySd: 35,
  meaning: 'Students who slept more tended to react a bit faster, with plenty of exceptions.',
});
linear({
  x: 'Shoe size (EU)',
  y: 'Reading score',
  n: 200,
  r: 0.05,
  xGen: () => roundTo(clamp(normal(41, 2.4), 35, 47), 0.5),
  yMean: 500,
  ySd: 80,
  meaning: 'Shoe size tells us essentially nothing about reading scores.',
});
linear({
  x: 'Homework completed (%)',
  y: 'Quiz average (%)',
  n: 50,
  r: 0.55,
  xGen: () => Math.round(clamp(normal(75, 14), 30, 100)),
  yMean: 74,
  ySd: 9,
  yRange: [0, 100],
  meaning: 'Students who completed more homework tended to have higher quiz averages.',
});
linear({
  x: 'Phone pickups per day',
  y: 'Focus rating (1–10)',
  n: 100,
  r: -0.25,
  xGen: () => Math.round(clamp(normal(80, 25), 15, 160)),
  yMean: 6.2,
  ySd: 1.4,
  yStep: 0.1,
  yRange: [1, 10],
  meaning: 'More phone pickups go with slightly lower focus ratings, but the trend is faint.',
});
linear({
  x: 'Height (cm)',
  y: 'Long jump (m)',
  n: 50,
  r: 0.8,
  xGen: () => Math.round(clamp(normal(168, 9), 145, 195)),
  yMean: 4.2,
  ySd: 0.5,
  yStep: 0.01,
  meaning: 'Taller students tended to jump farther.',
});
linear({
  x: 'Commute time (minutes)',
  y: 'Minutes late per week',
  n: 100,
  r: 0.35,
  xGen: () => Math.round(clamp(normal(22, 9), 3, 55)),
  yMean: 12,
  ySd: 6,
  yRange: [0, 60],
  meaning: 'Longer commutes go with being late more often, with lots of variation.',
});

// Tricky 1: curved. Alertness rises then falls; cups are symmetric about 4, so r ≈ 0.
{
  const rows = [...Array(N).keys()];
  const xs = rows.map((i) => (i % 2 === 0 ? roundTo(uniform(0, 8), 0.5) : 0));
  for (let i = 1; i < N; i += 2) xs[i] = 8 - xs[i - 1];
  const ys = xs.map((c) => Math.round(clamp(82 - 4.2 * (c - 4) ** 2 + normal(0, 3.5), 0, 100)));
  questions.push({
    x: 'Cups of coffee per day',
    y: 'Alertness score',
    rows,
    xs,
    ys,
    target: 0,
    tricky: 'curved',
    meaning: 'Alertness rises with a little coffee and falls with a lot.',
  });
}

linear({
  x: 'Video games (hours per week)',
  y: 'Homework (hours per week)',
  n: 200,
  r: -0.88,
  xGen: () => roundTo(clamp(Math.abs(normal(0, 9)) + rand() * 2, 0, 30), 0.5),
  yMean: 8,
  ySd: 2.6,
  yStep: 0.5,
  yRange: [0, 20],
  meaning: 'Students who gamed more tended to spend less time on homework.',
});

// Tricky 2: an outlier. A weak cloud of 49 plus one student far out along both axes.
{
  const rows = shuffle([...Array(N).keys()])
    .slice(0, 50)
    .sort((a, b) => a - b);
  const xs = rows.slice(0, 49).map(() => roundTo(clamp(normal(6, 2), 1, 11), 0.5));
  const ys = correlated(xs, 0.1, 74, 6).map((v) => Math.round(v));
  xs.push(roundTo(mean(xs) + 7.5 * sd(xs), 0.5));
  ys.push(Math.round(mean(ys) + 7.5 * sd(ys)));
  questions.push({
    x: 'Hours outdoors per week',
    y: 'Science score (points)',
    rows,
    xs,
    ys,
    target: 0.6,
    tricky: 'outlier',
    without: pearson(xs.slice(0, 49), ys.slice(0, 49)),
    meaning: '',
  });
}

linear({
  x: 'Glasses of water per day',
  y: 'Test score (%)',
  n: 100,
  r: 0.15,
  xGen: () => Math.round(clamp(normal(5, 2), 0, 12)),
  yMean: 74,
  ySd: 9,
  yRange: [0, 100],
  meaning: 'Drinking more water goes with only a faint rise in test scores.',
});

for (const q of questions) q.r = pearson(q.xs, q.ys);
questions.forEach((q, k) => {
  const label = `Q${k + 1} ${q.x}`;
  if (q.tricky === 'curved') check(`${label}: r ${q.r} should be near 0`, Math.abs(q.r) <= 0.1);
  else if (q.tricky === 'outlier') {
    check(`${label}: r ${q.r} should be moderate`, q.r >= 0.5 && q.r < 0.7);
    check(`${label}: r without ${q.without} should be weak`, Math.abs(q.without) < 0.3);
  } else check(`${label}: r ${q.r} vs target ${q.target}`, Math.abs(q.r - q.target) <= 0.02);
});

// ---------------------------------------------------------------------------
// Answer text (derived from the computed r)

function answer(q) {
  const r = fmt2(q.r);
  if (q.tricky === 'curved')
    return {
      title: `r = ${r}`,
      text: `r is close to 0, but there is a strong relationship: it is curved, not linear. ${q.meaning} r only measures straight-line relationships.`,
    };
  if (q.tricky === 'outlier')
    return {
      title: `r = ${r}`,
      text: `${strength(q.r)} · positive, but only because of one outlier. Without that student, r = ${fmt2(q.without)} (${strength(q.without).toLowerCase()}).`,
    };
  if (Math.abs(q.r) < 0.1)
    return { title: `r = ${r}`, text: `Weak · essentially no linear relationship. ${q.meaning}` };
  return {
    title: `r = ${r}`,
    text: `${strength(q.r)} · ${q.r > 0 ? 'positive' : 'negative'} · linear\n${q.meaning}`,
  };
}

// ---------------------------------------------------------------------------
// Dataset

const columns = ['Student', ...questions.flatMap((q) => [q.x, q.y])];
check('column names are unique', new Set(columns).size === columns.length);
const rowsOut = Array.from({ length: N }, (_, i) => ({
  Student: `Student ${String(i + 1).padStart(3, '0')}`,
}));
for (const q of questions) {
  for (const row of rowsOut) {
    row[q.x] = '';
    row[q.y] = '';
  }
  q.rows.forEach((ri, k) => {
    rowsOut[ri][q.x] = String(q.xs[k]);
    rowsOut[ri][q.y] = String(q.ys[k]);
  });
}
const dataset = {
  id: 'correlation-quiz',
  name: 'Correlation quiz (fake data)',
  source: 'upload',
  columns,
  rows: rowsOut,
};
const fieldOverrides = Object.fromEntries(columns.map((c) => [c, c === 'Student' ? 'text' : 'quantitative']));

// ---------------------------------------------------------------------------
// Slides

let nextId = 0;
const id = (prefix) => `${prefix}-${++nextId}`;
const CAMERA = { cx: 0.648, cy: 0.56, k: 0.72 };
const PANEL = { x: 965, y: 150 };
/** Smaller dots than the app's default, so 200 points don't crowd the plot. */
const BUBBLE_SIZE = 0.6;

function plotPoint(screenX, screenY, camera) {
  const [left, right, top, bottom] = [48, 48, 108, 84];
  const wx = camera.cx * FRAME.width + (screenX - FRAME.width / 2) / camera.k;
  const wy = camera.cy * FRAME.height + (screenY - FRAME.height / 2) / camera.k;
  return {
    x: Math.round(((wx - left) / (FRAME.width - left - right)) * 10000) / 10000,
    y: Math.round(((wy - top) / (FRAME.height - top - bottom)) * 10000) / 10000,
  };
}
const panel = (title, text, fontSize = 18) => ({
  id: id('note'),
  anchor: { kind: 'free', ...plotPoint(PANEL.x, PANEL.y, CAMERA), space: 'plot' },
  dx: 0,
  dy: 0,
  title,
  text,
  style: 'text',
  fontSize,
  frame: { ...FRAME },
});

function slide({ title, caption = '', layout, notes = [], trend = false, showR = true, camera = CAMERA }) {
  return {
    id: id('slide'),
    frame: { ...FRAME },
    thumbnail: null,
    view: {
      layout,
      encoding: { color: null, size: null },
      filters: [],
      annotations: notes,
      camera: { ...camera },
      title,
      caption,
      overlap: layout.mode === '2d',
      bubbleSize: BUBBLE_SIZE,
      ...(trend ? { trend: true } : {}),
      ...(trend && !showR ? { trendR: false } : {}),
    },
  };
}

const slides = [];
questions.forEach((q, k) => {
  const layout = { mode: '2d', x: q.x, y: q.y };
  slides.push(
    slide({
      title: `Question ${k + 1} of ${questions.length}`,
      caption: 'Estimate r',
      layout,
      trend: true,
      showR: false,
      notes: [panel(`n = ${q.rows.length}`, 'What is r?\nStrong, moderate or weak?\nPositive or negative?')],
    }),
  );
  const a = answer(q);
  slides.push(
    slide({
      title: `Answer ${k + 1}`,
      caption: `${q.x.replace(/ \(.*\)$/, '')} vs ${q.y.replace(/ \(.*\)$/, '').toLowerCase()}`,
      layout,
      trend: true,
      notes: [panel(a.title, a.text)],
    }),
  );
});

for (let i = 0; i < slides.length; i += 2) {
  const [qv, av] = [slides[i].view, slides[i + 1].view];
  check(`pair ${i / 2 + 1} shares a layout`, JSON.stringify(qv.layout) === JSON.stringify(av.layout));
  check(`question ${i / 2 + 1} hides r`, qv.trendR === false && av.trendR === undefined);
}

const deck = {
  format: 'datadeck',
  version: 1,
  name: 'Correlation quiz',
  dataset,
  fieldOverrides,
  categoryColors: {},
  slides,
};

console.table(
  questions.map((q, k) => ({
    q: k + 1,
    n: q.rows.length,
    r: Math.round(q.r * 1000) / 1000,
    answer: answer(q).text.split('\n')[0].slice(0, 60),
  })),
);
if (failures.length) {
  console.error('Checks failed:\n  ' + failures.join('\n  '));
  process.exit(1);
}
mkdirSync(dirname(OUT), { recursive: true });
writeFileSync(OUT, JSON.stringify(deck));
console.log(`Wrote ${OUT} (${slides.length} slides, ${N} students)`);
