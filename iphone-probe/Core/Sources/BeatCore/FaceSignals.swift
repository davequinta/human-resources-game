import Foundation

/// Presage's expressions, with the same numbers as its documentation.
enum Face: Int, CaseIterable {
    case angry = 1, contempt, disgust, fear, happy, neutral, sad, surprise

    var name: String {
        switch self {
        case .angry: return "anger"
        case .contempt: return "contempt"
        case .disgust: return "disgust"
        case .fear: return "fear"
        case .happy: return "smile"
        case .neutral: return "neutral"
        case .sad: return "sadness"
        case .surprise: return "surprise"
        }
    }
}

struct FacePoint: Equatable {
    var x: Double
    var y: Double
}

/// Mouth and brows measured with the face points. Everything is divided by the
/// eye width, so it doesn't change if the person moves closer or farther away.
struct FaceShape: Equatable {
    var mouthOpen: Double
    var browHeight: Double
    var mouthWidth: Double
    var cornerLift: Double

    var values: [Double] { [mouthOpen, browHeight, mouthWidth, cornerLift] }

    /// Presage doesn't document the order of its points. There are 478 according to
    /// another entry, the same number as the MediaPipe mesh, so that order is tried
    /// and discarded if the result isn't shaped like a face.
    init?(points p: [FacePoint]) {
        guard p.count == 468 || p.count == 478 else { return nil }
        func distance(_ a: FacePoint, _ b: FacePoint) -> Double {
            ((a.x - b.x) * (a.x - b.x) + (a.y - b.y) * (a.y - b.y)).squareRoot()
        }
        func middle(_ a: FacePoint, _ b: FacePoint) -> FacePoint {
            FacePoint(x: (a.x + b.x) / 2, y: (a.y + b.y) / 2)
        }
        let scale = distance(p[33], p[263])
        guard scale > 0 else { return nil }

        let eyes = middle(p[33], p[263])
        let mouth = middle(p[13], p[14])
        let eyesToMouth = distance(eyes, mouth)
        guard eyesToMouth > 0 else { return nil }
        // "Down" goes from the eyes to the mouth, even if the head is tilted.
        let down = FacePoint(x: (mouth.x - eyes.x) / eyesToMouth, y: (mouth.y - eyes.y) / eyesToMouth)
        func depth(_ q: FacePoint) -> Double {
            ((q.x - eyes.x) * down.x + (q.y - eyes.y) * down.y) / scale
        }

        let brows = middle(p[105], p[334])
        let corners = middle(p[61], p[291])
        let chin = depth(p[152])
        guard depth(brows) < 0, depth(mouth) > 0.3, chin > depth(mouth), chin < 3,
              abs(depth(corners) - depth(mouth)) < 0.5 else { return nil }

        mouthOpen = distance(p[13], p[14]) / scale
        browHeight = -depth(brows)
        mouthWidth = distance(p[61], p[291]) / scale
        cornerLift = depth(mouth) - depth(corners)
        guard mouthWidth > 0.2, mouthWidth < 1.5 else { return nil }
    }
}

struct FaceSample: Equatable {
    /// When it reached the app. The game lives in this time, not the camera's.
    var arrivedAt: Double
    /// Score from 0 to 100 for each value in `Face.allCases`.
    var scores: [Double]
    var shape: FaceShape?

    var top: Face? {
        guard let best = scores.indices.max(by: { scores[$0] < scores[$1] }), scores[best] > 0 else { return nil }
        return Face.allCases[best]
    }

    func score(_ face: Face) -> Double { scores[face.rawValue - 1] }

    /// Scores and measurements together. Without points, the measurements stay nil.
    var channels: [Double?] {
        scores.map { $0 } + (shape.map { $0.values.map { $0 } } ?? [nil, nil, nil, nil])
    }
}

/// This person's relaxed face. Presage can read a face at rest as
/// sad, so what matters is how much it changes, not the raw score.
struct FaceBaseline {
    /// The minimum each channel has to move to count as a change:
    /// score points, and fractions of the eye width. Our own judgment.
    static let tolerances = Array(repeating: 12.0, count: 8) + [0.05, 0.03, 0.05, 0.03]

    private(set) var center: [Double?]
    private(set) var width: [Double]

    init?(samples: [FaceSample]) {
        guard samples.count >= 10 else { return nil }
        let rows = samples.map(\.channels)
        center = []
        width = []
        for channel in Self.tolerances.indices {
            let values = rows.compactMap { $0[channel] }
            let median = BeatDetector.median(values)
            center.append(median)
            // If the relaxed face already jitters a lot, a change has to be bigger.
            let spread = median.map { m in BeatDetector.median(values.map { abs($0 - m) }) ?? 0 } ?? 0
            width.append(max(Self.tolerances[channel], 4 * 1.48 * spread))
        }
    }

    /// The same noise, but measured from a different starting point.
    func recentered(on samples: [FaceSample]) -> FaceBaseline {
        var copy = self
        let rows = samples.map(\.channels)
        for channel in center.indices {
            copy.center[channel] = BeatDetector.median(rows.compactMap { $0[channel] }) ?? center[channel]
        }
        return copy
    }

    /// Change per channel. 1 is the minimum that counts.
    func change(of sample: FaceSample) -> [Double] {
        zip(sample.channels, zip(center, width)).map { value, reference in
            guard let value, let middle = reference.0 else { return 0 }
            return max(-8, min(8, (value - middle) / reference.1))
        }
    }

    func strength(of sample: FaceSample) -> Double {
        change(of: sample).map(abs).max() ?? 0
    }

    /// First moment of a change that holds, so that a blink or one
    /// bad sample doesn't count as a reaction.
    func firstReaction(in samples: [FaceSample], lasting: Double = 0.3) -> Double? {
        var start: Double?
        for sample in samples {
            if strength(of: sample) >= 1 {
                if start == nil { start = sample.arrivedAt }
                if let start, sample.arrivedAt - start >= lasting { return start }
            } else {
                start = nil
            }
        }
        return nil
    }
}
