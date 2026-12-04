/**
 * "Find my child": look a student up by name to find their project. Exact full name first; close
 * spellings next; the visitor narrows by year when several students share a name.
 */
import { MAKERS, STUDENTS } from "./students.data";

export { MAKERS };

export interface Student {
  i: number;
  name: string;
  year: string;
  projects: string[];
  /** The name as lowercase words, for matching. */
  words: string[];
}

export const words = (s: string) =>
  String(s)
    .toLowerCase()
    .replace(/[^a-z@ .]/g, " ")
    .split(/[\s.]+/)
    .filter(Boolean);

export const PEOPLE: Student[] = STUDENTS.map(([name, year, projects], i) => ({
  i,
  name,
  year,
  projects,
  words: words(name),
}));

export const yearLabel = (y: string) => (/^\d$/.test(y) ? `Year ${y}` : y.toUpperCase() === "BVOC" ? "BVoc" : y);

/** Edit distance, capped: anything more than 2 apart counts as far. */
export function lev(a: string, b: string): number {
  if (Math.abs(a.length - b.length) > 2) return 9;
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
}

/** Students whose name holds every word typed. A single word only matches a one-word name. */
export function exact(q: string, people: Student[] = PEOPLE): Student[] {
  const t = words(q);
  if (!t.length) return [];
  return people.filter((p) => {
    if (t.join(" ") === p.words.join(" ")) return true;
    if (t.length < 2 && p.words.length > 1) return false;
    return t.every((w) => p.words.includes(w));
  });
}

/** Up to 12 close matches, best first: same first name, then similar surnames and spellings. */
export function suggest(q: string, people: Student[] = PEOPLE): Student[] {
  const t = words(q);
  if (!t.length) return [];
  const scored: [number, Student][] = [];
  for (const p of people) {
    let s = 0;
    if (p.words[0] === t[0]) s += 3;
    else if (t[0].length >= 3 && p.words[0].startsWith(t[0])) s += 2;
    else if (t[0].length >= 4 && lev(t[0], p.words[0]) <= (t[0].length >= 7 ? 2 : 1)) s += 2;
    for (const w of t.slice(1)) {
      if (p.words.slice(1).some((x) => x === w)) s += 3;
      else if (p.words.slice(1).some((x) => (x.length === 1 && x === w[0]) || (x.length === 2 && x[0] === w[0])))
        s += 1;
      else if (w.length >= 4 && p.words.some((x) => lev(w, x) <= 1)) s += 2;
    }
    if (t.length === 1 && p.words.some((x) => x === t[0]) && p.words[0] !== t[0]) s += 2;
    if (s >= 2) scored.push([s, p]);
  }
  return scored
    .sort((a, b) => b[0] - a[0] || a[1].name.localeCompare(b[1].name))
    .slice(0, 12)
    .map((x) => x[1]);
}
