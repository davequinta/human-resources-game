import Foundation

/// Las expresiones de Presage, con los mismos números que su documentación.
enum Face: Int, CaseIterable {
    case angry = 1, contempt, disgust, fear, happy, neutral, sad, surprise

    var name: String {
        switch self {
        case .angry: return "enojo"
        case .contempt: return "desprecio"
        case .disgust: return "asco"
        case .fear: return "miedo"
        case .happy: return "sonrisa"
        case .neutral: return "neutral"
        case .sad: return "tristeza"
        case .surprise: return "sorpresa"
        }
    }
}

struct FacePoint: Equatable {
    var x: Double
    var y: Double
}

/// Boca y cejas medidas con los puntos de la cara. Todo va dividido entre el
/// ancho de los ojos, así no cambia si la persona se acerca o se aleja.
struct FaceShape: Equatable {
    var mouthOpen: Double
    var browHeight: Double
    var mouthWidth: Double
    var cornerLift: Double

    var values: [Double] { [mouthOpen, browHeight, mouthWidth, cornerLift] }

    /// Presage no documenta el orden de sus puntos. Son 478 según otra entrega,
    /// el mismo número que la malla de MediaPipe, así que se prueba ese orden y
    /// se descarta si lo que sale no tiene forma de cara.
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
        // "Abajo" va de los ojos a la boca, aunque la cabeza esté ladeada.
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
    /// Cuándo llegó a la app. El juego vive en este tiempo, no en el de la cámara.
    var arrivedAt: Double
    /// Puntaje de 0 a 100 para cada valor de `Face.allCases`.
    var scores: [Double]
    var shape: FaceShape?

    var top: Face? {
        guard let best = scores.indices.max(by: { scores[$0] < scores[$1] }), scores[best] > 0 else { return nil }
        return Face.allCases[best]
    }

    func score(_ face: Face) -> Double { scores[face.rawValue - 1] }

    /// Puntajes y medidas juntos. Sin puntos, las medidas quedan en nil.
    var channels: [Double?] {
        scores.map { $0 } + (shape.map { $0.values.map { $0 } } ?? [nil, nil, nil, nil])
    }
}

/// La cara relajada de esta persona. Presage puede leer una cara en reposo como
/// triste, así que lo que importa es cuánto cambia, no el puntaje suelto.
struct FaceBaseline {
    /// Lo mínimo que tiene que moverse cada canal para contar como cambio:
    /// puntos de puntaje, y fracciones del ancho de los ojos. Criterio nuestro.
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
            // Si la cara relajada ya baila mucho, se le exige más al cambio.
            let spread = median.map { m in BeatDetector.median(values.map { abs($0 - m) }) ?? 0 } ?? 0
            width.append(max(Self.tolerances[channel], 4 * 1.48 * spread))
        }
    }

    /// El mismo ruido, pero medido desde otro punto de partida.
    func recentered(on samples: [FaceSample]) -> FaceBaseline {
        var copy = self
        let rows = samples.map(\.channels)
        for channel in center.indices {
            copy.center[channel] = BeatDetector.median(rows.compactMap { $0[channel] }) ?? center[channel]
        }
        return copy
    }

    /// Cambio por canal. 1 es lo mínimo que cuenta.
    func change(of sample: FaceSample) -> [Double] {
        zip(sample.channels, zip(center, width)).map { value, reference in
            guard let value, let middle = reference.0 else { return 0 }
            return max(-8, min(8, (value - middle) / reference.1))
        }
    }

    func strength(of sample: FaceSample) -> Double {
        change(of: sample).map(abs).max() ?? 0
    }

    /// Primer momento de un cambio que se sostiene, para que un parpadeo o una
    /// muestra mala no cuenten como reacción.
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
