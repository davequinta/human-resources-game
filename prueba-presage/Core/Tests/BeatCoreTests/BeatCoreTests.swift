import XCTest
@testable import BeatCore

final class BeatCoreTests: XCTestCase {
    struct Score { var found = 0, truth = 0, extra = 0; var errors: [Double] = []; var delays: [Double] = [] }

    /// Corre el detector sobre una onda inventada y lo compara con los latidos verdaderos.
    func run(bpm: Double, noise: Double, seconds: Double = 60, rate: Double = 30, seed: UInt64 = 1,
             change: ((inout SyntheticPulse, Double) -> Void)? = nil,
             edit: ((PulseSample) -> PulseSample?)? = nil) -> (Score, [Beat]) {
        var pulse = SyntheticPulse(startTime: 0, bpm: bpm, noise: noise, sampleRate: rate, seed: seed)
        var detector = BeatDetector()
        var beats: [Beat] = []
        var t = 0.0
        while t < seconds {
            t += 0.1
            change?(&pulse, t)
            for sample in pulse.samples(until: t) {
                guard let sample = edit == nil ? sample : edit!(sample) else { continue }
                if let beat = detector.process(sample) { beats.append(beat) }
            }
        }
        var score = Score()
        let truth = pulse.trueBeats.filter { $0 > 4 && $0 < seconds - 1 }
        score.truth = truth.count
        var used = Set<Int>()
        for real in truth {
            if let i = beats.indices.filter({ !used.contains($0) && abs(beats[$0].time - real) < 0.15 })
                .min(by: { abs(beats[$0].time - real) < abs(beats[$1].time - real) }) {
                used.insert(i)
                score.found += 1
                score.errors.append(abs(beats[i].time - real))
                score.delays.append(beats[i].confirmedAt - real)
            }
        }
        score.extra = beats.indices.filter { !used.contains($0) && beats[$0].time > 4 && beats[$0].time < seconds - 1 }.count
        return (score, beats)
    }

    func testFindsBeatsAcrossHeartRates() {
        for bpm in stride(from: 45.0, through: 150, by: 15) {
            for noise in [0.0, 0.04, 0.08] {
                var found = 0, truth = 0, extra = 0
                var errors: [Double] = [], delays: [Double] = []
                for seed in 1...8 {
                    let (s, _) = run(bpm: bpm, noise: noise, seed: UInt64(seed))
                    found += s.found; truth += s.truth; extra += s.extra
                    errors += s.errors; delays += s.delays
                }
                let hit = Double(found) / Double(truth), false_ = Double(extra) / Double(truth)
                print(String(format: "bpm %3.0f ruido %.2f encontrados %5.1f%% falsos %4.1f%% error %3.0f ms aviso p95 %3.0f ms",
                             bpm, noise, hit * 100, false_ * 100,
                             BeatDetector.median(errors)! * 1000, BeatDetector.percentile(delays, 0.95)! * 1000))
                XCTAssertGreaterThan(hit, 0.95, "bpm \(bpm) ruido \(noise)")
                XCTAssertLessThan(false_, 0.05, "bpm \(bpm) ruido \(noise)")
            }
        }
    }

    func testFollowsARisingHeart() {
        let (score, _) = run(bpm: 65, noise: 0.05, seconds: 90, change: { pulse, t in
            pulse.bpm = 65 + min(max(t - 20, 0), 40)
        })
        XCTAssertGreaterThan(Double(score.found) / Double(score.truth), 0.95)
        XCTAssertLessThanOrEqual(score.extra, 3)
    }

    func testRecoversAfterMovementAndNeverMeasuresAcrossACut() {
        let (score, beats) = run(bpm: 72, noise: 0.04, seconds: 60, edit: { s in
            var s = s
            if s.time > 20, s.time < 21 { s.value += 8 * sin(s.time * 12) }  // tirón de la cámara
            if s.time > 35, s.time < 38 { s.usable = false }                  // sin señal
            if s.time > 45, s.time < 46 { return nil }                        // muestras perdidas
            return s
        })
        let after = beats.first { $0.time > 38 }
        XCTAssertNotNil(after)
        XCTAssertNil(after?.interval)
        XCTAssertFalse(beats.contains { $0.time > 35 && $0.time < 38 })
        XCTAssertGreaterThan(Double(score.found) / Double(score.truth), 0.75)
    }

    func testPureNoiseIsNotAGoodResult() {
        var rng = SeededGenerator(seed: 5)
        var detector = BeatDetector()
        var stats = ProbeStats(startedAt: 0)
        var t = 0.0
        while t < 120 {
            t += 1 / 30
            let s = PulseSample(time: t, value: Double.random(in: -1...1, using: &rng), confidence: 90, usable: true)
            stats.add(sample: s, arrivedAt: t)
            if let b = detector.process(s) { stats.add(beat: b, announcedAt: t) }
            if Int(t * 30) % 30 == 0 { stats.add(rate: 70, arrivedAt: t) }
        }
        XCTAssertNotEqual(stats.verdict(now: t), .go)
        XCTAssertLessThan(stats.regularShare ?? 0, 0.75)
    }

    /// Una corrida completa, con retraso de entrega y toques, como la hace la app.
    func session(delay: Double, clock: Double = 0, tapEvery: Int = 1, seconds: Double = 90) -> ProbeStats {
        var pulse = SyntheticPulse(startTime: 0, bpm: 72)
        var detector = BeatDetector()
        var stats = ProbeStats(startedAt: 0)
        var t = 0.0, second = 0, tapped = 0
        while t < seconds {
            t += 0.1
            for var s in pulse.samples(until: t - delay) {
                s.time += clock
                stats.add(sample: s, arrivedAt: t)
                if let b = detector.process(s) { stats.add(beat: b, announcedAt: t) }
            }
            if Int(t) > second { second = Int(t); if second > 12 { stats.add(rate: 72, arrivedAt: t) } }
            let real = pulse.trueBeats
            while tapped < real.count, real[tapped] <= t {
                if real[tapped] > 40, real[tapped] < 65, tapped % tapEvery == 0 { stats.addTap(at: real[tapped] + 0.1) }
                tapped += 1
            }
        }
        return stats
    }

    func testVerdicts() {
        XCTAssertEqual(session(delay: 0.3).verdict(now: 90), .go)
        XCTAssertEqual(session(delay: 1.3).verdict(now: 90), .doubtful)
        XCTAssertEqual(session(delay: 4).verdict(now: 90), .stop)
        XCTAssertEqual(session(delay: 0.3, seconds: 30).verdict(now: 30), .measuring)
        // Si el detector cuenta el doble de lo que la persona siente, no pasa.
        XCTAssertEqual(session(delay: 0.3, tapEvery: 2).verdict(now: 90), .stop)
        print(session(delay: 0.3).report(now: 90, simulated: true))
    }

    func testForeignClockIsReportedAndNeverPassesAsMeasured() {
        let stats = session(delay: 0.3, clock: -1_000_000)
        XCTAssertTrue(stats.clockIsForeign)
        XCTAssertEqual(stats.verdict(now: 90), .doubtful)
    }

    func testNoSignalEndsInStop() {
        let stats = ProbeStats(startedAt: 0)
        XCTAssertEqual(stats.verdict(now: 10), .measuring)
        XCTAssertEqual(stats.verdict(now: 61), .stop)
    }

    func testPrice() {
        var price = AuctionPrice(start: 3)
        price.beat(); price.beat()
        XCTAssertEqual(price.current, 1)
        price.buy(); price.beat()
        XCTAssertEqual(price.soldAt, 1)
        XCTAssertEqual(price.current, 1)
    }
}
