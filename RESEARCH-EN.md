Japanese: [RESEARCH.md](RESEARCH.md)

# Afternoon FPGA research record

## 1. Purpose and target boards

We aim for a web IDE that performs VHDL and Verilog design, logic synthesis, place and route, bitstream generation, and writing to Tang Nano in the browser. The plan is not to send design data to a server. In T0 we ported the writing part from the old writing app.

Targets are Tang Nano 1K, 4K, 9K, and 20K. The user-specified selection reason is that the configuration can be written to the FPGA's built-in SRAM. Board names, FPGAs, openFPGALoader board names, IDCODEs, and write targets carry over from the research record of the porting source.

| Board | FPGA | openFPGALoader name | IDCODE | Write target | nextpnr device | nextpnr family | `gowin_pack -d` |
|---|---|---|---|---|---|---|---|
| Tang Nano 1K | GW1NZ-1 | `tangnano1k` | `0x0100681B` | SRAM, internal flash | `GW1NZ-LV1QN48C6/I5` | `GW1NZ-1` | `GW1NZ-1` |
| Tang Nano 4K | GW1NSR-4C | `tangnano4k` | `0x0100981B` | SRAM, internal flash | `GW1NSR-LV4CQN48PC7/I6` | `GW1NS-4` | `GW1NS-4` |
| Tang Nano 9K | GW1NR-9C | `tangnano9k` | `0x0100481B` (some units are `0x0100581B`) | SRAM, internal flash | `GW1NR-LV9QN88PC6/I5` | `GW1N-9C` | `GW1N-9C` |
| Tang Nano 20K | GW2AR-18C | `tangnano20k` | `0x0000081B` | SRAM, external SPI flash | `GW2AR-LV18QN88C8/I7` | `GW2A-18C` | `GW2A-18C` |

The 9K IDCODE `0x0100581B` is not added to the check in the screen (`web/lib/boards.mjs`). Writing stops if the `.fs` IDCODE is not `0x0100481B`. Upstream openFPGALoader treats `0x0100581b` as `GW1NR-9` at line 443 of `src/part.hpp` and as `GW1N-9(ES)` at line 233 of `src/fsparser.cpp`. We have not tried a unit with this IDCODE in this repository.

