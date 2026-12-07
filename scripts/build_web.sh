#!/usr/bin/env bash
# Builds dist/ for any static host (Netlify Drop, etc.). Does not upload anything.
set -euo pipefail
cd "$(dirname "$0")/.."
npx expo export -p web --output-dir dist --clear
# Some hosts skip folders named node_modules, which would lose the icon fonts.
if [ -d dist/assets/node_modules ]; then
  mv dist/assets/node_modules dist/assets/vendor
  find dist/_expo -name '*.js' -exec perl -pi -e 's#/assets/node_modules/#/assets/vendor/#g' {} +
fi
# Send direct links such as /results to the app.
echo '/* /index.html 200' > dist/_redirects
