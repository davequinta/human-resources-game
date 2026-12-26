import Foundation

struct FaceStep: Equatable {
    enum Kind: Equatable {
        case relax
        case pause
        case pose(Face, soft: Bool)
        case cover
        case uncover
        /// Primero se lee la preparación y luego sale el remate.
        case setup(Int)
        case punchline(Int)
        case question(Int)
    }

    var kind: Kind
    /// nil espera la respuesta de la persona.
    var duration: Double?
    var title: String
    var detail = ""
    var playsSound = false
}

struct Prompt: Equatable {
    var setup: String
    var punchline: String
    var playsSound = false

    /// Mezcla aburridas y con gracia. Las aburridas revisan que la app no
    /// invente reacciones solo porque la persona está leyendo.
    static let sets: [[Prompt]] = [
        [
            Prompt(setup: "La reunión es el martes.", punchline: "Empieza a las nueve."),
            Prompt(setup: "Fui al doctor porque me creo perro. Me dijo que me acostara en el sillón.",
                  punchline: "Le dije que no me dejan subirme."),
            Prompt(setup: "Contá conmigo hacia atrás: tres, dos...", punchline: "¡BU!", playsSound: true),
            Prompt(setup: "El archivo pesa dos megas.", punchline: "Quedó en la carpeta de siempre."),
            Prompt(setup: "Seguí leyendo normal, como si nada.", punchline: "Ya te vi esa cara. Sí, esa."),
            Prompt(setup: "Acordate de cuando le dijiste \"mamá\" a alguien que no era tu mamá.",
                  punchline: "En voz alta. Frente a todos."),
        ],
        [
            Prompt(setup: "La puerta está a la izquierda.", punchline: "Se abre empujando."),
            Prompt(setup: "Mi internet es tan lento...", punchline: "que todavía me está cargando el 2019."),
            Prompt(setup: "Esta es la pregunta más seria de todas.", punchline: "Te estás aguantando la risa, ¿va?"),
            Prompt(setup: "El lápiz es de madera.", punchline: "Mide quince centímetros."),
            Prompt(setup: "Acordate de la foto que mandaste al grupo equivocado.",
                  punchline: "Alguien le hizo captura."),
            Prompt(setup: "Ya, ya no va a pasar nada.", punchline: "¡MENTIRA!", playsSound: true),
        ],
    ]
}

/// La prueba guiada. Avanza con el reloj que le pasan, así se puede probar sin iPhone.
struct FaceTest {
    let steps: [FaceStep]
    private(set) var index = 0
    private(set) var stepStart: Double
    private(set) var isFinished = false

    /// Muestras de cada paso, por número de paso.
    private(set) var samples: [Int: [FaceSample]] = [:]
    private(set) var starts: [Int: Double] = [:]
    private(set) var answers: [Int: Bool] = [:]
    private(set) var sampleCount = 0
    private(set) var pointCount = 0
    private(set) var shapedCount = 0
    private(set) var longestSilence = 0.0
    private(set) var lags: [Double] = []
    private(set) var lostAt: Double?
    private(set) var backAt: Double?

    private let beganAt: Double
    private var endedAt: Double?
    private var lastArrival: Double?
    private var faceVisible = true

    static let holdTime = 2.5
    private static let posed: [Face] = [.happy, .surprise, .sad, .angry]

    init(startedAt: Double, scenes: [Prompt]) {
        beganAt = startedAt
        stepStart = startedAt
        steps = Self.script(scenes: scenes)
        starts[0] = startedAt
    }

    var step: FaceStep { steps[index] }
    var progress: Double { isFinished ? 1 : Double(index) / Double(steps.count) }

