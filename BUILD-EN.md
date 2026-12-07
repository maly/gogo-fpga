# Build setup notes

English notes for setting up a local build of Afternoon FPGA. The official
build sequence is in [README-EN.md](README-EN.md). This file records
host-specific setup steps and troubleshooting confirmed during installation.

Last updated: 2026-12-07. Append new findings under the matching section.

## 1. Build environment (Docker image)

Recommended for local builds: an Ubuntu 26.04 environment, the same release
CI runs on (`.github/workflows/build.yml`, `runs-on: ubuntu-26.04`). It
matches the version pins in the build scripts (for example zstd 1.5.7 for
`vendor/zstd`) and keeps the host system untouched.

The helper Dockerfile is [docker/Dockerfile](docker/Dockerfile) (Ubuntu
26.04, build tools, GNAT, Node.js from the official tarball):

```sh
docker build --build-arg UID="$(id -u)" --build-arg GID="$(id -g)" \
  --build-arg NODE_MAJOR="$(cat .nvmrc)" -t gogo-build docker
```

Run a build script from the repository root:

```sh
docker run --rm -v "$PWD:/src" -w /src gogo-build scripts/build-web.sh
```

The image runs with the host UID/GID, so generated files stay owned by you.
Node.js is installed from the official tarball because the apt package is
older than `.nvmrc` (26). Rust is not installed; `scripts/build-surfer.sh`
still needs a host rustup, or extend the Dockerfile.

The image lives only in the local Docker store. To archive it without a
registry:

```sh
docker save gogo-build | gzip > build/gogo-build-image.tar.gz
docker load < build/gogo-build-image.tar.gz
```

## 2. Autotools (`scripts/build-wasm.sh`)

Symptom:

```
Required command not found: autoreconf
```

Cause: `scripts/build-wasm.sh` checks for `autoreconf aclocal autoconf
automake libtoolize patch` before building openFPGALoader.

Fix:

```sh
sudo apt install autoconf automake libtool patch
```

`m4` and `pkg-config` are usually pulled in as dependencies; install them
explicitly if a configure step complains.

## 3. Yosys submodules (`scripts/build-synth-wasm.sh`)

Symptom:

```
Required Yosys source is missing: vendor/yosys/abc/CMakeLists.txt
```

Cause: `git submodule update --init` initializes `vendor/yosys` itself, but
not Yosys's nested submodules. The script requires `abc`, `libs/cxxopts`,
`libs/fmt`, `libs/tomlplusplus`, `libs/boost_regex` and `libs/symfpu`.

Fix:

```sh
git -C vendor/yosys submodule update --init --depth 1 -- \
  abc libs/cxxopts libs/fmt libs/tomlplusplus libs/boost_regex libs/symfpu
```

## 4. GHDL (`scripts/build-ghdl-wasm.sh`) on older hosts

Symptom:

```
Required command not found: gnatmake
```

`gnatmake` comes from GNAT (`sudo apt install gnat`).

Symptom, after installing GNAT on Ubuntu 24.04:

```
Unexpected gprbuild version: expected 2025.0.0-4build2, got 2024.1.20231009-5~24.04
```

and later a pin mismatch for `libgnat-14` (expected `14.3.0-14ubuntu1`).

Cause: the script pins the Ada packages shipped by Ubuntu 26.04. Ubuntu
24.04 has older versions of `gprbuild`, `gprconfig-kb`, `libgnat-14` and
`libxmlada-*`, and it has no `libgnatprj12` at all (only `libgnatprj11`),
so installing the 24.04 packages cannot satisfy the script. The script
skips the version check only for packages that are already installed.

Fix: run it in the build image from section 1:

```sh
docker run --rm -v "$PWD:/src" -w /src gogo-build scripts/build-ghdl-wasm.sh
```

Symptom, during the native GHDL build:

```
fstapi.h:36:10: fatal error: zlib.h: No such file or directory
```

Cause: GHDL's FST waveform API needs the zlib headers. Fix:
`apt-get install -y zlib1g-dev` (already in the image). If another header
is missing later, install the matching `-dev` package (`libzstd-dev`,
`libbz2-dev`, ...).

