import Foundation

/// Serializes both control and audio writes. Pending audio is bounded and removed
/// on release, so slow TCP cannot turn a held mic into delayed voice messages.
final class VoiceSocket: @unchecked Sendable {
    var onEvent: ((ServerEvent) -> Void)?
    var onAudio: ((Data) -> Void)?
    var onFailure: ((String) -> Void)?
    private let queue = DispatchQueue(label: "tuned.websocket")
    private var session: URLSession?
    private var socket: URLSessionWebSocketTask?
    private var outgoing: [URLSessionWebSocketTask.Message] = []
    private var sending = false
    private var transmitLease: UInt32?
    private var sequence: UInt32 = 0
    private var generation = UUID()
    private var watchdog: DispatchSourceTimer?
    private var lastReceived = Date()

    func connect(base: URL, token: String, channelID: String) {
        queue.async {
            self.disconnectLocked()
            var components = URLComponents(url:base.appendingPathComponent("v1/voice/\(channelID)"),resolvingAgainstBaseURL:false)!
            components.scheme = base.scheme == "https" ? "wss" : "ws"
            var request = URLRequest(url:components.url!);request.setValue("Bearer \(token)",forHTTPHeaderField:"Authorization")
            let configuration = URLSessionConfiguration.ephemeral
            configuration.timeoutIntervalForRequest = 12
            let session = URLSession(configuration:configuration)
            let task = session.webSocketTask(with:request);task.maximumMessageSize = 65536
            self.session = session; self.socket = task; self.lastReceived = Date()
            let id = self.generation; task.resume(); self.receive(task,id:id)
            let timer = DispatchSource.makeTimerSource(queue:self.queue)
            timer.schedule(deadline:.now()+5,repeating:5)
            timer.setEventHandler { [weak self,weak task] in
                guard let self,let task,self.generation == id else { return }
                if Date().timeIntervalSince(self.lastReceived) > 15 { self.fail("Connection lost. Reconnect when you’re ready.",id:id);return }
                task.sendPing { error in self.queue.async { if error != nil { self.fail("Connection lost.",id:id) } else if self.generation == id { self.lastReceived = Date() } } }
            }
            self.watchdog = timer;timer.resume()
        }
    }
    private func receive(_ task: URLSessionWebSocketTask,id: UUID) {
        task.receive { [weak self] result in
            guard let self else { return }
            self.queue.async {
                guard self.generation == id else { return }
                switch result {
                case .failure: self.fail("Connection lost. Tap Reconnect to rejoin.",id:id)
                case .success(let message):
                    self.lastReceived = Date()
                    switch message {
                    case .data(let data): self.onAudio?(data)
                    case .string(let string):
                        if let data = string.data(using:.utf8),let event = try? JSONDecoder().decode(ServerEvent.self,from:data) { self.onEvent?(event) }
                        else { self.fail("The server sent an incompatible response.",id:id);return }
                    @unknown default: break
                    }
                    self.receive(task,id:id)
                }
            }
        }
    }
    func control(_ object: [String:Any]) {
        guard let data = try? JSONSerialization.data(withJSONObject:object),let text = String(data:data,encoding:.utf8) else { return }
        queue.async {
            guard self.socket != nil else { return }
            guard self.outgoing.count < 32 else { self.fail("Connection is too slow. Please reconnect.",id:self.generation);return }
            self.outgoing.append(.string(text));self.drain()
        }
    }
    func beginAudio(lease: UInt32) { queue.async { self.transmitLease = lease;self.sequence = 0 } }
    func audio(_ pcm: Data, lease: UInt32) {
        queue.async {
            guard self.transmitLease == lease, self.socket != nil, self.outgoing.count < 4 else { return }
            guard let frame = PCMFrame.encode(pcm:pcm,lease:lease,sequence:self.sequence) else { return }
            self.sequence &+= 1; self.outgoing.append(.data(frame)); self.drain()
        }
    }
    func endAudio() {
        queue.async { self.transmitLease = nil;self.outgoing.removeAll { if case .data = $0 { return true };return false } }
    }
    func disconnect() { queue.async { self.disconnectLocked() } }
    private func disconnectLocked() {
        generation = UUID();transmitLease = nil;outgoing.removeAll();sending = false
        watchdog?.cancel();watchdog = nil
        socket?.cancel(with:.goingAway,reason:nil);socket = nil
        session?.invalidateAndCancel();session = nil
    }
    private func fail(_ message: String,id: UUID) {
        guard generation == id else { return };disconnectLocked();onFailure?(message)
    }
    private func drain() {
        guard !sending,!outgoing.isEmpty,let task = socket else { return }
        let id = generation; sending = true;let next = outgoing.removeFirst()
        task.send(next) { [weak self] error in
            guard let self else { return }
            self.queue.async { guard self.generation == id else { return }; self.sending = false
                if error != nil { self.fail("Audio connection interrupted.",id:id) } else { self.drain() }
            }
        }
    }
    deinit { watchdog?.cancel();socket?.cancel(with:.goingAway,reason:nil);session?.invalidateAndCancel() }
}
