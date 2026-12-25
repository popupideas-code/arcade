import Foundation

/// Settings for test builds. `worlds` nil means every mission; a list of world ids limits the build to those.
enum TestBuild {
    static let worlds: [String]? = nil
    /// Opens every world without earning stars first. Set to false before release.
    static let opensAllWorlds = true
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
