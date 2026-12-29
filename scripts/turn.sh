#!/bin/sh
# 只绑定本机。仅为同机双端测试允许回环地址，公网部署不能使用这份配置。
set -eu
umask 077
home="${BEMI_HOME:-$HOME/.bemi}"
mkdir -p "$home"
if [ ! -s "$home/turn.key" ]; then
  openssl rand -hex 32 > "$home/turn.key"
fi
cat > "$home/turn.conf" <<CONFIG
realm=bemi.local
listening-ip=127.0.0.1
relay-ip=127.0.0.1
listening-port=3498
min-port=51120
max-port=51220
no-cli
no-tls
no-dtls
no-multicast-peers
allow-loopback-peers
use-auth-secret
static-auth-secret=$(cat "$home/turn.key")
userdb=$home/turn.sqlite
pidfile=$home/turn.pid
log-file=stdout
CONFIG
exec "${TURNSERVER:-turnserver}" -c "$home/turn.conf"
