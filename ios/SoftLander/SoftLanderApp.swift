import AVFAudio
import SwiftUI

@main
struct SoftLanderApp: App {
    init() {
        // A game's sound should play with the ring switch on silent. The web view asks for the same (ensureAudio in index.html).
        do { try AVAudioSession.sharedInstance().setCategory(.playback, options: [.mixWithOthers]) } catch { print("audio session: \(error)") }
    }

    var body: some Scene {
        WindowGroup {
            GameView()
                .ignoresSafeArea()
                .background(Color.black)
                .statusBarHidden()
                .persistentSystemOverlays(.hidden)
                .defersSystemGestures(on: .all)
                .onAppear { UIApplication.shared.isIdleTimerDisabled = true }
        }
    }
}
