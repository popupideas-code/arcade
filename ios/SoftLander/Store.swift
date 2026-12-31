import StoreKit
import UIKit
import os

private let log = Logger(subsystem: "com.popupideas.exofall", category: "store")

/// Sells the full game: one purchase that is kept for good. The purchase screen itself is in soft-landing/shop.js.
///
/// Testers get the full game free. In TestFlight nobody is charged, so they press the same button and also test the purchase.
/// The app remembers on the device and in iCloud that it ran as a test version, and then stays open in the App Store version.
@MainActor
final class Store {
    static let fullGame = "com.popupideas.exofall.fullgame"
    private static let ownedKey = "store.owned"
    private static let testerKey = "store.tester"

    struct State: Equatable {
        var owned = false
        var price: String?
        var busy = ""       // "buy" or "restore"
        var note = ""       // "pending", "failed", "offline" or "none"
        var test = false    // a TestFlight build

        /// The same names as in shop.js.
        var forPage: [String: Any] { ["owned": owned, "price": price ?? NSNull(), "busy": busy, "note": note, "test": test] }
    }

    private(set) var state = State() { didSet { if state != oldValue { changed?(state) } } }
    var changed: ((State) -> Void)?

    private let defaults: UserDefaults
    private let cloud: NSUbiquitousKeyValueStore?
    private var product: Product?
    private var updates: Task<Void, Never>?

    /// Starts from what was true last time, so a player without a connection keeps the full game.
    init(defaults: UserDefaults = .standard, cloud: NSUbiquitousKeyValueStore? = .default) {
        self.defaults = defaults
        self.cloud = cloud
        state.owned = defaults.bool(forKey: Self.ownedKey)
    }

    deinit { updates?.cancel() }

    /// Purchases can also arrive from outside: a parent approves one, or it was made on another device or refunded.
    func start() {
        guard updates == nil else { return }
        updates = Task { [weak self] in
            for await result in Transaction.updates {
                if case .verified(let transaction) = result { await transaction.finish() }
                await self?.refresh()
            }
        }
        Task { await refresh() }
    }

    /// Who gets the full game. In a test build it also opens when the purchase can't be loaded, so testers are never shut out.
    nonisolated static func opens(bought: Bool, tester: Bool, testBuild: Bool, forSale: Bool) -> Bool {
        bought || (testBuild ? !forSale : tester)
    }

    func refresh() async {
        let testBuild = await Self.isTestBuild()
        if testBuild { rememberTester() }
        if !testBuild { settle(testBuild: false, bought: await isBought()) }   // don't wait for the network
        await load()
        settle(testBuild: testBuild, bought: await isBought())
    }

    private func settle(testBuild: Bool, bought: Bool) {
        let owned = Self.opens(bought: bought, tester: isTester, testBuild: testBuild, forSale: product != nil)
        defaults.set(owned, forKey: Self.ownedKey)
        var next = state
        next.owned = owned
        next.test = testBuild
        if owned { next.note = "" }
        state = next
    }

    /// Fetches the price. Safe to call again after the connection comes back.
    func load() async {
        if product == nil {
            do { product = try await Product.products(for: [Self.fullGame]).first } catch {
                log.notice("price not loaded: \(error.localizedDescription, privacy: .public)")
            }
            if product == nil { log.notice("the full game is not for sale here") }
        }
        state.price = product?.displayPrice
    }

    func buy(in scene: UIScene? = nil) async {
        guard state.busy.isEmpty, !state.owned else { return }
        state.busy = "buy"
        state.note = ""
        await load()
        guard let product else { state.note = "offline"; state.busy = ""; return }
        do {
            let result = if let scene { try await product.purchase(confirmIn: scene) } else { try await product.purchase() }
            switch result {
            case .success(.verified(let transaction)):
                await transaction.finish()
                defaults.set(true, forKey: Self.ownedKey)
                var next = state
                next.owned = true
                next.busy = ""
                state = next
            case .success(.unverified(_, let error)):
                log.error("purchase not verified: \(error.localizedDescription, privacy: .public)")
                state.note = "failed"
            case .pending: state.note = "pending"
            case .userCancelled: break
            @unknown default: break
            }
        } catch StoreKitError.userCancelled {
        } catch StoreKitError.networkError {
            state.note = "offline"
        } catch {
            log.error("purchase failed: \(error.localizedDescription, privacy: .public)")
            state.note = "failed"
        }
        state.busy = ""
    }

    /// iOS finds earlier purchases by itself. This is for the rare case where it didn't, and it may ask for the Apple Account password.
    func restore() async {
        guard state.busy.isEmpty, !state.owned else { return }
        state.busy = "restore"
        state.note = ""
        var failed = false, cancelled = false
        do { try await AppStore.sync() } catch StoreKitError.userCancelled { cancelled = true } catch {
            log.notice("restore: \(error.localizedDescription, privacy: .public)")
            failed = true
        }
        await refresh()
        if !state.owned, !cancelled { state.note = failed ? "offline" : "none" }
        state.busy = ""
    }

    private func isBought() async -> Bool {
        for await result in Transaction.currentEntitlements {
            if case .verified(let t) = result, t.productID == Self.fullGame, t.revocationDate == nil { return true }
        }
        return false
    }

    private var isTester: Bool { defaults.bool(forKey: Self.testerKey) || cloud?.bool(forKey: Self.testerKey) == true }

    private func rememberTester() {
        defaults.set(true, forKey: Self.testerKey)
        cloud?.set(true, forKey: Self.testerKey)
    }

    /// TestFlight, and Apple's reviewers, run against the App Store's sandbox.
    private static func isTestBuild() async -> Bool {
        guard case .verified(let app)? = try? await AppTransaction.shared else { return false }
        return app.environment == .sandbox
    }
}
