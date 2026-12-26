import Foundation

enum PresageKey {
    /// Comes from Config/Secrets.xcconfig, which git ignores.
    static var value: String? {
        let raw = Bundle.main.object(forInfoDictionaryKey: "PRESAGE_API_KEY") as? String ?? ""
        let key = raw.trimmingCharacters(in: .whitespacesAndNewlines)
        return key.isEmpty || key == "PASTE_YOUR_KEY_HERE" || key == "PEGA_TU_KEY_AQUI" ? nil : key
    }
}

#if canImport(SmartSpectra)
import Observation
import SmartSpectra

@MainActor
final class PresageFeed: Feed {
    var onSamples: (([PulseSample]) -> Void)?
    var onRate: ((Double, Double, Bool) -> Void)?
    var onFace: ((FaceReading) -> Void)?
    var onFaceVisible: ((Bool) -> Void)?
    var onHint: ((String?) -> Void)?
    var onFailure: ((String) -> Void)?

    private let kind: FeedKind
    private let sdk = SmartSpectraSDK.shared
    private var isActive = false
    private var hasRun = false
    private var lastSampleStamp: Int64 = 0
    private var lastRateStamp: Int64 = 0
    private var lastFaceStamp: Int64 = 0
    private var landmarks: (stamp: Int64, count: Int, shape: FaceShape?) = (0, 0, nil)

    init(kind: FeedKind) {
        self.kind = kind
    }

    func start() async throws {
        guard let key = PresageKey.value else {
            throw FeedError(errorDescription: "Your API key is missing in Config/Secrets.xcconfig.")
        }
        sdk.config.apiKey = key
        // Only what each test uses, so the phone isn't loaded more than needed.
        sdk.config.requestedMetrics = kind == .beats
            ? [.pulseRate, .arterialPressureTrace]
            : [.expressions, .faceLandmarks]
        sdk.config.imageOutputEnabled = true
        sdk.config.enableTelemetry = false

        // Leftovers from the previous run don't count for this one.
        lastSampleStamp = sdk.metrics?.cardio.arterialPressureTrace.last?.timestamp ?? 0
        lastRateStamp = sdk.metrics?.cardio.pulseRate.last?.timestamp ?? 0
        lastFaceStamp = sdk.metrics?.face.expression.last?.timestamp ?? 0
        landmarks = (sdk.metrics?.face.landmarks.last?.timestamp ?? 0, 0, nil)
        hasRun = false
        isActive = true
        watch()
        do {
            try await sdk.start()
        } catch {
            isActive = false
            throw FeedError(errorDescription: Self.explain(error))
        }
    }

    func stop() async {
        isActive = false
        try? await sdk.stop()
    }

    /// An Observation notification only fires once, so it gets set up again.
    private func watch() {
        guard isActive else { return }
        withObservationTracking {
            _ = sdk.metrics
            _ = sdk.validationStatus
            _ = sdk.error
            _ = sdk.processingStatus
        } onChange: { [weak self] in
            Task { @MainActor [weak self] in
                guard let self, self.isActive else { return }
                self.watch()
                self.read()
            }
        }
    }

    private func read() {
        let status = sdk.processingStatus
        if status == .running { hasRun = true }
        if let error = sdk.error, status == .error || (hasRun && status == .idle) {
            isActive = false
            onFailure?(Self.explain(error))
            return
        }
        if let validation = sdk.validationStatus {
            onHint?(validation.code == .ok ? nil : validation.hint)
            onFaceVisible?(validation.code != .noFaceFound)
        }
        guard let metrics = sdk.metrics else { return }
        switch kind {
        case .beats: readBeats(metrics)
        case .faces: readFaces(metrics)
        }
    }

    private func readBeats(_ metrics: Metrics) {

        // Each delivery brings only what's new. The timestamp avoids repeating samples.
        let fresh = metrics.cardio.arterialPressureTrace.filter { $0.timestamp > lastSampleStamp }
        if let last = fresh.last {
            lastSampleStamp = last.timestamp
            onSamples?(fresh.map {
                PulseSample(
                    time: Double($0.timestamp) / 1_000_000,
                    value: Double($0.value),
                    confidence: Double($0.confidence),
                    usable: $0.stable
                )
            })
        }
        if let rate = metrics.cardio.pulseRate.last, rate.timestamp > lastRateStamp {
            lastRateStamp = rate.timestamp
            onRate?(Double(rate.value), Double(rate.confidence), rate.stable)
        }
    }

    private func readFaces(_ metrics: Metrics) {
        if let latest = metrics.face.landmarks.last, latest.timestamp > landmarks.stamp {
            let points = latest.value.map { FacePoint(x: Double($0.x), y: Double($0.y)) }
            landmarks = (latest.timestamp, points.count, latest.stable ? FaceShape(points: points) : nil)
        }
        for expression in metrics.face.expression where expression.timestamp > lastFaceStamp {
            lastFaceStamp = expression.timestamp
            var scores = Array(repeating: 0.0, count: Face.allCases.count)
            for score in expression.scores {
                if let face = Face(rawValue: score.type.rawValue) {
                    scores[face.rawValue - 1] = Double(score.confidence)
                }
            }
            // The points arrive separately. If they're old, they don't belong to this face.
            let isFresh = abs(expression.timestamp - landmarks.stamp) < 200_000
            onFace?(FaceReading(
                scores: expression.stable && !expression.scores.isEmpty ? scores : nil,
                shape: isFresh ? landmarks.shape : nil,
                points: landmarks.count,
                cameraTime: Double(expression.timestamp) / 1_000_000
            ))
        }
    }

    private static func explain(_ error: Error) -> String {
        guard let error = error as? SmartSpectraError else { return error.localizedDescription }
        switch error.code {
        case .authenticationFailed:
            return "Presage rejected the API key. Check that it's complete and active."
        case .creditExhausted:
            return "Your Presage account is out of credits."
        case .metricNotAuthorized:
            return "Your Presage plan doesn't include what this test asks for."
        case .networkError:
            return "Can't connect to Presage. Check the iPhone's internet."
        case .inputUnavailable:
            return "Couldn't use the camera. Check the permission in Settings."
        case .sustainedLowFrameRate:
            return "The camera is too slow. Find more light and close other apps."
        default:
            return "\(error.message) (\(error.code))"
        }
    }
}
#else
/// Only used if you remove the Presage package from the project.
@MainActor
final class PresageFeed: Feed {
    var onSamples: (([PulseSample]) -> Void)?
    var onRate: ((Double, Double, Bool) -> Void)?
    var onFace: ((FaceReading) -> Void)?
    var onFaceVisible: ((Bool) -> Void)?
    var onHint: ((String?) -> Void)?
    var onFailure: ((String) -> Void)?
    init(kind: FeedKind) {}
    func start() async throws {
        throw FeedError(errorDescription: "The project doesn't have the SmartSpectra package.")
    }
    func stop() async {}
}
#endif