    private static func script(scenes: [Prompt]) -> [FaceStep] {
        var list = [FaceStep(kind: .relax, duration: 5, title: "Cara relajada", detail: "Mirá la pantalla normal, sin hacer nada.")]
        // Lo espontáneo va primero: después de actuar caras uno ya está pensando en la suya.
        for (i, scene) in scenes.enumerated() {
            list.append(FaceStep(kind: .setup(i), duration: 3.5, title: scene.setup, detail: "Solo leé, no actués"))
            list.append(FaceStep(kind: .punchline(i), duration: 4, title: scene.punchline, playsSound: scene.playsSound))
            list.append(FaceStep(kind: .question(i), duration: nil, title: "¿Se te movió la cara?", detail: "Aunque haya sido poquito"))
        }
        let rounds: [(faces: [Face], soft: Bool)] = [
            ([.happy, .surprise, .sad, .angry, .neutral], false),
            ([.surprise, .angry, .neutral, .happy, .sad], true),
        ]
        for round in rounds {
            for face in round.faces {
                list.append(FaceStep(kind: .pause, duration: 2, title: "Cara relajada",
                                     detail: "Sigue: \(face.name)\(round.soft ? ", chiquita" : "")"))
                list.append(FaceStep(kind: .pose(face, soft: round.soft), duration: holdTime,
                                     title: face == .neutral ? "Quedate neutral" : "¡\(face.name.capitalized)!",
                                     detail: round.soft ? "Poquito, como en una llamada" : "Marcada, y sostenela"))
            }
        }
        list.append(FaceStep(kind: .pause, duration: 2, title: "Cara relajada", detail: "Sigue: taparte la cara"))
        list.append(FaceStep(kind: .cover, duration: 3, title: "Tapate la cara", detail: "Con las dos manos. Suena cuando ya podés ver."))
        list.append(FaceStep(kind: .uncover, duration: 3, title: "¡Aparecé!", detail: "Quitá las manos", playsSound: true))
        return list
    }

    // MARK: Entradas

    mutating func add(_ sample: FaceSample, cameraTime: Double?, points: Int) {
        guard !isFinished else { return }
        let now = sample.arrivedAt
        // El silencio mientras se tapa la cara es a propósito, no una falla.
        if let last = lastArrival, !isHidingFace { longestSilence = max(longestSilence, now - last) }
        lastArrival = now
        sampleCount += 1
        pointCount = max(pointCount, points)
        if sample.shape != nil { shapedCount += 1 }
        if let cameraTime { lags.append(now - cameraTime) }
        samples[index, default: []].append(sample)
        if step.kind == .uncover, lostAt != nil, backAt == nil, faceVisible { backAt = now }
    }

    mutating func setFaceVisible(_ visible: Bool) { faceVisible = visible }

    /// Hay que llamarlo seguido: el reloj mueve los pasos y nota cuando dejan de llegar caras.
    mutating func tick(now: Double) {
        guard !isFinished else { return }
        if step.kind == .cover, lostAt == nil {
            let silent = lastArrival.map { now - $0 > 0.5 } ?? false
            if silent || !faceVisible { lostAt = now }
        }
        if let duration = step.duration, now - stepStart >= duration { advance(now: now) }
    }

    mutating func answer(_ moved: Bool, now: Double) {
        guard case .question(let scene) = step.kind else { return }
        answers[scene] = moved
        advance(now: now)
    }

    private mutating func advance(now: Double) {
        guard index + 1 < steps.count else {
            isFinished = true
            endedAt = now
            return
        }
        index += 1
        stepStart = now
        starts[index] = now
    }

    private var isHidingFace: Bool { step.kind == .cover || step.kind == .uncover }
    private var coverStart: Double? { position(of: .cover).flatMap { starts[$0] } }

    private func position(of kind: FaceStep.Kind) -> Int? {
        steps.firstIndex { $0.kind == kind }
    }

    private func recorded(_ kind: FaceStep.Kind) -> [FaceSample] {
        position(of: kind).flatMap { samples[$0] } ?? []
    }

    /// Lo último de cada pose, cuando la cara ya está puesta.
    private func settled(_ kind: FaceStep.Kind) -> [FaceSample] {
        guard let i = position(of: kind), let start = starts[i] else { return [] }
        return recorded(kind).filter { $0.arrivedAt - start >= Self.holdTime - 1.3 }
    }

    // MARK: Resultados

    var baseline: FaceBaseline? { FaceBaseline(samples: recorded(.relax)) }

    private static func average(_ rows: [[Double]]) -> [Double]? {
        guard let first = rows.first else { return nil }
        return first.indices.map { i in rows.reduce(0) { $0 + $1[i] } / Double(rows.count) }
    }

