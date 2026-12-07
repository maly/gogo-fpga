---
name: jisx0213-text
description: Use when writing text into Afternoon FPGA files to stay within JIS X 0213:2004 and avoid out-of-range characters (simplified Chinese characters, emoji, special symbols), allowing exceptions only for upstream-derived files and quotations of original text. Also use when the CI JIS X 0213 check fails or warns, when adding quotations or upstream files, or when editing `.github/jisx0213-allowlist.tsv`.
---

# jisx0213-text (character range and exceptions)

Keep characters in tracked text files within JIS X 0213:2004. The `agent-docs` CI workflow runs `.github/scripts/check-jisx0213.py` and checks not only documents but also web screen wording (`web/`), tests and script comments.

## Decision criteria

- The basis is the official Project X0213 mapping table (`.github/scripts/data/jisx0213-2004-std.txt`). The table is pinned by SHA-256, so do not edit it.
- In range are single code points in the table, the two-code-point combinations listed in the table (`か゚` and similar), the Fullwidth/Windows alternative representations noted in the table, printable ASCII, TAB, LF and CR.
- Do not judge with Python codecs such as `euc_jis_2004`. They disagree with the official table at about 3,300 code points.
- Level 3 and level 4 kanji (marked `[2000]`/`[2004]` in the table) are warnings. Some simplified Chinese characters such as `关` and `开` fall into this range too, so check the glyph when a warning appears.
- Binary files (those containing NUL) and symbolic links are not checked. `vendor/` is out of scope because it is a submodule.

## Text you write yourself

Replace out-of-range characters with in-range characters or words as follows.

| Out of range | Replacement |
|---|---|
| `µ` (U+00B5 MICRO SIGN) | `μ` (U+03BC) |
| `≥` / `≤` | `≧` / `≦`, or the words 「以上」「以下」 |
| Emoji (`🥈`, `✅`, `⚠️` and similar) | Words (「2 位」「済」「注意」) |
| Simplified Chinese characters (`这`, `说`, `载`, `动` and similar) | Japanese glyphs (這、説、載、動). If it is a quotation of original text, leave it as is (see below) |

`→`, `—`, `①`, `≒`, `±`, `×` and `°` are in range and can be used directly. On-screen symbols (checks, warnings and so on) are also expressed with words or CSS, not emoji. When unsure, check with the following command.

```sh
python3 .github/scripts/check-jisx0213.py <file>
```

## Quoting original text

- When the original must be shown exactly (upstream error messages, Chinese material, titles of English pages and so on), do not rewrite the original.
- In Markdown, enclose it in a code span, a code block or a quote line (`>`). Do not put it in running text.
- Add a `quote` line to `.github/jisx0213-allowlist.tsv`. The format is `quote<TAB><path><TAB><characters><TAB><reason>`. List every out-of-range character contained in the quotation in `<characters>`, and state the source briefly in the reason.
- `quote` is effective only in the context of a Markdown quotation. The same character in running text is an error. In files other than Markdown, `quote` has no effect.
- Treat translations and summaries as your own text and write them with in-range characters.

## Upstream-derived files

- When placing a file imported from upstream (license text, generated artifacts and so on) outside `vendor/` and it contains out-of-range characters, add `file<TAB><path or glob><TAB>*<TAB><reason>`. State the import source in the reason.
- Never allow files you write yourself with `file`.

## Checks before adding an exception

1. If it is your own text, replace the character. Do not make an exception.
2. If it is a quotation of original text, enclose it in a quotation context and add `quote`.
3. If it is an upstream file itself, add `file`.
4. When you delete a character or quotation, delete the matching allowlist line too. Unused lines are an error in CI.
5. Do not rewrite records or quoted wording just to pass the check.

## Verification

```sh
python3 .github/scripts/check-jisx0213.py           # all tracked text
python3 .github/scripts/check-jisx0213.py --strict  # treat warnings as errors too
sh tests/check-jisx0213/run.sh                      # tests for the checker itself
```