## 5. zstd version mismatch (`scripts/build-web.sh`)

Symptom:

```
zstd CLI version 1.5.5 does not match vendor/zstd version 1.5.7
```

Cause: `scripts/build-synth-assets.py` (called by `scripts/build-web.sh`)
requires the `zstd` CLI to match the `vendor/zstd` pin. Ubuntu 24.04 ships
1.5.5.

Fix: use the build image (it has 1.5.7), or build the CLI from the vendored
source and put it first in `PATH`:

```sh
mkdir -p build/tools/zstd-1.5.7
tar -C vendor/zstd -cf - . | tar -C build/tools/zstd-1.5.7 -xf -
make -C build/tools/zstd-1.5.7 -j"$(nproc)" zstd
PATH="$PWD/build/tools/zstd-1.5.7/programs:$PATH" scripts/build-web.sh
```

## 6. Build metadata zstd_version mismatch

Symptom:

```
build-info: Build metadata field 'zstd_version' does not match current inputs
```

or, with `BUILD_INFO_CHECK=artifacts`:

```
build-info: Build metadata zstd_version does not match the current CLI
```

Cause: `build/jspi-pthread/build-info.json` was written when a different
zstd CLI was on `PATH` (for example the 1.5.5 host version). The
`artifacts` mode is not a workaround; it checks the CLI version too.

Fix: rebuild the writing part in the build image so the metadata is written
with the current environment. `scripts/build-wasm.sh` refuses to run while
the output exists, so move it aside first (keep it until the new build is
verified):

```sh
mv build/jspi-pthread build/jspi-pthread.old
docker run --rm -v "$PWD:/src" -w /src gogo-build scripts/build-wasm.sh
```

## 7. Missing host commands in the container

Add the apt package to `build/docker/Dockerfile` and rebuild the image.

| Command | Used by | Package |
| --- | --- | --- |
| `/usr/bin/time` | linker launcher in `scripts/build-wasm.sh` | `time` |
| `gperf` | Yices configure in the formal solver build | `gperf` |

## 8. Pinned package downloads (404 from archive.ubuntu.com)

Symptom, while building GHDL:

```
pinned package: libxml2 2.9.14+dfsg-1.3ubuntu3.10 sha256=c5a065...
curl: (22) The requested URL returned error: 404
```

Cause: the pinned file, for example
`https://archive.ubuntu.com/ubuntu/pool/main/i/icu/libicu74_74.2-1ubuntu3.1_amd64.deb`,
was removed from the archive when the package was superseded. The SHA-256
pin in the script is still correct; only the URL is stale.

Fix: get the identical file from an Ubuntu snapshot, verify it against the
pin, and put it in the cache under the name the script expects.

```sh
mkdir -p build/cache/ghdl-host-packages
curl --fail --location --retry 3 \
  --output build/cache/ghdl-host-packages/libicu74-noble.deb.tmp \
  'https://snapshot.ubuntu.com/ubuntu/20250101T000000Z/pool/main/i/icu/libicu74_74.2-1ubuntu3.1_amd64.deb'
printf '%s  %s\n' \
  c9a70989678660eed9a1e904c74fa043da8bec8e2036856fc16e31ced79b04f8 \
  build/cache/ghdl-host-packages/libicu74-noble.deb.tmp | sha256sum --check
mv build/cache/ghdl-host-packages/libicu74-noble.deb.tmp \
  build/cache/ghdl-host-packages/libicu74-noble.deb
```

The script skips the download when the archive already exists and only
checks its SHA-256.

General procedure for any other pinned URL that returns 404:

1. Find the exact version named in the script. `snapshot.ubuntu.com` keeps
   historical pool contents; Launchpad mirrors published package files.
2. Download it outside the build directory first.
3. Verify the SHA-256 against the pin in `scripts/build-ghdl-wasm.sh`.
4. Store it at the expected cache path (`build/cache/ghdl-host-packages/`
   for host packages and AdaWebPack, `build/cache/ghdl-wasm/` for other
   archives).
