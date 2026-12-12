import SwiftUI
import WebKit

@main struct CommandApp: App {
    var body: some Scene {
        WindowGroup {
            CommandView().background(Color.black).preferredColorScheme(.dark)
        }
    }
}

struct CommandView: UIViewRepresentable {
    final class Coordinator: NSObject, WKNavigationDelegate {
        func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction,
                     decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
            guard let url = action.request.url else { decisionHandler(.cancel); return }
            if url.isFileURL && url.lastPathComponent == "Milad-Command.html" {
                decisionHandler(.allow)
            } else {
                if url.scheme == "https" { UIApplication.shared.open(url) }
                decisionHandler(.cancel)
            }
        }
    }
    func makeCoordinator() -> Coordinator { Coordinator() }
    func makeUIView(context: Context) -> WKWebView {
        let view = WKWebView()
        view.navigationDelegate = context.coordinator
        view.isOpaque = false
        if let page = Bundle.main.url(forResource: "Milad-Command", withExtension: "html") {
            view.loadFileURL(page, allowingReadAccessTo: page)
        }
        return view
    }
    func updateUIView(_ uiView: WKWebView, context: Context) {}
}
