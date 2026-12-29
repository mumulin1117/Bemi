import SwiftUI
import UIKit

/// UIKit supplies reliable touch-up/cancel events even when a ScrollView wins
/// the gesture. A zero-distance SwiftUI drag alone can miss cancellation.
struct HoldSurface: UIViewRepresentable {
    var enabled: Bool
    var label: String
    var onDown: () -> Void
    var onUp: () -> Void
    func makeUIView(context:Context) -> HoldControl { HoldControl() }
    func updateUIView(_ view:HoldControl,context:Context) {
        view.onDown = onDown;view.onUp = onUp;view.accessibilityLabel = label
        if !enabled {view.release()};view.isEnabled = enabled
        view.accessibilityTraits = enabled ? [.button] : [.button,.notEnabled]
    }
    static func dismantleUIView(_ view:HoldControl,coordinator:()) {view.release()}
}
final class HoldControl:UIControl {
    var onDown:(()->Void)?
    var onUp:(()->Void)?
    private var pressed = false
    override init(frame:CGRect) {
        super.init(frame:frame);backgroundColor = .clear;isAccessibilityElement = true
        accessibilityHint = "Touch and hold to talk. With VoiceOver, double-tap to start, then double-tap to stop. Each turn lasts up to 30 seconds."
        addTarget(self,action:#selector(down),for:.touchDown)
        addTarget(self,action:#selector(up),for:[.touchUpInside,.touchUpOutside,.touchCancel,.touchDragExit])
    }
    required init?(coder:NSCoder){fatalError("init(coder:) is unavailable")}
    @objc private func down(){guard isEnabled,!pressed else{return};pressed = true;onDown?()}
    @objc private func up(){release()}
    func release(){guard pressed else{return};pressed = false;onUp?()}
    override func accessibilityActivate() -> Bool {guard isEnabled else{return false};if pressed{release()}else{down()};return true}
}
