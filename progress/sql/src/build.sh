set -e
node_modules/.bin/esbuild editor.js worker.js grade.js --bundle --format=esm --minify --outdir=.. --external:node:*
cp node_modules/@electric-sql/pglite/dist/*.wasm node_modules/@electric-sql/pglite/dist/pglite.data ..
