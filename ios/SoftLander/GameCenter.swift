import GameKit
import os

private let log = Logger(subsystem: "com.popupideas.exofall", category: "gamecenter")

/// Signs in to Game Center, then sends achievements and the daily challenge score.
/// The ids here must match the ones set up in App Store Connect. See ios/README.md.
final class GameCenter {
    static let dailyBoard = "exofall.daily"
    static let prefix = "exofall."

    private var progress: [String: Double] = [:]    // what the game last reported
    private var sent: [String: Double] = [:]
    private var daily: (day: String, score: Int)?
    private var sentDaily: (day: String, score: Int)?

    func start(from host: @escaping () -> UIViewController?) {
        GKLocalPlayer.local.authenticateHandler = { [weak self] signIn, error in
            if let signIn { host()?.present(signIn, animated: true); return }
            if let error { log.notice("not signed in: \(error.localizedDescription, privacy: .public)") }
            if GKLocalPlayer.local.isAuthenticated { self?.loadThenSend() }
        }
    }

    /// `done` maps an achievement to how complete it is, from 0 to 100.
    func report(done: [String: Double], day: String?, score: Int) {
        progress = done
        if let day, score > 0 { daily = (day, score) }
        send()
    }

    func open() {
        guard GKLocalPlayer.local.isAuthenticated else { return }
        GKAccessPoint.shared.trigger(handler: {})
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
        guard GKLocalPlayer.local.isAuthenticated else { return }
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
