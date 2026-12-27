import { truncateToWidth } from './labels.js';

/**
 * Break `text` into at most `maxLines` lines no wider than `maxW`. Breaks at
 * spaces and after hyphens; a single word that is still too wide is cut with
 * "…", as is whatever does not fit on the last line.
 * @param {string} text @param {number} maxW @param {number} maxLines
 * @param {(s:string)=>number} measure
 * @returns {string[]}
 */
export function wrapText(text, maxW, maxLines, measure) {
  const words = String(text ?? '').trim().split(/\s+/).flatMap(w => w.match(/[^-]*-|[^-]+/g) ?? []);
  if (!words.length) return [];
  const glue = (line, w) => (line === '' || line.endsWith('-') ? line + w : `${line} ${w}`);
  const lines = [];
  let line = '';
  for (let i = 0; i < words.length; i++) {
    const next = glue(line, words[i]);
    if (line === '' || measure(next) <= maxW) { line = next; continue; }
    if (lines.length === maxLines - 1) {
      line = words.slice(i).reduce(glue, line);     // no line left: keep the rest here and cut it
      break;
    }
    lines.push(line);
    line = words[i];
  }
  lines.push(line);
  return lines.map(l => truncateToWidth(l, maxW, measure)).filter(Boolean);
}

/** A heading in at most two lines, cut between words where the longer line is shortest. Up to `short` px it stays in one. */
export function inTwo(text, measure, short = 84) {
  const words = text.split(/\s+/);
  let best = [text], w = measure(text);
  if (w > short) {
    for (let i = 1; i < words.length; i++) {
      const two = [words.slice(0, i).join(' '), words.slice(i).join(' ')], longer = Math.max(...two.map(measure));
      if (longer < w) { w = longer; best = two; }
    }
  }
  return best;
}