    private static func leader(_ samples: [FaceSample]) -> (face: Face, score: Double)? {
        guard let mean = average(samples.map(\.scores)), let i = mean.indices.max(by: { mean[$0] < mean[$1] }) else { return nil }
        return (Face.allCases[i], mean[i])
    }

    /// Aprende cada cara con la ronda marcada y trata de reconocer la chiquita.
    /// La segunda ronda nunca entra al aprendizaje, si no el resultado haría trampa.
    private func recognizedSoftly(_ face: Face, from baseline: FaceBaseline) -> Bool {
        var templates: [(face: Face, change: [Double])] = [(.neutral, Array(repeating: 0, count: FaceBaseline.tolerances.count))]
        for candidate in Self.posed {
            if let mean = Self.average(settled(.pose(candidate, soft: false)).map(baseline.change)) {
                templates.append((candidate, mean))
            }
        }
        guard templates.contains(where: { $0.face == face }),
              let live = Self.average(settled(.pose(face, soft: true)).map(baseline.change)) else { return false }
        let moved = live.map(abs).max() ?? 0
        if face == .neutral { return moved < 1.5 }
        guard moved >= 1 else { return false }

        // Se compara la dirección y no el tamaño: la chiquita apunta hacia el
        // mismo lado que la marcada, pero llega menos lejos.
        func closeness(_ other: [Double]) -> Double {
            let dot = zip(live, other).reduce(0) { $0 + $1.0 * $1.1 }
            let size = live.reduce(0) { $0 + $1 * $1 }.squareRoot() * other.reduce(0) { $0 + $1 * $1 }.squareRoot()
            return size > 0 ? dot / size : -1
        }
        let best = templates.filter { $0.face != .neutral }.max { closeness($0.change) < closeness($1.change) }
        return best?.face == face
    }

    private func check(face: Face, baseline: FaceBaseline) -> Check {
        let name = "Cara: \(face.name)"
        let strong = settled(.pose(face, soft: false))
        let soft = settled(.pose(face, soft: true))
        guard let marked = Self.leader(strong), let small = Self.leader(soft) else {
            return Check(name: name, value: "no llegaron datos", verdict: .stop)
        }
        let direct = (marked.face == face ? 1 : 0) + (small.face == face ? 1 : 0)
        let learned = recognizedSoftly(face, from: baseline)

        var parts = ["marcada la lee \(marked.face.name) \(Int(marked.score.rounded()))",
                     "chiquita \(small.face.name) \(Int(small.score.rounded()))"]
        if direct < 2, face != .neutral { parts.append(learned ? "calibrada sí sale" : "calibrada tampoco") }

        var verdict: Verdict = direct == 2 || learned ? .go : direct == 1 ? .doubtful : .stop
        if face != .neutral {
            if let i = position(of: .pose(face, soft: false)), let start = starts[i],
               let reaction = baseline.firstReaction(in: samples[i] ?? []) {
                let wait = reaction - start
                parts.append("en \(ProbeStats.seconds(wait))")
                if wait > 1.5, verdict == .go { verdict = .doubtful }
            } else {
                parts.append("sin cambio claro")
                if verdict == .go { verdict = .doubtful }
            }
        }
        if face == .surprise, let mean = Self.average(strong.map(baseline.change)), shapedCount > 0 {
            // Posiciones 8 y 9: boca abierta y altura de las cejas.
            parts.append("boca \(mean[8] >= 1 ? "sí" : "no"), cejas \(mean[9] >= 1 ? "sí" : "no")")
        }
        return Check(name: name, value: parts.joined(separator: ", "), verdict: verdict)
    }

    private var coverCheck: Check {
        let name = "Taparte y aparecer"
        guard let covered = coverStart, let i = position(of: .uncover), let shown = starts[i] else {
            return Check(name: name, value: "sin datos", verdict: .measuring)
        }
        guard let lostAt else { return Check(name: name, value: "no notó que te tapaste", verdict: .stop) }
        guard let backAt else { return Check(name: name, value: "te perdió y no volvió en 3 s", verdict: .stop) }
        let lost = lostAt - covered, back = backAt - shown
        return Check(name: name, value: "te pierde en \(ProbeStats.seconds(lost)), te halla en \(ProbeStats.seconds(back))",
                     verdict: max(lost, back) <= 1.5 ? .go : .doubtful)
    }

