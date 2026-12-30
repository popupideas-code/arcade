import SwiftUI
import WebKit
import os

private let log = Logger(subsystem: "com.popupideas.exofall", category: "game")

/// Runs the game from files inside the app and connects it to iPhone features.
struct GameView: UIViewRepresentable {
    func makeCoordinator() -> Coordinator { Coordinator() }

    func makeUIView(context: Context) -> WKWebView {
        let config = WKWebViewConfiguration()
        config.setURLSchemeHandler(BundleFiles(), forURLScheme: BundleFiles.scheme)
        config.allowsInlineMediaPlayback = true
        config.mediaTypesRequiringUserActionForPlayback = []
        config.userContentController.addUserScript(
            WKUserScript(source: Bridge.script(shop: context.coordinator.store?.state.forPage), injectionTime: .atDocumentStart, forMainFrameOnly: true))
        config.userContentController.add(context.coordinator, name: Bridge.channel)

        let view = GameWebView(frame: .zero, configuration: config)
        view.isOpaque = false
        view.backgroundColor = .black
        view.scrollView.isScrollEnabled = false
        view.scrollView.contentInsetAdjustmentBehavior = .never
        view.navigationDelegate = context.coordinator
        view.uiDelegate = context.coordinator
        #if DEBUG
        view.isInspectable = true
        #endif
        context.coordinator.attach(view)
        view.load(URLRequest(url: BundleFiles.start))
        return view
    }

    func updateUIView(_ view: WKWebView, context: Context) {}

    final class Coordinator: NSObject, WKScriptMessageHandler, WKNavigationDelegate, WKUIDelegate {
        private weak var view: WKWebView?
        private let haptics = Haptics()
        private let gameCenter = GameCenter()
        private let speaker = Speaker()
        private let music = Music()
        private var cloud: CloudSave?
        /// Nil in builds that open every world, because nothing is locked there.
        let store: Store? = TestBuild.opensAllWorlds ? nil : Store()

        func attach(_ view: WKWebView) {
            self.view = view
            let center = NotificationCenter.default
            center.addObserver(self, selector: #selector(heatChanged),
                               name: ProcessInfo.thermalStateDidChangeNotification, object: nil)
            center.addObserver(self, selector: #selector(resigned),
                               name: UIApplication.willResignActiveNotification, object: nil)
            store?.changed = { [weak self] _ in self?.sendShop() }
            store?.start()
            guard TestBuild.autoStart == nil else { return }
            cloud = CloudSave { [weak self] value in
                self?.view?.callAsyncJavaScript("window.SL_CLOUD && window.SL_CLOUD(v)", arguments: ["v": value],
                                                in: nil, in: .page, completionHandler: nil)
            }
            gameCenter.start { [weak self] in self?.view?.window?.rootViewController }
        }

        func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
            guard let body = message.body as? [String: Any], let kind = body["kind"] as? String else { return }
            switch kind {
            case "save": if let value = body["value"] as? String { Bridge.save(value) }
            case "cloud": if let value = body["value"] as? String { cloud?.save(value) }
            case "progress":
                gameCenter.report(done: body["done"] as? [String: Double] ?? [:],
                                  day: body["day"] as? String, score: body["score"] as? Int ?? 0)
            case "gamecenter": gameCenter.open()
            case "shop":
                guard let store else { return }
                let scene = view?.window?.windowScene
                Task {
                    switch body["do"] as? String {
                    case "buy": await store.buy(in: scene)
                    case "restore": await store.restore()
                    default: await store.load()
                    }
                }
            case "open":   // only our own two pages, in Safari
                let pages = ["privacy": "https://exofall.app/privacy", "support": "https://exofall.app/support"]
                if let page = body["page"] as? String, let url = pages[page].flatMap(URL.init(string:)) { UIApplication.shared.open(url) }
            case "buzz": haptics.buzz(milliseconds: body["ms"] as? Double ?? 0)
            case "engine": haptics.engine(level: body["level"] as? Double ?? 0)
            case "music":
                music.play(body["name"] as? String ?? "", level: body["level"] as? Double ?? 0,
                           fade: body["fade"] as? Double ?? 0, at: body["at"] as? Double ?? -1)
            case "testsound":
                do { try speaker.test() } catch { log.error("app sound: \(error.localizedDescription, privacy: .public)") }
            case "sound":   // debug builds report every few seconds, for reading over a cable or Wi-Fi
                print("sound: \(body["text"] as? String ?? "") | \(Speaker.status)")
            case "auto": log.notice("auto: started")
            case "log":
                #if DEBUG
                print("page: \(body["text"] as? String ?? "")")
                #endif
                log.error("page: \(body["text"] as? String ?? "", privacy: .public)")
            default: break
            }
        }

        @objc private func resigned() { haptics.engine(level: 0) }

        @objc private func heatChanged() {
            DispatchQueue.main.async { self.sendHeat() }
        }

        /// Tells the page what is bought and what it costs.
        private func sendShop() {
            guard let state = store?.state.forPage else { return }
            view?.callAsyncJavaScript("window.SL_SHOPSET && window.SL_SHOPSET(s)", arguments: ["s": state],
                                      in: nil, in: .page, completionHandler: nil)
        }

        private func sendHeat() {
            let names: [ProcessInfo.ThermalState: String] =
                [.nominal: "cool", .fair: "warm", .serious: "hot", .critical: "very hot"]
            let heat = names[ProcessInfo.processInfo.thermalState] ?? "unknown"
            view?.evaluateJavaScript("window.SL_HEAT='\(heat)'")
        }

        func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
            log.notice("game loaded")
            sendHeat()
            sendShop()
            (webView as? GameWebView)?.sendInsets()
        }

        func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) {
            log.error("load failed: \(error.localizedDescription, privacy: .public)")
        }

        func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
            log.error("load failed: \(error.localizedDescription, privacy: .public)")
        }

        /// iOS can stop the page when memory runs low. Start it again instead of leaving a black screen.
        func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
            log.error("page stopped by the system, reloading")
            haptics.engine(level: 0)
            music.play("", level: 0, fade: 0.3, at: -1)
            webView.load(URLRequest(url: BundleFiles.start))
        }

        /// Only the game itself may load in this view.
        func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction,
                     decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
            decisionHandler(action.request.url?.scheme == BundleFiles.scheme ? .allow : .cancel)
        }

        func webView(_ webView: WKWebView, requestDeviceOrientationAndMotionPermissionFor origin: WKSecurityOrigin,
                     initiatedByFrame frame: WKFrameInfo, decisionHandler: @escaping (WKPermissionDecision) -> Void) {
            decisionHandler(.grant)
        }
    }
}

/// Tells the game where the Dynamic Island and home bar are. The page fills the whole screen, so its own safe areas read as zero.
final class GameWebView: WKWebView {
    private var sent = UIEdgeInsets.zero

    override func layoutSubviews() {
        super.layoutSubviews()
        if let now = window?.safeAreaInsets, now != sent { sendInsets() }
    }

    func sendInsets() {
        guard let i = window?.safeAreaInsets else { return }
        sent = i
        evaluateJavaScript("window.SL_INSETS={t:\(i.top),r:\(i.right),b:\(i.bottom),l:\(i.left)};dispatchEvent(new Event('resize'))")
    }
}
