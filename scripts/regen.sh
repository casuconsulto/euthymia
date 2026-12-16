#!/bin/sh
# regenerate bacchus artifacts from declarations/euthymia.json and re-vendor
# the js driver. the declaration is the only authored vocabulary; everything
# in generated/ is derived. requires go and a bacchus-nauer checkout.
set -eu
cd "$(dirname "$0")/.."
BACCHUS_SRC="${BACCHUS_SRC:-$HOME/workspace/bacchus-nauer}"
GO="${GO:-go}"
command -v "$GO" >/dev/null 2>&1 || GO="$HOME/workspace/tools/go1.27.5/bin/go"
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
(cd "$BACCHUS_SRC" && "$GO" build -o "$tmp/bacchus" ./cmd/bacchus)
"$tmp/bacchus" validate declarations/euthymia.json
"$tmp/bacchus" generate declarations/euthymia.json generated/euthymia
"$tmp/bacchus" check declarations/euthymia.json generated/euthymia
{ echo '// vendored from bacchus-nauer drivers/js/bacchus-driver.mjs (ozmos343/bacchus-nauer),'
  echo '// generic editor-services runtime: diagnostics, continuations, docs-at-caret, rename.'
  echo '// do not edit here; fix upstream and re-vendor. see scripts/regen.sh.'
  cat "$BACCHUS_SRC/drivers/js/bacchus-driver.mjs"
} > vendor/bacchus-driver.mjs
echo "regen ok"
