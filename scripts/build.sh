#!/bin/bash
set -eu
cd "$(dirname "$0")/.."
mkdir -p .artifacts
npm run build
common=(-project iOS/Bemi.xcodeproj -scheme Bemi -configuration Debug -derivedDataPath "$PWD/.artifacts/DerivedData" CURRENT_PROJECT_VERSION="$(date +%s)")
if [[ -n "${BEMI_SERVICE:-}" ]]; then
  common+=("BEMI_SERVICE=$BEMI_SERVICE")
fi
xcodebuild "${common[@]}" -destination 'generic/platform=iOS Simulator' CODE_SIGNING_ALLOWED=NO build > .artifacts/simulator.log 2>&1
xcodebuild "${common[@]}" -destination 'generic/platform=iOS' build > .artifacts/device.log 2>&1
mkdir -p .artifacts/Payload
app=.artifacts/DerivedData/Build/Products/Debug-iphoneos/Bemi.app
codesign --verify --deep --strict "$app"
ditto "$app" .artifacts/Payload/Bemi.app
(cd .artifacts && ditto -c -k --keepParent Payload Bemi.ipa && shasum -a 256 Bemi.ipa)