    /// Aciertos y falsas alarmas contra lo que la persona dijo de su propia cara.
    func spontaneous(baseline: FaceBaseline) -> (felt: Int, caught: Int, still: Int, invented: Int) {
        var result = (felt: 0, caught: 0, still: 0, invented: 0)
        for (scene, moved) in answers {
            // El punto de partida es la cara de leer la preparación, justo antes.
            let before = recorded(.setup(scene)).suffix(45)
            let during = recorded(.punchline(scene))
            let local = before.count >= 10 ? baseline.recentered(on: Array(before)) : baseline
            let seen = local.firstReaction(in: during) != nil
            if moved {
                result.felt += 1
                if seen { result.caught += 1 }
            } else {
                result.still += 1
                if seen { result.invented += 1 }
            }
        }
        return result
    }

    private func spontaneousCheck(baseline: FaceBaseline) -> Check {
        let name = "Reacción espontánea"
        let r = spontaneous(baseline: baseline)
        guard r.felt + r.still > 0 else { return Check(name: name, value: "sin datos", verdict: .measuring) }
        let value = "notó \(r.caught) de \(r.felt) que sentiste, inventó \(r.invented) de \(r.still)"
        if r.felt < 2 {
            return Check(name: name, value: value + ". Casi no moviste la cara, no alcanza para decidir", verdict: .doubtful)
        }
        let hits = Double(r.caught) / Double(r.felt)
        let alarms = r.still > 0 ? Double(r.invented) / Double(r.still) : 0
        if hits < 0.34 { return Check(name: name, value: value, verdict: .stop) }
        // Si todo le parece reacción, acertar no significa nada.
        if alarms > 0.5 { return Check(name: name, value: value, verdict: .stop) }
        return Check(name: name, value: value, verdict: hits >= 0.66 && alarms <= 0.25 && r.still > 0 ? .go : .doubtful)
    }

    func checks() -> [Check] {
        guard isFinished else { return [] }
        guard let baseline else {
            return [Check(name: "Cara relajada", value: "no llegaron caras suficientes", verdict: .stop)]
        }
        return [spontaneousCheck(baseline: baseline)]
            + (Self.posed + [.neutral]).map { check(face: $0, baseline: baseline) }
            + [coverCheck]
    }

    /// Manda la reacción espontánea: sin ella el juego no tiene de qué hablar.
    func verdict() -> Verdict {
        let list = checks()
        guard let first = list.first else { return .measuring }
        if first.verdict != .go { return first.verdict }
        let faces = list.filter { $0.name.hasPrefix("Cara: ") && $0.verdict == .go }.count
        return faces >= 3 ? .go : .doubtful
    }

    func report(simulated: Bool) -> String {
        var lines = [simulated ? "EXPRESIONES, SIMULADO, no cuenta como prueba" : "EXPRESIONES con Presage"]
        lines.append("Resultado: \(verdict().rawValue)")
        lines += checks().map { "\($0.name): \($0.value) [\($0.verdict.rawValue)]" }
        if let relaxed = Self.leader(recorded(.relax)) {
            lines.append("Tu cara relajada la lee: \(relaxed.face.name) \(Int(relaxed.score.rounded()))")
        }
        let span = (endedAt ?? stepStart) - beganAt
        if span > 0 { lines.append("Caras: \(sampleCount), unas \(Int((Double(sampleCount) / span).rounded())) por segundo") }
        lines.append("Puntos de la cara: \(pointCount), "
                     + (shapedCount > 0 ? "boca y cejas medidas" : "no pude medir boca ni cejas"))
        if let lag = BeatDetector.median(lags) {
            lines.append(lag > -0.5 && lag < 30 ? "Retraso de las caras: \(ProbeStats.seconds(lag))"
                                                : "Retraso de las caras: no se puede medir, traen otro reloj")
        }
        lines.append("Silencio más largo: \(ProbeStats.seconds(longestSilence))")
        return lines.joined(separator: "\n")
    }
}
