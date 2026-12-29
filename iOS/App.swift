import AVFoundation
import AuthenticationServices
import StoreKit
import UIKit
import UserNotifications
import WebKit

typealias Response = (Any?, String?) -> Void

@main
final class App: UIResponder, UIApplicationDelegate {
  var window: UIWindow?
  let controller = BemiController()

  func application(
    _ application: UIApplication,
    didFinishLaunchingWithOptions options: [UIApplication.LaunchOptionsKey: Any]?
  ) -> Bool {
    let window = UIWindow(frame: UIScreen.main.bounds)
    window.rootViewController = controller
    self.window = window
    window.makeKeyAndVisible()
    return true
  }

  func application(
    _ app: UIApplication, open url: URL,
    options: [UIApplication.OpenURLOptionsKey: Any] = [:]
  ) -> Bool {
    guard url.scheme == "bemi", url.host == "join",
      let code = URLComponents(url: url, resolvingAgainstBaseURL: false)?.queryItems?.first(where: {
        $0.name == "invite"
      })?.value,
      code.range(of: "^[0-9A-Za-z]{1,12}$", options: .regularExpression) != nil
    else { return false }
    controller.invite(code)
    return true
  }

  func applicationWillResignActive(_ application: UIApplication) {
    controller.interrupt()
  }
}

enum Session {
  // 与同包名的其他测试项目隔离，退出时仅删除本服务的条目。
  private static let query: [String: Any] = [
    kSecClass as String: kSecClassGenericPassword,
    kSecAttrService as String: "Bemi.local.v1",
    kSecAttrAccount as String: "session",
  ]

  static var token: String {
    var read = query
    read[kSecReturnData as String] = true
    var output: CFTypeRef?
    guard SecItemCopyMatching(read as CFDictionary, &output) == errSecSuccess,
      let data = output as? Data
    else { return "" }
    return String(decoding: data, as: UTF8.self)
  }

  static func save(_ token: String) -> Bool {
    let removed = SecItemDelete(query as CFDictionary)
    guard removed == errSecSuccess || removed == errSecItemNotFound else { return false }
    if token.isEmpty { return true }
    var item = query
    item[kSecAttrAccessible as String] = kSecAttrAccessibleWhenUnlockedThisDeviceOnly
    item[kSecValueData as String] = Data(token.utf8)
    return SecItemAdd(item as CFDictionary, nil) == errSecSuccess
  }
}

