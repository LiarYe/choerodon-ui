#!/bin/sh

# 任一步构建或校验失败时停止，并把失败状态返回给 npm。
set -e

# test-all-skip 仍构建并校验发布产物，只跳过 lint、独立类型检查、MobX 和 Jest。
skip=false
if [ "$1" = '--skip' ]; then
  skip=true
  shift
  if [ "$#" -ne 0 ]; then
    echo 'test-all-skip takes no Jest arguments.' >&2
    exit 1
  fi
fi

# 只向各 Jest 入口透传运行参数，避免筛选用例、更新快照或覆盖报告。
check_jest_options() {
  while [ "$#" -ne 0 ]; do
    case "$1" in
      --ci|--runInBand|-i|--verbose|--silent|--detectOpenHandles|--no-cache) ;;
      --maxWorkers=*|--testTimeout=*)
        is_positive_number "${1#*=}" || return 1 ;;
      --maxWorkers|-w|--testTimeout)
        is_positive_number "$2" || return 1
        shift ;;
      *) echo "Unsupported option for the full gate: $1. Use npm test for filters or npm run test:coverage for reports." >&2
        return 1 ;;
    esac
    shift
  done
}

is_positive_number() {
  case "${1%\%}" in
    ''|0|*[!0-9]*) echo "Expected a positive number, got '$1'." >&2; return 1 ;;
  esac
}

check_jest_options "$@"

# 完整门禁先检查源码和测试，类型检查不在源码旁生成 JS。
if [ "$skip" = false ]; then
  npm run lint
  npm run typecheck
  npm run test:mobx-source
fi

# 构建并检查 UMD/CSS 和各模块目录，再生成发布入口。
npm run dist
node ./tests/published/dist.check.js
npm run compile
node ./tests/published/lib.check.js
node ./scripts/prepub

# 验证 UMD 的加载方式、Less 和 npm 实际收录的文件。此处不会发布。
node ./tools/tests/dist-contract.test.js
npm run verify:package

# 完整门禁再运行发布产物测试及全部源码 DOM 和 Node 测试。
if [ "$skip" = false ]; then
  npm test -- --target=dist "$@"
  npm test -- --target=es "$@"
  npm test -- --target=lib "$@"
  npm test -- --target=all "$@"
fi

