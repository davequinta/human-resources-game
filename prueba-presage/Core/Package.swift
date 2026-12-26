// swift-tools-version:5.9
import PackageDescription

// Solo para probar la lógica sin iPhone: `cd Core && swift test`.
// La app no usa este paquete, compila los mismos archivos directamente.
let package = Package(
    name: "BeatCore",
    targets: [
        .target(name: "BeatCore"),
        .testTarget(name: "BeatCoreTests", dependencies: ["BeatCore"]),
    ]
)
