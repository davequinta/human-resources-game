import Foundation

enum Verdict: String {
    case measuring = "MEASURING"
    case go = "GO"
    case doubtful = "DOUBTFUL"
    case stop = "STOP"
}

/// A measured result with its own traffic light.
struct Check: Identifiable, Equatable {
    var id: String { name }
    var name: String
    var value: String
    var verdict: Verdict
}

/// Collects what gets measured in a run. The limits are our own judgment for
/// this game, they don't come from the Presage documentation.
struct ProbeStats {
    /// Phone clock at startup.
    private(set) var startedAt: Double

    private(set) var firstSampleAt: Double?
    private(set) var firstUsableAt: Double?
    private(set) var firstGoodBeatAt: Double?
    private(set) var firstRateAt: Double?
    private(set) var beats: [Beat] = []
    private(set) var sampleLags: [Double] = []
    private(set) var beatLags: [Double] = []
    private(set) var rates: [(time: Double, bpm: Double)] = []
    private(set) var rateDifferences: [Double] = []
    private(set) var usableSeconds = 0.0
    private(set) var badSeconds = 0.0
    private(set) var sampleCount = 0
    private(set) var largestGap = 0.0
    private(set) var taps: [Double] = []
    /// true if the samples' clock isn't the phone's. In that case the total
    /// lag can't be known, only how much it varies.
    private(set) var clockIsForeign = false

    private var clockOffset = 0.0
    private var lastSample: PulseSample?
    private var regularStreak = 0

    init(startedAt: Double) {
        self.startedAt = startedAt
    }

    // MARK: Inputs

    /// Moves the start time up to here, if no sample has arrived yet.
    mutating func begin(at now: Double) {
        if firstSampleAt == nil { startedAt = now }
    }

    mutating func add(sample: PulseSample, arrivedAt now: Double) {
        if firstSampleAt == nil {
            firstSampleAt = now
            let lag = now - sample.time
            if lag < -0.5 || lag > 30 {
                clockIsForeign = true
                clockOffset = lag
            }
        }
        if clockIsForeign { clockOffset = min(clockOffset, now - sample.time) }
        sampleLags.append(now - sample.time - clockOffset)
        sampleCount += 1

        if let last = lastSample, firstUsableAt != nil {
            let dt = sample.time - last.time
            largestGap = max(largestGap, dt)
            if sample.usable, dt <= 0.3 { usableSeconds += dt } else { badSeconds += dt }
        }
        if sample.usable, firstUsableAt == nil { firstUsableAt = now }
        lastSample = sample
    }

    mutating func add(beat: Beat, announcedAt now: Double) {
        beats.append(beat)
        beatLags.append(now - beat.time - clockOffset)
        regularStreak = beat.isRegular ? regularStreak + 1 : 0
        if regularStreak == 3, firstGoodBeatAt == nil { firstGoodBeatAt = now }
    }

    mutating func add(rate bpm: Double, arrivedAt now: Double) {
        if firstRateAt == nil { firstRateAt = now }
        rates.append((now, bpm))
        if let own = beatRate, bpm > 0 {
            rateDifferences.append(abs(own - bpm) / bpm)
        }
    }

    /// The person taps the screen on every beat they feel on their neck.
    mutating func addTap(at now: Double) { taps.append(now - clockOffset) }
    mutating func clearTaps() { taps.removeAll() }

    // MARK: Results

    /// Pulse rate computed from the beats detected in the last 12 seconds.
    var beatRate: Double? {
        guard let last = beats.last else { return nil }
        let recent = beats.filter { last.time - $0.time <= 12 && $0.isRegular }.compactMap(\.interval)
        guard recent.count >= 4 else { return nil }
        return 60 / (recent.reduce(0, +) / Double(recent.count))
    }

    /// Presage's pulse rate over the first 20 seconds it reported one.
    var restingRate: Double? {
        guard let first = rates.first else { return nil }
        return BeatDetector.median(rates.filter { $0.time - first.time <= 20 }.map(\.bpm))
    }

    var highestRise: Double? {
        guard let rest = restingRate, let top = rates.map(\.bpm).max() else { return nil }
        return top - rest
    }

    var regularShare: Double? {
        let measured = beats.filter { $0.interval != nil }
        guard measured.count >= 10 else { return nil }
        return Double(measured.filter(\.isRegular).count) / Double(measured.count)
    }

    var usableShare: Double? {
        let total = usableSeconds + badSeconds
        return total > 5 ? usableSeconds / total : nil
    }

    /// Difference between beats felt and detected over the same stretch. It's the
    /// only comparison that doesn't depend on the SDK.
    var tapComparison: (felt: Int, detected: Int, difference: Double)? {
        guard taps.count >= 15, let first = taps.first, let last = taps.last, last > first else { return nil }
        let feltRate = Double(taps.count - 1) / (last - first)
        // 1.5 s of margin because the finger and the signal aren't exact.
        let inside = beats.filter { $0.time >= first - 1.5 && $0.time <= last + 1.5 }
        guard inside.count >= 2, let a = inside.first, let b = inside.last, b.time > a.time else {
            return (taps.count, inside.count, 1)
        }
        // Beats are counted, not the average rate: a missed one must show.
        let detectedRate = Double(inside.count - 1) / (b.time - a.time)
        return (taps.count, inside.count, abs(detectedRate - feltRate) / feltRate)
    }

