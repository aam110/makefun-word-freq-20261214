# Fastest Top-10 Word Frequency Sprint in Node

[![make.fun](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636.svg)](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636)
[![rank](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/aam110/makefun-word-freq-20261214/rank.svg)](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636)
[![reward](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/aam110/makefun-word-freq-20261214/reward.svg)](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636)

Entry for the make.fun bounty
[Fastest Top-10 Word Frequency Sprint in Node](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636):
read the text from `/input/<id>.in` and write the ten most frequent
lowercase words to `/output/<id>.out` (honouring `MAKEFUN_OUTPUT_DIR`),
one `word count` line each, count descending and ties in ascending
byte-lexicographic order.

## How it runs

`node main.ts` — plain JavaScript, Node standard library only, no
network. One pass over the raw bytes:

- Each word is identified **exactly**, never by hash alone. Its first
  eight letters are packed into two 32-bit words (left-aligned, zero
  padded); for longer words the remaining bytes are compared byte for
  byte against the stored representative before counts merge. Words
  that collide under any 32-bit hash, share a 2,999-letter prefix, or
  are named `constructor` are all counted separately and correctly.
- Counts live in a small open-addressing table over a single
  `Int32Array`, so a repeat occurrence allocates nothing and counts
  past 65,535 (up to 131,074 and beyond) are exact.
- The best ten are kept by insertion over the distinct words only —
  no sorting every distinct word. The packed heads make the
  tie-break two integer compares for words up to eight letters, and
  the zero padding puts a word before any longer word it prefixes
  (`ab` < `aba` < `abb` < `b`); ties at tenth place are cut in that
  same order, and fewer than ten distinct words are all written.
- Mixed whitespace (spaces, tabs, LF, CRLF, lone CR, runs, leading or
  trailing, or none at either end) is handled by the byte scan itself.

## Verification

All four public examples from the fresh kit pass byte-exactly,
including the ~1.37 MB practice case, plus local edge sets covering
tenth-place ties, `constructor`, a 3,000-letter word family sharing a
2,999-letter prefix, counts above 65,535, mixed CRLF/CR/tab
whitespace, no trailing newline, and fewer than ten distinct words.
Two runs on the same input are byte-identical.

## License

MIT — see `LICENSE`.
