import Foundation

/// Where the data comes from: Presage or the simulation. Both deliver the same thing,
/// so the screen and the measurements don't know which one is running.
@MainActor
protocol Feed: AnyObject {
    var onSamples: (([PulseSample]) -> Void)? { get set }
    var onRate: ((_ bpm: Double, _ confidence: Double, _ stable: Bool) -> Void)? { get set }
    var onFace: ((FaceReading) -> Void)? { get set }
    var onFaceVisible: ((Bool) -> Void)? { get set }
    var onHint: ((String?) -> Void)? { get set }
    var onFailure: ((String) -> Void)? { get set }
    func start() async throws
    func stop() async
}

enum FeedKind {
    case beats
    case faces
}

struct FaceReading {
    /// nil if Presage marked that reading as unstable.
    var scores: [Double]?
    var shape: FaceShape?
    var points: Int
    var cameraTime: Double
}

struct FeedError: LocalizedError {
    var errorDescription: String?
}

/// Made-up data, to see the screen without a camera or API key.
@MainActor
final class SimulatedFeed: Feed {
    var onSamples: (([PulseSample]) -> Void)?
    var onRate: ((Double, Double, Bool) -> Void)?
    var onFace: ((FaceReading) -> Void)?
    var onFaceVisible: ((Bool) -> Void)?
    var onHint: ((String?) -> Void)?
    var onFailure: ((String) -> Void)?

    /// In the face test, the current step and its elapsed time, to act it out.
    var currentStep: (() -> (step: FaceStep, elapsed: Double)?)?

    private let kind: FeedKind
    private var loop: Task<Void, Never>?

    init(kind: FeedKind) {
        self.kind = kind
    }

    func start() async throws {
        switch kind {
        case .beats: startBeats()
        case .faces: startFaces()
        }
    }

    private func startBeats() {
        loop = Task { [weak self] in
            let startedAt = Date().timeIntervalSince1970
            var pulse = SyntheticPulse(startTime: startedAt)
            var nextRate = startedAt + 12
            while !Task.isCancelled {
                try? await Task.sleep(nanoseconds: 100_000_000)
                guard let self, !Task.isCancelled else { return }
                let now = Date().timeIntervalSince1970
                // Rises and falls slowly, to see how the price reacts.
                pulse.bpm = 72 + 14 * sin((now - startedAt) / 15)
                self.onSamples?(pulse.samples(until: now - 0.3))
                if now >= nextRate {
                    nextRate = now + 1
                    self.onRate?(pulse.bpm, 90, true)
                }
            }
        }
    }

    private func startFaces() {
        loop = Task { [weak self] in
            var face = SyntheticFace()
            while !Task.isCancelled {
                try? await Task.sleep(nanoseconds: 33_000_000)
                guard let self, !Task.isCancelled else { return }
                let now = Date().timeIntervalSince1970
                let current = self.currentStep?()
                let late = (current?.elapsed ?? 0) > 0.4
                var showing = Face.neutral
                var amount = 0.0
                var hidden = false
                switch current?.step.kind {
                case .pose(let target, let soft) where late:
                    showing = target
                    amount = soft ? 0.35 : 1
                case .punchline(let scene) where late:
                    showing = .happy
                    amount = scene == 0 || scene == 3 ? 0 : 0.4
                case .cover: hidden = late
                case .uncover: hidden = !late
                default: break
                }
                let made = face.sample(at: now, showing: showing, amount: amount)
                if !hidden {
                    self.onFace?(FaceReading(scores: made.sample.scores, shape: made.sample.shape,
                                             points: made.points.count, cameraTime: now - 0.2))
                }
            }
        }
    }

    func stop() async {
        loop?.cancel()
        loop = nil
    }
}
