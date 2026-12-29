#!/bin/bash
# 验收脚本依赖已经启动的本机 coturn 和 49317 服务，不读取真实账户或支付配置。
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p .artifacts/evidence
export TURN_KEY_FILE="${BEMI_HOME:-$HOME/.bemi}/turn.key"
export TURN_URL=turn:127.0.0.1:3498
npm run build | tee .artifacts/web.log
npm run check | tee .artifacts/check.log
npm test 2>&1 | tee .artifacts/tests-full.log
node tests/audio.mjs | tee .artifacts/audio.log
node tests/relay.mjs | tee .artifacts/av.log
node tests/screens.mjs | tee .artifacts/screens.log
node tests/two-users.mjs | tee .artifacts/pair.log
node tests/language.mjs | tee .artifacts/language.log
node scripts/compare.mjs | tee .artifacts/compare.log
