#!/bin/sh
# Concatenate sources into one self-contained page (index.html).
cd "$(dirname "$0")"
{
  cat src/head.html
  echo '<script type="module">'
  cat src/core.js src/world.js src/plants.js src/entities.js src/game.js
  echo '</script>'
} > index.html
cat src/core.js src/world.js src/plants.js src/entities.js src/game.js > "${CHECK_OUT:-/dev/null}"
