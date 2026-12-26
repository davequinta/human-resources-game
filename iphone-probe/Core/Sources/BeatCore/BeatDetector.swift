import Foundation

/// One sample of the pulse wave. `time` is in seconds.
struct PulseSample: Equatable {
    var time: Double
    var value: Double
    var confidence: Double
    var usable: Bool
}

struct Beat: Equatable {
    /// Moment of the wave's steepest rise.
    var time: Double
    /// Time of the sample the detector confirmed it with.
    var confirmedAt: Double
    /// Time since the previous beat. It's nil if the signal dropped in between.
    var interval: Double?
    /// The interval fits a human heart and resembles the previous ones.
    var isRegular: Bool
}

/// Presage doesn't send a "beat" event, only the wave. Each beat is a sharp
/// rise, so we look for the slope maxima with a threshold that adjusts
/// itself. Using the slope instead of the peak reports sooner and holds up
/// better against the sway of breathing.
struct BeatDetector {
    private let slopeWindow = 0.15
    private let maxSampleGap = 0.30
    private let learningTime = 2.5
    private let minInterval = 0.33
    private let maxInterval = 1.6

    private var window: [PulseSample] = []
    private var slopes: [(time: Double, value: Double)] = []
    private var segmentStart: Double?
    private var learningMax = 0.0
    private var strengths: [Double] = []
    private var intervals: [Double] = []
    private var lastBeat: Double?

    var medianInterval: Double? { Self.median(intervals) }

    /// A dropout must never turn into a made-up interval.
    mutating func breakSegment() {
        window.removeAll()
        slopes.removeAll()
        segmentStart = nil
        learningMax = 0
        strengths.removeAll()
        lastBeat = nil
    }

    mutating func process(_ sample: PulseSample) -> Beat? {
        guard sample.usable, sample.value.isFinite else {
            breakSegment()
            return nil
        }
        if let last = window.last {
            if sample.time <= last.time { return nil }
            if sample.time - last.time > maxSampleGap { breakSegment() }
        }
        if segmentStart == nil { segmentStart = sample.time }

        window.append(sample)
        window.removeAll { sample.time - $0.time > slopeWindow }
        guard window.count >= 3, let slope = Self.slope(of: window) else { return nil }
        slopes.append(slope)
        if slopes.count > 3 { slopes.removeFirst() }
        guard slopes.count == 3 else { return nil }

        let peak = slopes[1]
        guard peak.value > slopes[0].value, peak.value >= slopes[2].value, peak.value > 0 else { return nil }
        return consider(peak: peak, now: sample.time)
    }

    private mutating func consider(peak: (time: Double, value: Double), now: Double) -> Beat? {
        guard let start = segmentStart else { return nil }

        // At the start of each segment it only learns how strongly the wave rises.
        // A high percentile, not the median: if the wave's rebound sneaks in, the
        // median drops and the detector gets stuck counting double.
        guard let reference = Self.percentile(strengths, 0.75) else {
            learningMax = max(learningMax, peak.value)
            if now - start >= learningTime {
                strengths = [learningMax * 0.8]
                lastBeat = nil
            }
            return nil
        }

        let sinceLast = lastBeat.map { peak.time - $0 }
        let typical = medianInterval ?? 0.85

        // A long stretch without beats: the threshold is no good now, learn it again.
        if let sinceLast, sinceLast > 3 {
            strengths.removeAll()
            learningMax = 0
            segmentStart = now
            lastBeat = nil
            return nil
        }

        let overdue = (sinceLast ?? 0) > 1.6 * typical
        guard peak.value >= reference * (overdue ? 0.28 : 0.45) else { return nil }
        // 0.4 and no more: that way it can recover if it ended up counting every other beat.
        if let sinceLast, sinceLast < max(minInterval, 0.4 * typical) { return nil }

        strengths.append(min(peak.value, reference * 2))
        if strengths.count > 8 { strengths.removeFirst() }
        lastBeat = peak.time

        var regular = false
        if let interval = sinceLast, interval >= minInterval, interval <= maxInterval {
            if let median = medianInterval {
                regular = abs(interval - median) <= 0.2 * median
            }
            intervals.append(interval)
            if intervals.count > 8 { intervals.removeFirst() }
        }
        return Beat(time: peak.time, confirmedAt: now, interval: sinceLast, isRegular: regular)
    }

    /// Least-squares slope, so it doesn't depend on even sampling.
    private static func slope(of points: [PulseSample]) -> (time: Double, value: Double)? {
        let n = Double(points.count)
        let meanT = points.reduce(0) { $0 + $1.time } / n
        let meanV = points.reduce(0) { $0 + $1.value } / n
        var top = 0.0
        var bottom = 0.0
        for p in points {
            top += (p.time - meanT) * (p.value - meanV)
            bottom += (p.time - meanT) * (p.time - meanT)
        }
        guard bottom > 0 else { return nil }
        return (meanT, top / bottom)
    }

    static func median(_ values: [Double]) -> Double? {
        percentile(values, 0.5)
    }

    static func percentile(_ values: [Double], _ p: Double) -> Double? {
        guard !values.isEmpty else { return nil }
        let sorted = values.sorted()
        let position = p * Double(sorted.count - 1)
        let low = Int(position.rounded(.down))
        let high = min(low + 1, sorted.count - 1)
        return sorted[low] + (sorted[high] - sorted[low]) * (position - Double(low))
    }
}
