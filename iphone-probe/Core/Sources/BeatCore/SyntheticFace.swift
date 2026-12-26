import Foundation

/// MADE-UP face, to see the screen and test the measurements without a camera.
struct SyntheticFace {
    /// Like the case measured in another entry: surprise comes out "neutral" and
    /// only shows in the mouth and brows.
    var hidesSurprise = true
    private var level = 0.0
    private var current: Face = .neutral
    private var rng: SeededGenerator

    init(seed: UInt64 = 1) { rng = SeededGenerator(seed: seed) }

    /// `amount` goes from 0 to 1. The face doesn't jump, it gets there gradually.
    mutating func sample(at time: Double, showing face: Face, amount: Double) -> (sample: FaceSample, points: [FacePoint]) {
        if face != current, level < 0.1 { current = face }
        level += ((face == current ? amount : 0) - level) * 0.25

        var scores = Array(repeating: 1.0, count: 8)
        scores[Face.neutral.rawValue - 1] = 48
        scores[Face.sad.rawValue - 1] = 45
        if current != .neutral, !(hidesSurprise && current == .surprise) {
            for i in scores.indices { scores[i] *= 1 - level }
            scores[current.rawValue - 1] += 95 * level
        }
        for i in scores.indices { scores[i] = max(0, min(100, scores[i] + jitter(1.5))) }

        let points = Self.points(face: current, level: level).map {
            FacePoint(x: $0.x + jitter(0.4), y: $0.y + jitter(0.4))
        }
        return (FaceSample(arrivedAt: time, scores: scores, shape: FaceShape(points: points)), points)
    }

    private mutating func jitter(_ size: Double) -> Double { Double.random(in: -size...size, using: &rng) }

    /// Places only the points that are used, in pixels.
    private static func points(face: Face, level: Double) -> [FacePoint] {
        var p = Array(repeating: FacePoint(x: 360, y: 600), count: 478)
        let brow = face == .surprise ? 24.0 : face == .angry ? -14 : 0
        let open = face == .surprise ? 45.0 : face == .happy ? 10 : 0
        let wide = face == .happy ? 24.0 : face == .surprise ? -12 : 0
        let lift = face == .happy ? 16.0 : face == .sad ? -12 : 0
        p[33] = FacePoint(x: 260, y: 500)
        p[263] = FacePoint(x: 460, y: 500)
        p[105] = FacePoint(x: 290, y: 450 - brow * level)
        p[334] = FacePoint(x: 430, y: 450 - brow * level)
        p[13] = FacePoint(x: 360, y: 699 - open * level / 2)
        p[14] = FacePoint(x: 360, y: 701 + open * level / 2)
        p[61] = FacePoint(x: 310 - wide * level / 2, y: 700 - lift * level)
        p[291] = FacePoint(x: 410 + wide * level / 2, y: 700 - lift * level)
        p[152] = FacePoint(x: 360, y: 800 + open * level / 2)
        return p
    }
}
