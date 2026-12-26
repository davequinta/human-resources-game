import Foundation

enum Verdict: String {
    case measuring = "MIDIENDO"
    case go = "SEGUIMOS"
    case doubtful = "DUDOSO"
    case stop = "SOLTAMOS"
}

/// Un resultado medido con su propio semáforo.
struct Check: Identifiable, Equatable {
    var id: String { name }
    var name: String
    var value: String
    var verdict: Verdict
}

/// Junta lo que se mide en una corrida. Los límites son criterio nuestro para
/// este juego, no salen de la documentación de Presage.
struct ProbeStats {
    /// Reloj del teléfono al arrancar.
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
    /// true si el reloj de las muestras no es el del teléfono. En ese caso el
    /// retraso total no se puede saber, solo cuánto varía.
    private(set) var clockIsForeign = false

    private var clockOffset = 0.0
    private var lastSample: PulseSample?
    private var regularStreak = 0

    init(startedAt: Double) {
        self.startedAt = startedAt
    }

    // MARK: Entradas

    /// Corre el arranque hasta aquí, si todavía no ha llegado ninguna muestra.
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

    /// La persona toca la pantalla con cada latido que siente en el cuello.
    mutating func addTap(at now: Double) { taps.append(now - clockOffset) }
    mutating func clearTaps() { taps.removeAll() }

    // MARK: Resultados

    /// Pulso calculado con los latidos detectados en los últimos 12 segundos.
    var beatRate: Double? {
        guard let last = beats.last else { return nil }
        let recent = beats.filter { last.time - $0.time <= 12 && $0.isRegular }.compactMap(\.interval)
        guard recent.count >= 4 else { return nil }
        return 60 / (recent.reduce(0, +) / Double(recent.count))
    }

    /// Pulso de Presage en los primeros 20 segundos en que lo reportó.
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

    /// Diferencia entre latidos sentidos y detectados en el mismo rato. Es la
    /// única comparación que no depende del SDK.
    var tapComparison: (felt: Int, detected: Int, difference: Double)? {
        guard taps.count >= 15, let first = taps.first, let last = taps.last, last > first else { return nil }
        let feltRate = Double(taps.count - 1) / (last - first)
        // 1.5 s de margen porque el dedo y la señal no van exactos.
        let inside = beats.filter { $0.time >= first - 1.5 && $0.time <= last + 1.5 }
        guard inside.count >= 2, let a = inside.first, let b = inside.last, b.time > a.time else {
            return (taps.count, inside.count, 1)
        }
        // Se cuentan los latidos, no el pulso promedio: uno perdido debe notarse.
        let detectedRate = Double(inside.count - 1) / (b.time - a.time)
        return (taps.count, inside.count, abs(detectedRate - feltRate) / feltRate)
    }

