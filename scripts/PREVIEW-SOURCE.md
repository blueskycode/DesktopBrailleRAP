# Build this BrailleRAP preview

This archive contains the editor source, npm dependency lock, and corresponding
Liblouisreact and Liblouis source and tables used for this preview. See
`WASM-SOURCE.txt` for the upstream revisions and the included licence files.

Use Node.js 20.19.6, npm 10.8.2, CMake, Ninja, and Emscripten 3.1.45. From
the extracted `editor-source` directory, with Emscripten active, run:

```sh
bash scripts/build-preview-wasm.sh
npm ci --no-audit
PUBLIC_URL=/braillerap-editor/preview REACT_APP_PREVIEW=true GENERATE_SOURCEMAP=false \
  REACT_APP_VERSION="$(node -p 'require("./package.json").version')" \
  CI=false npm run build:browser
```

The output is in `build/`. For the published build, set `REACT_APP_SOURCE_URL`
to `source/` followed by the downloaded archive's filename when running the
last command. To serve the build at a different path, set `PUBLIC_URL` to that
path and use the corresponding HTTP directory.
