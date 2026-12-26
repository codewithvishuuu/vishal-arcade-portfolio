/*!
 * Adapted from cmdk's command-score.ts (MIT), which builds on Conrad Irwin's command-score.
 * Copyright (c) 2022 Paco Coursey
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 *
 * The above copyright notice and this permission notice shall be included in all
 * copies or substantial portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
 * SOFTWARE.
 */

const wordBreaks = /[\\/_+.#"@\[({&]/g;
const spaces = /[\s-]/g;
const normalize = (value) => value.toLowerCase().replace(spaces, " ");

export function commandScore(value, query) {
  if (query.length > value.length * 2) return 0;
  const text = normalize(value);
  const search = normalize(query);
  const memo = new Map();

  function match(start, offset) {
    if (offset === search.length) return start === text.length ? 1 : 0.99;
    const key = start * (search.length + 1) + offset;
    if (memo.has(key)) return memo.get(key);
    let best = 0;
    const current = search.charAt(offset);
    const next = search.charAt(offset + 1);
    for (let position = text.indexOf(current, start); position !== -1; position = text.indexOf(current, position + 1)) {
      let score = match(position + 1, offset + 1);
      if (score > best) {
        if (position > start) {
          const preceding = value.charAt(position - 1);
          const skipped = value.slice(start, position - 1);
          if (/[\s-]/.test(preceding)) {
            score *= 0.9 * (start ? 0.999 ** (skipped.match(spaces)?.length ?? 0) : 1);
          } else if (preceding.match(wordBreaks)) {
            score *= 0.8 * (start ? 0.999 ** (skipped.match(wordBreaks)?.length ?? 0) : 1);
          } else {
            score *= 0.17 * (start ? 0.999 ** (position - start) : 1);
          }
        }
        if (value.charAt(position) !== query.charAt(offset)) score *= 0.9999;
      }

      // Adjacent transpositions and duplicated keystrokes are possible, but rank below direct matches.
      const previous = text.charAt(position - 1);
      if ((score < 0.1 && previous === next) || (next === current && previous !== current)) {
        score = Math.max(score, 0.1 * match(position + 1, offset + 2));
      }
      best = Math.max(best, score);
    }
    memo.set(key, best);
    return best;
  }

  return match(0, 0);
}
