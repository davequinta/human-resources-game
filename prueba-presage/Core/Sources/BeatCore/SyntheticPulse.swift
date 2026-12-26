import Foundation

/// Generador con semilla fija para que las pruebas den siempre lo mismo.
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

/// Onda de pulso INVENTADA. Sirve para ver la pantalla y probar el detector.
/// No dice nada sobre qué tan buena es la señal real de Presage.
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

    /// La pendiente máxima de una gaussiana está en centro - ancho/√2.
    private static func steepestMoment(start: Double, length: Double) -> Double {
        start + (0.22 - 0.085 / 2.0.squareRoot()) * length
    }

    /// Todas las muestras hasta `time`.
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
            // Subida principal y el rebote chiquito que trae toda onda de pulso.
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
