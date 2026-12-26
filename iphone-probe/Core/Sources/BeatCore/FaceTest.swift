import Foundation

struct FaceStep: Equatable {
    enum Kind: Equatable {
        case relax
        case pause
        case pose(Face, soft: Bool)
        case cover
        case uncover
        /// First you read the setup, then the punchline comes out.
        case setup(Int)
        case punchline(Int)
        case question(Int)
    }

    var kind: Kind
    /// nil waits for the person's answer.
    var duration: Double?
    var title: String
    var detail = ""
    var playsSound = false
}

struct Prompt: Equatable {
    var setup: String
    var punchline: String
    var playsSound = false

    /// A mix of dull and funny ones. The dull ones check that the app doesn't
    /// make up reactions just because the person is reading.
    static let sets: [[Prompt]] = [
        [
            Prompt(setup: "The meeting is on Tuesday.", punchline: "It starts at nine."),
            Prompt(setup: "I went to the doctor because I think I'm a dog. He told me to lie down on the couch.",
                  punchline: "I told him I'm not allowed on it."),
            Prompt(setup: "Count down with me: three, two...", punchline: "BOO!", playsSound: true),
            Prompt(setup: "The file is two megabytes.", punchline: "It's in the usual folder."),
            Prompt(setup: "Keep reading normally, like it's nothing.", punchline: "I saw that face. Yes, that one."),
            Prompt(setup: "Remember when you called someone \"Mom\" who wasn't your mom.",
                  punchline: "Out loud. In front of everyone."),
        ],
        [
            Prompt(setup: "The door is on the left.", punchline: "Push to open."),
            Prompt(setup: "My internet is so slow...", punchline: "it's still loading 2019."),
            Prompt(setup: "This is the most serious question of all.", punchline: "You're holding in a laugh, aren't you?"),
            Prompt(setup: "The pencil is made of wood.", punchline: "It's fifteen centimeters long."),
            Prompt(setup: "Remember the photo you sent to the wrong group chat.",
                  punchline: "Someone took a screenshot."),
            Prompt(setup: "Okay, nothing else is going to happen.", punchline: "LIES!", playsSound: true),
        ],
    ]
}

/// The guided test. It advances with the clock it's given, so it can be tested without an iPhone.
struct FaceTest {
    let steps: [FaceStep]
    private(set) var index = 0
    private(set) var stepStart: Double
    private(set) var isFinished = false

