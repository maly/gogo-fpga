# <S number> <experiment name>

- Status: planned / running / done / aborted / superseded (link the new record when superseded)
- Date: YYYY-MM-DD
- Owner: <person or agent>
- Related: <links to Pull Requests, Issues or research documents>

## Purpose and hypothesis

<What you are confirming. The expected result and why>

## Acceptance criteria (write before seeing results)

<Example: adopt if it is more than 3% faster than the baseline and the ranges do not overlap in at least 5 of 8 runs>

## Conditions

| Item | Value |
|---|---|
| Baseline commit | <SHA> |
| Host | <OS, CPU count, memory> |
| Emscripten / emsdk | <`emcc --version` and the emsdk tag> |
| Node.js / Chromium | <`node --version`, Playwright Chromium version> |
| Submodules | <values from `git submodule status`> |
| Tool versions used | <taken from the binaries actually used> |
| Output location and state | <paths such as `BUILD_ROOT`, whether rebuilt or reused> |
| Conditions to change | <variables and levels> |
| Conditions to keep | <fixed settings> |
| Repeats | <count, run order (alternating or not), aggregation method> |

## Procedure

```sh
<commands and environment variables that can be rerun as-is>
```

## Instrument validation

<Response to a known load, A/A trials, negative-control results>

## Results

<Summary table. Raw values are in the same-named .csv>

## Discarded trials and history

<Failed or aborted trials, their reasons, what was fixed>

## Conclusion

<Adoption decision and its basis. State that values from virtual devices are not real-hardware values>

## Unconfirmed points

<Things only confirmable on a real Tang Nano or in a browser>

## Logs

<How to regenerate logs not stored in the repository, and their SHA-256>
