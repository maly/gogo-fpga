---
name: vendor-update
description: Use when adding or updating Afternoon FPGA dependencies (vendor/ and third_party/ submodules, emsdk, GitHub Actions, npm, fixture pip packages) or when reviewing Dependabot PRs and updates found by the "fixed version update check". Read all change history, and compare adoption, licenses, build reproducibility and virtual USB/E2E regressions before and after the update.
---

# vendor-update (dependency updates)

When adding or updating a dependency, review the target's change history and license, and compare results before and after. Dependabot PRs and updates found by the "fixed version update check" (固定版の更新確認) go through the same procedure before a human merges them.

## Targets and where to find change history

| Dependency | How to check the current value | Where to find change history | Notes |
|---|---|---|---|
| openFPGALoader | `git -C vendor/openFPGALoader describe --tags` | releases and `git log <old>..<new> -- src/gowin.cpp src/gowin.hpp src/main.cpp src/board.hpp src/part.hpp src/ftdi*.cpp src/spiFlash.cpp CMakeLists.txt` | Reconcile line-number citations in RESEARCH.md and the applicability conditions of 高度な設定 ("Advanced settings"). Fix any drift |
| libusb | `git -C vendor/libusb describe --tags` | `ChangeLog` and the diffs of `libusb/os/emscripten_webusb.cpp`, `libusb/os/events_posix.c` | Confirm whether the WebUSB backend and the need for shared memory changed |
| libftdi | `git -C vendor/libftdi rev-parse HEAD` (gitlink) | log and `ChangeLog` of the URL and branch in `.gitmodules` (default is upstream `HEAD`) | Dependabot cannot connect to `developer.intra2net.com`, so the update-check workflow monitors the branch tip. Keep the `git://` URL |
| zlib | `git -C vendor/zlib describe --tags` | `ChangeLog` | Record the commit SHA, not the tag object |
| emsdk / Emscripten | `git -C vendor/emsdk describe --tags --exact-match` | Emscripten `ChangeLog.md` (every version in between). JSPI, exceptions, pthread, removals and default changes in `settings.js` | Compare tags in version order (`--sort=-v:refname`). Remove obsolete settings (for example `WASM_BIGINT`) |
| Yosys | `git -C vendor/yosys describe --tags --exact-match` | `CHANGELOG` and CMake, ABC integration, dependencies when Slang is disabled | v0.70 uses a CMake build. Initialize only ABC and the required `libs/*`, and compare synthesis results with the native build |
| nextpnr | `git -C vendor/nextpnr describe --tags --exact-match` | releases and `git log <old>..<new> -- CMakeLists.txt cmake/BBAsm.cmake himbaechel/` | Check Gowin chipdb generation, WASI BBA import and external chipdb paths, and compare native and WASI place-and-route JSON |
| Boost / Eigen | the archive pin table in `RESEARCH.md` | each release notes and the change history included in the archive | Statically build only the two Boost components needed for WASI, and include Eigen headers only. Verify SHA-256 of both |
| Apycula | `requirements-nextpnr.txt` | PyPI releases and Apycula change history | Try 0.35 first and switch to the latest working version only if chipdb generation or P&R fails. Record tried versions and errors in RESEARCH.md |
| Pyodide / NumPy / msgspec | `package.json`, `package-lock.json`, Pyodide `pyodide-lock.json` | release notes and licenses of Pyodide, NumPy and msgspec | Pin Pyodide exactly in npm and derive NumPy/msgspec versions and SHA-256 from the lock file. Verify distribution asset hashes and `.fs` agreement with native `gowin_pack` |
| wasi-sdk | the WASI SDK pin table in `RESEARCH.md` | [wasi-sdk releases](https://github.com/WebAssembly/wasi-sdk/releases) and release assets | Verify SHA-256 of the Linux x86_64 archive and the wasi-libc distribution license |
| yomiyasu | `git -C vendor/yomiyasu rev-parse HEAD` | commits and releases at https://github.com/nanaism/yomiyasu | Confirm that the link target of `.agents/skills/yomiyasu` still exists |
| npm (`@playwright/test`) | `package.json` and `package-lock.json` | Playwright release notes | The Chromium version changes. Verify JSPI and WebUSB behavior with E2E |
| fixture pip | `tests/fixtures/requirements.txt` | releases of Apycula, yowasp-yosys, yowasp-nextpnr-himbaechel-gowin | Match the Apycula version required by the nextpnr wheel. A mismatched version cannot build the 20K `.fs` |
| GitHub Actions | the commit SHA and `# vX.Y.Z` in each workflow `uses:` | each action's releases. Check later majors too, and whether `runs.using` Node.js is still supported | Write both the full commit SHA and `# vX.Y.Z` |

Tag-pinned submodules (openFPGALoader, libusb, zlib, emsdk, Yosys, nextpnr) are outside Dependabot's scope. The WASI SDK, Boost/Eigen archives and Apycula are also monitored by the update-check workflow. Apycula's hash lock is a Dependabot pip target. libftdi is also outside Dependabot because its source is unreachable, and the same workflow monitors the upstream tip derived from the URL and branch in `.gitmodules`. Update information is shared through Issues.

## Update procedure

1. On the working branch, record the baseline before updating. Keep SHA-256 and sizes (also after gzip) of the WASM and `.mjs` in `build-info.json`, the counts and results of unit, virtual USB and Playwright tests, and flashing time on virtual USB.
2. Read all change history between the old and new versions. If the history is not in the shallow clone, fetch the needed range or use upstream compare or release pages. Keep `shallow = true` in `.gitmodules`.
3. Classify changes into the following four groups. For new features, decide adoption and reasons in the order stability, security, speed.
   - Breaking changes and the work they require here
   - Security fixes and their scope
   - Usable new features and the adoption decision (compare new Emscripten options with "experiment-record")
   - License or license-term changes
4. Update. For submodules, use `git -C vendor/<name> fetch --depth 1 origin <tag-or-commit>` and then `git -C vendor/<name> checkout FETCH_HEAD`. Do not edit files in vendor.
5. Run regression tests after the update and compare with the baseline.
   - `scripts/build-wasm.sh` and `scripts/build-web.sh`; build twice with different `BUILD_ROOT` and confirm the artifact SHA-256 values match
   - `node --test tests/web/*.test.mjs`
   - Yosys and nextpnr WASI/native synthesis and place-and-route comparison with negative controls
   - Apicula `gowin_pack` on Pyodide versus native `.fs`, and asset hash verification
   - `WASM_BUILD_ROOT=build node --test --test-concurrency=1 tests/sim/*.test.mjs` (including negative controls)
   - `npx playwright test`
   - WASM size and flashing time on virtual USB
6. Update the dependency table in `RESEARCH.md`. In the Pull Request body, write old → new per dependency, changelog links, the four-way classification record and the regression comparison. Also state that it was not tried on real hardware.
