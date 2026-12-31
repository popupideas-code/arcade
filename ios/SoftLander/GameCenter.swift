import GameKit
import os

private let log = Logger(subsystem: "com.popupideas.exofall", category: "gamecenter")

/// Signs in to Game Center when the player asks for it, then sends achievements and the daily challenge score.
/// Achievements earned before are sent then, because the page reports the whole career at every launch and save.
/// So is today's daily score. Earlier days' boards have closed, so those scores stay in the career only.
/// The ids here must match the ones set up in App Store Connect. See ios/README.md.
final class GameCenter {
    static let dailyBoard = "exofall.daily"
    static let prefix = "exofall."

    private var progress: [String: Double] = [:]    // what the game last reported
    private var sent: [String: Double] = [:]
    private var daily: (day: String, score: Int)?
    private var sentDaily: (day: String, score: Int)?

    /// Kept off while a sign-in runs. If Game Center freezes the app, the next launch then leaves it alone.
    private static let autoKey = "gamecenter.auto"
    private var host: () -> UIViewController? = { nil }
    private var signIn: UIViewController?   // Apple's sign-in screen, kept until the player asks for Game Center
    private var started = false             // GameKit isn't touched before the first sign-in
    private var opening = false             // the player pressed the Game Center button
    private var failed: GKError.Code?       // GameKit's last answer, when it was no. It asks again by itself when the player returns to the app

    /// Signs in at launch only for players whose last sign-in worked. Everyone else signs in with the Game Center button.
    /// GameKit can block the whole app while it answers a sign-in, until iOS closes it (seen in build 13).
    func start(from host: @escaping () -> UIViewController?) {
        self.host = host
        if UserDefaults.standard.bool(forKey: Self.autoKey) { authenticate() }
    }

    private func authenticate() {
        started = true
        let worked = UserDefaults.standard.bool(forKey: Self.autoKey)
        UserDefaults.standard.set(false, forKey: Self.autoKey)
        GKLocalPlayer.local.authenticateHandler = { [weak self] signIn, error in
            guard let self else { return }
            self.signIn = signIn
            self.failed = nil
            if signIn != nil { if self.opening { self.showSignIn() }; return }
            if let error { log.notice("not signed in: \(error.localizedDescription, privacy: .public)") }
            let signedIn = GKLocalPlayer.local.isAuthenticated
            if !signedIn { self.failed = (error as? GKError)?.code ?? .notAuthenticated }
            if signedIn || worked && self.failed == .communicationsFailure { UserDefaults.standard.set(true, forKey: Self.autoKey) }
            if signedIn { self.loadThenSend() }
            guard self.opening else { return }
            self.opening = false
            if signedIn { GKAccessPoint.shared.trigger(handler: {}) } else if self.failed != .cancelled { self.explain() }
        }
    }

    private func showSignIn() {
        guard let signIn, let host = host() else { return }
        self.signIn = nil
        host.present(signIn, animated: true)
    }

    private func explain() {
        let text = failed == .communicationsFailure ? "Game Center can’t be reached. Check your connection, then leave ExoFall and come back to it."
            : "To use Game Center, sign in to it in the iPhone’s Settings app, then come back here."
        let alert = UIAlertController(title: "Not signed in", message: text, preferredStyle: .alert)
        alert.addAction(UIAlertAction(title: "OK", style: .default))
        host()?.present(alert, animated: true)
    }

    /// `done` maps an achievement to how complete it is, from 0 to 100.
    func report(done: [String: Double], day: String?, score: Int) {
        progress = done
        if let day, score > 0 { daily = (day, score) }
        send()
    }

    func open() {
        if started, GKLocalPlayer.local.isAuthenticated { GKAccessPoint.shared.trigger(handler: {}); return }
        if failed != nil { explain(); return }   // setting the handler again would do nothing
        opening = true
        if signIn != nil { showSignIn() } else if !started { authenticate() }
    }

    /// Asks what Game Center already has, so finished achievements don't show their banner again.
    private func loadThenSend() {
        GKAchievement.loadAchievements { [weak self] list, _ in
            DispatchQueue.main.async {
                for a in list ?? [] { self?.sent[a.identifier] = a.percentComplete }
                self?.send()
            }
        }
    }

    private func send() {
        guard started, GKLocalPlayer.local.isAuthenticated else { return }
        let news = progress.filter { $0.value > sent[Self.prefix + $0.key, default: 0] }.map { id, percent in
            let a = GKAchievement(identifier: Self.prefix + id)
            a.percentComplete = percent
            a.showsCompletionBanner = true
            return a
        }
        if !news.isEmpty {
            for a in news { sent[a.identifier] = a.percentComplete }
            GKAchievement.report(news) { [weak self] error in
                guard let error else { return }
                log.notice("achievements not sent: \(error.localizedDescription, privacy: .public)")
                DispatchQueue.main.async { for a in news { self?.sent[a.identifier] = nil } }
            }
        }
        // The board resets at 00:00 UTC, so yesterday's score must not land on today's board.
        guard let d = daily, d.day == Self.today, sentDaily?.day != d.day || (sentDaily?.score ?? 0) < d.score else { return }
        let before = sentDaily
        sentDaily = d
        GKLeaderboard.submitScore(d.score, context: 0, player: GKLocalPlayer.local, leaderboardIDs: [Self.dailyBoard]) { [weak self] error in
            guard let error else { return }
            log.notice("score not sent: \(error.localizedDescription, privacy: .public)")
            DispatchQueue.main.async { self?.sentDaily = before }
        }
    }

    private static var today: String {
        let f = DateFormatter()
        f.locale = Locale(identifier: "en_US_POSIX")
        f.timeZone = TimeZone(identifier: "UTC")
        f.dateFormat = "yyyy-MM-dd"
        return f.string(from: Date())
    }
}
