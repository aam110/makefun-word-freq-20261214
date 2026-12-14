// Top-10 word frequency sprint.
//
// One pass over the raw bytes. Each word is identified exactly, never by
// hash alone: its first eight letters are packed into two 32-bit words
// (left-aligned, zero padded), and for longer words the remaining bytes
// are compared byte for byte against the stored representative before a
// count is merged. Counts live in a small open-addressing table over a
// single Int32Array (packed head, packed second head, representative
// offset, length, count), so a repeat occurrence allocates nothing.
// The best ten are then kept by insertion over the distinct slots only,
// ordered by count descending and byte-lexicographic ascending; the
// packed heads make that tie comparison two integer compares for words
// of up to eight letters, and the zero padding puts a word before any
// longer word it prefixes.

const fs = require("fs");

function mix(p1, p2, tail, len) {
  // One multiply and one xor-shift: measured bucket distribution is the
  // same as a longer finalizer on short and prose-length words, and the
  // exact packed-head comparison makes hash quality a speed question
  // only, never a correctness one.
  let h = Math.imul(p1 ^ Math.imul(p2, 0x9e3779b1) ^ tail ^ len, 0x85ebca6b);
  h ^= h >>> 13;
  return h;
}

function grow(oldTab, oldSlots, oldCap, buf) {
  const cap = oldCap * 2;
  const mask = cap - 1;
  const tab = new Int32Array(cap * 5);
  const slots = new Array(oldSlots.length);
  for (let k = 0; k < oldSlots.length; k++) {
    const ob = oldSlots[k] * 5;
    const p1 = oldTab[ob];
    const p2 = oldTab[ob + 1];
    const start = oldTab[ob + 2];
    const len = oldTab[ob + 3];
    let tail = 0;
    for (let j = 8; j < len; j++) tail = (Math.imul(tail, 31) + buf[start + j]) | 0;
    let idx = mix(p1, p2, tail, len) & mask;
    while (tab[idx * 5 + 4] !== 0) idx = (idx + 1) & mask;
    const b = idx * 5;
    tab[b] = p1;
    tab[b + 1] = p2;
    tab[b + 2] = start;
    tab[b + 3] = len;
    tab[b + 4] = oldTab[ob + 4];
    slots[k] = idx;
  }
  return [tab, slots, cap];
}

const name = fs.readdirSync("/input")[0];
const buf = fs.readFileSync("/input/" + name);
const n = buf.length;

let cap = 16384;
while (cap < 131072 && cap * 8 < n) cap <<= 1;
let mask = cap - 1;
let tab = new Int32Array(cap * 5);
let slots = [];
let distinct = 0;
let growAt = (cap >> 1) + (cap >> 2);

let i = 0;
while (i < n) {
  let c = buf[i];
  if (c < 97 || c > 122) {
    i++;
    continue;
  }
  const start = i;
  let p1 = 0;
  let p2 = 0;
  let tail = 0;
  let len = 0;
  while (i < n) {
    c = buf[i];
    if (c < 97 || c > 122) break;
    if (len < 4) p1 = (p1 << 8) | c;
    else if (len < 8) p2 = (p2 << 8) | c;
    else tail = (Math.imul(tail, 31) + c) | 0;
    len++;
    i++;
  }
  if (len < 4) p1 <<= (4 - len) * 8;
  else if (len < 8) p2 <<= (8 - len) * 8;

  let idx = mix(p1, p2, tail, len) & mask;
  for (;;) {
    const b = idx * 5;
    const cnt = tab[b + 4];
    if (cnt === 0) {
      tab[b] = p1;
      tab[b + 1] = p2;
      tab[b + 2] = start;
      tab[b + 3] = len;
      tab[b + 4] = 1;
      slots.push(idx);
      distinct++;
      if (distinct >= growAt) {
        const grown = grow(tab, slots, cap, buf);
        tab = grown[0];
        slots = grown[1];
        cap = grown[2];
        mask = cap - 1;
        growAt = (cap >> 1) + (cap >> 2);
      }
      break;
    }
    if (tab[b] === p1 && tab[b + 1] === p2 && tab[b + 3] === len) {
      if (len <= 8) {
        tab[b + 4] = cnt + 1;
        break;
      }
      const rep = tab[b + 2];
      let same = true;
      for (let j = 8; j < len; j++) {
        if (buf[start + j] !== buf[rep + j]) {
          same = false;
          break;
        }
      }
      if (same) {
        tab[b + 4] = cnt + 1;
        break;
      }
    }
    idx = (idx + 1) & mask;
  }
}

function lexLess(a, b) {
  const ab = a * 5;
  const bb = b * 5;
  if (tab[ab] !== tab[bb]) return tab[ab] < tab[bb];
  if (tab[ab + 1] !== tab[bb + 1]) return tab[ab + 1] < tab[bb + 1];
  const aLen = tab[ab + 3];
  const bLen = tab[bb + 3];
  const shared = aLen < bLen ? aLen : bLen;
  if (shared > 8) {
    const aStart = tab[ab + 2];
    const bStart = tab[bb + 2];
    for (let j = 8; j < shared; j++) {
      const d = buf[aStart + j] - buf[bStart + j];
      if (d !== 0) return d < 0;
    }
  }
  return aLen < bLen;
}

const top = [];
for (let k = 0; k < slots.length; k++) {
  const slot = slots[k];
  const cnt = tab[slot * 5 + 4];
  if (top.length === 10) {
    const worst = top[9];
    const worstCnt = tab[worst * 5 + 4];
    if (cnt < worstCnt) continue;
    if (cnt === worstCnt && !lexLess(slot, worst)) continue;
  }
  let pos = top.length < 10 ? top.length : 9;
  while (pos > 0) {
    const other = top[pos - 1];
    const otherCnt = tab[other * 5 + 4];
    if (cnt < otherCnt) break;
    if (cnt === otherCnt && !lexLess(slot, other)) break;
    pos--;
  }
  top.splice(pos, 0, slot);
  if (top.length > 10) top.length = 10;
}

let out = "";
for (let k = 0; k < top.length; k++) {
  const b = top[k] * 5;
  out += buf.toString("latin1", tab[b + 2], tab[b + 2] + tab[b + 3]) + " " + tab[b + 4] + "\n";
}

const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
const outName = name.endsWith(".in") ? name.slice(0, -3) + ".out" : name + ".out";
fs.writeFileSync(outDir + "/" + outName, out);
