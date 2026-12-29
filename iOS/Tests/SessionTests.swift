import WebKit
import XCTest

@MainActor
final class SessionTests: XCTestCase {
  private var web: WKWebView!

  private func waitFor(_ page: String) async throws {
    for _ in 0..<80 {
      let ready = try await web.evaluateJavaScript(
        "document.querySelector('.app')?.dataset.page === '\(page)' && !document.querySelector('.loader')"
      )
      if ready as? Bool == true { return }
      try await Task.sleep(nanoseconds: 100_000_000)
    }
    let current = try await web.evaluateJavaScript(
      "document.querySelector('.app')?.dataset.page || 'empty'")
    XCTFail("没有进入 \(page)，当前 \(current as? String ?? "unknown")")
    throw URLError(.timedOut)
  }

  private func tap(_ selector: String) async throws {
    _ = try await web.evaluateJavaScript("document.querySelector('\(selector)').click()")
  }

  private func fill(_ value: String) async throws {
    _ = try await web.callAsyncJavaScript(
      """
      const input = document.querySelector('input:not([hidden]):not([type=checkbox])')
      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set
      setter.call(input,value)
      input.dispatchEvent(new Event('input', { bubbles: true }))
      """, arguments: ["value": value], in: nil, contentWorld: .page)
  }

  func testSignupAndDeletion() async throws {
    #if targetEnvironment(simulator)
      let base = try XCTUnwrap(Bundle.main.object(forInfoDictionaryKey: "BemiService") as? String)
      let url = try XCTUnwrap(URL(string: base))
      // 仅操作本轮独立服务新建的一次性用户。
      guard url.host == "127.0.0.1", url.port != 49317 else { throw URLError(.badURL) }
      let scene = try XCTUnwrap(UIApplication.shared.connectedScenes.first as? UIWindowScene)
      let root = try XCTUnwrap(scene.windows.first(where: { $0.isKeyWindow })?.rootViewController)
      web = try XCTUnwrap(root.view.subviews.compactMap { $0 as? WKWebView }.first)
      try await waitFor("welcome")
      let bundled = try await web.evaluateJavaScript(
        "!!window.bemiAssets && document.querySelector('.welcome img').src.startsWith('data:') && window.isSecureContext"
      )
      XCTAssertEqual(bundled as? Bool, true)
      try await tap(".welcome .link")
      try await waitFor("signup")
      try await fill(UUID().uuidString.lowercased() + "@example.invalid")
      try await tap("input[type=checkbox]")
      try await tap("form .primary")
      try await waitFor("verify")
      let file = FileManager.default.temporaryDirectory.appendingPathComponent("bemi-otp")
      for _ in 0..<80 {
        if FileManager.default.fileExists(atPath: file.path) { break }
        try await Task.sleep(nanoseconds: 100_000_000)
      }
      let code = try String(contentsOf: file, encoding: .utf8)
      try FileManager.default.removeItem(at: file)
      try await fill(code)
      try await tap(".primary")
      try await waitFor("rules")
      try await tap(".primary")
      try await waitFor("setup")
      try await fill("Bemi QA")
      try await tap(".primary")
      try await waitFor("microphone")
      try await tap("main .link")
      try await waitFor("notifications")
      try await tap("main .link")
      try await waitFor("home")
      let saved = try await web.callAsyncJavaScript(
        """
        const token = await window.webkit.messageHandlers.bemi.postMessage({action:'restoreSession'})
        return !!token && token === sessionStorage.getItem('bemi.session')
        """, arguments: [:], in: nil, contentWorld: .page)
      XCTAssertEqual(saved as? Bool, true)
      try await tap(".top button:last-child")
      try await waitFor("settings")
      try await tap("section.list:last-child button:last-child")
      try await waitFor("delete")
      try await fill("DELETE")
      try await tap(".danger")
      try await waitFor("welcome")
      let cleared = try await web.callAsyncJavaScript(
        """
        return await window.webkit.messageHandlers.bemi.postMessage({action:'restoreSession'}) === ''
        """, arguments: [:], in: nil, contentWorld: .page)
      XCTAssertEqual(cleared as? Bool, true)
    #else
      throw XCTSkip("仅供专用模拟器运行")
    #endif
  }
}
