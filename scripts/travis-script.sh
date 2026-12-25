#!/bin/bash

set -x
set -e

if [ "$TEST_TYPE" = lint ]; then
  npm run lint
  npm run typecheck
elif [ "$TEST_TYPE" = test:dist ]; then
  npm run dist
  node ./tests/published/dist.check.js
  npm test -- --target=dist -w 2
elif [ "$TEST_TYPE" = test:lib ]; then
  npm run compile
  node ./tests/published/lib.check.js
  npm test -- --target=lib -w 2
elif [ "$TEST_TYPE" = test:es ]; then
  npm run compile
  npm test -- --target=es -w 2
elif [ "$TEST_TYPE" = test:dom ]; then
  npm run test:coverage -- --maxWorkers=2
  bash <(curl -s https://codecov.io/bash)
elif [ "$TEST_TYPE" = site:build ]; then
  npm run install:site-new
  npm --prefix site-new run check
  npm --prefix site-new run check -- --docs
  npm run site
else
  echo "Unknown TEST_TYPE: $TEST_TYPE" >&2
  exit 1
fi