    func checks(now: Double) -> [Check] {
        var list: [Check] = []

        if let first = firstGoodBeatAt {
            let wait = first - startedAt
            list.append(Check(name: "First usable beat", value: Self.seconds(wait),
                              verdict: Self.grade(wait, go: 25, doubtful: 45)))
        } else {
            let wait = now - startedAt
            list.append(Check(name: "First usable beat", value: "waiting, \(Self.seconds(wait)) so far",
                              verdict: wait > 60 ? .stop : .measuring))
        }

        if beatLags.count >= 20, let typical = BeatDetector.median(beatLags),
           let worst = BeatDetector.percentile(beatLags, 0.95) {
            if clockIsForeign {
                list.append(Check(name: "Lag variation", value: Self.seconds(worst - typical),
                                  verdict: worst - typical <= 0.4 ? .doubtful : .stop))
            } else {
                list.append(Check(name: "Beat lag",
                                  value: "\(Self.seconds(typical)), worst \(Self.seconds(worst))",
                                  verdict: Self.grade(worst, go: 1.0, doubtful: 2.0)))
            }
        } else {
            list.append(Check(name: "Beat lag", value: "not enough beats", verdict: .measuring))
        }

        if rateDifferences.count >= 5, let difference = BeatDetector.median(rateDifferences) {
            list.append(Check(name: "Difference from Presage's pulse rate", value: Self.percent(difference),
                              verdict: Self.grade(difference, go: 0.08, doubtful: 0.15)))
        } else {
            list.append(Check(name: "Difference from Presage's pulse rate", value: "not enough data", verdict: .measuring))
        }

        if let share = regularShare {
            list.append(Check(name: "Steady beats", value: Self.percent(share),
                              verdict: Self.grade(1 - share, go: 0.12, doubtful: 0.25)))
        } else {
            list.append(Check(name: "Steady beats", value: "not enough beats", verdict: .measuring))
        }

        if let share = usableShare {
            list.append(Check(name: "Time with good signal", value: Self.percent(share),
                              verdict: Self.grade(1 - share, go: 0.2, doubtful: 0.4)))
        } else {
            list.append(Check(name: "Time with good signal", value: "not enough data", verdict: .measuring))
        }

        if let tap = tapComparison {
            list.append(Check(name: "Against the ones you feel",
                              value: "\(tap.felt) felt, \(tap.detected) detected",
                              verdict: Self.grade(tap.difference, go: 0.1, doubtful: 0.2)))
        } else {
            list.append(Check(name: "Against the ones you feel", value: "tap 15 beats or more (\(taps.count) so far)",
                              verdict: .measuring))
        }
        return list
    }

    func verdict(now: Double) -> Verdict {
        let all = checks(now: now).map(\.verdict)
        // The first beat can end the test on its own. Everything else waits for a
        // minute of good signal so the startup isn't what gets judged.
        if firstGoodBeatAt == nil { return all.contains(.stop) ? .stop : .measuring }
        guard usableSeconds + badSeconds >= 60 else { return .measuring }
        if all.contains(.stop) { return .stop }
        if all.contains(.measuring) { return .measuring }
        return all.contains(.doubtful) ? .doubtful : .go
    }

    func report(now: Double, simulated: Bool) -> String {
        var lines = [simulated ? "HEARTBEATS, SIMULATED, doesn't count as a test" : "HEARTBEATS with Presage"]
        lines.append("Result: \(verdict(now: now).rawValue)")
        lines += checks(now: now).map { "\($0.name): \($0.value) [\($0.verdict.rawValue)]" }
        lines.append("Duration: \(Self.seconds(now - startedAt))")
        lines.append("First sample: \(firstSampleAt.map { Self.seconds($0 - startedAt) } ?? "none")")
        lines.append("First pulse rate from Presage: \(firstRateAt.map { Self.seconds($0 - startedAt) } ?? "none")")
        if let typical = BeatDetector.median(sampleLags), let worst = BeatDetector.percentile(sampleLags, 0.95) {
            lines.append("Sample lag: \(Self.seconds(typical)), worst \(Self.seconds(worst))"
                         + (clockIsForeign ? " (relative, the clock isn't the phone's)" : ""))
        }
        let span = usableSeconds + badSeconds
        if span > 5 { lines.append("Samples: \(sampleCount), about \(Int((Double(sampleCount) / span).rounded())) per second") }
        lines.append("Longest gap: \(Self.seconds(largestGap))")
        lines.append("Beats: \(beats.count)")
        if let rest = restingRate, let rise = highestRise {
            lines.append("Resting pulse: \(Int(rest.rounded())), max +\(Int(rise.rounded()))")
        }
        return lines.joined(separator: "\n")
    }

    private static func grade(_ value: Double, go: Double, doubtful: Double) -> Verdict {
        value <= go ? .go : value <= doubtful ? .doubtful : .stop
    }

    static func seconds(_ value: Double) -> String { String(format: "%.1f s", value) }
    static func percent(_ value: Double) -> String { "\(Int((value * 100).rounded()))%" }
}
