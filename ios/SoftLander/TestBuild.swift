import Foundation

/// Settings for test builds. `worlds` nil means every mission; a list of world ids limits the build to those.
enum TestBuild {
    static let worlds: [String]? = nil
    /// Debug builds, the ones run from Xcode, open every world and show the frame rate. TestFlight and App Store builds are Release, so they never do.
    /// `SL_SHOP=1` keeps the full game locked in a debug build, to try the purchase.
    #if DEBUG
    static let opensAllWorlds = ProcessInfo.processInfo.environment["SL_SHOP"] == nil
    static let showsFrameRate = true
    #else
    static let opensAllWorlds = false
    static let showsFrameRate = false
    #endif

    /// Debug only: `SL_AUTO=moon` starts that mission by itself, so CI can take screenshots.
    static var autoStart: String? {
        #if DEBUG
        return ProcessInfo.processInfo.environment["SL_AUTO"]
        #else
        return nil
        #endif
    }

    /// Debug only: `SL_SOUND=1` plays the five steps of the sound test by itself, five seconds apart.
    static var soundCheck: Bool {
        #if DEBUG
        return ProcessInfo.processInfo.environment["SL_SOUND"] != nil
        #else
        return false
        #endif
    }
}
