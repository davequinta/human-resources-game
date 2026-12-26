import SwiftUI
import UIKit
#if canImport(SmartSpectra)
import SmartSpectra
#endif

@MainActor
struct ContentView: View {
    @State private var beats = ProbeModel()
    @State private var faces = FaceModel()
    @Environment(\.scenePhase) private var scenePhase

    var body: some View {
        ScrollView {
            VStack(spacing: 16) {
                if beats.isRunning {
                    if beats.mode == .simulated { SimulatedBanner() }
                    LiveSection(model: beats)
                    ResultsSection(title: "Heartbeats", verdict: beats.verdict, checks: beats.checks)
                } else if faces.isRunning {
                    FaceSection(model: faces)
                } else {
                    if let failure = faces.failure ?? beats.failure {
                        FailureNote(text: failure)
                    }
                    StartSection(beats: beats, faces: faces)
                    if faces.report != nil {
                        if faces.mode == .simulated { SimulatedBanner() }
                        ResultsSection(title: "Expressions", verdict: faces.verdict, checks: faces.checks)
                    }
                    if beats.report != nil {
                        if beats.mode == .simulated { SimulatedBanner() }
                        ResultsSection(title: "Heartbeats", verdict: beats.verdict, checks: beats.checks)
                    }
                    ExportSection(beats: beats, faces: faces)
                }
            }
            .padding()
        }
        .fullScreenCover(isPresented: $beats.isTapping) {
            TapSheet(model: beats)
        }
        .onChange(of: beats.isRunning || faces.isRunning) { _, running in
            UIApplication.shared.isIdleTimerDisabled = running
        }
        .onChange(of: scenePhase) { _, phase in
            if phase == .background {
                Task {
                    await beats.stop()
                    await faces.stop()
                }
            }
        }
    }
}

@MainActor
struct SimulatedBanner: View {
    var body: some View {
        Text("SIMULATED: this data is made up")
            .font(.headline)
            .foregroundColor(.black)
            .frame(maxWidth: .infinity)
            .padding(10)
            .background(Color.orange)
            .cornerRadius(12)
    }
}

@MainActor
struct FailureNote: View {
    let text: String

    var body: some View {
        Text(text)
            .font(.callout)
            .frame(maxWidth: .infinity, alignment: .leading)
            .padding()
            .background(Color.red.opacity(0.15))
            .cornerRadius(12)
    }
}

@MainActor
struct StartSection: View {
    let beats: ProbeModel
    let faces: FaceModel

    private var isStarting: Bool { beats.isStarting || faces.isStarting }

    var body: some View {
        VStack(alignment: .leading, spacing: 12) {
            Text("Presage test")
                .font(.title2.bold())
            Text("Prop up the iPhone, with good light in front of you. Keep your face and chest in view.")
                .foregroundColor(.secondary)
            Button {
                Task { await faces.start(.presage) }
            } label: {
                Text(isStarting ? "Starting..." : "Test expressions, 2 minutes")
                    .frame(maxWidth: .infinity)
            }
            .buttonStyle(.borderedProminent)
            .controlSize(.large)
            .disabled(isStarting || PresageKey.value == nil)
            Button {
                Task { await beats.start(.presage) }
            } label: {
                Text("Test heartbeats, 3 minutes")
                    .frame(maxWidth: .infinity)
            }
            .buttonStyle(.bordered)
            .controlSize(.large)
            .disabled(isStarting || PresageKey.value == nil)

            if PresageKey.value == nil {
                Text("Your API key is missing in Config/Secrets.xcconfig. Paste it and run the app again.")
                    .font(.footnote)
                    .foregroundColor(.orange)
            }
            HStack {
                Button("Simulated expressions") { Task { await faces.start(.simulated) } }
                Spacer()
                Button("Simulated heartbeats") { Task { await beats.start(.simulated) } }
            }
            .font(.footnote)
            .disabled(isStarting)
        }
    }
}

