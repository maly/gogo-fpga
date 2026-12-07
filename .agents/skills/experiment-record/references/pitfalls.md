# Measurement pitfalls

## What actually happened in this repository

| Pitfall | Example | Countermeasure |
|---|---|---|
| Comparing versions as strings | emsdk tags were sorted as strings, so 6.0.9 was wrongly treated as newer than 6.0.13 (RESEARCH.md "Dependencies" (依存関係)) | Sort by version order, for example `git ls-remote --tags --sort=-v:refname` |
| Measuring stale artifacts | Playwright tested against a WASM and an old screen built at stage 0 (PR #5, pull/5 in the old flasher repository) | Rebuild artifacts before measuring and compare with SHA-256 in `build-info.json` |
| Artifacts depend on the build location | The emsdk path was embedded in the WASM, so changing `BUILD_ROOT` changed the SHA-256 (PR #5, pull/5 in the old flasher repository) | Replace the emsdk path too with `-ffile-prefix-map`, build twice in different locations and confirm they match |
| Overlapping optimization flags | Upstream CMake added `-O3`, which overlapped with `-Os` ([porting-source experiment S1b](../../../../docs/experiments/S1b-option-matrix.md)) | Confirm in `flags.make`, `Makefile` and `link.txt` that only one flag is set |
| Mistaking an instrument bug for a product bug | The 20K `--verify` failure was a bug in how the virtual device packed MPSSE bits (PR #5, pull/5 in the old flasher repository) | On failure, first compare the virtual device against the specification (FTDI AN_108 and similar) |
| Output path becomes the bottleneck | Large NOR contents were passed as base64 on stderr, so the whole test exceeded 900 seconds (PR #6, pull/6 in the old flasher repository) | Pass large results through files. Measure both a standalone run and the full run |
| Judging by exit code alone | Upstream may print `FAIL` and still return 0 ([porting-source experiment S1a](../../../../docs/experiments/S1a-program-sim.md)) | Use the log and virtual-device state in the judgment too |
| Writing virtual-device values as real-hardware values | Flashing time on virtual USB does not include real USB latency | Mark it as "a virtual-device value" and never write it as a hardware value |

## General rules

| Rule | Source |
|---|---|
| Measure metrics that can regress, not only the ones that improve. Do not cherry-pick convenient parts | Heiser, Systems Benchmarking Crimes A1, A2 (https://gernot-heiser.org/benchmarking-crimes.html) |
| Show variance and do not report relative values only. Describe the environment | Same source, B4, E1, E3 |
| Mark simulation measurements as such. Do not evaluate with the data used for tuning | Same source, C1, C3 |
| Keep experiment scripts, inputs, raw values and analysis scripts | ACM Artifact Review and Badging (https://www.acm.org/publications/policies/artifact-review-and-badging-current) |
| Do not delete overturned conclusions; keep them as superseded | Nygard, Documenting Architecture Decisions (https://www.cognitect.com/blog/2011/11/15/documenting-architecture-decisions) |
