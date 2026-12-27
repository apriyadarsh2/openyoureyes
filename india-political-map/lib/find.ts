/** Name matching for the search boxes, in English and in Indian scripts.
 *  Our names are stored in English letters. A query in Hindi, Bengali, Tamil and so on is spelt out in English letters first,
 *  then compared by its consonants, so that राहुल गांधी finds Rahul Gandhi. */
const CONS = "k kh g gh n ch chh j jh n t th d dh n t th d dh n n p ph b bh m y r r l l l v sh sh s h".split(" ");      // 0x15 to 0x39 of every Indic block
const VOW: Record<number, string> = { 0x05: "a", 0x06: "a", 0x07: "i", 0x08: "i", 0x09: "u", 0x0a: "u", 0x0b: "ri", 0x0d: "e", 0x0e: "e", 0x0f: "e", 0x10: "ai", 0x11: "o", 0x12: "o", 0x13: "o", 0x14: "au" };
const SIGN: Record<number, string> = { 0x3e: "a", 0x3f: "i", 0x40: "i", 0x41: "u", 0x42: "u", 0x43: "ri", 0x45: "e", 0x46: "e", 0x47: "e", 0x48: "ai", 0x49: "o", 0x4a: "o", 0x4b: "o", 0x4c: "au", 0x57: "" };
const INDIC = /[\u0900-\u0d7f]/, TAMIL = /[\u0b80-\u0bff]/;
export const isIndic = (s: string) => INDIC.test(s);

/** One word in an Indian script, spelt in English letters. The Unicode blocks from Devanagari to Malayalam share one layout, 0x80 apart. */
export function roman(word: string) {
  const c = [...word.normalize("NFC")].map((x) => x.codePointAt(0)!), o: string[] = [];
  let open = false;      // the last letter still carries its built-in "a"
  c.forEach((cp, i) => {
    if (cp < 0x900 || cp > 0xd7f) { if (cp < 128) o.push(String.fromCharCode(cp)); open = false; return; }
    const k = cp & 0x7f, next = c[i + 1] === undefined ? -1 : c[i + 1] & 0x7f;
    if (cp >= 0xd7a) { o.push(["n", "n", "r", "l", "l", "k"][cp - 0xd7a] ?? ""); open = false; return; }      // Malayalam letters without a vowel
    if (k >= 0x15 && k <= 0x39) { if (open) o.push("a"); o.push(CONS[k - 0x15]); open = true; return; }
    if (k >= 0x58 && k <= 0x5f) { if (open) o.push("a"); o.push(["k", "kh", "g", "z", "r", "rh", "f", "y"][k - 0x58]); open = true; return; }
    if (k === 0x4e) { if (open) o.push("a"); o.push("t"); open = false; return; }      // Bengali khanda ta
    if (k === 0x3c) { const z = o.at(-1); if (z === "j") o[o.length - 1] = "z"; else if (z === "ph") o[o.length - 1] = "f"; else if (z === "d") o[o.length - 1] = "r"; else if (z === "dh") o[o.length - 1] = "rh"; return; }
    if (k === 0x4d) { open = false; return; }
    if (VOW[k]) { if (open) o.push("a"); o.push(VOW[k]); open = false; return; }
    if (k in SIGN) { o.push(SIGN[k]); open = false; return; }
    if (k === 0x01 || k === 0x02 || k === 0x70) { if (open) o.push("a"); o.push(next >= 0x2a && next <= 0x2e ? "m" : "n"); open = false; }
  });
  return o.join("");
}
/** The consonants of a word in English letters. A vowel at the start is kept as a star. */
export function bones(w: string, tamil = false) {
  let s = (tamil ? w.replace(/(^|[aeiou])h/g, "$1k") : w).replace(/^[aeiou]+/, "*").replace(/chh?/g, "C").replace(/ck/g, "k").replace(/c(?=[eiy])/g, "s").replace(/c/g, "k").replace(/C/g, "c").replace(/sh/g, "s").replace(/ph/g, "f").replace(/x/g, "ks").replace(/q/g, "k").replace(/[wv]/g, "b").replace(/z/g, "j").replace(/[aeiouhy]/g, "");
  if (tamil) s = s.replace(/g/g, "k").replace(/d/g, "t").replace(/[bf]/g, "p").replace(/[cj]/g, "s");      // Tamil writes one letter for each of these pairs
  return s.replace(/(.)\1+/g, "$1");
}
export const norm = (s: string) => s.normalize("NFKD").toLowerCase().replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();
const wordsOf = (s: string) => s.normalize("NFC").toLowerCase().replace(/[^a-z0-9\u0900-\u0d7f ]|[\u0964\u0965]/g, " ").split(/\s+/).filter(Boolean);

/** How alike two spellings are, from 0 to 1. */
function like(a: string, b: string) {
  const g = (s: string) => { const m = new Map<string, number>(); for (let i = 0; i < s.length - 1; i++) { const k = s.slice(i, i + 2); m.set(k, (m.get(k) ?? 0) + 1); } return m; };
  const A = g(` ${a} `), B = g(` ${b} `); let n = 0; for (const [k, v] of A) n += Math.min(v, B.get(k) ?? 0);
  return (2 * n) / (a.length + b.length + 2);
}
export type Query = { words: string[]; raw: string[]; indic: boolean; tamil: boolean; empty: boolean };
export function query(q: string): Query {
  const indic = isIndic(q);
  if (!indic) { const words = norm(q).split(" ").filter(Boolean); return { words, raw: words, indic, tamil: false, empty: words.join("").length < 2 }; }
  const raw = wordsOf(q), words = raw.map((w) => (isIndic(w) ? roman(w) : w)); return { words, raw, indic, tamil: TAMIL.test(q), empty: raw.join("").length < 2 };
}
/** null: no match. Otherwise a score, higher is better. key: norm()ed English text. local: the same names in an Indian script, where we hold them. */
export function score(q: Query, key: string, local = ""): number | null {
  const W = key.split(" "); let sc = 0;
  if (!q.indic) {
    for (const x of q.words) { if (W.includes(x)) sc += 4; else if (W.some((w) => w.startsWith(x))) sc += 3; else if (x.length > 3 && key.includes(x)) sc += 1; else return null; }
    return sc;
  }
  const L = local ? wordsOf(local) : [], B = W.map((w) => bones(w, q.tamil));
  for (let i = 0; i < q.words.length; i++) {
    const x = q.words[i], r = q.raw[i].normalize("NFC");
    if (L.includes(r)) { sc += 5; continue; }
    if (r.length > 1 && L.some((w) => w.startsWith(r))) { sc += 4; continue; }
    const b = bones(x, q.tamil); let best = 0;
    if (b && b !== "*") B.forEach((y, j) => { if (y === b) best = Math.max(best, 2 + 2 * like(x, W[j])); else if (b.length > 1 && y.startsWith(b)) best = Math.max(best, 1 + like(x, W[j])); });
    if (best < 1.2) return null; sc += best;
  }
  return sc;
}
/** For the simple filter boxes. */
export const hits = (q: string, ...text: string[]) => { const k = query(q); return !k.words.length || score(k, norm(text.join(" "))) !== null; };
