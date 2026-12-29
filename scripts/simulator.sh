#!/bin/bash
set -eu
cd "$(dirname "$0")/.."
for model in 15 SE; do
  device=$(cat ".artifacts/sim$model")
  xcrun simctl list devices | grep -F "Bemi $model QA ($device)" || exit 1
  xcrun simctl bootstatus "$device" -b >/dev/null
  xcrun simctl install "$device" .artifacts/DerivedData/Build/Products/Debug-iphonesimulator/Bemi.app
  xcrun simctl launch --terminate-running-process "$device" com.zww.app.cn.com -AppleLanguages '(id,en)' -AppleLocale id_ID
done
sleep 4
for model in 15 SE; do
  xcrun simctl io "$(cat ".artifacts/sim$model")" screenshot ".artifacts/evidence/sim-$model.png"
done
