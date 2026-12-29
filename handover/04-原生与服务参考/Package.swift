// swift-tools-version: 5.9
import PackageDescription
let package = Package(name: "TunedCore", platforms: [.macOS(.v13), .iOS(.v17)], products: [.library(name: "TunedCore", targets: ["TunedCore"])], targets: [.target(name: "TunedCore", path: "ios/Tuned/Core"), .testTarget(name: "TunedCoreTests", dependencies: ["TunedCore"], path: "Tests/TunedCoreTests")])
