#!/bin/sh
# 开发机专用，邮件落在当前用户的本地目录。
set -eu
export LOCAL_MAIL=1
export TURN_KEY_FILE="${BEMI_HOME:-$HOME/.bemi}/turn.key"
export TURN_URL="turn:127.0.0.1:3498?transport=udp,turn:127.0.0.1:3498?transport=tcp"
if [ ! -s "$TURN_KEY_FILE" ]; then
  echo '请先运行 scripts/turn.sh' >&2
  exit 1
fi
exec node Service/server.mjs
