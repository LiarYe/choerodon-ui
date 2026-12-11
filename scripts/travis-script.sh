#!/bin/bash

set -x
set -e

if [ "$TEST_TYPE" = lint ]; then
  npm run lint
elif [ "$TEST_TYPE" = test:dist ]; then
  npm run dist
  node ./tests/dekko/dist.test.js
  LIB_DIR=dist npm test -- -w 2
elif [ "$TEST_TYPE" = test:lib ]; then
  npm run compile
  node ./tests/dekko/lib.test.js
  LIB_DIR=lib npm test -- -w 2
elif [ "$TEST_TYPE" = test:es ]; then
  npm run compile
  LIB_DIR=es npm test -- -w 2
elif [ "$TEST_TYPE" = test:dom ]; then
  npm --prefix tests-react19 ci --strict-peer-deps
  npm --prefix tests-react19 test
  npm --prefix tests-react19 run preview:build
  npm test -- -w 2 --coverage
  bash <(curl -s https://codecov.io/bash)
elif [ "$TEST_TYPE" = site:build ]; then
  npm run install:site-new
  npm --prefix site-new run check
  npm --prefix site-new run check -- --docs
  npm run site
elif [ "$TEST_TYPE" = test:node ]; then
  npm run test-node -- -w 2
fi
