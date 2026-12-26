import Foundation

/// Keeps the career in the player's iCloud so it follows them between iPhone and iPad.
/// Without an iCloud account iOS keeps the value on this device and nothing else changes.
final class CloudSave {
    private static let key = "career.v1"
    private let store = NSUbiquitousKeyValueStore.default
    private let changed: (String) -> Void

    static var current: String? { NSUbiquitousKeyValueStore.default.string(forKey: key) }

    /// `changed` runs on the main thread when another device has saved.
    init(changed: @escaping (String) -> Void) {
        self.changed = changed
        NotificationCenter.default.addObserver(self, selector: #selector(external(_:)),
            name: NSUbiquitousKeyValueStore.didChangeExternallyNotification, object: store)
        store.synchronize()
    }

    func save(_ value: String) {
        if value != store.string(forKey: Self.key) { store.set(value, forKey: Self.key) }
    }

    @objc private func external(_ note: Notification) {
        let reason = note.userInfo?[NSUbiquitousKeyValueStoreChangeReasonKey] as? Int
        guard reason != NSUbiquitousKeyValueStoreQuotaViolationChange, let value = Self.current else { return }
        DispatchQueue.main.async { self.changed(value) }
    }
}
