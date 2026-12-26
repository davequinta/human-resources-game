import AVFoundation

/// The "thump-thump" the rivals would hear. Generated here to avoid loading a file.
/// No vibration: it would move the camera and dirty the signal.
@MainActor
final class BeatSound {
    private var player: AVAudioPlayer?
    private var alert: AVAudioPlayer?

    func prepare() {
        try? AVAudioSession.sharedInstance().setCategory(.playback, options: [.mixWithOthers])
        try? AVAudioSession.sharedInstance().setActive(true)
        player = try? AVAudioPlayer(data: Self.wave { Self.thump($0, frequency: 95) + 0.6 * Self.thump($0 - 0.14, frequency: 125) })
        player?.prepareToPlay()
        alert = try? AVAudioPlayer(data: Self.wave { Self.thump($0, frequency: 620) + Self.thump($0 - 0.07, frequency: 930) })
        alert?.prepareToPlay()
    }

    func play() {
        player?.currentTime = 0
        player?.play()
    }

    /// A short scare, and the cue that you can uncover your face now.
    func playAlert() {
        alert?.currentTime = 0
        alert?.play()
    }

    private static func wave(_ shape: (Double) -> Double) -> Data {
        let rate = 22_050
        let count = rate * 3 / 10
        var samples = [Int16]()
        samples.reserveCapacity(count)
        for i in 0..<count {
            let t = Double(i) / Double(rate)
            samples.append(Int16(max(-1, min(1, shape(t))) * 30_000))
        }

        var data = Data()
        func put<T: FixedWidthInteger>(_ value: T) {
            withUnsafeBytes(of: value.littleEndian) { data.append(contentsOf: $0) }
        }
        data.append(contentsOf: Array("RIFF".utf8))
        put(UInt32(36 + count * 2))
        data.append(contentsOf: Array("WAVEfmt ".utf8))
        put(UInt32(16)); put(UInt16(1)); put(UInt16(1))
        put(UInt32(rate)); put(UInt32(rate * 2)); put(UInt16(2)); put(UInt16(16))
        data.append(contentsOf: Array("data".utf8))
        put(UInt32(count * 2))
        samples.forEach { put($0) }
        return data
    }

    private static func thump(_ t: Double, frequency: Double) -> Double {
        guard t >= 0 else { return 0 }
        return 0.9 * sin(2 * .pi * frequency * t) * exp(-t * 28) * min(1, t * 400)
    }
}
