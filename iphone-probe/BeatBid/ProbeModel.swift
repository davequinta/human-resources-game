import Foundation
import Observation

enum ProbeMode {
    case presage
    case simulated
}

@MainActor
@Observable
final class ProbeModel {
    private(set) var mode: ProbeMode = .presage
    private(set) var isRunning = false
    private(set) var isStarting = false
    private(set) var hint: String?
    private(set) var failure: String?

    private(set) var bpm: Double?
    private(set) var confidence = 0.0
    private(set) var trace: [PulseSample] = []
    private(set) var beatMarks: [Double] = []
    private(set) var beatCount = 0
    private(set) var price = AuctionPrice()

    private(set) var checks: [Check] = []
    private(set) var verdict = Verdict.measuring
    private(set) var tapCount = 0
    private(set) var restingRate: Double?
    private(set) var report: String?
    private(set) var recording: URL?

    /// In the blind test you can't hear or see the detected beat: the
    /// person would end up tapping along with the app and not with their heart.
    var isTapping = false

    @ObservationIgnored private var stats = ProbeStats(startedAt: 0)
    @ObservationIgnored private var detector = BeatDetector()
    @ObservationIgnored private var feed: Feed?
    @ObservationIgnored private var refresh: Task<Void, Never>?
    @ObservationIgnored private var rows: [String] = []
    @ObservationIgnored private let sound = BeatSound()

    private var now: Double { Date().timeIntervalSince1970 }

    // MARK: Start and stop

    func start(_ mode: ProbeMode) async {
        guard !isRunning, !isStarting else { return }
        isStarting = true
        defer { isStarting = false }

        self.mode = mode
        failure = nil
        hint = nil
        bpm = nil
        confidence = 0
        trace = []
        beatMarks = []
        beatCount = 0
        price = AuctionPrice()
        tapCount = 0
        restingRate = nil
        report = nil
        recording = nil
        rows = ["type,time_s,arrival_s,value,confidence,usable"]
        detector = BeatDetector()
        stats = ProbeStats(startedAt: now)
        sound.prepare()
        updateChecks()

        let feed: Feed = mode == .presage ? PresageFeed(kind: .beats) : SimulatedFeed(kind: .beats)
        feed.onSamples = { [weak self] in self?.receive($0) }
        feed.onRate = { [weak self] in self?.receiveRate($0, confidence: $1, stable: $2) }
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
            // Camera permission and sign-in time aren't the heartbeat's fault.
            stats.begin(at: now)
            isRunning = true
            refresh = Task { [weak self] in
                while !Task.isCancelled {
                    try? await Task.sleep(nanoseconds: 1_000_000_000)
                    guard !Task.isCancelled else { return }
                    self?.updateChecks()
                }
            }
        } catch {
            self.feed = nil
            failure = error.localizedDescription
        }
    }

    func stop() async {
        guard isRunning else { return }
        isRunning = false
        isTapping = false
        refresh?.cancel()
        refresh = nil
        updateChecks()
        report = stats.report(now: now, simulated: mode == .simulated)
        saveRecording()
        await feed?.stop()
        feed = nil
    }

    // MARK: Data

    private func receive(_ samples: [PulseSample]) {
        let arrival = now
        for sample in samples {
            stats.add(sample: sample, arrivedAt: arrival)
            log("wave", sample.time, arrival, sample.value, sample.confidence, sample.usable)
            trace.append(sample)
            if let beat = detector.process(sample) {
                stats.add(beat: beat, announcedAt: arrival)
                log("beat", beat.time, arrival, beat.interval ?? 0, 0, beat.isRegular)
                beatCount += 1
                beatMarks.append(beat.time)
                price.beat()
                if !isTapping { sound.play() }
            }
        }
        guard let last = trace.last else { return }
        trace.removeAll { last.time - $0.time > 6 }
        beatMarks.removeAll { last.time - $0 > 6 }
    }

    private func receiveRate(_ value: Double, confidence: Double, stable: Bool) {
        self.confidence = confidence
        log("pulse", now, now, value, confidence, stable)
        guard stable else { return }
        bpm = value
        stats.add(rate: value, arrivedAt: now)
        restingRate = stats.restingRate
    }

    private func updateChecks() {
        checks = stats.checks(now: now)
        verdict = stats.verdict(now: now)
    }

    // MARK: Buttons

    func buy() { price.buy() }
    func newRound() { price = AuctionPrice() }

    func beginTapping() {
        stats.clearTaps()
        tapCount = 0
        isTapping = true
    }

    func tap() {
        stats.addTap(at: now)
        log("tap", now, now, 0, 0, true)
        tapCount += 1
    }

    func endTapping() {
        isTapping = false
        updateChecks()
    }

    // MARK: File with the raw data

    private func log(_ kind: String, _ time: Double, _ arrival: Double, _ value: Double, _ confidence: Double, _ usable: Bool) {
        rows.append(String(format: "\(kind),%.4f,%.4f,%.6f,%.1f,%d",
                           time - stats.startedAt, arrival - stats.startedAt, value, confidence, usable ? 1 : 0))
    }

    private func saveRecording() {
        let name = mode == .simulated ? "heartbeats-SIMULATED.csv" : "heartbeats-test.csv"
        let url = FileManager.default.temporaryDirectory.appendingPathComponent(name)
        do {
            try rows.joined(separator: "\n").write(to: url, atomically: true, encoding: .utf8)
            recording = url
        } catch {
            recording = nil
        }
    }
}
