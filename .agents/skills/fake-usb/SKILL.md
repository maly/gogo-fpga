---
name: fake-usb
description: Use when extending or fixing the virtual devices used by the Afternoon FPGA flashing feature (FT2232/MPSSE, GOWIN TAP and NOR flash in tests/sim/fake-webusb.mjs), when a virtual USB test fails, or when confirming a new operation or board on virtual USB. Match upstream procedures and confirm with negative controls that failures can be detected.
---

# fake-usb (extending virtual devices)

Because a real Tang Nano is not at hand, flashing is verified through virtual devices. An error in the virtual device directly leads to "tests that should never pass do pass" or "a correct product fails".

## Structure

| Part | Location | Basis |
|---|---|---|
| WebUSB `USBDevice` and FT2232 (VID `0x0403`, PID `0x6010`, interface A, bulk IN `0x81`, OUT `0x02`) | `FakeUSBDevice` | libusb `emscripten_webusb.cpp`, libftdi |
| MPSSE commands and bit-level reads | `FakeUSBDevice`, `packMpsseBitModeRead()` | FTDI AN_108. Bit-level reads pack into the upper bits |
| GOWIN TAP (IDCODE, SRAM, embedded flash, status registers) | `GowinTap` | `vendor/openFPGALoader/src/gowin.cpp` |
| External NOR (20K: 8 MiB, 4K/9K: 4 MiB) | the NOR part of `GowinTap` | `src/spiFlash.cpp`. The JEDEC ID is a generic value, not the real part number |
| External flash path of GW1N (4K/9K) | the BSCAN part | `spi_put()` in `gowin.cpp`. SPI is clocked one bit at a time through JTAG data shifts |
| Fault injection | `createFakeUsb(idcode, { faults })` | `doneNever`, `eflashBusyForever`, `norBusyForever`, `protectedNor`, `corruptNorReadback`, `disconnectAfter`, `norSeed` |

## Procedure

1. Read upstream first. Note the function and line numbers of the procedure you follow (for example `gowin.cpp:1053-1083`) and write them in a comment. Do not invent responses by guesswork.
2. Separate values that can be confirmed from specification material (FTDI AN_108, JEDEC SPI NOR commands, Sipeed documentation) from values that cannot. For values that cannot be confirmed (such as the real flash part number), write in RESEARCH.md that they are generic values.
3. Add a happy-path test. For flashing, compare the data received by the virtual device with the contents of the `.fs` file. Do not judge by exit code alone.
4. Always add a negative control. Confirm that the test detects failure in the run with the injected fault (for example, `--verify` fails with `corruptNorReadback`, or a comparison with one corrupted bit mismatches). Also assert that the injection actually took effect (for example `result.readCorrupted`).
5. When a test fails, before deciding the product is wrong, compare the virtual device against upstream and the specification. The 20K `--verify` failure was an error in how the virtual device packed MPSSE data.
6. Pass large results (such as NOR contents) through files, not stderr. The BSCAN path is heavy, so run tests serially with `--test-concurrency=1` and look at both individual and total times.
7. State explicitly that times measured on the virtual device are not real-hardware values.

## Verification

```sh
WASM_BUILD_ROOT=build node --test --test-concurrency=1 tests/sim/*.test.mjs
node --test tests/sim/mpsse-packing.test.mjs
npx playwright test
```

Virtual USB is also used from Playwright in `tests/e2e/`. After changing the virtual device, run E2E too.
