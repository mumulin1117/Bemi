#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
mkdir -p checks/module-cache
swiftc -frontend -parse ios/Tuned/*.swift ios/Tuned/Core/*.swift ios/Tuned/Views/*.swift ios/Tuned/Audio/*.swift ios/Tuned/Networking/*.swift
swiftc -typecheck -module-cache-path "$PWD/checks/module-cache" ios/Tuned/Core/*.swift ios/Tuned/Networking/*.swift
swiftc -module-cache-path "$PWD/checks/module-cache" ios/Tuned/Core/*.swift scripts/CoreSmoke.swift -o checks/core-smoke
checks/core-smoke
swiftc -module-cache-path "$PWD/checks/module-cache" ios/Tuned/Core/*.swift ios/Tuned/Networking/APIClient.swift ios/Tuned/Networking/VoiceSocket.swift scripts/NativeNetworkSmoke.swift -o checks/native-network-smoke
node server/test/native-runner.mjs "$PWD/checks/native-network-smoke"
plutil -lint ios/Tuned.xcodeproj/project.pbxproj ios/Tuned/Info-Debug.plist ios/Tuned/Info-Release.plist ios/Tuned/Resources/PrivacyInfo.xcprivacy
