import Foundation
import WebKit

/// Serves the game's files from the app itself, so it never needs a network connection.
final class BundleFiles: NSObject, WKURLSchemeHandler {
    static let scheme = "softlander"
    static let start = URL(string: "softlander://game/index.html")!

    private let root = Bundle.main.resourceURL!.appendingPathComponent("web", isDirectory: true).standardizedFileURL
    private let types = [
        "html": "text/html; charset=utf-8", "js": "text/javascript; charset=utf-8", "woff2": "font/woff2",
        "jpg": "image/jpeg", "png": "image/png", "webp": "image/webp",
        "mp3": "audio/mpeg", "wav": "audio/wav", "bin": "application/octet-stream",
    ]

    func webView(_ webView: WKWebView, start task: WKURLSchemeTask) {
        guard let url = task.request.url else { return }
        let file = root.appendingPathComponent(url.path).standardizedFileURL
        guard file.path.hasPrefix(root.path + "/"), let data = try? Data(contentsOf: file, options: .mappedIfSafe) else {
            respond(to: task, url: url, status: 404, headers: ["Content-Length": "0"], data: Data())
            return
        }
        var headers = [
            "Content-Type": types[file.pathExtension.lowercased()] ?? "application/octet-stream",
            "Accept-Ranges": "bytes",
            "Access-Control-Allow-Origin": "*",
        ]
        // Audio is requested in pieces, so byte ranges have to work.
        if let range = byteRange(task.request.value(forHTTPHeaderField: "Range"), size: data.count) {
            let part = data.subdata(in: range)
            headers["Content-Range"] = "bytes \(range.lowerBound)-\(range.upperBound - 1)/\(data.count)"
            headers["Content-Length"] = "\(part.count)"
            respond(to: task, url: url, status: 206, headers: headers, data: part)
        } else {
            headers["Content-Length"] = "\(data.count)"
            respond(to: task, url: url, status: 200, headers: headers, data: data)
        }
    }

    // Every request is answered in full inside `start`, so there is nothing to cancel.
    func webView(_ webView: WKWebView, stop task: WKURLSchemeTask) {}

    private func respond(to task: WKURLSchemeTask, url: URL, status: Int, headers: [String: String], data: Data) {
        let response = HTTPURLResponse(url: url, statusCode: status, httpVersion: "HTTP/1.1", headerFields: headers)!
        task.didReceive(response)
        task.didReceive(data)
        task.didFinish()
    }

    private func byteRange(_ header: String?, size: Int) -> Range<Int>? {
        guard let header, header.hasPrefix("bytes="), size > 0 else { return nil }
        let ends = header.dropFirst(6).split(separator: "-", maxSplits: 1, omittingEmptySubsequences: false)
        guard ends.count == 2 else { return nil }
        if ends[0].isEmpty {
            guard let count = Int(ends[1]), count > 0 else { return nil }
            return max(0, size - count)..<size
        }
        guard let first = Int(ends[0]), first >= 0, first < size else { return nil }
        let last = min(Int(ends[1]) ?? size - 1, size - 1)
        return last >= first ? first..<(last + 1) : nil
    }
}
