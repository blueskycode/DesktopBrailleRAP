#!/usr/bin/env bash
set -euo pipefail

# Run from the unpacked editor source with Emscripten 3.1.45 active.
vendor=vendor/liblouisreact
louis="$vendor/liblouis/liblouis"

# These are the Liblouis 3.37.0 configuration values used for the UCS-4 build.
# The pinned C source also uses bool without including its C99 header.
cat > "$louis/config.h" <<'EOF'
#include <stdbool.h>
#define PACKAGE_VERSION "3.37.0"
#define WIDECHARS_ARE_UCS4 1
EOF
sed 's/@WIDECHAR_TYPE@/unsigned int/' "$louis/liblouis.h.in" > "$louis/liblouis.h"

# Keep the loader's asset URL under the editor's control when bundled by CRA.
emcmake cmake -G Ninja -S "$vendor" -B "$vendor/build" \
    -DCMAKE_EXE_LINKER_FLAGS="-s USE_ES6_IMPORT_META=0"
cmake --build "$vendor/build" --parallel 4
cp "$vendor/build/liblouisreact.mjs" src/
cp "$vendor/build/liblouisreact.wasm" public/
