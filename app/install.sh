#!/usr/bin/env bash

set -o nounset    # error when referencing undefined variable
set -o errexit    # exit when command fails

# goes to the script directory
cd "$(dirname "$0")"

error() { printf '%s\n' "$*" >&2; }
info() { printf '%s\n' "$*"; }

fetch() {
  local command
  if hash curl 2>/dev/null; then
    set +e
    command="curl --fail -L $1"
    curl --compressed --fail -L "$1"
    rc=$?
    set -e
  else
    if hash wget 2>/dev/null; then
      set +e
      command="wget -O- -q $1"
      wget -O- -q "$1"
      rc=$?
      set -e
    else
      error "No HTTP download program (curl, wget) found…"
      exit 1
    fi
  fi

  if [ $rc -ne 0 ]; then
    error "Command failed (exit code $rc): ${command}"
    exit $rc
  fi
}

get_latest_release() {
  fetch "https://api.github.com/repos/sammaji/markdown-preview.nvim/releases/latest" |
    grep '"tag_name":' |
    sed -E 's/.*"([^"]+)".*/\1/'
}

# version of the plugin checkout this script lives in, so a bare ./install.sh
# downloads the binary the plugin expects rather than the newest release
get_plugin_version() {
  [ -f ../Cargo.toml ] || return 1
  sed -nE 's/^version[[:space:]]*=[[:space:]]*"([^"]+)".*/\1/p' ../Cargo.toml | head -n 1
}

if [ $# -eq 0 ]; then
  version=$(get_plugin_version || true)
  if [ -n "${version:-}" ]; then
    tag="v${version}"
    info "Installing the binary for plugin version ${version}."
  else
    info "Fetching latest release."
    tag=$(get_latest_release)
  fi
else
  tag=$1
fi

[[ $tag =~ ^v[0-9]+\.[0-9]+\.[0-9]+([.-][a-zA-Z0-9.-]+)?$ ]] || exit 1

download() {
  local archive=$1 binary=${1%.tar.gz} expected actual
  local url="https://github.com/sammaji/markdown-preview.nvim/releases/download/$tag"
  mkdir -p bin
  tmp=$(mktemp -d bin/.install.XXXXXXXX)
  trap 'rm -rf "$tmp"' EXIT
  info "Downloading binary from $url/$archive"
  fetch "$url/$archive" > "$tmp/archive"
  if [[ $tag == v0.3.1 ]]; then
    cp v0.3.1.sha256 "$tmp/checksums"
  else
    fetch "$url/SHA256SUMS" > "$tmp/checksums"
  fi
  expected=$(awk -v file="$archive" '$2 == file {print $1}' "$tmp/checksums")
  if command -v sha256sum >/dev/null; then
    actual=$(sha256sum "$tmp/archive")
  elif command -v sha256 >/dev/null; then
    actual=$(sha256 -q "$tmp/archive")
  else
    actual=$(shasum -a 256 "$tmp/archive")
  fi
  if [[ ! $expected =~ ^[0-9a-f]{64}$ || $expected != "${actual%% *}" ]]; then
    error "Checksum verification failed for $archive"
    exit 1
  fi
  tar -xOzf "$tmp/archive" "$binary" > "$tmp/$binary"
  test -s "$tmp/$binary"
  chmod 755 "$tmp/$binary"
  mv -f "$tmp/$binary" "bin/$binary"
}

arch=$(uname -sm)
case "${arch}" in
  "Linux x86_64") download markdown-preview-linux.tar.gz ;;
  "Linux aarch64" | "Linux arm64") download markdown-preview-linux-arm64.tar.gz ;;
  "Darwin x86_64") download markdown-preview-macos.tar.gz ;;
  "Darwin arm64") download markdown-preview-macos-arm64.tar.gz ;;
  "FreeBSD amd64") download markdown-preview-freebsd.tar.gz ;;
  *)
    error "No pre-built binary available for ${arch}. Build it with \`cargo build --release\` in the plugin directory."
    exit 1
    ;;
esac
