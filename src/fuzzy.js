// Strata fuzzy matcher.
//
// Finds the highest-scoring way to match `query` as a subsequence of `text`.
// It runs a dynamic program over (query index, text index) in O(m·n), using the
// same scoring ideas as editor fuzzy finders: reward matches at word starts and
// runs of consecutive characters, and penalise gaps.

const SCORE_MATCH = 16;
const BONUS_BOUNDARY = 30;
const BONUS_CAMEL = 22;
const BONUS_FIRST_CHAR = 12;
const BONUS_CONSECUTIVE = 24;
const BONUS_CASE = 1;
const PENALTY_GAP = 3;
const PENALTY_LEADING = 1;
const MAX_LEADING_PENALTY = 18;
const BONUS_PREFIX = 60;
const BONUS_EXACT = 120;

const SEPARATORS = new Set([' ', '-', '_', '/', '.', ':', '(', '[', '·', '—']);

const NEG = -Infinity;

/** Per-character bonus for a match landing at text[j]. */
function positionBonus(text, j) {
  if (j === 0) return BONUS_BOUNDARY + BONUS_FIRST_CHAR;
  const prev = text[j - 1];
  if (SEPARATORS.has(prev)) return BONUS_BOUNDARY;
  const cur = text[j];
  const isUpper = cur !== cur.toLowerCase();
  const prevLower = prev !== prev.toUpperCase();
  if (isUpper && prevLower) return BONUS_CAMEL;
  return 0;
}

/**
 * Score how well `query` matches `text`.
 * @param {string} query
 * @param {string} text
 * @returns {{ score: number, indices: number[] } | null} null when `query` is not a subsequence of `text`.
 */
export function match(query, text) {
  const q = query.trim();
  if (!q) return { score: 0, indices: [] };
  const m = q.length;
  const n = text.length;
  if (m > n) return null;

  const ql = q.toLowerCase();
  const tl = text.toLowerCase();

  // Cheap rejection: is q a subsequence at all?
  for (let i = 0, j = 0; i < m; j++) {
    if (j >= n) return null;
    if (tl[j] === ql[i]) i++;
  }

  // dp[i][j]: best score with q[i] matched at text[j]; from[i][j]: index of q[i-1].
  const dp = Array.from({ length: m }, () => new Float64Array(n).fill(NEG));
  const from = Array.from({ length: m }, () => new Int32Array(n).fill(-1));

  for (let j = 0; j < n; j++) {
    if (tl[j] !== ql[0]) continue;
    const leading = Math.min(j * PENALTY_LEADING, MAX_LEADING_PENALTY);
    dp[0][j] = SCORE_MATCH + positionBonus(text, j) + (text[j] === q[0] ? BONUS_CASE : 0) - leading;
  }

  for (let i = 1; i < m; i++) {
    // best[k] + PENALTY_GAP * k, maximised over k <= j - 2, so a gap costs
    // PENALTY_GAP per skipped character without an inner loop.
    let runMax = NEG;
    let runArg = -1;
    const prevRow = dp[i - 1];
    const row = dp[i];
    for (let j = 1; j < n; j++) {
      if (j >= 2) {
        const k = j - 2;
        if (prevRow[k] !== NEG) {
          const v = prevRow[k] + PENALTY_GAP * k;
          if (v > runMax) { runMax = v; runArg = k; }
        }
      }
      if (tl[j] !== ql[i]) continue;
      const base = SCORE_MATCH + positionBonus(text, j) + (text[j] === q[i] ? BONUS_CASE : 0);
      let best = NEG;
      let arg = -1;
      if (prevRow[j - 1] !== NEG) {
        best = prevRow[j - 1] + BONUS_CONSECUTIVE;
        arg = j - 1;
      }
      if (runMax !== NEG) {
        const gapped = runMax - PENALTY_GAP * (j - 1);
        if (gapped > best) { best = gapped; arg = runArg; }
      }
      if (arg >= 0) {
        row[j] = best + base;
        from[i][j] = arg;
      }
    }
  }

  let end = -1;
  let score = NEG;
  const last = dp[m - 1];
  for (let j = 0; j < n; j++) {
    if (last[j] > score) { score = last[j]; end = j; }
  }
  if (end < 0) return null;

  const indices = new Array(m);
  for (let i = m - 1, j = end; i >= 0; i--) {
    indices[i] = j;
    j = from[i][j];
  }

  if (tl === ql) score += BONUS_EXACT;
  else if (tl.startsWith(ql)) score += BONUS_PREFIX;

  return { score, indices };
}

/**
 * Rank items by their best-matching field.
 * @template T
 * @param {string} query
 * @param {T[]} items
 * @param {(item: T) => { title: string, keywords?: string[] }} fields
 * @param {number} [limit]
 * @returns {{ item: T, score: number, indices: number[] }[]}
 */
export function rank(query, items, fields, limit = 50) {
  const out = [];
  for (let idx = 0; idx < items.length; idx++) {
    const item = items[idx];
    const f = fields(item);
    const titleHit = match(query, f.title);
    let best = titleHit ? { score: titleHit.score, indices: titleHit.indices } : null;
    for (const kw of f.keywords || []) {
      const hit = match(query, kw);
      // Keyword hits rank a little below an equally good title hit and highlight nothing.
      if (hit && (!best || hit.score * 0.8 > best.score)) best = { score: hit.score * 0.8, indices: [] };
    }
    if (best) out.push({ item, score: best.score, indices: best.indices, order: idx });
  }
  out.sort((a, b) => b.score - a.score || a.order - b.order);
  return out.slice(0, limit).map(({ item, score, indices }) => ({ item, score, indices }));
}
