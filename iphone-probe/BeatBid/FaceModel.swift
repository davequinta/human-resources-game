import Foundation
import Observation

@MainActor
@Observable
final class FaceModel {
    private(set) var mode: ProbeMode = .presage
    private(set) var isRunning = false
    private(set) var isStarting = false
    private(set) var hint: String?
    private(set) var failure: String?
    /// nil while it's looking for the face.
    private(set) var step: FaceStep?
    private(set) var progress = 0.0

    private(set) var checks: [Check] = []
    private(set) var verdict = Verdict.measuring
    private(set) var report: String?
    private(set) var recording: URL?

    @ObservationIgnored private var test: FaceTest?
    @ObservationIgnored private var feed: Feed?
    @ObservationIgnored private var clock: Task<Void, Never>?
    @ObservationIgnored private var startedAt = 0.0
    @ObservationIgnored private var lastFaceAt: Double?
    @ObservationIgnored private var faceStreak = 0
    @ObservationIgnored private var unstable = 0
    @ObservationIgnored private var rows: [String] = []
    @ObservationIgnored private let sound = BeatSound()

    private var now: Double { Date().timeIntervalSince1970 }

    func start(_ mode: ProbeMode) async {
        guard !isRunning, !isStarting else { return }
        isStarting = true
        defer { isStarting = false }

        self.mode = mode
        hint = nil
        failure = nil
        step = nil
        progress = 0
        checks = []
        verdict = .measuring
        report = nil
        recording = nil
        test = nil
        lastFaceAt = nil
        faceStreak = 0
        unstable = 0
        rows = [(["step", "arrival_s"] + Face.allCases.map(\.name) + ["mouth", "brows", "mouth_width", "mouth_corners"])
            .joined(separator: ",")]
        sound.prepare()

        let feed: Feed
        if mode == .presage {
            feed = PresageFeed(kind: .faces)
        } else {
            let simulated = SimulatedFeed(kind: .faces)
            simulated.currentStep = { [weak self] in
                guard let self, let test = self.test else { return nil }
                return (test.step, self.now - test.stepStart)
            }
            feed = simulated
        }
        feed.onFace = { [weak self] in self?.receive($0) }
        feed.onFaceVisible = { [weak self] in self?.test?.setFaceVisible($0) }
        feed.onHint = { [weak self] in self?.hint = $0 }
        feed.onFailure = { [weak self] message in
            Task { @MainActor [weak self] in
                await self?.stop()
                self?.failure = message
            }
        }
        self.feed = feed

        do {
            try await feed.start()
            startedAt = now
            isRunning = true
            clock = Task { [weak self] in
                while !Task.isCancelled {
                    try? await Task.sleep(nanoseconds: 50_000_000)
                    guard !Task.isCancelled else { return }
                    await self?.tick()
                }
            }
        } catch {
            self.feed = nil
            failure = error.localizedDescription
        }
    }

    /// Cancels. A half-finished test leaves no result, so nobody decides based on it.
    func stop() async {
        guard isRunning else { return }
        isRunning = false
        clock?.cancel()
        clock = nil
        step = nil
        test = nil
        await feed?.stop()
        feed = nil
    }

    func answer(_ moved: Bool) {
        test?.answer(moved, now: now)
        showStep()
    }

    private func receive(_ reading: FaceReading) {
        guard let scores = reading.scores else {
            unstable += 1
            return
        }
        let arrival = now
        faceStreak = arrival - (lastFaceAt ?? 0) < 0.5 ? faceStreak + 1 : 1
        lastFaceAt = arrival

        guard test != nil else {
            // Starts only once the face arrives steadily, not on the first reading.
            if faceStreak >= 20 {
                let turn = UserDefaults.standard.integer(forKey: "scenes")
                UserDefaults.standard.set(turn + 1, forKey: "scenes")
                test = FaceTest(startedAt: arrival, scenes: Prompt.sets[turn % Prompt.sets.count])
                showStep()
            }
            return
        }
        let sample = FaceSample(arrivedAt: arrival, scores: scores, shape: reading.shape)
        test?.add(sample, cameraTime: reading.cameraTime, points: reading.points)
        let numbers = sample.channels.map { $0.map { String(format: "%.3f", $0) } ?? "" }
        rows.append(([String(test?.index ?? 0), String(format: "%.3f", arrival - startedAt)] + numbers).joined(separator: ","))
    }

    private func tick() async {
        guard isRunning else { return }
        let silence = now - (lastFaceAt ?? startedAt)
        guard var running = test else {
            if silence > 20 { await fail("No faces are arriving from Presage. Check the light and that your face is visible.") }
            return
        }
        let before = running.index
        running.tick(now: now)
        test = running

        if running.isFinished {
            finish(running)
            await stop()
            return
        }
        if running.index != before { showStep() }

        switch running.step.kind {
        case .cover, .uncover: break
        default:
            // Without this, a Presage dropout would read as "doesn't recognize your face".
            if silence > 6 { await fail("Presage stopped sending faces halfway through the test. Run it again.") }
        }
    }

    private func fail(_ message: String) async {
        await stop()
        failure = message
    }

    private func showStep() {
        guard let test, !test.isFinished else { return }
        step = test.step
        progress = test.progress
        if test.step.playsSound { sound.playAlert() }
    }

    private func finish(_ test: FaceTest) {
        checks = test.checks()
        verdict = test.verdict()
        report = test.report(simulated: mode == .simulated) + "\nUnstable readings discarded: \(unstable)"
        let name = mode == .simulated ? "expressions-SIMULATED.csv" : "expressions-test.csv"
        let url = FileManager.default.temporaryDirectory.appendingPathComponent(name)
        do {
            try rows.joined(separator: "\n").write(to: url, atomically: true, encoding: .utf8)
            recording = url
        } catch {
            recording = nil
        }
    }
}
