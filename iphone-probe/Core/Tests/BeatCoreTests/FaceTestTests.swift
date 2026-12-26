import XCTest
@testable import BeatCore

final class FaceTestTests: XCTestCase {
    struct Person {
        /// How much the face moves on each punchline, and whether they admit it.
        var reactions: [Double] = [0, 0.4, 0.8, 0, 0.35, 0.3]
        var soft = 0.35
        var reactionTime = 0.4
        var lag = 0.15
        var hidesSurprise = true
        var coverHidesFace = true
        var scoresFrozen = false
        var brokenPoints = false
        var restless = false
    }

    func run(_ person: Person = Person(), seed: UInt64 = 1) -> FaceTest {
        var test = FaceTest(startedAt: 0, scenes: Prompt.sets[0])
        var face = SyntheticFace(seed: seed)
        face.hidesSurprise = person.hidesSurprise
        var queue: [(at: Double, sample: FaceSample)] = []
        var t = 0.0
        while !test.isFinished, t < 400 {
            t += 1.0 / 30
            let inStep = t - test.stepStart
            var show = Face.neutral, amount = 0.0, hidden = false
            switch test.step.kind {
            case .pose(let f, let soft) where inStep > person.reactionTime:
                show = f; amount = soft ? person.soft : 1
            case .punchline(let i) where inStep > person.reactionTime && inStep < 2.5:
                show = i == 2 ? .surprise : .happy; amount = person.reactions[i]
            case .cover where inStep > person.reactionTime: hidden = person.coverHidesFace
            case .uncover where inStep < person.reactionTime: hidden = person.coverHidesFace
            default: break
            }
            if person.restless, Int(t / 1.5) % 2 == 0 { show = .happy; amount = 0.7 }
            var (sample, _) = face.sample(at: t, showing: show, amount: amount)
            if person.scoresFrozen { sample.scores = [1, 1, 1, 1, 1, 50, 45, 1]; sample.shape = nil }
            if person.brokenPoints { sample.shape = nil }
            if !hidden { queue.append((t + person.lag, sample)) }
            while let next = queue.first, next.at <= t {
                queue.removeFirst()
                var s = next.sample; let camera = s.arrivedAt
                s.arrivedAt = t
                test.add(s, cameraTime: camera, points: 478)
            }
            test.tick(now: t)
            if case .question(let i) = test.step.kind { test.answer(person.reactions[i] > 0, now: t) }
        }
        XCTAssertTrue(test.isFinished)
        return test
    }

    func verdict(_ test: FaceTest, _ name: String) -> Verdict? {
        test.checks().first { $0.name == name }?.verdict
    }

    func testAGoodRunPassesEvenIfSurpriseReadsAsNeutral() {
        for seed in 1...20 {
            let test = run(seed: UInt64(seed))
            XCTAssertEqual(test.verdict(), .go, test.report(simulated: true))
            // The SDK reads it as neutral, but mouth and brows save it.
            XCTAssertEqual(verdict(test, "Face: surprise"), .go)
            XCTAssertEqual(verdict(test, "Cover and reappear"), .go)
        }
        print(run().report(simulated: true))
    }

    func testSurpriseFailsWithoutFacePoints() {
        let test = run(Person(brokenPoints: true))
        XCTAssertNotEqual(verdict(test, "Face: surprise"), .go)
        XCTAssertTrue(test.report(simulated: true).contains("couldn't measure mouth or brows"))
    }

    func testFrozenScoresEndInStop() {
        let test = run(Person(scoresFrozen: true))
        XCTAssertEqual(test.verdict(), .stop, test.report(simulated: true))
        XCTAssertEqual(verdict(test, "Face: smile"), .stop)
    }

    func testStillPersonIsNotAnAnswer() {
        XCTAssertEqual(run(Person(reactions: [0, 0, 0, 0, 0, 0])).verdict(), .doubtful)
    }

    func testSeeingReactionsEverywhereDoesNotPass() {
        var test = Person(); test.restless = true; test.reactions = [0, 0.4, 0.8, 0, 0, 0]
        XCTAssertNotEqual(run(test).verdict(), .go)
    }

    func testSlowSDKIsDoubtful() {
        let test = run(Person(lag: 1.4))
        XCTAssertNotEqual(verdict(test, "Face: smile"), .go, test.report(simulated: true))
    }

    func testFaceSeenThroughHandsFails() {
        XCTAssertEqual(verdict(run(Person(coverHidesFace: false)), "Cover and reappear"), .stop)
    }

    func testUnknownPointOrderIsRejected() {
        var face = SyntheticFace()
        let (_, points) = face.sample(at: 0, showing: .neutral, amount: 0)
        XCTAssertNotNil(FaceShape(points: points))
        XCTAssertNil(FaceShape(points: points.reversed()))
        XCTAssertNil(FaceShape(points: Array(points.prefix(68))))
    }

    func testShapeIgnoresDistanceAndTilt() {
        var face = SyntheticFace()
        let (_, points) = face.sample(at: 0, showing: .neutral, amount: 0)
        let turned = points.map { p -> FacePoint in
            let a = 0.3
            return FacePoint(x: 0.5 * (p.x * cos(a) - p.y * sin(a)) + 90, y: 0.5 * (p.x * sin(a) + p.y * cos(a)))
        }
        let a = FaceShape(points: points)!.values, b = FaceShape(points: turned)!.values
        for (x, y) in zip(a, b) { XCTAssertEqual(x, y, accuracy: 0.0001) }
    }
}