/// A single text to copy, with whatever has been run.
@MainActor
struct ExportSection: View {
    let beats: ProbeModel
    let faces: FaceModel

    private var text: String {
        [faces.report, beats.report].compactMap { $0 }.joined(separator: "\n\n")
    }

    var body: some View {
        VStack(alignment: .leading, spacing: 10) {
            if !text.isEmpty {
                Button("Copy result") { UIPasteboard.general.string = text }
                    .buttonStyle(.borderedProminent)
            }
            if let file = faces.recording {
                ShareLink("Save expression data", item: file)
            }
            if let file = beats.recording {
                ShareLink("Save heartbeat data", item: file)
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
    }
}

/// The guided test. It doesn't show what Presage is reading: if the person sees
/// the score, they start performing for it.
@MainActor
struct FaceSection: View {
    let model: FaceModel

    var body: some View {
        VStack(spacing: 16) {
            if model.mode == .simulated { SimulatedBanner() }
            CameraView(isSimulated: model.mode == .simulated)
            if let step = model.step {
                ProgressView(value: model.progress)
                Text(step.title)
                    .font(.title2.bold())
                    .multilineTextAlignment(.center)
                    .frame(minHeight: 90)
                Text(step.detail).foregroundColor(.secondary)
                if case .question = step.kind {
                    HStack(spacing: 16) {
                        Button("Yes, a bit") { model.answer(true) }
                            .buttonStyle(.borderedProminent)
                        Button("Not at all") { model.answer(false) }
                            .buttonStyle(.bordered)
                    }
                    .controlSize(.large)
                }
            } else {
                Text("Looking for your face").font(.title2.bold())
                Text(model.hint ?? "Look straight at the camera").foregroundColor(.secondary)
            }
            Button("Cancel") { Task { await model.stop() } }
                .buttonStyle(.bordered)
                .tint(.red)
        }
    }
}

@MainActor
struct LiveSection: View {
    let model: ProbeModel

    var body: some View {
        VStack(spacing: 12) {
            ZStack(alignment: .bottom) {
                CameraView(isSimulated: model.mode == .simulated)
                if let hint = model.hint {
                    Text(hint)
                        .font(.callout.bold())
                        .foregroundColor(.white)
                        .padding(8)
                        .background(Color.black.opacity(0.7))
                        .cornerRadius(8)
                        .padding(8)
                }
            }

            HStack {
                VStack(alignment: .leading) {
                    Text("Price").font(.caption).foregroundColor(.secondary)
                    Text("$\(model.price.current)")
                        .font(.system(size: 52, weight: .bold))
                        .monospacedDigit()
                }
                Spacer()
                VStack(alignment: .trailing) {
                    Text("Pulse").font(.caption).foregroundColor(.secondary)
                    Text(model.bpm.map { "\(Int($0.rounded()))" } ?? "...")
                        .font(.system(size: 52, weight: .bold))
                        .monospacedDigit()
                    Text(changeText).font(.caption).foregroundColor(.secondary)
                }
            }

            WaveView(model: model)
                .frame(height: 90)

            HStack {
                if let sold = model.price.soldAt {
                    Text("Bought at $\(sold)").font(.headline)
                    Spacer()
                    Button("Another round") { model.newRound() }
                        .buttonStyle(.bordered)
                } else {
                    Text("\(model.beatCount) beats").font(.headline)
                    Spacer()
                    Button("Buy") { model.buy() }
                        .buttonStyle(.borderedProminent)
                }
            }

            HStack {
                Button("Count the ones I feel") { model.beginTapping() }
                    .buttonStyle(.bordered)
                Spacer()
                Button("Stop") { Task { await model.stop() } }
                    .buttonStyle(.bordered)
                    .tint(.red)
            }
        }
    }

    private var changeText: String {
        guard let bpm = model.bpm, let rest = model.restingRate else { return "calculating" }
        let change = Int((bpm - rest).rounded())
        return "resting \(Int(rest.rounded())), now \(change >= 0 ? "+" : "")\(change)"
    }
}

/// Separate, like the waveform, so each frame doesn't redraw the whole screen.
@MainActor
struct CameraView: View {
    let isSimulated: Bool

    var body: some View {
        ZStack {
            Color.black
            if isSimulated {
                Text("No camera").foregroundColor(.gray)
            } else {
                #if canImport(SmartSpectra)
                if let image = SmartSpectraSDK.shared.imageOutput {
                    Image(uiImage: image).resizable().scaledToFit()
                } else {
                    ProgressView().tint(.white)
                }
                #endif
            }
        }
        .frame(height: isSimulated ? 90 : 320)
        .cornerRadius(12)
    }
}

@MainActor
struct WaveView: View {
    let model: ProbeModel

    var body: some View {
        let samples = model.trace
        let beats = model.beatMarks
        return Canvas { context, size in
            guard let last = samples.last, samples.count > 1 else { return }
            let values = samples.map(\.value)
            let low = values.min() ?? 0
            let span = max((values.max() ?? 1) - low, 0.000001)
            func x(_ time: Double) -> CGFloat {
                CGFloat(1 - (last.time - time) / 6) * size.width
            }
            for beat in beats {
                var line = Path()
                line.move(to: CGPoint(x: x(beat), y: 0))
                line.addLine(to: CGPoint(x: x(beat), y: size.height))
                context.stroke(line, with: .color(.red), lineWidth: 2)
            }
            var path = Path()
            for (index, sample) in samples.enumerated() {
                let y = CGFloat(1 - (sample.value - low) / span) * (size.height - 8) + 4
                let point = CGPoint(x: x(sample.time), y: y)
                if index == 0 { path.move(to: point) } else { path.addLine(to: point) }
            }
            context.stroke(path, with: .color(last.usable ? .green : .gray), lineWidth: 2)
        }
        .background(Color.gray.opacity(0.12))
        .cornerRadius(12)
    }
}

@MainActor
struct ResultsSection: View {
    let title: String
    let verdict: Verdict
    let checks: [Check]

    var body: some View {
        VStack(alignment: .leading, spacing: 10) {
            HStack {
                Text(title).font(.headline)
                Spacer()
                Text(verdict.rawValue)
                    .font(.headline)
                    .foregroundColor(color(verdict))
            }
            ForEach(checks) { check in
                HStack(alignment: .top) {
                    Circle()
                        .fill(color(check.verdict))
                        .frame(width: 10, height: 10)
                        .padding(.top, 5)
                    VStack(alignment: .leading) {
                        Text(check.name).font(.subheadline)
                        Text(check.value).font(.footnote).foregroundColor(.secondary)
                    }
                }
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
    }

    private func color(_ verdict: Verdict) -> Color {
        switch verdict {
        case .go: return .green
        case .doubtful: return .orange
        case .stop: return .red
        case .measuring: return .gray
        }
    }
}

@MainActor
struct TapSheet: View {
    let model: ProbeModel

    var body: some View {
        VStack(spacing: 24) {
            if model.mode == .simulated { SimulatedBanner() }
            Text("Feel your pulse on your neck with one hand. With the other, tap the circle on every beat, without moving your face.")
                .multilineTextAlignment(.center)
            Button {
                model.tap()
            } label: {
                ZStack {
                    Circle().fill(Color.red)
                    Text("\(model.tapCount)")
                        .font(.system(size: 64, weight: .bold))
                        .foregroundColor(.white)
                }
                .frame(width: 240, height: 240)
            }
            .buttonStyle(.plain)
            Text(model.tapCount < 30 ? "Get to 30" : "Done, you can finish now")
                .foregroundColor(.secondary)
            Button("Finish") { model.endTapping() }
                .buttonStyle(.borderedProminent)
        }
        .padding()
        .interactiveDismissDisabled()
    }
}
