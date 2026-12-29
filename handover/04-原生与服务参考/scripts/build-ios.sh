#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
if ! xcrun --sdk iphoneos --show-sdk-path >/dev/null 2>&1; then
  echo 'A full Xcode installation with the iOS SDK is required. Select it in Xcode > Settings > Locations > Command Line Tools.' >&2
  exit 2
fi
xcodebuild -project ios/Tuned.xcodeproj -scheme Tuned -configuration Debug -destination 'generic/platform=iOS Simulator' -derivedDataPath "$PWD/DerivedData" CODE_SIGNING_ALLOWED=NO build
