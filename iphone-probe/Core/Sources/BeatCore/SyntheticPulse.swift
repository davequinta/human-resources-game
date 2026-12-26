import Foundation

/// Fixed-seed generator so the tests always give the same results.
struct SeededGenerator: RandomNumberGenerator {
    private var state: UInt64
    init(seed: UInt64) { state = seed }
    mutating func next() -> UInt64 {
        state &+= 0x9E37_79B9_7F4A_7C15
        var z = state
        z = (z ^ (z >> 30)) &* 0xBF58_476D_1CE4_E5B9
        z = (z ^ (z >> 27)) &* 0x94D0_49BB_1331_11EB
        return z ^ (z >> 31)
    }
}

/// MADE-UP pulse wave. Useful for seeing the screen and testing the detector.
/// It says nothing about how good the real Presage signal is.
struct SyntheticPulse {
    var bpm: Double
    var noise: Double
    var sampleRate: Double

    private(set) var trueBeats: [Double] = []
    private var rng: SeededGenerator
    private var beatStart: Double
    private var beatLength: Double
    private var nextSample: Double

    init(startTime: Double, bpm: Double = 72, noise: Double = 0.04, sampleRate: Double = 30, seed: UInt64 = 1) {
        self.bpm = bpm
        self.noise = noise
        self.sampleRate = sampleRate
        rng = SeededGenerator(seed: seed)
        beatStart = startTime
        beatLength = 60 / bpm
        nextSample = startTime
        trueBeats = [Self.steepestMoment(start: startTime, length: beatLength)]
    }

    /// A Gaussian's maximum slope is at center - width/√2.
    private static func steepestMoment(start: Double, length: Double) -> Double {
        start + (0.22 - 0.085 / 2.0.squareRoot()) * length
    }

    /// All samples up to `time`.
    mutating func samples(until time: Double) -> [PulseSample] {
        var output: [PulseSample] = []
        while nextSample <= time {
            while nextSample >= beatStart + beatLength {
                beatStart += beatLength
                let breathing = 0.04 * sin(2 * .pi * 0.25 * beatStart)
                beatLength = 60 / bpm * (1 + breathing + 0.02 * gaussian())
                trueBeats.append(Self.steepestMoment(start: beatStart, length: beatLength))
            }
            let phase = (nextSample - beatStart) / beatLength
            // The main rise and the small rebound every pulse wave has.
            let main = exp(-pow((phase - 0.22) / 0.085, 2))
            let rebound = 0.35 * exp(-pow((phase - 0.52) / 0.10, 2))
            let drift = 0.25 * sin(2 * .pi * 0.23 * nextSample)
            output.append(PulseSample(
                time: nextSample,
                value: main + rebound + drift + noise * gaussian(),
                confidence: 90,
                usable: true
            ))
            nextSample += (1 + Double.random(in: -0.1...0.1, using: &rng)) / sampleRate
        }
        return output
    }

    private mutating func gaussian() -> Double {
        let u = Double.random(in: 1e-12..<1, using: &rng)
        let v = Double.random(in: 0..<1, using: &rng)
        return (-2 * log(u)).squareRoot() * cos(2 * .pi * v)
    }
}
