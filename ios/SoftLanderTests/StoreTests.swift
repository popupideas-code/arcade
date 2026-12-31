import StoreKitTest
import XCTest
@testable import SoftLander

/// Buys the full game from a pretend App Store.
@MainActor
final class StoreTests: XCTestCase {
    private var session: SKTestSession!
    private var defaults: UserDefaults!

    override func setUp() async throws {
        session = try SKTestSession(contentsOf: URL(fileURLWithPath: #filePath).deletingLastPathComponent().appendingPathComponent("ExoFall.storekit"))
        session.resetToDefaultState()
        session.disableDialogs = true
        session.clearTransactions()
        defaults = UserDefaults(suiteName: "store-tests")
        defaults.removePersistentDomain(forName: "store-tests")
    }

    private func store() -> Store { Store(defaults: defaults, cloud: nil) }

    func testBuyingOpensTheGameAndLasts() async throws {
        let first = store()
        await first.refresh()
        XCTAssertFalse(first.state.owned)
        XCTAssertEqual(first.state.price, "$3.99")
        await first.buy()
        XCTAssertTrue(first.state.owned)
        XCTAssertEqual(first.state.busy, "")

        XCTAssertTrue(store().state.owned, "stays open before the App Store has answered")
        defaults.removePersistentDomain(forName: "store-tests")
        let reinstalled = store()
        XCTAssertFalse(reinstalled.state.owned)
        await reinstalled.refresh()
        XCTAssertTrue(reinstalled.state.owned, "found again after a reinstall")
    }

    func testRefundLocksTheGameAgain() async throws {
        let s = store()
        await s.buy()
        XCTAssertTrue(s.state.owned)
        let bought = try XCTUnwrap(session.allTransactions().first)
        try session.refundTransaction(identifier: bought.identifier)
        for _ in 0..<50 where s.state.owned { await s.refresh(); try await Task.sleep(for: .milliseconds(100)) }
        XCTAssertFalse(s.state.owned)
    }

    func testAskToBuyWaitsForApproval() async throws {
        session.askToBuyEnabled = true
        let s = store()
        s.start()
        await s.buy()
        XCTAssertFalse(s.state.owned)
        XCTAssertEqual(s.state.note, "pending")
        let asked = try XCTUnwrap(session.allTransactions().first)
        try session.approveAskToBuyTransaction(identifier: asked.identifier)
        // The first minutes of a fresh simulator are slow, so give the news of the approval time to arrive.
        for _ in 0..<120 where !s.state.owned { try await Task.sleep(for: .milliseconds(500)) }
        let heard = s.state.owned
        await s.refresh()
        XCTAssertTrue(heard, "opens by itself. After asking the store: \(s.state), approved: \(session.allTransactions().map(\.state.rawValue))")
        XCTAssertEqual(s.state.note, "")
    }

    func testTesterKeepsTheFullGameInTheAppStoreVersion() async {
        defaults.set(true, forKey: "store.tester")
        let s = store()
        await s.refresh()
        XCTAssertTrue(s.state.owned)
    }

    func testWhoGetsTheFullGame() {
        XCTAssertFalse(Store.opens(bought: false, tester: false, testBuild: false, forSale: true))
        XCTAssertFalse(Store.opens(bought: false, tester: false, testBuild: false, forSale: false), "no connection must not open it")
        XCTAssertTrue(Store.opens(bought: true, tester: false, testBuild: false, forSale: false))
        XCTAssertTrue(Store.opens(bought: false, tester: true, testBuild: false, forSale: true))
        XCTAssertFalse(Store.opens(bought: false, tester: true, testBuild: true, forSale: true), "testers press the button too")
        XCTAssertTrue(Store.opens(bought: false, tester: true, testBuild: true, forSale: false))
    }
}
