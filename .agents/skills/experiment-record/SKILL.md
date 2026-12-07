---
name: experiment-record
description: Use when planning, running or recording experiments, measurements and comparisons in Afternoon FPGA (Emscripten build options, flashing time on virtual USB, WASM size, before/after dependency updates and similar). Keep conditions, procedure, raw values, conclusions and failed trials in docs/experiments/ so another person can rerun them.
---

# experiment-record (recording experiments)

Leave experiment results in the repository in a form that lets later readers trace the history and rerun the same conditions. Do not leave them only in a Pull Request body or in files on a VM.

## Procedure

1. Plan: copy `references/record-template.md` to `docs/experiments/S<number><letter>-<short>.md`. Write the purpose, hypothesis, conditions to change and to keep, acceptance criteria and repeat count first. Decide acceptance criteria numerically and do not change them after seeing results. Use at least 5 repeats by default and report the median and minimum/maximum.
2. Pin the baseline: write the baseline commit, host OS, CPU count and memory, `git submodule status`, output locations such as `BUILD_ROOT`, and whether artifacts were rebuilt or reused. Take tool versions from the binaries actually used (`emcc --version`, `node --version`, the Playwright Chromium version, `--version` of each Autotools command). Record SHA-256 of the compared artifacts. If `build-info.json` exists, cross-check against it too.
3. Validate the instrument: before the real run, confirm that the instrument responds correctly. Measure twice under the same conditions and look at the difference (A/A trial), or check that a negative control with a broken readback fails, and record it.
4. Run: keep the scripts used for the run inside the repository, such as in `scripts/` or `tests/`. Take condition choices as CLI arguments, and stop instead of overwriting existing output or CSV. Run candidates alternately on each repetition to avoid order effects. Do not put heavy experiments on CI. Do not edit the scripts used by a running trial. Write commands and environment variables verbatim in the record.
5. Record: write the human-readable summary in Markdown and raw values in a same-named `.csv` (columns per `assets/results-template.csv`). Keep discarded trials with their reasons too. Do not commit large logs; write how to regenerate them and their SHA-256. Aim to keep each CSV under 1 MB.
6. Integrate: add one line to the list in `docs/experiments/README.md` and reflect conclusions in the matching section of `RESEARCH.md`. When correcting an earlier statement, do not delete it; write the history of the correction. Link the record in the Pull Request body. Run Japanese prose through the yomiyasu lint.

## Checks before submitting

- [ ] Acceptance criteria were written before seeing results
- [ ] Versions were taken from the binaries actually used
- [ ] SHA-256 of the measured WASM matches what was built from the recorded commit
- [ ] The instrument was validated, and values were not 0 or identical across all conditions
- [ ] The trial actually exercised the target feature (confirmed in the log)
- [ ] The lines or values used for the judgment do not appear in the negative control
- [ ] Errors and warnings in the run log were read (not just the success verdict)
- [ ] Metrics that can regress (size, startup time, memory, build time) were measured, not only improvements
- [ ] Absolute values were written (not relative values only)
- [ ] Values from virtual devices are marked as not real-hardware values
- [ ] Failed and aborted trials and their reasons were kept
- [ ] Evidence does not use VM or personal-environment paths
- [ ] The list and RESEARCH.md were updated

Real examples of pitfalls and their evidence are in `references/pitfalls.md`.