    func checks(now: Double) -> [Check] {
        var list: [Check] = []

        if let first = firstGoodBeatAt {
            let wait = first - startedAt
            list.append(Check(name: "Primer latido usable", value: Self.seconds(wait),
                              verdict: Self.grade(wait, go: 25, doubtful: 45)))
        } else {
            let wait = now - startedAt
            list.append(Check(name: "Primer latido usable", value: "esperando, van \(Self.seconds(wait))",
                              verdict: wait > 60 ? .stop : .measuring))
        }

        if beatLags.count >= 20, let typical = BeatDetector.median(beatLags),
           let worst = BeatDetector.percentile(beatLags, 0.95) {
            if clockIsForeign {
                list.append(Check(name: "Variación del retraso", value: Self.seconds(worst - typical),
                                  verdict: worst - typical <= 0.4 ? .doubtful : .stop))
            } else {
                list.append(Check(name: "Retraso del latido",
                                  value: "\(Self.seconds(typical)), peor \(Self.seconds(worst))",
                                  verdict: Self.grade(worst, go: 1.0, doubtful: 2.0)))
            }
        } else {
            list.append(Check(name: "Retraso del latido", value: "faltan latidos", verdict: .measuring))
        }

        if rateDifferences.count >= 5, let difference = BeatDetector.median(rateDifferences) {
            list.append(Check(name: "Diferencia con el pulso de Presage", value: Self.percent(difference),
                              verdict: Self.grade(difference, go: 0.08, doubtful: 0.15)))
        } else {
            list.append(Check(name: "Diferencia con el pulso de Presage", value: "faltan datos", verdict: .measuring))
        }

        if let share = regularShare {
            list.append(Check(name: "Latidos parejos", value: Self.percent(share),
                              verdict: Self.grade(1 - share, go: 0.12, doubtful: 0.25)))
        } else {
            list.append(Check(name: "Latidos parejos", value: "faltan latidos", verdict: .measuring))
        }

        if let share = usableShare {
            list.append(Check(name: "Tiempo con buena señal", value: Self.percent(share),
                              verdict: Self.grade(1 - share, go: 0.2, doubtful: 0.4)))
        } else {
            list.append(Check(name: "Tiempo con buena señal", value: "faltan datos", verdict: .measuring))
        }

        if let tap = tapComparison {
            list.append(Check(name: "Contra los que sentís",
                              value: "\(tap.felt) sentidos, \(tap.detected) detectados",
                              verdict: Self.grade(tap.difference, go: 0.1, doubtful: 0.2)))
        } else {
            list.append(Check(name: "Contra los que sentís", value: "tocá 15 latidos o más (van \(taps.count))",
                              verdict: .measuring))
        }
        return list
    }

    func verdict(now: Double) -> Verdict {
        let all = checks(now: now).map(\.verdict)
        // El primer latido sí puede cerrar la prueba solo. Lo demás espera un
        // minuto de señal buena para no juzgar con el arranque.
        if firstGoodBeatAt == nil { return all.contains(.stop) ? .stop : .measuring }
        guard usableSeconds + badSeconds >= 60 else { return .measuring }
        if all.contains(.stop) { return .stop }
        if all.contains(.measuring) { return .measuring }
        return all.contains(.doubtful) ? .doubtful : .go
    }

    func report(now: Double, simulated: Bool) -> String {
        var lines = [simulated ? "LATIDOS, SIMULADO, no cuenta como prueba" : "LATIDOS con Presage"]
        lines.append("Resultado: \(verdict(now: now).rawValue)")
        lines += checks(now: now).map { "\($0.name): \($0.value) [\($0.verdict.rawValue)]" }
        lines.append("Duración: \(Self.seconds(now - startedAt))")
        lines.append("Primera muestra: \(firstSampleAt.map { Self.seconds($0 - startedAt) } ?? "ninguna")")
        lines.append("Primer pulso de Presage: \(firstRateAt.map { Self.seconds($0 - startedAt) } ?? "ninguno")")
        if let typical = BeatDetector.median(sampleLags), let worst = BeatDetector.percentile(sampleLags, 0.95) {
            lines.append("Retraso de las muestras: \(Self.seconds(typical)), peor \(Self.seconds(worst))"
                         + (clockIsForeign ? " (relativo, el reloj no es el del teléfono)" : ""))
        }
        let span = usableSeconds + badSeconds
        if span > 5 { lines.append("Muestras: \(sampleCount), unas \(Int((Double(sampleCount) / span).rounded())) por segundo") }
        lines.append("Corte más largo: \(Self.seconds(largestGap))")
        lines.append("Latidos: \(beats.count)")
        if let rest = restingRate, let rise = highestRise {
            lines.append("Pulso en reposo: \(Int(rest.rounded())), máximo +\(Int(rise.rounded()))")
        }
        return lines.joined(separator: "\n")
    }

    private static func grade(_ value: Double, go: Double, doubtful: Double) -> Verdict {
        value <= go ? .go : value <= doubtful ? .doubtful : .stop
    }

    static func seconds(_ value: Double) -> String { String(format: "%.1f s", value) }
    static func percent(_ value: Double) -> String { "\(Int((value * 100).rounded()))%" }
}