    /// Samples for each step, by step number.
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
        var list = [FaceStep(kind: .relax, duration: 5, title: "Relaxed face", detail: "Look at the screen normally, without doing anything.")]
        // Spontaneous goes first: after acting out faces you're already thinking about your own.
        for (i, scene) in scenes.enumerated() {
            list.append(FaceStep(kind: .setup(i), duration: 3.5, title: scene.setup, detail: "Just read, don't act"))
            list.append(FaceStep(kind: .punchline(i), duration: 4, title: scene.punchline, playsSound: scene.playsSound))
            list.append(FaceStep(kind: .question(i), duration: nil, title: "Did your face move?", detail: "Even if only a little"))
        }
        let rounds: [(faces: [Face], soft: Bool)] = [
            ([.happy, .surprise, .sad, .angry, .neutral], false),
            ([.surprise, .angry, .neutral, .happy, .sad], true),
        ]
        for round in rounds {
            for face in round.faces {
                list.append(FaceStep(kind: .pause, duration: 2, title: "Relaxed face",
                                     detail: "Next: \(face.name)\(round.soft ? ", small" : "")"))
                list.append(FaceStep(kind: .pose(face, soft: round.soft), duration: holdTime,
                                     title: face == .neutral ? "Stay neutral" : "\(face.name.capitalized)!",
                                     detail: round.soft ? "Just a little, like on a call" : "Make it big, and hold it"))
            }
        }
        list.append(FaceStep(kind: .pause, duration: 2, title: "Relaxed face", detail: "Next: cover your face"))
        list.append(FaceStep(kind: .cover, duration: 3, title: "Cover your face", detail: "With both hands. A sound plays when you can look."))
        list.append(FaceStep(kind: .uncover, duration: 3, title: "Peekaboo!", detail: "Take your hands away", playsSound: true))
        return list
    }

    // MARK: Inputs

    mutating func add(_ sample: FaceSample, cameraTime: Double?, points: Int) {
        guard !isFinished else { return }
        let now = sample.arrivedAt
        // The silence while the face is covered is on purpose, not a failure.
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

    /// Must be called often: the clock moves the steps and notices when faces stop arriving.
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

    /// The last part of each pose, once the face is in place.
    private func settled(_ kind: FaceStep.Kind) -> [FaceSample] {
        guard let i = position(of: kind), let start = starts[i] else { return [] }
        return recorded(kind).filter { $0.arrivedAt - start >= Self.holdTime - 1.3 }
    }

    // MARK: Results

    var baseline: FaceBaseline? { FaceBaseline(samples: recorded(.relax)) }

    private static func average(_ rows: [[Double]]) -> [Double]? {
        guard let first = rows.first else { return nil }
        return first.indices.map { i in rows.reduce(0) { $0 + $1[i] } / Double(rows.count) }
    }

    private static func leader(_ samples: [FaceSample]) -> (face: Face, score: Double)? {
        guard let mean = average(samples.map(\.scores)), let i = mean.indices.max(by: { mean[$0] < mean[$1] }) else { return nil }
        return (Face.allCases[i], mean[i])
    }

    /// Learns each face from the big round and tries to recognize the small one.
    /// The second round never goes into the learning, or the result would be cheating.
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

        // Direction is compared, not size: the small one points the same way
        // as the big one, but doesn't get as far.
        func closeness(_ other: [Double]) -> Double {
            let dot = zip(live, other).reduce(0) { $0 + $1.0 * $1.1 }
            let size = live.reduce(0) { $0 + $1 * $1 }.squareRoot() * other.reduce(0) { $0 + $1 * $1 }.squareRoot()
            return size > 0 ? dot / size : -1
        }
        let best = templates.filter { $0.face != .neutral }.max { closeness($0.change) < closeness($1.change) }
        return best?.face == face
    }

    private func check(face: Face, baseline: FaceBaseline) -> Check {
        let name = "Face: \(face.name)"
        let strong = settled(.pose(face, soft: false))
        let soft = settled(.pose(face, soft: true))
        guard let marked = Self.leader(strong), let small = Self.leader(soft) else {
            return Check(name: name, value: "no data arrived", verdict: .stop)
        }
        let direct = (marked.face == face ? 1 : 0) + (small.face == face ? 1 : 0)
        let learned = recognizedSoftly(face, from: baseline)

        var parts = ["big one reads as \(marked.face.name) \(Int(marked.score.rounded()))",
                     "small one as \(small.face.name) \(Int(small.score.rounded()))"]
        if direct < 2, face != .neutral { parts.append(learned ? "calibrated gets it" : "calibrated misses it too") }

        var verdict: Verdict = direct == 2 || learned ? .go : direct == 1 ? .doubtful : .stop
        if face != .neutral {
            if let i = position(of: .pose(face, soft: false)), let start = starts[i],
               let reaction = baseline.firstReaction(in: samples[i] ?? []) {
                let wait = reaction - start
                parts.append("in \(ProbeStats.seconds(wait))")
                if wait > 1.5, verdict == .go { verdict = .doubtful }
            } else {
                parts.append("no clear change")
                if verdict == .go { verdict = .doubtful }
            }
        }
        if face == .surprise, let mean = Self.average(strong.map(baseline.change)), shapedCount > 0 {
            // Positions 8 and 9: mouth opening and brow height.
            parts.append("mouth \(mean[8] >= 1 ? "yes" : "no"), brows \(mean[9] >= 1 ? "yes" : "no")")
        }
        return Check(name: name, value: parts.joined(separator: ", "), verdict: verdict)
    }

    private var coverCheck: Check {
        let name = "Cover and reappear"
        guard let covered = coverStart, let i = position(of: .uncover), let shown = starts[i] else {
            return Check(name: name, value: "no data", verdict: .measuring)
        }
        guard let lostAt else { return Check(name: name, value: "didn't notice you covered up", verdict: .stop) }
        guard let backAt else { return Check(name: name, value: "lost you and didn't recover within 3 s", verdict: .stop) }
        let lost = lostAt - covered, back = backAt - shown
        return Check(name: name, value: "loses you in \(ProbeStats.seconds(lost)), finds you in \(ProbeStats.seconds(back))",
                     verdict: max(lost, back) <= 1.5 ? .go : .doubtful)
    }

    /// Hits and false alarms against what the person said about their own face.
    func spontaneous(baseline: FaceBaseline) -> (felt: Int, caught: Int, still: Int, invented: Int) {
        var result = (felt: 0, caught: 0, still: 0, invented: 0)
        for (scene, moved) in answers {
            // The starting point is the face while reading the setup, right before.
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
        let name = "Spontaneous reaction"
        let r = spontaneous(baseline: baseline)
        guard r.felt + r.still > 0 else { return Check(name: name, value: "no data", verdict: .measuring) }
        let value = "caught \(r.caught) of \(r.felt) you felt, made up \(r.invented) of \(r.still)"
        if r.felt < 2 {
            return Check(name: name, value: value + ". Your face barely moved, not enough to decide", verdict: .doubtful)
        }
        let hits = Double(r.caught) / Double(r.felt)
        let alarms = r.still > 0 ? Double(r.invented) / Double(r.still) : 0
        if hits < 0.34 { return Check(name: name, value: value, verdict: .stop) }
        // If everything looks like a reaction to it, getting one right means nothing.
        if alarms > 0.5 { return Check(name: name, value: value, verdict: .stop) }
        return Check(name: name, value: value, verdict: hits >= 0.66 && alarms <= 0.25 && r.still > 0 ? .go : .doubtful)
    }

    func checks() -> [Check] {
        guard isFinished else { return [] }
        guard let baseline else {
            return [Check(name: "Relaxed face", value: "not enough faces arrived", verdict: .stop)]
        }
        return [spontaneousCheck(baseline: baseline)]
            + (Self.posed + [.neutral]).map { check(face: $0, baseline: baseline) }
            + [coverCheck]
    }

    /// The spontaneous reaction decides: without it the game has nothing to talk about.
    func verdict() -> Verdict {
        let list = checks()
        guard let first = list.first else { return .measuring }
        if first.verdict != .go { return first.verdict }
        let faces = list.filter { $0.name.hasPrefix("Face: ") && $0.verdict == .go }.count
        return faces >= 3 ? .go : .doubtful
    }

    func report(simulated: Bool) -> String {
        var lines = [simulated ? "EXPRESSIONS, SIMULATED, doesn't count as a test" : "EXPRESSIONS with Presage"]
        lines.append("Result: \(verdict().rawValue)")
        lines += checks().map { "\($0.name): \($0.value) [\($0.verdict.rawValue)]" }
        if let relaxed = Self.leader(recorded(.relax)) {
            lines.append("Your relaxed face reads as: \(relaxed.face.name) \(Int(relaxed.score.rounded()))")
        }
        let span = (endedAt ?? stepStart) - beganAt
        if span > 0 { lines.append("Faces: \(sampleCount), about \(Int((Double(sampleCount) / span).rounded())) per second") }
        lines.append("Face points: \(pointCount), "
                     + (shapedCount > 0 ? "mouth and brows measured" : "couldn't measure mouth or brows"))
        if let lag = BeatDetector.median(lags) {
            lines.append(lag > -0.5 && lag < 30 ? "Face lag: \(ProbeStats.seconds(lag))"
                                                : "Face lag: can't be measured, they use a different clock")
        }
        lines.append("Longest silence: \(ProbeStats.seconds(longestSilence))")
        return lines.joined(separator: "\n")
    }
}
