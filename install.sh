#!/usr/bin/env bash
set -euo pipefail
cd -- "$(dirname -- "$0")"
case "${1:-install}" in
  install|--build) ;;
  *) echo 'Usage: ./install.sh [--build]' >&2; exit 2 ;;
esac
uuid=clipy@local
version=$(python3 -c 'import json; print(json.load(open("extension/metadata.json"))["version"])')
mkdir -p dist
tmp=$(mktemp -d)
trap 'rm -rf -- "$tmp"' EXIT
mkdir -p "$tmp/package/schemas"
cp LICENSE extension/{metadata.json,extension.js} "$tmp/package/"
if [[ -f extension/prefs.js ]]; then cp extension/prefs.js "$tmp/package/"; fi
cp extension/schemas/*.gschema.xml "$tmp/package/schemas/"
glib-compile-schemas --strict "$tmp/package/schemas"
(cd "$tmp/package" && zip -qr ../bundle.zip .)
bundle="dist/clipy-linux-v$version.shell-extension.zip"
mv "$tmp/bundle.zip" "$bundle"
echo "Built $bundle"
[[ ${1:-install} == --build ]] && exit 0
if (( EUID == 0 )); then echo 'Run as your desktop user without sudo.' >&2; exit 1; fi
command -v gnome-extensions >/dev/null
shell_version=$(LC_ALL=C gnome-shell --version)
[[ $shell_version =~ [[:space:]]50([.]|$) ]] || { echo "Requires GNOME Shell 50. Found $shell_version" >&2; exit 1; }
gnome-extensions install --force "$bundle"
if ! gnome-extensions enable "$uuid" 2>/dev/null; then
    echo 'After signing in again run: gnome-extensions enable clipy@local'
fi
echo 'Installed. Sign out and back in to load updated code.'
