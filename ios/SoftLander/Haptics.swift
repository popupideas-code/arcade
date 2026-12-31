import CoreHaptics

/// Turns the game's vibrations into iPhone haptics, plus a steady rumble while the engine burns.
final class Haptics {
    private var core: CHHapticEngine?
    private var rumble: CHHapticAdvancedPatternPlayer?

    init() {
        guard CHHapticEngine.capabilitiesForHardware().supportsHaptics else { return }
        core = try? CHHapticEngine()
        core?.playsHapticsOnly = true
        core?.isAutoShutdownEnabled = true
        core?.resetHandler = { [weak self] in DispatchQueue.main.async { self?.rumble = nil } }
        core?.stoppedHandler = { [weak self] _ in DispatchQueue.main.async { self?.rumble = nil } }
    }

    /// Short vibrations feel like a tap. Longer ones start with a thump and fade into a rumble.
    func buzz(milliseconds ms: Double) {
        guard let core, ms > 0 else { return }
        let strength = Float(min(1, 0.35 + ms / 150))
        var events = [CHHapticEvent(eventType: .hapticTransient, parameters: [
            .init(parameterID: .hapticIntensity, value: strength),
            .init(parameterID: .hapticSharpness, value: ms < 30 ? 0.7 : 0.35),
        ], relativeTime: 0)]
        if ms >= 30 {
            events.append(CHHapticEvent(eventType: .hapticContinuous, parameters: [
                .init(parameterID: .hapticIntensity, value: strength * 0.7),
                .init(parameterID: .hapticSharpness, value: 0.2),
            ], relativeTime: 0, duration: min(ms, 1000) / 1000))
        }
        do {
            try core.start()
            try core.makePlayer(with: CHHapticPattern(events: events, parameters: [])).start(atTime: CHHapticTimeImmediate)
        } catch {}
    }

    func engine(level: Double) {
        guard let core else { return }
        do {
            if level <= 0.02 {
                try rumble?.stop(atTime: CHHapticTimeImmediate)
                rumble = nil
                return
            }
            if rumble == nil {
                try core.start()
                let burn = CHHapticEvent(eventType: .hapticContinuous, parameters: [
                    .init(parameterID: .hapticIntensity, value: 0.5),
                    .init(parameterID: .hapticSharpness, value: 0.1),
                ], relativeTime: 0, duration: 20)
                rumble = try core.makeAdvancedPlayer(with: CHHapticPattern(events: [burn], parameters: []))
                rumble?.loopEnabled = true
                try rumble?.start(atTime: CHHapticTimeImmediate)
            }
            try rumble?.sendParameters([.init(parameterID: .hapticIntensityControl, value: Float(min(1, level)), relativeTime: 0)],
                                       atTime: CHHapticTimeImmediate)
        } catch { rumble = nil }
    }
}
