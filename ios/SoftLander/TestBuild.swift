import Foundation

/// Settings for the first test build. Set `worlds` to nil to ship every mission.
enum TestBuild {
    static let worlds: [String]? = ["moon", "station", "tshore"]
    static let showsFrameRate = true

    /// Debug only: `SL_AUTO=moon` starts that mission by itself, so CI can take screenshots.
    static var autoStart: String? {
        #if DEBUG
        return ProcessInfo.processInfo.environment["SL_AUTO"]
        #else
        return nil
        #endif
    }
}
