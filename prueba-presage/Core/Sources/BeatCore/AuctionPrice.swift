/// El corazón del juego: cada latido baja el precio hasta que alguien compra.
struct AuctionPrice {
    let start: Int
    let dropPerBeat: Int
    private(set) var current: Int
    private(set) var beats = 0
    private(set) var soldAt: Int?

    init(start: Int = 100, dropPerBeat: Int = 1) {
        self.start = start
        self.dropPerBeat = dropPerBeat
        current = start
    }

    mutating func beat() {
        guard soldAt == nil, current > 0 else { return }
        beats += 1
        current = max(0, current - dropPerBeat)
    }

    mutating func buy() {
        if soldAt == nil { soldAt = current }
    }
}
