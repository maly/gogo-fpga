Japanese: [README.md](README.md)

# Afternoon FPGA

[![Ask DeepWiki](https://deepwiki.com/badge.svg)](https://deepwiki.com/uist1idrju3i/gogo-fpga)

We aim for an FPGA development environment that performs VHDL and Verilog editing, logic synthesis, place and route, bitstream generation, and writing to Tang Nano, all in a web browser. The design keeps design data from being sent to a server.

The target boards are Sipeed Tang Nano 1K, 4K, 9K, and 20K. The selection reason is that the FPGA on each board can be configured into its internal SRAM. HDL support covers VHDL and Verilog from the start, and SystemVerilog is handled in a future stage.

## Development status

In addition to editing, saving, synthesis, place and route, and bitstream generation for T0 through T3, we have implemented Verilog simulation and waveform display for T4. We use Yosys + ABC and GHDL for synthesis, nextpnr-himbaechel for place and route, and Apicula for bitstream generation. The writing part was ported from the [old writing app](docs/research/flasher-integration.md). T5 supports a pinned-version catalog of 22 candidates, dependency resolution, a selection screen, bundling into ZIP, and named VHDL libraries. [All 4 boards for 8 HDL parts](docs/experiments/S14-production-hdl.md) and [4K, 9K, and 20K for 6 CPU candidates](docs/experiments/S14-production-cpu.md) compared native / WASI place and route of representative circuits five times each. For the 6 CPU candidates, 1K exceeds capacity and FemtoRV does not support the Icarus frontend, so selection is restricted. This is virtual verification of a fixed configuration. The [final regression after promotion and verification against distributed sources](docs/experiments/S14-final-regression.md) records the classification of all 60 pairs, the all-column CSV, the basis for warnings, regeneration without Git information, and the unverified scope. Formal verification (T6) is not yet supported.

For formal verification, we have registered [the survey of pinned sources, dependencies, and licenses](docs/research/formal-sources.md) and [the S15 preliminary criteria](docs/experiments/S15-formal-verification.md). The [Yosys SAT comparison and independent re-execution of counterexamples with Icarus](docs/research/formal-verification.md), [GHDL VHDL/PSL property preservation](docs/experiments/S15-vhdl-formal.md), and [the check that independently re-executes the original VHDL with GHDL](docs/experiments/S15-vhdl-native-replay.md) are being implemented as limited verification paths. The normal synthesis output is unchanged, and properties are passed from GHDL to Yosys only when formal output is explicitly requested. We have added sources such as SBY, Yices2, and Z3 to the distribution targets, but browser-based VHDL counterexample re-execution, WASM execution of SMT solvers, and the formal verification screen are not yet provided.

The [comparison with lowered Verilog](docs/experiments/S15-vhdl-lowered-replay.md) adds hierarchy, named libraries, initial values, reset, and multiple properties, and compares values and the first violation between the original VHDL and Icarus native/WASM. For X, uninitialized values, memory, and combinational loops, we record the reason they are unsupported on the verification path, and we do not treat vacuous bounded results as proof. On the same commit, we ran 69 cases five times and A/A twice, and audited all 20 columns of the 420 raw CSV rows.

The writing part uses WebUSB in Chromium-based browsers. It has not been tested on a real Tang Nano.

The [official native/WASI comparison of Yices2 and Z3](docs/experiments/S15-solver-native-wasi.md) performed five runs each and A/A twice, and audited all 329 rows and 31 columns plus 294 negative controls. We checked bit-vector, array, long responses, and worker error cases with the real CLI, and we do not reinterpret exit 0 for syntax errors or unknown as proof success. This is the Node verification path, and T6 as a whole, including the product SBY worker, distribution, and integration into the formal verification screen, is incomplete.

The [Pyodide connection of the original SMTBMC](docs/experiments/S15-sby-process.md) virtualizes only process, pipe, and waiting, and compares BMC, basecase, induction, and cover for both solvers against native. In 16 preliminary conditions, logs, VCD, YW, and testbench matched, and the independent audit of the 13-column CSV also passed.

We also added [the virtual process connection for all of SBY](docs/experiments/S15-sby-runtime.md). It distinguishes bounded PASS in BMC, UNKNOWN in prove, and reached/not reached in cover, and the initial implementation is limited to `-j 1`. In addition to [the independent audit of all 268 artifacts and 16 columns](docs/experiments/S15-sby-artifact-audit.md), [the official five runs and A/A twice on a clean identical commit](docs/experiments/S15-sby-repeated.md) matched 6 conditions for each solver, and we compared all 84 raw CSV rows and 19 columns and the hashes of all artifacts across repetitions. The 23 conditions of [the worker error controls](docs/experiments/S15-sby-controls.md) and the 2 formats of [the original witness conversion](docs/experiments/S15-sby-witness.md) also completed the official five runs and A/A twice, with independent audits of all columns and the termination of all workers. Witness is a test at the boundary of the formal conversion, and counterexample verification with the original circuit, distribution, and screen integration remain.

We have added the data of [the formal verification candidate list and disabled reasons](docs/research/formal-capabilities.md). It keeps all 9 upstream SMT options, all 6 SBY engines, and the built-in SAT, and distinguishes operation on the verification path from readiness of product materials. In [the diagnostics of additional solvers](docs/experiments/S15-extra-solver-builds.md), the native/WASI builds of Boolector and 5 CLI conditions matched. [ID width and trace boundaries](docs/experiments/S15-solver-portability.md) passed the official five runs and A/A twice after the fix, and the all-column audit. This is a different stage from the later SMTBMC/SBY qualification, and it remains disabled in the product. [Bitwuzla Meson diagnostics](docs/experiments/S15-bitwuzla-build.md) passed a clean build with only pinned dependencies and 29 preliminary CLI runs. [The official CLI five runs and A/A twice](docs/experiments/S15-bitwuzla-cli-qualification.md) also passed an independent audit of all 203 rows and 14 columns. The later official SMTBMC/SBY qualification is recorded below, and both candidates remain disabled in the product. Displaying the candidates on screen and T6 as a whole are also incomplete.

In [the connection of additional candidates to the original SMTBMC/SBY](docs/experiments/S15-extra-solver-smtbmc.md), we connect the real help retrieval of Bitwuzla and exit code 10/20 of Boolector to the process boundary. It preserves the preliminary comparison of both candidates and the history of excluding native launches outside the pinned versions, and distinguishes them from the later official results and product enablement.

In [the independent audit and repetition of additional candidates](docs/experiments/S15-extra-formal-audit.md), we audited all columns of all 420 rows from the official five runs and A/A twice on a clean identical commit. In addition to real syntax errors, disallowed codes, and mid-run stops, 20 tampered controls and the post-restore audit of all 38,413 files in the evidence ZIP also passed. Product materials, distribution conditions for dependencies, and product qualification are incomplete, and both candidates remain disabled.

[Re-execution of SMT counterexamples with the original circuit](docs/experiments/S15-smt-original-replay.md) first adds an explicit verification path that records values from the VCD output boundary of the original SMTBMC. [The independent audit of all 17 columns of the recording](docs/experiments/S15-smt-trace-audit.md) passed the official five runs and A/A twice for 4 candidates, all 896 rows and 19 columns, 170 tampered controls, and the post-restore audit of the evidence ZIP. We do not change SMT analysis or decision, and we do not treat merely being able to record as independent verification of a counterexample. [Icarus re-execution of the original Verilog](docs/experiments/S15-smt-verilog-replay.md) passed the official five runs and A/A twice for 4 candidates: all 1,484 rows and 23 columns, 316 tampered controls, and the post-restore audit of the evidence ZIP. Re-execution with the original VHDL/PSL and screen connection remain.

## IDE screen

The IDE shows the project file list on the left, the HDL editor and logs, problems, artifacts, and waveforms in the center, and board information and writing settings on the right. Projects and design files are saved in OPFS inside the browser, and can be exported and imported as ZIP. Design data is not sent to a server, and synthesis, place and route, and bitstream generation run inside the browser.

When the screen width is less than 900 pixels, the file list and writing settings open from toggle buttons. For `.fs`, you choose a local file or a file in the project and write it.

### Simulation and waveforms

We run Verilog testbenches with Icarus Verilog and display the output VCD in Surfer. You can set the testbench top, the target file, and the execution time limit (1 to 120 seconds). While running, the stop button terminates the Worker. The loading time of WASM assets and the simulation execution time are limited separately.

The Verilog templates for the 4 boards include `src/top_tb.v`. In your own testbench, specify `$dumpfile` and `$dumpvars`. If no VCD is output, it is shown as a failure. When multiple VCDs are output, you can choose which file to display and save. Surfer display requires WebGL, but the VCD can still be saved when it cannot be displayed.

In a VHDL-only project, simulation is disabled and the reason is displayed. When Verilog and VHDL are mixed, VHDL files are excluded from simulation. Verilog that instantiates a VHDL circuit cannot simply be simulated as is. For the reason we do not provide VHDL simulation, see [the NVC research record](docs/experiments/S11-nvc-wasm.md).

Simulation on the 4 boards, selection and saving of multiple VCDs, stopping and re-running were confirmed with browser E2E. For the test conditions and the scope of success, failure, and not performed, see [the T4 integration regression record](docs/experiments/S12B-simulation-integration.md).

### HDL libraries and CPU

The "HDL Library / CPU" entry in the file list displays 22 candidates. You can check the language, the license of the original, the pinned version, the maintenance status, and the state on the 4 boards. Unverified, over-capacity, and unsupported-language parts are shown with reasons, and parts that have not been confirmed cannot be selected. Parts whose maintenance has ended are not automatically replaced with successors; a confirmation is requested when adding them. The scope is recorded in [the survey of candidates and licenses](docs/research/hdl-libraries.md).

When you add a part, the selected part and its dependencies' sources, data, original licenses, and verification manifests are saved into the project. These are displayed read-only. Parameters are specified on the HDL instance side. Changing the selection stops running processes and discards old build artifacts and waveforms.

The project format is schema 3. Schema 1 and 2 are migrated to the format without library selection. The ZIP bundles the selected dependencies and does not include unnecessary parts. The limits are 256 entries combined for `project.json`, sources, data, licenses, and manifests, and 16 MiB after extraction. We do not display that upstream authenticity has been confirmed based only on self-reported hashes. Pinned versions in old ZIPs are preserved and are not automatically replaced with the current catalog.

Assets are fetched only from static files on the same origin as the distribution. We do not use any API that sends design data. When reading a ROM inside simulation, specify the path relative to the project root, as in `$readmemh("src/data.hex", memory)`.

Currently, offline startup of the app is not supported. Offline support that pre-saves all assets will be implemented after T6. The server's role is limited to serving static files, and we will not add features that process designs on the server side.

## Development stages

| Stage | Content | Completion criteria |
|---|---|---|
| T0 | Set up the repository foundation, the writing part, documentation, skills, CI, and dependency monitoring | CI, link checks, and JIS X 0213 checks pass |
| T1 | Screen skeleton, board selection, project saving, integration of writing features | E2E that writes `.fs` to SRAM over virtual USB passes |
| T2 | Build Yosys + ABC for Verilog, nextpnr-himbaechel, and Apicula as WASM | Create `.fs` on the 4 boards and record the comparison with the native versions |
| T3 | Build the GHDL synthesis part as WASM and connect VHDL through to `.fs` | Synthesis and virtual writing can be run with the 4-board templates |
| T4 | Verilog simulation with Icarus Verilog and waveform display with Surfer | Verilog templates can be run in the browser. VHDL simulation is not supported due to the NVC cutoff ([S11 record](docs/experiments/S11-nvc-wasm.md)) |
| T5 | Import HDL libraries and CPU cores, dependency resolution | Representative circuits of each library can be synthesized on the 4 boards |
| T6 | Formal verification with SymbiYosys, yosys-smtbmc, Yices2, Z3, and Boolector | Proofs of small properties pass in the browser |
| After T6 | Offline support with a Service Worker and pre-saving of all assets | Editing, building, and simulation can run with communication blocked |
| Future | SystemVerilog and Verilator | Investigate an execution approach that includes a C++ compiler |

## Build and test

```sh
git clone https://github.com/uist1idrju3i/gogo-fpga.git
cd gogo-fpga
git submodule update --init --depth 1
git -C third_party/vexriscv submodule update --init --depth 1 -- pythondata_cpu_vexriscv/verilog/ext/VexRiscv
git -C vendor/yosys submodule update --init --depth 1 -- abc libs/cxxopts libs/fmt libs/tomlplusplus libs/boost_regex libs/symfpu
git -C vendor/emsdk fetch --depth=1 --tags origin  # build-wasm.sh に必要な emsdk のタグを取得。CI の build.yml と同じ
npm ci
scripts/build-wasm.sh
scripts/build-decoders.sh
scripts/build-synth-wasm.sh
scripts/build-pnr-wasm.sh
scripts/build-ghdl-wasm.sh
scripts/build-pack-assets.sh
scripts/build-iverilog-wasm.sh
scripts/build-surfer.sh
scripts/build-web.sh
tests/fixtures/build-fs.sh
node --test tests/web/*.test.mjs
WASM_BUILD_ROOT=build node --test --test-concurrency=1 tests/sim/*.test.mjs
npx playwright install --with-deps chromium
npx playwright test
python3 public_html/serve.py --port 8000
```

The writing part is built to WASM with Emscripten, synthesis, place and route, and Icarus Verilog with WASI SDK, the GHDL synthesis part with AdaWebPack and WASI SDK, and Surfer from Rust. Apicula runs on Pyodide. `scripts/build-web.sh` gathers the web screen and the assets and licenses of each tool into `public_html/`.

`public_html/index.html`, tracked on main, is a guidance page. Building replaces it with the real app, and it becomes a modification. Do not commit generated files; follow [how to restore the guidance page](docs/research/pages-delivery.md#mainの案内ページと生成物) after verification.

Building requires Autotools, CMake 3.28 or later, rustup, and so on. `scripts/build-wasm.sh` uses `vendor/emsdk`. For pinned tool versions and their sources, see [RESEARCH.md](RESEARCH.md).

The native builds are references for comparison tests and are not distributed as products. The comparison also requires the `--native` builds of Yosys, nextpnr, and Icarus Verilog.

The nextpnr heap placer is built with Eigen vectorization and floating-point contraction disabled. The basis and constraints are recorded in [the comparison of fixed conditions for SERV / 20K](docs/experiments/S14A-pnr-fp-contract.md). native / WASI place and route JSON is compared without replacing key order or creator. [The post-fix regression of all 60 pairs](docs/experiments/S14A-final-regression.md) had 32 HDL pairs successful, 18 CPU pairs successful, 6 over capacity, and 4 with unsupported frontend, and we saved the all-column audit and evidence. This is confirmation on the pinned versions in this environment, and does not mean the whole CI or real hardware succeeds.

```sh
scripts/build-synth-wasm.sh --native
scripts/build-pnr-wasm.sh --native
scripts/build-iverilog-wasm.sh --native
node --test tests/synth/*.test.mjs
```

Automated verification is done in the browser and with virtual USB. It has not been tested on a real Tang Nano.

## License

This repository itself is BSD-3-Clause. For third-party software included in the distribution and its licenses, see [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

Surfer v0.7.0 under EUPL-1.2 and the license list of WASM runtime dependencies are also included in the distribution.
