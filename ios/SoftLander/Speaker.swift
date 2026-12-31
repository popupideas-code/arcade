import AVFAudio

/// Sound made by the app itself instead of the web page. For now it only plays the last step of the sound test.
final class Speaker {
    private let engine = AVAudioEngine()
    private let player = AVAudioPlayerNode()
    private lazy var notes = Speaker.makeNotes()

    func test() throws {
        guard let notes else { return }
        try AVAudioSession.sharedInstance().setActive(true)
        if player.engine == nil {
            engine.attach(player)
            engine.connect(player, to: engine.mainMixerNode, format: notes.format)
        }
        if !engine.isRunning { try engine.start() }
        player.stop()
        player.scheduleBuffer(notes)
        player.play()
    }

    static var status: String {
        let session = AVAudioSession.sharedInstance()
        let route = session.currentRoute.outputs.map(\.portType.rawValue).joined(separator: "+")
        return "app \(session.category.rawValue), volume \(session.outputVolume), \(session.sampleRate) Hz, to \(route), other audio \(session.isOtherAudioPlaying)"
    }

    /// The four notes of the sound test, the same as the web page plays.
    private static func makeNotes() -> AVAudioPCMBuffer? {
        let rate = 44_100.0, step = 0.35
        guard let format = AVAudioFormat(standardFormatWithSampleRate: rate, channels: 1),
              let buffer = AVAudioPCMBuffer(pcmFormat: format, frameCapacity: AVAudioFrameCount(rate * 2)),
              let out = buffer.floatChannelData?[0] else { return nil }
        buffer.frameLength = buffer.frameCapacity
        for i in 0..<Int(buffer.frameLength) {
            let time = Double(i) / rate
            var sum = 0.0
            for (n, pitch) in [392.0, 523, 659, 784].enumerated() {
                let age = time - Double(n) * step
                if age > 0 { sum += sin(2 * .pi * pitch * age) * min(1, age / 0.02) * exp(-age * 7) }
            }
            out[i] = Float(sum * 0.4)
        }
        return buffer
    }
}
