#!/usr/bin/env bash
set -euo pipefail

addon_dir="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
output_path="${1:-$addon_dir/folder-aliases.xpi}"
output_dir="$(dirname "$output_path")"
mkdir -p "$output_dir"
(cd "$addon_dir" && zip -q -r -FS "$output_path" \
  manifest.json background.js options.html options.css options.js README.md api)