final class BemiController: UIViewController, WKScriptMessageHandlerWithReply, WKNavigationDelegate,
  WKUIDelegate,
  ASAuthorizationControllerDelegate, ASAuthorizationControllerPresentationContextProviding
{
  static let origin = URL(
    string: Bundle.main.object(forInfoDictionaryKey: "BemiService") as! String)!
  private var web: WKWebView!
  private var appleReply: Response?
  private var pendingInvite: String?
  private let store = Purchases()

  override func viewDidLoad() {
    super.viewDidLoad()
    let config = WKWebViewConfiguration()
    config.allowsInlineMediaPlayback = true
    config.mediaTypesRequiringUserActionForPlayback = []
    config.userContentController.addScriptMessageHandler(self, contentWorld: .page, name: "bemi")
    web = WKWebView(frame: view.bounds, configuration: config)
    web.autoresizingMask = [.flexibleWidth, .flexibleHeight]
    web.navigationDelegate = self
    web.uiDelegate = self
    web.scrollView.contentInsetAdjustmentBehavior = .never
    view.backgroundColor = UIColor(red: 189 / 255, green: 136 / 255, blue: 1, alpha: 1)
    web.isOpaque = false
    view.addSubview(web)
    let pan = UIScreenEdgePanGestureRecognizer(target: self, action: #selector(back(_:)))
    pan.edges = .left
    web.addGestureRecognizer(pan)
    NotificationCenter.default.addObserver(
      self, selector: #selector(interrupt),
      name: AVAudioSession.interruptionNotification, object: nil)
    store.updated = { [weak self] in self?.web.evaluateJavaScript("window.bemiOrders?.()") }
    SKPaymentQueue.default().add(store)
    loadPage()
  }

  private func loadPage() {
    guard let file = Bundle.main.url(forResource: "Bemi", withExtension: "html"),
      let html = try? String(contentsOf: file, encoding: .utf8)
    else {
      assertionFailure("缺少前端构建资源")
      return
    }
    // 以服务地址作为基准，保留同源请求、WebSocket 和安全上下文。
    web.loadHTMLString(html, baseURL: Self.origin)
  }

  @objc func interrupt() {
    web?.evaluateJavaScript("window.bemiInterrupted?.()")
    if web?.microphoneCaptureState == .active {
      web?.setMicrophoneCaptureState(.muted)
    }
  }

  @objc private func back(_ pan: UIScreenEdgePanGestureRecognizer) {
    if pan.state == .ended && pan.translation(in: view).x > 55 {
      web.evaluateJavaScript("window.bemiBack?.()")
    }
  }

  func invite(_ code: String) {
    if web == nil || web.isLoading {
      pendingInvite = code
      return
    }
    web.callAsyncJavaScript(
      "window.bemiInvite?.(code)", arguments: ["code": code], in: nil, in: .page)
  }

  func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
    if let code = pendingInvite {
      pendingInvite = nil
      invite(code)
    }
  }

  private func trusted(_ url: URL?) -> Bool {
    url?.scheme == Self.origin.scheme && url?.host == Self.origin.host
      && url?.port == Self.origin.port
  }

  func webView(
    _ webView: WKWebView, decidePolicyFor action: WKNavigationAction,
    decisionHandler: @escaping (WKNavigationActionPolicy) -> Void
  ) {
    decisionHandler(trusted(action.request.url) ? .allow : .cancel)
  }

  func webView(
    _ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!,
    withError error: Error
  ) {
    guard (error as NSError).code != NSURLErrorCancelled else { return }
    let english = Locale.preferredLanguages.first?.hasPrefix("en") == true
    let alert = UIAlertController(
      title: "Bemi", message: english ? "Cannot reach the service." : "Layanan tidak terhubung.",
      preferredStyle: .alert)
    alert.addAction(
      UIAlertAction(title: english ? "Retry" : "Coba lagi", style: .default) { [weak self] _ in
        self?.loadPage()
      })
    present(alert, animated: true)
  }

  func webView(
    _ webView: WKWebView, requestMediaCapturePermissionFor origin: WKSecurityOrigin,
    initiatedByFrame frame: WKFrameInfo, type: WKMediaCaptureType,
    decisionHandler: @escaping (WKPermissionDecision) -> Void
  ) {
    decisionHandler(frame.isMainFrame && trusted(frame.request.url) ? .grant : .deny)
  }

  func userContentController(
    _ userContentController: WKUserContentController, didReceive message: WKScriptMessage,
    replyHandler reply: @escaping Response
  ) {
    guard message.frameInfo.isMainFrame, trusted(message.frameInfo.request.url),
      let body = message.body as? [String: Any], let action = body["action"] as? String
    else {
      reply(nil, "forbidden")
      return
    }
    switch action {
    case "restoreSession": reply(Session.token, nil)
    case "session":
      guard let token = body["value"] as? String, Session.save(token) else {
        reply(nil, "session")
        return
      }
      reply(true, nil)
      if !token.isEmpty { store.retry() }
    case "prepareAudio":
      web.setMicrophoneCaptureState(.active) { reply(true, nil) }
    case "haptic":
      UIImpactFeedbackGenerator(style: .medium).impactOccurred()
      reply(true, nil)
    case "microphone":
      AVCaptureDevice.requestAccess(for: .audio) { granted in
        DispatchQueue.main.async { reply(granted, nil) }
      }
    case "notifications":
      UNUserNotificationCenter.current().requestAuthorization(options: [.alert, .badge, .sound]) {
        granted, _ in
        DispatchQueue.main.async { reply(granted, nil) }
      }
    case "permissions":
      UNUserNotificationCenter.current().getNotificationSettings { settings in
        let flags = [
          "microphone": AVCaptureDevice.authorizationStatus(for: .audio) == .authorized,
          "camera": AVCaptureDevice.authorizationStatus(for: .video) == .authorized,
          "notifications": settings.authorizationStatus == .authorized,
        ]
        DispatchQueue.main.async { reply(flags, nil) }
      }
    case "settings":
      UIApplication.shared.open(URL(string: UIApplication.openSettingsURLString)!)
      reply(true, nil)
    case "apple":
      guard appleReply == nil, let nonce = body["nonce"] as? String else {
        reply(nil, "busy")
        return
      }
      appleReply = reply
      let request = ASAuthorizationAppleIDProvider().createRequest()
      request.nonce = nonce
      request.requestedScopes = [.email]
      let auth = ASAuthorizationController(authorizationRequests: [request])
      auth.delegate = self
      auth.presentationContextProvider = self
      auth.performRequests()
    case "products", "buy", "restore": store.handle(action, body, reply)
    default: reply(nil, "invalid")
    }
  }

  func presentationAnchor(for controller: ASAuthorizationController) -> ASPresentationAnchor {
    view.window!
  }

  func authorizationController(
    controller: ASAuthorizationController,
    didCompleteWithAuthorization authorization: ASAuthorization
  ) {
    defer { appleReply = nil }
    guard let credential = authorization.credential as? ASAuthorizationAppleIDCredential,
      let token = credential.identityToken
    else {
      appleReply?(nil, "apple")
      return
    }
    appleReply?(String(decoding: token, as: UTF8.self), nil)
  }

  func authorizationController(
    controller: ASAuthorizationController, didCompleteWithError error: Error
  ) {
    appleReply?(nil, "apple")
    appleReply = nil
  }
}