IDCODEs and write targets are values recorded in the [porting source's RESEARCH.md](docs/research/flasher-history.md). We confirmed nextpnr device / family names in Apicula's README and wiki. For C variants, pass the family name rather than the device name to `gowin_pack -d`. For details and sources, see the [broad survey](docs/research/oss-survey.md). We have not tried it on a physical Tang Nano.

## 2. Knowledge carried over from the old writing app

The writing part is based on the old writing app and uses JSPI, pthread, and WebUSB. It rejects `FAIL` in the log even with exit code 0, and does not treat virtual USB results as hardware confirmation. The porting source's knowledge, the S7 default build selection and hash comparison, and the asyncify link failure and unconfirmed byte equality are kept together with the originals in [porting the writing part and build selection](docs/research/flasher-integration.md).

The commits of vendor submodules are as follows. The pin checker verifies that this table matches the gitlinks.

| Dependency | Version | commit | Source |
|---|---|---|---|
| openFPGALoader | v1.2.0 | `befbab4f646207dbaf1daf8b144dd980ad283dd5` | `https://github.com/trabucayre/openFPGALoader.git` |
| libusb | v1.0.30 | `87a55632db62c9bdc58cd31d3ccfa673f1bb017f` | `https://github.com/libusb/libusb.git` |
| libftdi | 1.6rc1 | `92d657bcb543a9622947d984d4a8e725fb680e8c` | `git://developer.intra2net.com/libftdi` |
| zlib | v1.4 | `99623ef7097352da7993ba614161fd6a311e046e` | `https://github.com/madler/zlib.git` |
| zstd | v1.5.7 | `f8745da6ff1ad1e7bab384bd1f9d742439278e99` | `https://github.com/facebook/zstd.git` |
| xz-embedded | v2024-12-30 | `ae63ae3a36ed01724674e8f3d750dc47bf125410` | `https://github.com/tukaani-project/xz-embedded.git` |
| emsdk | 7.0.1 | `a7c808831a666cc903fedb906c171a718cd97341` | `https://github.com/emscripten-core/emsdk.git` |
| yomiyasu | 3.2.3 | `c49d5f1bee91258e33e1febc3569c6c87be7669e` | `https://github.com/nanaism/yomiyasu.git` |
| yosys | v0.71 | `b4c586fd37d0ec61bb38fc1a85fd6a2fde48fcd1` | `https://github.com/YosysHQ/yosys.git` |
| nextpnr | nextpnr-0.11.1 | `62e659ed6748e9f60b2a4aa25dd4fe79a9605881` | `https://github.com/YosysHQ/nextpnr.git` |
| ghdl | v6.0.0 | `e589c698c351369ac5bcfe7abe1f1152ac5d4727` | `https://github.com/ghdl/ghdl.git` |
| iverilog | v13_0 | `dfeee909ed9f20b4870dd93423156c0170c0e1ff` | `https://github.com/steveicarus/iverilog.git` |
| surfer | v0.7.0 | `bd749b1f786c1c62cd67893ca71346cbe6983915` | `https://gitlab.com/surfer-project/surfer.git` |
| sby | snapshot | `b21f778333efc1e7c33fe22b56d43f87e4f759d4` | `https://github.com/YosysHQ/sby.git` |
| yices2 | yices-2.8.0 | `1fbee54ad4620893f40836a50d74f91d4bf58bb4` | `https://github.com/SRI-CSL/yices2.git` |
| z3 | z3-5.4.1 | `145c0c51570a357cc558ce898ce77573ba9d4fbf` | `https://github.com/Z3Prover/z3.git` |
| boolector | 3.2.4 | `393cdfba3735d334bb4e6525500b8a0280dd41e6` | `https://github.com/Boolector/boolector.git` |
| bitwuzla | 0.11.0 | `381547632149ad52998f8ef202823d67fa694895` | `https://github.com/bitwuzla/bitwuzla.git` |
| click | 8.5.1 | `cf19179e8e2fd54c601378cec9e0d21bb12b6fb1` | `https://github.com/pallets/click.git` |

WASI SDK pins are governed by the following table, read by the pin checker and the build scripts.

| Dependency | Version | SHA-256 | Source |
|---|---|---|---|
| wasi-sdk | 34.0 | `b761e3a0721dbae9c09a0059e5fdb2bf917d1b4a8a7b430fb3b5aafb0984b2c4` | `https://github.com/WebAssembly/wasi-sdk/releases/download/wasi-sdk-34/wasi-sdk-34.0-x86_64-linux.tar.gz` |
| boost | 1.92.0 | `ea7b982002cc9dfbe59b0b217b206f470dc75f3de0bb2973d844118934d82411` | `https://github.com/boostorg/boost/releases/download/boost-1.92.0/boost-1.92.0-b2-nodocs.tar.xz` |
| eigen | 5.0.1 | `e9c326dc8c05cd1e044c71f30f1b2e34a6161a3b6ecf445d56b53ff1669e3dec` | `https://gitlab.com/libeigen/eigen/-/archive/5.0.1/eigen-5.0.1.tar.gz` |
| adawebpack | 24.0.0 | `8edaae8b9987a20aec430d750f30033f12f953ce2b6437afb87fbf8cc1063796` | `https://github.com/godunko/adawebpack/releases/download/24.0.0/adawebpack-24.0.0.tar.gz` |
| gmp | 6.3.0 | `a3c2b80201b89e68616f4ad30bc66aee4927c3ce50e33929ca819d5c43538898` | `https://ftp.gnu.org/gnu/gmp/gmp-6.3.0.tar.xz` |
| mpfr | 4.2.2 | `b67ba0383ef7e8a8563734e2e889ef5ec3c3b898a01d00fa0a6869ad81c6ce01` | `https://ftp.gnu.org/gnu/mpfr/mpfr-4.2.2.tar.xz` |

Surfer WASM build tools:

| Tool | Version | SHA-256 | URL |
|---|---|---|---|
| rust | 1.100.0 | - | `https://static.rust-lang.org/dist/channel-rust-stable.toml` |
| trunk | 0.22.2 | `26fca8a9952e46cd7d8b8b9a2e2c1786c090fc14b8e10b6678ab4d0f9f1a385f` | `https://github.com/trunk-rs/trunk/releases/download/v0.22.2/trunk-x86_64-unknown-linux-gnu.tar.gz` |
| wasm-bindgen-cli | 0.2.118 | `00b519c9fc2d6e087265da1a00f29160bfcc6a823993482bc2e691910287427b` | `https://github.com/wasm-bindgen/wasm-bindgen/releases/download/0.2.118/wasm-bindgen-0.2.118-x86_64-unknown-linux-musl.tar.gz` |
| binaryen | version_133 | `2dc9c7813f5375db93d96ead4b78222fcc3e2677bbb832297af4797782a37489` | `https://github.com/WebAssembly/binaryen/releases/download/version_133/binaryen-version_133-x86_64-linux.tar.gz` |

Surfer's version and date are derived from Surfer's pin and its commit date, not from Afternoon FPGA's HEAD. The problem that the copied source referenced the parent Git, and the conditions for a reproducible build, are recorded in [S12C](docs/experiments/S12C-surfer-reproducibility.md).

Because Dependabot cannot reach `developer.intra2net.com` for libftdi, we check the upstream tip from the URL and branch in `.gitmodules` and monitor it with the "fixed version update check" workflow.

## 3. Policy for making tools into WASM

In T0 only the writing part is implemented. Synthesis, place and route, simulation, and formal verification are later stages, and they use upstream code built to WASM. We do not port features by hand. If a patch to upstream is unavoidable, it is kept in `patches/` and its reason and scope are recorded in this document.

| Tool | Main language | License | Confirmed WASM examples | Policy and stage |
|---|---|---|---|---|
| Yosys + ABC | C, C++ | Yosys: ISC. ABC: Berkeley license terms | [YoWASP](https://yowasp.org/) provides Yosys with WASI. [synth-explorer](https://github.com/cachanova/synth-explorer) builds Yosys for synthesis with WASI SDK 33 | T2. Compare YoWASP with the native version and verify an upstream build that includes the required `synth_gowin` |
| GHDL | Ada, C | GPL-2.0-or-later | [synth-explorer](https://github.com/cachanova/synth-explorer) synthesizes with GHDL 5.0.1 and passes Verilog to Yosys in a separate Worker | T3. Convert to Verilog with `--synth --out=verilog` and pass it to Yosys. Do not embed the GPL-3.0 ghdl-yosys-plugin in the Yosys WASM, keeping the ISC Yosys. For details, see the [broad survey](docs/research/oss-survey.md) |
| nextpnr-himbaechel (Gowin) | C++ | ISC | [YoWASP](https://yowasp.org/) provides a WASI version of nextpnr | T2. Include only the necessary Gowin device database and verify place and route on the 4 boards |
| Apicula / `gowin_pack` | Python | Apicula: MIT. Pyodide: MPL-2.0 | S3 confirmed native parity for Node.js/Pyodide and adds the distributed wheel. The Worker is S4 | S3. Measure `.fs` matching on the 4 boards, execution time, and distribution size |
| openFPGALoader | C++ | Apache-2.0 | The porting source implemented WASM conversion with Emscripten and WebUSB | Ported as the T0 writing part. Continue to use upstream source |
| NVC | C | GPL-3.0-or-later | S11 succeeded in linking Emscripten NVC and building the native standard library, but the Node counter testbench traps during elaboration | Proceed to T5 under the actual addendum cutoff. The first cutoff judgment was corrected as a misapplication and restarted. There are 5 out-of-scope NVC files. For details, see the [S11 record](docs/experiments/S11-nvc-wasm.md) |
| Icarus Verilog (`iverilog` / `vvp`) | C | GPL-2.0-or-later. `tgt-vvp` is LGPL-2.1 | [VeriSim](https://github.com/senolgulgonul/verisim) converts `ivlpp`, `ivl`, and `vvp` separately to WASM with Emscripten | T4. Base it on calling the 3 WASMs in order from JavaScript. For details, see the [broad survey](docs/research/oss-survey.md) |
| Verilator | C++ | LGPL-3.0 | [tiny-tpu](https://github.com/deaneeth/tiny-tpu) distributes a prebuilt WASM. It is not an example of compiling C++ in the browser | Future. A way to prepare a C++ compiler in the browser that runs the generated code is needed. For details, see the [broad survey](docs/research/oss-survey.md) |
| SymbiYosys / `yosys-smtbmc` | Python | Unconfirmed | We confirmed YoWASP's Yosys, but not a WASM execution example of the Python side | T6. Verify Yosys and the Python-side execution environment separately |
| Yices2 | C | BSD-3-Clause (changed from GPL-3.0 in 2.8.0) | There is an issue reporting an unofficial WASM package and wasi-libc constraints | T6. See the [broad survey](docs/research/oss-survey.md) for the license and issue, and verify build and execution including the Emscripten version |
| Z3 | C++ | MIT | The official npm [`z3-solver`](https://www.npmjs.com/package/z3-solver) 5.3.2 includes WASM | T6. Measure the API of the official package and solver execution time with small proofs. For details, see the [broad survey](docs/research/oss-survey.md) |
| Boolector | C | Unconfirmed | YoWASP distributes a WASI version | T6. Confirm the license, required API, and solver execution time. For details, see the [broad survey](docs/research/oss-survey.md) |
| [sv-elab (formerly yosys-slang)](https://github.com/povik/sv-elab) | C++ | ISC | This research has not confirmed a WASM version | Future. Research it at the SystemVerilog support stage. For details, see the [broad survey](docs/research/oss-survey.md) |

### GHDL v6.0.0

Research on making GHDL into WASM, the Ada API, VHDL synthesis, and distribution and licensing was separated into [GHDL WASM research and synthesis verification](docs/research/ghdl-wasm.md). Measured values and the judgments at the time are kept in the split destination.

In the T4 pre-distribution check, `ivlpp.wasm`, `ivl.wasm`, and `vvp.wasm` are compared byte for byte against their build sources. It is not an exception that merely adds files to the distribution; we set up negative controls that reject missing or modified files and extra files. The waveform display is split into 3 rows: VCD selection, state display, and Surfer, and we reserve the necessary height for the lower pane that contains tabs. We maintain the existing check condition of a panel height of 420 px or more at normal width and at 390 px width.

In the [T4 integration regression](docs/experiments/S12B-simulation-integration.md), the bitstreams before and after adding timescale matched byte for byte on the 4 boards, and native / Pyodide matched 5 times each. We visually checked 8 waveform screens at normal width and 390 px width, and also confirmed the negative controls of the pre-distribution check. We keep the 14 failures from the first run, when fixtures had not been generated; after generating them with the fixed version, all 76 E2E tests passed at `c19c69f`. The 4 S5 comparison measurements are skipped. Simulation E2E at the same commit was also repeated 3 times and all 30 passed.

### Yosys v0.70 and WASI SDK

Yosys's CMake configuration, share allocation, and the rules for comparing native/WASI JSON were separated into [WASI research for synthesis and place and route](docs/research/yosys-nextpnr-wasi.md). We adopt WASI SDK and keep the policy of comparing everything identical except limited metadata that does not affect the judgment.

### nextpnr-himbaechel (Gowin) and WASI SDK

Fixed dependencies, chipdb sharing, exception link settings, placement difference controls, and measurement history are kept in the same [WASI research for synthesis and place and route](docs/research/yosys-nextpnr-wasi.md). We do not hide comparison differences through JSON normalization, and we do not change the criterion that does not promote unsupported cases and capacity overruns to success.

### S5: WASI build option comparison

In S5's pre-registered criteria, LTO is adopted. Chromium's Tang Nano 20K was 2,296.095 ms, 10.5% faster than B, the zstd -19 total was 11.6% smaller, and the build time was 1.81 times.
B's nextpnr is already ThinLTO with upstream's `USE_IPO=ON`. Yosys's O2/Os/Oz were built without `-DNDEBUG`, aligning the assert state with B.
Os was 2,048.583 ms on Node 20K with a zstd total of 13,235,553 bytes, but it was not measured in Chromium.
For details, see [S5 WASI SDK build option comparison](docs/experiments/S5-wasi-build-options.md). In the later S5B comparison, OsLTO (Yosys and nextpnr with `-Os`, C/C++/linker with `-flto`, nextpnr with `USE_IPO=OFF`) was selected (measurement record PR #23 (pull/23 in the old toolchain repository)). These settings were made the default in PR #24 (pull/24 in the old toolchain repository). S5's B is reproduced by explicitly emptying the optimization flags and specifying `WASI_USE_IPO=ON` for nextpnr.

In S5B we additionally compared Os, LTO, and OsLTO, and all 3 candidates satisfied the stability conditions: output identity, A/A builds, 5 consecutive Node tests, and peak RSS. Under the frozen selection rule, we choose OsLTO, whose Chromium 20K median is 2,122.105 ms (20.563% faster than B) and whose zstd-19 total is 11,327,113 bytes. The default build script was changed to OsLTO in PR #24 (pull/24 in the old toolchain repository). For details, see the [S5B experiment record](docs/experiments/S5B-os-lto-chromium.md).

### S8: speeding up CI builds

The 60-minute abort of Pyodide parity was caused by the load of checking 32 HDL pairs and 28 CPU pairs serially in one job. Even successful runs used about 55.6 minutes for the two matrices, and the aborted run took an additional about 3.4 to 4.5 minutes for the HDL matrix alone. In [S8B old CI comparison and native reproduction](docs/experiments/S8B-pyodide-parity-shards.md), native place and route of darkriscv/9K finished in about 33 seconds all 5 times, with matching output. Without changing the check content or each 60-minute limit, we split HDL and CPU into separate jobs. This is not hardware confirmation.

S8 v2's warm / Yosys cache-miss total time medians were 12.233 / 28.183 minutes. The chipdb difference found in R1-R6 was caused by Apicula's hash-ordered set iteration; after fixing `PYTHONHASHSEED=0`, R7 miss / R8 hit matched the local seed-0 hash for all 4 chipdb. The measured nextpnr / GHDL build max RSS was 12 GiB or less, and the local corrupted-cache check also succeeded. Adoption was decided by the user on 2026-10-30 after the measurements (decision "A", with some frozen criteria unmet). The 4 unconfirmed items are the `cache=false` run, the total cache size, corrupted-cache detection in CI, and the max RSS of the Yosys build omitted in output-cache hit runs. GHDL native `.cf` is a known intermediate whose timestamp changes, and the WASM staging copy is normalized. For details and raw data, see the [S8 experiment record](docs/experiments/S8-ci-speed.md) and the CSV.

Before extending CI's output cache, we examined the 5 most recent successful runs in [S16](docs/experiments/S16-ci-build-cache.md). The execution interval median is 52 minutes 56 seconds, and on the latest main, CPU parity occupied 34 minutes 41 seconds, while Yosys was already a cache hit. We reuse outputs of nextpnr/chipdb, GHDL, Icarus, decoders, Surfer, and the writing part with broad input keys and all-file hash checks. Saving is restricted to main pushes/schedules, and full-feature checks and Pages approval are maintained. Post-improvement times and cold/warm public asset matching are unconfirmed, and the expectation for the cache alone is a few minutes overall. The [maintenance procedure](docs/research/ci-build-cache.md) describes keys and operational constraints.

Next we split CPU into 4, HDL into 2, and Playwright into 2 shards. Keeping the 4 boards of the same CPU core together, the coverage job checks the union and duplicates of the full list and execution results. The 3 required checks with old names remain in an aggregation job that checks success of all shards and coverage. The number of shards is chosen from individual times and setup cost; there are 27 jobs with about 9 parallel overlaps within the build. We expect the warm total to be about 21 to 26 minutes, but post-split CI has not been measured. Details and raw CSVs are recorded in S16's follow-up plan.

### Apicula `gowin_pack` on Pyodide

In S3 the Apicula 0.35 Python wheel is included in the distribution and run from Node.js's Pyodide 314.0.8. Pyodide's lock specifies Python 3.14.2, micropip 0.11.1, NumPy 2.4.6 (SHA-256 `a292c1f5d7d8a2208cd5e94fc467604c131cabcd2fc14fed6eefde121e7fabdf`), and msgspec 0.20.0 (SHA-256 `2a4075cee8afc2c0424c63ae1a9b0655e727478df7fa2eb78f86f846fc5fb4bd`). These wheel hashes are read from Pyodide's lock at build time, and the Apicula wheel hash uses the pin in `requirements-nextpnr.txt`.

Pyodide was introduced as a new dependency, and we checked upstream's change history. In 314.0.0 it updated to Python 3.14.2 and Emscripten 5.0.3, and `lzma` is included in the standard library. The ES module name change to `pyodide.asm.mjs` does not affect Node execution, but S4's Worker must use a module worker. The fixes in 314.0.1 to 314.0.8 and the `dedent` option do not change the APIs used in this file-based execution. `loadPackage` specifies names in the lock, and local wheels are installed with `micropip.install` with dependency resolution turned off, so it also does not depend on requirement-specifier processing changes. The adoption decision is kept in the [update evaluation record](docs/research/issue21-dependency-update.md).

The Apicula 0.35 wheel is 4,281,385 bytes with SHA-256 `6495d1c7cdc3cf6ac0a74bf7246932e96e5af84e24c17c1fef7296ebe7ed82fe`. The chipdb bundled in the wheel is read with `importlib.resources`, and `lzma` is used to decompress the compressed data. At runtime we check that `lzma` is included in the Pyodide core. Since `fastcrc` is not in Pyodide, Apicula chooses the CRC table fallback and leaves its warning on stderr. Cattrs is not used.

Pyodide's NumPy / msgspec are 2.4.6 / 0.20.0, differing from the native reference environment's 2.5.4 / 0.22.0. In the S3 comparison, we used the same WASI nextpnr routed JSON, byte-compared native and Pyodide `.fs` 5 times each on all 4 boards, and checked IDCODEs as well. The 17 synthesis tests passed, and we detected 4 negative cases: broken JSON, a different device, wheel hash mismatch, and a missing wheel. Pyodide setup was 4,627.9 ms, pack assets 21,021,184 bytes, and `.fs` was 351,954 for 1K, 1,167,294 for 4K, 2,069,320 for 9K, and 4,618,782 for 20K. Native / Pyodide execution times and per-run values are recorded in `docs/experiments/S3A-pyodide-gowin-pack.md` and the CSV. Running in a browser Worker is in S4's scope and is not confirmed at this stage.

### In-browser builds and static delivery

S4's build times, decoding of compressed assets, and comparison of delivery volume and destinations were separated into [in-browser build and static delivery research](docs/research/browser-build-and-delivery.md). Measured values and the judgments at the time are kept in the split destination.

For fixed-version Yosys comparison, version and commit are mandatory, and version suffixes from upstream tag information and compiler names are separated from circuit differences. Allowed notations, rejected negative controls, and the native/WASI check scope are also recorded in the split destination.

## 4. Emscripten options

The following is a comparison plan for synthesis and place-and-route tools, not measurement results. The writing part keeps the JSPI and pthread configuration used in the porting source. Synthesis and place-and-route tools do not use WebUSB, so JSPI and pthread are not added unless measurements show they are needed.

| Item | Comparison candidates | Policy |
|---|---|---|
| Asynchrony | none / JSPI | None for synthesis first. The writing part keeps JSPI |
| Threads | none / `-pthread` | None for synthesis first. Measure the effect of nextpnr parallelization |
| Optimization | presence of `-O2`, `-O3`, `-Os`, `-flto` | Compare build success, execution time, and artifact size |
| Exceptions | `-fwasm-exceptions`, `WASM_LEGACY_EXCEPTIONS=0` | Confirm C++ exceptions in Yosys and nextpnr and compare methods |
| Memory | `ALLOW_MEMORY_GROWTH`, `MAXIMUM_MEMORY=4GB`, `STACK_SIZE=8MB` | Measure the required amount for 20K place and route. Consider Memory64 after checking supported browsers |
| Memory allocation | dlmalloc, emmalloc, mimalloc | Compare speed and maximum memory during synthesis |
| SIMD | `-msimd128` | Measure the effect and browser support |
| Output format | `MODULARIZE`, `EXPORT_ES6`, `ENVIRONMENT=worker,node`, `INVOKE_RUN=0`, `EXIT_RUNTIME=1`, `STRICT` | Confirm compatibility with calls from a Worker and with Node tests |

For comparisons, use the same input and take YoWASP's WASI and native versions as the baseline. Decide adoption criteria before measuring, and keep repeated values and raw data in `docs/experiments/`. For the procedure, see the [experiment record README](docs/experiments/README.md).

## 5. HDL libraries and CPU cores

The 22 T5 candidates, license texts, sources, and pins are collected in [HDL library and CPU core research](docs/research/hdl-libraries.md). The [validation history](docs/research/hdl-validation-history.md) keeps the original records of the formal repetition and the regression of all 60 combinations, failures and fixes, and distribution source matching. Distinguish this from confirmation on hardware.

## 6. Licenses and source distribution

This repository itself is licensed under BSD-3-Clause. Third-party software licenses and distribution notices are recorded in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

When GPL tools such as GHDL, NVC, and Icarus Verilog are built to WASM and included in a Release, we also distribute the corresponding source. The source includes the target revision, applied patches, and build procedure, so that the generated WASM can be traced. We plan to extend the source archive and rebuild check mechanism carried over from the writing part to later tools.

Before distribution, we confirm the exact license of each tool and HDL library, whether it was modified, how source is provided, and copyright notices. When introducing each tool, we read the license text of that version and do a final check of the obligations.

The patch for libusb in Emscripten 7 and the include specification for cxxopts, with reasons and verification methods, are recorded in [dependency update compatibility check](docs/research/issue21-dependency-update.md#正式版の候補と互換性).

## 7. Split research

[dependency update check for Issue #21](docs/research/issue21-dependency-update.md) records the release and branch candidates, false detections, compatibility, licenses, and reasons for deferring individual updates.

Reproducible builds and regressions are recorded in [S17](docs/experiments/S17-issue21-dependencies.md), and the November 2026 work in [S18](docs/experiments/S18-deps-update-2026-11.md). Physical Tang Nano boards have not been tried in this repository.

The Z3 WASI link failure and the handling of SDK exception libraries and fork registration are saved in [solver research](docs/research/formal-solvers.md) and the [S15 diagnosis record](docs/experiments/S15-z3-wasi-link.md). After 18 manual conditions, we carried out a clean build and the [formal repetition of both solvers](docs/experiments/S15-solver-native-wasi.md).

T6 chose reuse of upstream SBY/SMTBMC and registered the [S15 pre-registered criteria](docs/experiments/S15-formal-verification.md). We added Yosys SAT, Icarus re-execution of the original Verilog, and GHDL's VHDL and PSL property preservation. PSL comment parsing requires the same 2 flags as upstream, and activation covers are distinguished from asserts. The [GHDL diagnosis and initial failures](docs/experiments/S15-vhdl-formal.md), the initially incomplete items and the later implementation and repetition, dependencies, GMP retrieval failures, and the signing key expiry are kept in the topic-specific records below.

Large research is placed separately in `docs/research/`.

| Document | Content |
|---|---|
| [Public version review and re-audit of the implementation plan](docs/research/session-review-20261115.md) | Matched the conversations of 2 sessions, all 2,710 events, and 7 original attachments. Corrections to 166 log lines and 90 images, the delivery failure of formal verification, re-evaluation of the Z3 recommendation, confirmation scope and improvement proposals |
| [Evidence ledger of the re-audit](docs/research/session-review-evidence-20261115.md) | Hashes of original materials, scope of retrieval and visual inspection, uncollected artifacts, evidence archive and re-inspection procedure |
| [Public failure of formal verification and the product boundary](docs/research/session-review-formal-20261115.md) | Loader diagnosis of 200 HTML and 404, the boundaries of delivery, input and UI for SAT/SBY/solver, and matching with existing S15 |
| [Formal verification asset retrieval and SAT/Python delivery audit](docs/research/formal-asset-delivery.md) | Per-engine retrieval, stop, deadline and retry; normal build of Python/SBY and Yices2; real HTTP pin, hash and original license; Git-free regeneration; SAT and 6 SBY conditions in a real worker. Overall qualification of language, replay and screen continues |
| [Formal verification screen and edit regression](docs/experiments/S15-formal-browser-acceptance.md) | 4 boards and continuous editing, original CSV, failure evidence and reproduction steps |
| [CI build cache](docs/research/ci-build-cache.md) | Keys and all-file integrity check, main-only saving, cold/warm observations and unconfirmed scope |
| [Pages publication approval and delivery](docs/research/pages-delivery.md) | Approval PR that passes artifacts of a successful main run to pages, hardware confirmation in preview, Git integration and ruleset settings by the administrator |
| [DeepWiki structure and checks](docs/research/deepwiki.md) | Japanese page hierarchy, reference policy for implementation and research, safety constraints and upper-bound checks of settings |
| [UX contract and state transitions](docs/ux/README.md) | DSL generation procedure, design_flow and UI connection, U2 main operations, tabs and safe-side decisions, screen confirmation. Hardware confirmation not performed |
| [Dependency version detection and negative controls](docs/research/dependency-version-detection.md) | Selection of public stable tags for GHDL and the solvers, the false detection and original input of Issue #21, structured reading of the Rust channel TOML, handling of missing and invalid input |
| [yomiyasu](docs/research/yomiyasu.md) | Updates and monitoring |
| [Porting the writing part and build selection](docs/research/flasher-integration.md) | Originals of the porting source, JSPI and WebUSB, S7 selection and hash comparison, asyncify failures and unconfirmed scope |
| [GHDL WASM research and synthesis verification](docs/research/ghdl-wasm.md) | Ada API, VHDL synthesis, optimization, and distribution and license records |
| [Repository consolidation and delivery confirmation items](docs/research/repository-consolidation.md) | Canonical repository, exceptions for old references, third-party licenses, Cloudflare records and unconfirmed settings |
| [Surfer reproducible build](docs/experiments/S12C-surfer-reproducibility.md) | Mixing in parent Git metadata, pin-derived version and date, comparison of clean builds |
| [Initial research record of the writing part](docs/research/flasher-history.md) | IDCODE, build and virtual USB records in the final version of the old writing app |
| [In-browser build and static delivery research](docs/research/browser-build-and-delivery.md) | S4, decoding of compressed assets, comparison of delivery volume and destinations |
| [Broad survey of OSS FPGA development environments and HDL libraries](docs/research/oss-survey.md) | Prior examples of HDL tools running in the browser, HDL tools, formal verification solvers, HDL libraries and CPU cores (2026-10-26) |
| [Editor and AI](docs/research/editor-and-ai.md) | PKCE, consultation, proposals, [revamp policy](docs/research/ai-overhaul.md) |
| [On-device completion](docs/research/on-device-completion.md) | Operation and checks of Chrome's built-in AI |
| [Actions.lock research results and adoption decision](docs/research/actions-lock.md) | Current CI, protected scope, relationship with existing checks, operational burden and reconsideration conditions (2026-11-01) |
| [Policy for splitting documents by meaning](docs/research/document-structure.md) | Splitting by purpose and reader, size guidelines, exceptions, retention of old links and evidence |
| [HDL library and CPU core research](docs/research/hdl-libraries.md) | 22 T5 candidates, license originals, supported scope, pins and update monitoring (2026-11-01) |
| [Initial research record of HDL library candidates](docs/research/hdl-library-survey-history.md) | The initial 11 candidates, transcription at the time, correction destinations and originals. Distinguish from the current catalog |
| [Formal verification originals and browser constraints](docs/research/formal-verification.md) | SBY/SMTBMC, Z3 WASM precedents, properties, transport and non-success determination |
| [HDL library and CPU core validation history](docs/research/hdl-validation-history.md) | Formal repetition and regression of all 60 combinations, failures and fixes, original records of distribution sources |
| [WASI research for synthesis and place and route](docs/research/yosys-nextpnr-wasi.md) | Yosys share and JSON comparison, nextpnr fixed dependencies, chipdb, exception links, placement differences and measurement history |
| [Fixed sources, dependencies and distribution conditions for formal verification](docs/research/formal-sources.md) | Adopted release and initial snapshot, dependencies, SQLite, license, GMP, source closure |
| [Formal verification solver build and execution methods](docs/research/formal-solvers.md) | Comparison candidates of WASI CLI, C API and official WASM; constraints of GMP, timer, rounding, version display, native ABI; lexical boundaries; syntax errors with exit 0 and real response comparison |
| [Formal verification language, counterexample replay and stopping](docs/experiments/S15-formal-product-integration.md) | VHDL lowering, SAT/SBY, Icarus replay. 43 conditions 5 times and the [screen 4 boards](docs/experiments/S15-formal-browser-acceptance.md) are recorded separately. Original VHDL replay is unavailable |
| [Fixed dependencies and diagnosis of extra solvers](docs/experiments/S15-extra-solver-builds.md) | MPFR fixed archive and signature, dependency licenses, CaDiCaL WASI patch and failed attempts. Boolector CLI 5 conditions matched. [ID and trace boundaries](docs/experiments/S15-solver-portability.md) were also audited: all 56 rows and 21 columns of formal 5 times and A/A 2 times. Later additional candidate SMTBMC/SBY qualification is noted separately. Product distribution is incomplete |
| [Bitwuzla Meson diagnosis](docs/experiments/S15-bitwuzla-build.md) | Fixed dependencies and WASI boundary. Independently audited all 203 rows and 14 columns of [CLI formal 5 times, A/A 2 times](docs/experiments/S15-bitwuzla-cli-qualification.md). Later SMTBMC/SBY formal qualification is noted separately. Product qualification remains |
| [Connecting extra candidates with original SMTBMC/SBY](docs/experiments/S15-extra-solver-smtbmc.md) | Real help retrieval for Bitwuzla, Boolector exit 10/20, native resolution destination and hash check. Keeps the preliminary comparison and the exclusion of failures. Distinguish later formal results and product qualification |
| [Independent audit and repetition of extra candidates](docs/experiments/S15-extra-formal-audit.md) | Explicit solver selection for all SMTBMC/SBY columns, real parser errors and disallowed codes, formal 5 times and A/A on a clean identical commit, all 420 rows, 20 modifications, and post-restore audit of all 38,413 ZIP files. Product qualification is incomplete |
| [SMT counterexample replay with the original circuit](docs/experiments/S15-smt-original-replay.md) | The original generated testbench assigns internal initial values, so it is not unconditionally treated as independent verification. The [independent audit of the record layer](docs/experiments/S15-smt-trace-audit.md) passed all 896 rows and 19 columns of formal 5 times and A/A 2 times, 170 modified controls, and post-ZIP-restore audit. Original Verilog/VHDL replay and screen integration are incomplete |
| [Original Verilog replay of SMT counterexamples](docs/experiments/S15-smt-verilog-replay.md) | Without setting the DUT's internal state, added input driving and independent matching of ports, internal signals, clock, time and properties. Passed all 1,484 rows and 23 columns of formal 5 times and A/A 2 times, 316 modified controls, and post-restore audit of all 96,592 ZIP files. Original VHDL/PSL and screen integration are incomplete |
| [Original VHDL/PSL and lowered Verilog replay of SMT counterexamples](docs/experiments/S15-smt-vhdl-replay.md) | Original VHDL replay with GHDL+VPI and lowered replay with both Icarus versions. Added matching of the violation cycle, instance path, all port values, VCD and PSL report. Passed all 1,785 rows and 27 columns of formal 5 times and A/A 2 times, 493 modified controls, and post-restore audit of all 74,316 ZIP files. z3 is out of scope due to an smtbmc crash. Screen integration is incomplete |
| [Formal 5-time repetition of Yosys SAT formal verification](docs/experiments/S15-sat-formal.md) | Ran 12 bmc/prove conditions of built-in SAT in native/WASI and independently replayed counterexamples with both Icarus versions. Passed all 168 rows and 24 columns of formal 5 times and A/A 2 times, 56 counterexample replays, 100 modified controls, and post-restore audit of all 13,387 ZIP files. Also verified that the semantic columns match with the CI-distributed yosys.wasm. Hardware unconfirmed |
| [Cross-language audit of SMT counterexample replay](docs/experiments/S15-smt-replay-coverage-audit.md) | Combined counterexample replay for both the Verilog and VHDL paths, and confirmed expected=actual match on all 2,889 rows. Audited the boundary that does not treat cover, induction, AIGER/BTOR, non-repeated SAT parts, and z3+VHDL as verified. Screen integration and formal repetition of the SAT path remain |
| [Formal verification candidates and enabling conditions](docs/research/formal-capabilities.md) | All 9 SMT options, all 6 SBY engines, and built-in SAT. Separates repeated validation from product assets, and disables unsupported candidates with reasons. Product qualification of extra solvers remains |
| [Process boundary of original SBY/SMTBMC](docs/experiments/S15-sby-process.md) | Pyodide constraints, SQLite, 12 native SBY conditions, 16 SMTBMC virtual process conditions and AST matching, the Yosys child worker and safe file diffs, initial failure records |
| [Virtual process connection for all of SBY](docs/experiments/S15-sby-runtime.md) | SbyPopen, single slot, child diffs, comparison of 6 conditions for each solver |
| [Independent audit of all SBY artifacts and 16 columns](docs/experiments/S15-sby-artifact-audit.md) | All 268 artifacts, SQLite, exits, and rejection of modifications to 16 columns |
| [SBY formal 5 times, A/A 2 times](docs/experiments/S15-sby-repeated.md) | All 84 rows, 19 columns and 1,876 artifacts matched at the same commit |
| [SBY child worker stopping and transport controls](docs/experiments/S15-sby-controls.md) | 23 conditions of cancel, deadline, stop, modification rejection and limits from real stdin waiting. Independently audited all 161 rows and 14 columns and 707 workers of formal 5 times and A/A 2 times |
| [SbyPopen witness conversion](docs/experiments/S15-sby-witness.md) | All bytes matched between native and Pyodide for the original AIGER and BTOR conversion formats. Audited all 14 rows and 9 columns of formal 5 times and A/A 2 times. Separate from circuit counterexample verification |

Independent replay of the original VHDL and comparison with lowered Verilog, 5 times each and A/A repetition, failed attempts, and incomplete items at the time were moved as original records to [Formal verification research history](docs/research/formal-verification.md#vhdl反例の再実行と比較の経緯).

Actions.lock is not adopted this time, and we keep the current full-length SHA pinning. The added value of source ID and transitive dependency protection, the limitations of introduction, and unconfirmed items are recorded in the above research.

The synchronous stdin, shared buffer, preliminary connection of a dedicated worker, and dependency constraints of T6 P2 are kept in [solver research](docs/research/formal-solvers.md#製品化前の接続と正式比較).

The formal comparison of both solvers and the delivery constraints are also left in the same research, with links to the original records.

## 8. Unconfirmed items

Execution and measurement of synthesis and place-and-route WASM are confirmed in the [WASI research](docs/research/yosys-nextpnr-wasi.md); Apicula and Pyodide dependencies, timings, distribution volume and comparison on all 4 boards in [S3A](docs/experiments/S3A-pyodide-gowin-pack.md); SBY/SMTBMC and the Yices2 and Z3 connections and native/WASI comparison in [formal verification](docs/research/formal-verification.md#調査から実装への対応) and [solver research](docs/research/formal-solvers.md). The following are remaining items beyond that confirmation.

- Individual variation of Tang Nano IDCODEs and flash information. Research values exist from the porting source, but we have not matched them on hardware.
- Maximum memory per browser, and operational limits for large designs and long runs.
- LTO with WASI SDK 33 and native WASM exception problems. We only checked synth-explorer's report and have not reproduced it.
- Runtime completion of the interpreter when `--disable-llvm` is specified for NVC. In S11 we confirmed that `-sEMULATE_FUNCTION_POINTER_CASTS=1` lets analysis/elaboration proceed, but Node counter simulation stopped with `missing body for (null)`. The cause of the function signature mismatch has been identified, but the root cause of the null unit name is unconfirmed. See the [experiment record](docs/experiments/S11-nvc-wasm.md).
- Reproduction of VeriSim's specific Icarus Verilog configuration. Execution and comparison with the current WASI version are confirmed in the [in-browser build research](docs/research/browser-build-and-delivery.md), and this is distinguished from that.
- How to compile and run Verilator-generated C++ in the browser.
- Extensions of the supported scope remaining in each S15 record, such as product qualification of extra solvers and independent certificate checks.
- WASM support for sv-elab.
- Browsers other than Chromium, hardware USB, and writing on the 4 boards.
- Login, billing, and real model responses with a real OpenRouter account. The A1 and A2 screen checks use simulated provider responses.
- Source provision and notice obligations specific to each revision when distributing GPL tools and HDL libraries.
