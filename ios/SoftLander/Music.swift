import AVFAudio
import UIKit
import os

/// Plays the recorded music. The game says which track fits the moment, how loud it should be and how fast to get there.
final class Music {
    private let log = Logger(subsystem: "com.popupideas.exofall", category: "music")
    private var players: [String: AVAudioPlayer] = [:]
    private var current = ""

    init() {
        let center = NotificationCenter.default
        center.addObserver(self, selector: #selector(hold), name: UIApplication.didEnterBackgroundNotification, object: nil)
        center.addObserver(self, selector: #selector(goOn), name: UIApplication.didBecomeActiveNotification, object: nil)
        center.addObserver(self, selector: #selector(interrupted), name: AVAudioSession.interruptionNotification, object: nil)
    }

    /// An empty name fades the music out. `at` moves the track to that second; below zero leaves it where it is.
    func play(_ name: String, level: Double, fade: Double, at: Double) {
        if name != current {
            stop(players[current], fade: fade)
            current = name
        }
        guard let player = player(name) else { return }
        if at >= 0 { player.currentTime = min(at, player.duration) }
        if !player.isPlaying {
            // The one-off track for the ending stays finished once it has played through.
            if name == "trise" && at < 0 && player.currentTime == 0 { return }
            player.volume = 0
            start(player)
        }
        player.setVolume(Float(level), fadeDuration: fade)
    }

    private func player(_ name: String) -> AVAudioPlayer? {
        if name.isEmpty { return nil }
        if let known = players[name] { return known }
        guard let url = Bundle.main.url(forResource: name, withExtension: "mp3", subdirectory: "web/music") else {
            log.error("page: no music file \(name, privacy: .public)")
            return nil
        }
        do {
            let player = try AVAudioPlayer(contentsOf: url)
            player.numberOfLoops = name == "trise" ? 0 : -1
            players[name] = player
            return player
        } catch {
            log.error("page: music \(name, privacy: .public): \(error.localizedDescription, privacy: .public)")
            return nil
        }
    }

    private func start(_ player: AVAudioPlayer) {
        do { try AVAudioSession.sharedInstance().setActive(true) } catch {
            log.notice("music session: \(error.localizedDescription, privacy: .public)")
        }
        player.play()
    }

    private func stop(_ player: AVAudioPlayer?, fade: Double) {
        guard let player, player.isPlaying else { return }
        player.setVolume(0, fadeDuration: fade)
        DispatchQueue.main.asyncAfter(deadline: .now() + fade + 0.05) { [weak self] in
            guard let self, self.players[self.current] !== player else { return }
            player.stop()
            player.currentTime = 0
        }
    }

    @objc private func hold() { players.values.forEach { $0.pause() } }

    @objc private func goOn() {
        guard let player = players[current], !player.isPlaying, player.currentTime > 0 else { return }
        start(player)
    }

    @objc private func interrupted(_ note: Notification) {
        let kind = note.userInfo?[AVAudioSessionInterruptionTypeKey] as? UInt
        if kind == AVAudioSession.InterruptionType.ended.rawValue { DispatchQueue.main.async { self.goOn() } }
    }
}
