---
name: document-structure
description: Use when adding, revising or splitting Afternoon FPGA documents. Split by purpose, reader and topic, and keep indexes, old links, originals, licenses, experiment conditions and failure records. Also covers the size check and reasoned exceptions.
---

# document-structure (document organization and splitting)

The goal is not shorter length itself, but units that let a reader achieve a purpose. Before moving content out of an existing document, investigate its role and evidence and decide where it belongs. The rules are in chapter 9 of AGENTS.md, and the adoption reasons are in the [document structure research](../../../docs/research/document-structure.md).

## 1. Check first

Confirm the document's readers, purpose, conclusions, operating procedure and references. If user operation, developer maintenance, research adoption and experiment reruns are mixed together, split by reader purpose. Do not split merely to separate a technical comparison, preliminary criteria, results and constraints.

For Markdown tracked by Git, consider splitting above 20,000 bytes in UTF-8, and above 40,000 bytes splitting or a reasoned exception is mandatory. Check size with `python3 .github/scripts/check-document-size.py`. Do not judge by lines or characters. Even below the threshold, split when the topics differ.

## 2. Decide the entry point and the split targets

| Document | Content kept in place | Where details go |
|---|---|---|
| README.md | Purpose, support status, entry points for starting and using | Usage and development documents per topic |
| RESEARCH.md | Summary of each conclusion and constraint, full research index in chapter 7 | Topic documents in `docs/research/` |
| Experiment index | Experiment ID, purpose, status, link to the record | Individual experiment records in `docs/experiments/` |
| Experiment record | Purpose, fixed conditions, preliminary criteria, results, adoption, failures and constraints | Independent trials, appendix tables and raw data under the same experiment ID |
| AGENTS.md | Short mandatory rules and skill entry points | Procedures in `.agents/skills/` |

Keep conclusions and their applicability conditions in the parent, plus the context a reader needs to proceed. Do not replace content with only "see details"; use a link name that says what can be read there. Put a back link to the parent index in the split target. Do not place documents side by side without structure, and do not duplicate the same body text.

## 3. Verify moves and retention

1. List headings before the move, links and anchors from other documents, experiment IDs, commands, originals, pinned versions, hashes and negative conditions.
2. Choose a range that reads as one reader purpose, topic, procedure or piece of evidence. Use `git mv` for whole documents; extract sections as diffs whose correspondence before and after can be checked.
3. Fix relative links after the move and register the document in the entry index. Keep existing public paths and headings in their original location with a short guide and the needed heading or explicit anchor.
4. Compare before and after. Confirm that purpose, assumptions, inputs, operations, normal and failure results, adoption, constraints, originals and license/NOTICE, and source closure can all be traced. If numbers or quotations need correction, do not mix the correction into the move and lose it; keep the reason for the correction.
5. Keep the parent summary and child body in sync. Do not confuse old and current state, success and capacity overflow, unsupported frontend and unverified.

Prohibited splits are cutting by line count, cutting mid-heading or mid-table, pushing mandatory negative conditions out to a link target, and fragmenting only to avoid a threshold. If purpose, conditions or failure records remain hard to read, a passing size check alone is not completion.

## 4. Handling exceptions

The exception list `.github/document-size-allowlist.tsv` has four tab-separated columns: `path`, `kind`, `max_bytes`, `reason`. Targets are exact relative Markdown paths. Globs, moving to a parent and symlink entries are not allowed.

Kinds are limited to `upstream` for upstream originals, `license` for legal documents, `generated-evidence` for generated evidence, and `indivisible-record` for records that must stay integral. Record an allowed byte count above 40,000 and the reason it cannot be split, plus the original source. Never use "it is long" alone as a reason. Do not add automatic limit updates or processing that excludes targets wholesale by kind alone.

Oversize without an exception, a missing reason, unknown kind, duplicates, a missing target, exceeding the limit, or an unused exception make the check fail. When a split brings the file to 40,000 bytes or less, delete that exception. Invalid UTF-8 and read failures are failures too. Git submodules and tracked symlinks are not traversed twice for their content.

Do not modify original licenses, CSVs or hash manifests to make them shorter. Keep rules for other formats, such as the existing size guidance for CSVs. For existing experiment records over 20,000 bytes, consider meaning units when revising; do not split them all at once by number alone.

## 5. Verification and submission

```sh
python3 .github/scripts/check-document-size.py
sh tests/check-document-size/run.sh
python3 .github/scripts/check-links.py
sh tests/check-links/run.sh
python3 .github/scripts/check-jisx0213.py
python3 .agents/skills/yomiyasu/scripts/yomiyasu_lint.py <file>
git diff --check
```

Add new files to Git tracking before checking. A warning from the review criteria is not a failure, but decide by meaning units whether to split or keep. Confirm old paths and anchors in practice, and read the before/after correspondence to make sure evidence and failure records were not lost.

After revising AGENTS or a SKILL, also check the skill table and the `.claude/skills/document-structure` link. Completion means the entry points, body, old links, retention of all conditions and evidence, size and exceptions, links, character range and readability are all in place.
