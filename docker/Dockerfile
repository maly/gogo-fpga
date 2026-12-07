# Local build environment for Afternoon FPGA.
#
# Build (from the repository root; NODE_MAJOR comes from .nvmrc):
#   docker build --build-arg UID="$(id -u)" --build-arg GID="$(id -g)" \
#     --build-arg NODE_MAJOR="$(cat .nvmrc)" -t gogo-build docker
# Run (from the repository root):
#   docker run --rm -v "$PWD:/src" -w /src gogo-build scripts/build-web.sh
#
# The base is Ubuntu 26.04, the release CI runs on. Its toolchain matches the
# pins in the build scripts (for example zstd 1.5.7 = vendor/zstd).
FROM ubuntu:26.04

ARG UID=1000
ARG GID=1000
ARG NODE_MAJOR

ENV DEBIAN_FRONTEND=noninteractive

RUN apt-get update \
  && apt-get install -y --no-install-recommends \
    autoconf automake libtool patch file curl ca-certificates git gzip \
    make cmake pkg-config python3 tar xz-utils zstd time gperf \
    build-essential gnat gprbuild gprconfig-kb zlib1g-dev \
  && rm -rf /var/lib/apt/lists/*

# Node.js from the official tarball; the apt package is older than .nvmrc.
RUN set -eux; \
    test -n "$NODE_MAJOR"; \
    base="https://nodejs.org/dist/latest-v${NODE_MAJOR}.x"; \
    file="$(curl -fsSL "$base/SHASUMS256.txt" | awk '/linux-x64\.tar\.xz$/ {print $2; exit}')"; \
    test -n "$file"; \
    curl -fsSL "$base/$file" -o /tmp/node.tar.xz; \
    tar -xJf /tmp/node.tar.xz -C /usr/local --strip-components=1; \
    rm /tmp/node.tar.xz; \
    node --version; \
    npm --version

# Run as the host user so files written into the mounted repository keep
# their ownership. The numeric form avoids clashing with the base image's
# existing user and group IDs.
RUN mkdir -p /home/builder && chown "$UID:$GID" /home/builder
ENV HOME=/home/builder
USER ${UID}:${GID}
WORKDIR /src
