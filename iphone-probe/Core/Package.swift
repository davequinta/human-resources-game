// swift-tools-version:5.9
import PackageDescription

// Only for testing the logic without an iPhone: `cd Core && swift test`.
// The app doesn't use this package, it compiles the same files directly.
let package = Package(
    name: "BeatCore",
    targets: [
        .target(name: "BeatCore"),
        .testTarget(name: "BeatCoreTests", dependencies: ["BeatCore"]),
    ]
)
