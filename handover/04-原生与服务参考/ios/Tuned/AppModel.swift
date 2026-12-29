import SwiftUI
import AVFoundation

@MainActor final class AppModel: ObservableObject {
    enum Connection: Equatable { case disconnected, connecting, connected }
    @Published var user: Person?
    @Published var channels: [Channel] = []
    @Published var activeChannel: Channel?
    @Published var connection: Connection = .disconnected
    @Published var paused = false
    @Published var microphoneAllowed = false
    @Published var speakerID: String?
    @Published var transmitting = false
    @Published var acquiring = false
    @Published var elapsed = 0
    @Published var busy = false
    @Published var error: String?
    @Published var statusMessage: String?
    @Published var showRoom = false
    var pendingOpen: Channel?
    @Published var quietMode = UserDefaults.standard.bool(forKey:"quietMode") {
        didSet { UserDefaults.standard.set(quietMode,forKey:"quietMode") }
    }
    @Published var mutedIDs = Set<String>()
    let avatars = ["jamie","mia","alex","initials"]
    private(set) var endpoint: URL?
    private var token: String?
    private let audio = AudioIO()
    private var socket: VoiceSocket?
    private var intent = TalkIntent()
    private var receivedLease: UInt32?
    private var receivedSequence: UInt32?
    private var generation = UUID()
    private var talkTimer: Task<Void,Never>?
    private var acquireTimer: Task<Void,Never>?
    private var connectionTimer: Task<Void,Never>?
    private var observers: [NSObjectProtocol] = []
    private var acceptingInput = true

    init() {
        let center = NotificationCenter.default
        observers.append(center.addObserver(forName:AVAudioSession.interruptionNotification,object:nil,queue:.main) { [weak self] note in
            guard let raw = note.userInfo?[AVAudioSessionInterruptionTypeKey] as? UInt,raw == AVAudioSession.InterruptionType.began.rawValue else { return }
            Task { @MainActor in self?.suspend("Audio interrupted. Reconnect when you’re ready.") }
        })
        observers.append(center.addObserver(forName:AVAudioSession.routeChangeNotification,object:nil,queue:.main) { [weak self] note in
            guard let raw = note.userInfo?[AVAudioSessionRouteChangeReasonKey] as? UInt,raw == AVAudioSession.RouteChangeReason.oldDeviceUnavailable.rawValue else { return }
            Task { @MainActor in self?.suspend("Your audio device disconnected. Reconnect to continue.") }
        })
        observers.append(center.addObserver(forName:AVAudioSession.mediaServicesWereResetNotification,object:nil,queue:.main) { [weak self] _ in Task { @MainActor in self?.suspend("Audio restarted. Reconnect to continue.") } })
    }
    var savedEndpoint: String { UserDefaults.standard.string(forKey:"serverURL") ?? "" }
    private var api: APIClient? { guard let endpoint else { return nil };return APIClient(base:endpoint,token:token) }
    var listeners: [Person] { activeChannel?.members.filter { $0.id != user?.id && $0.listening == true } ?? [] }
    var canHold: Bool { connection == .connected && !paused && microphoneAllowed && !listeners.isEmpty && (speakerID == nil || speakerID == user?.id) }
    var ownChannel: Bool { activeChannel?.ownerId == user?.id }
    var channelStateTitle: String {
        if connection == .connecting { return "Tuning in…" }
        if connection != .connected { return "Connection lost" }
        if paused { return "Taking a little break" }
        if transmitting { return "You’re on air" }
        if acquiring { return "Connecting your mic…" }
        if let speakerID,speakerID != user?.id { return "\(activeChannel?.members.first { $0.id == speakerID }?.name ?? "A friend") is talking" }
        if !microphoneAllowed { return "Microphone is off" }
        if listeners.isEmpty { return "A little quiet here" }
        return "Ready when you are"
    }
    var micLabel: String {
        if transmitting { return "You’re talking" };if acquiring { return "Connecting…" }
        if connection != .connected { return connection == .connecting ? "Tuning in…" : "Offline" }
        if paused { return "Paused" };if speakerID != nil && speakerID != user?.id { return "Listening" }
        if !microphoneAllowed { return "Mic is off" };if listeners.isEmpty { return "No one here" };return "Hold to talk"
    }
    func bootstrap() async {
        guard !savedEndpoint.isEmpty else { return }
        await configure(raw:savedEndpoint,name:"Friend",avatar:"initials",key:"",allowRegister:false)
    }
    func configure(raw:String,name:String,avatar:String,key:String,allowRegister:Bool = true) async {
        #if DEBUG
        let allowHTTP = true
        #else
        let allowHTTP = false
        #endif
        guard let base = EndpointPolicy.validate(raw,allowLocalHTTP:allowHTTP) else { error = "Use an HTTPS server address, or a local Wi-Fi HTTP address in a Debug build.";return }
        busy = true;defer { busy = false }
        do {
            let stored = CredentialStore.load(server:base.absoluteString)
            if let stored {
                let client = APIClient(base:base,token:stored)
                let profile: Person = try await client.request("GET","v1/me")
                endpoint = base;token = stored;user = profile
            } else {
                guard allowRegister else { return }
                let response: IdentityResponse = try await APIClient(base:base).request("POST","v1/identities",body:["name":name,"avatar":avatar],enrollmentKey:key)
                try CredentialStore.save(response.token,server:base.absoluteString)
                endpoint = base;token = response.token;user = response.user
            }
            UserDefaults.standard.set(base.absoluteString,forKey:"serverURL")
            await refreshChannels()
        } catch { self.error = error.localizedDescription }
    }
    func refreshChannels() async {
        guard let api else { return }
        do { let values: [Channel] = try await api.request("GET","v1/channels");channels = values }
        catch { if channels.isEmpty { self.error = error.localizedDescription } }
    }
    func createChannel(name:String,description:String) async -> Channel? {
        guard let api else { return nil };busy = true;defer{busy = false}
        do { let c: Channel = try await api.request("POST","v1/channels",body:["name":name,"description":description]);await refreshChannels();return c }
        catch { self.error = error.localizedDescription;return nil }
    }
    func previewInvite(_ code:String) async -> Channel? {
        guard let api else {return nil};busy = true;defer{busy = false}
        do { return try await api.request("POST","v1/invites/preview",body:["code":code]) }
        catch {self.error = error.localizedDescription;return nil}
    }
    func joinInvite(_ code:String) async -> Channel? {
        guard let api else { return nil };busy = true;defer{busy = false}
        do { let c: Channel = try await api.request("POST","v1/channels/join",body:["code":code]);await refreshChannels();return c }
        catch {self.error = error.localizedDescription;return nil}
    }
    func updateProfile(name:String,avatar:String) async -> Bool {
        guard let api else {return false};busy = true;defer{busy = false}
        do { let profile: Person = try await api.request("PATCH","v1/me",body:["name":name,"avatar":avatar]);user = profile;return true }
        catch {self.error = error.localizedDescription;return false}
    }
    func editChannel(_ c: Channel,name:String,description:String) async -> Bool {
        guard let api else {return false}
        do {let result: Channel = try await api.request("PATCH","v1/channels/\(c.id)",body:["name":name,"description":description]);if activeChannel?.id == c.id {activeChannel = result};await refreshChannels();return true}
        catch {self.error = error.localizedDescription;return false}
    }
    func rotateInvite(_ c: Channel) async -> Channel? {
        guard let api else {return nil}
        do {let result: Channel = try await api.request("POST","v1/channels/\(c.id)/rotate");if activeChannel?.id == c.id {activeChannel = result};await refreshChannels();return result}
        catch {self.error = error.localizedDescription;return nil}
    }
    func removeChannel(_ c:Channel) async -> Bool {
        guard let api else {return false}
        do {let _: OK = try await api.request("DELETE","v1/channels/\(c.id)");if activeChannel?.id == c.id {leaveChannel()};await refreshChannels();return true}
        catch {self.error = error.localizedDescription;return false}
    }
    func deleteAccount() async -> Bool {
        guard let api,let endpoint else {return false}
        do {let _: OK = try await api.request("DELETE","v1/me");leaveChannel();CredentialStore.remove(server:endpoint.absoluteString);token = nil;user = nil;channels = [];return true}
        catch {self.error = error.localizedDescription;return false}
    }
    func openPendingChannel() async {
        guard let channel = pendingOpen else {return};pendingOpen = nil;await openChannel(channel)
    }
    func openChannel(_ c: Channel) async {
        if activeChannel?.id == c.id && connection == .connected {showRoom = true;return}
        leaveChannel();activeChannel = c;showRoom = true;paused = quietMode
        await connectActiveChannel()
    }
    func reconnect() async { guard activeChannel != nil else {return};await connectActiveChannel() }
    private func connectActiveChannel() async {
        guard let c = activeChannel,let endpoint,let token,acceptingInput else {return}
        disconnectTransport();let epoch = generation;connection = .connecting;statusMessage = nil
        let permission = await AudioIO.requestPermission()
        guard generation == epoch else {return}
        microphoneAllowed = permission
        do {try await audio.startListening(microphoneAllowed:permission)} catch {guard generation == epoch else{return};connection = .disconnected;statusMessage = error.localizedDescription;return}
        guard generation == epoch else {return}
        let pipe = VoiceSocket();socket = pipe
        pipe.onEvent = { [weak self] event in Task { @MainActor in guard let self,self.generation == epoch else{return};self.receive(event) } }
        pipe.onAudio = { [weak self] data in Task { @MainActor in guard let self,self.generation == epoch else{return};self.receiveAudio(data) } }
        pipe.onFailure = { [weak self] message in Task { @MainActor in guard let self,self.generation == epoch else{return};self.suspend(message) } }
        pipe.connect(base:endpoint,token:token,channelID:c.id)
        connectionTimer = Task { [weak self] in
            try? await Task.sleep(for:.seconds(12));guard !Task.isCancelled,let self,self.generation == epoch,self.connection == .connecting else{return};self.suspend("Couldn’t reach this channel. Check your connection and try again.")
        }
    }
    private func receive(_ event:ServerEvent) {
        switch event.type {
        case "welcome":
            guard event.protocolVersion == 1 else {suspend("This server uses an unsupported voice protocol.");return}
            connectionTimer?.cancel();connection = .connected
            if let c = event.channel {activeChannel = c}
            socket?.control(["type":"listen","paused":paused])
        case "state":
            if let c = event.channel {activeChannel = c;if let i = channels.firstIndex(where:{$0.id == c.id}){channels[i] = c}}
            if receivedLease != event.lease {audio.flushPlayback();receivedSequence = nil}
            receivedLease = event.lease;speakerID = event.speakerId
            if transmitting && speakerID != user?.id {stopTalking()}
        case "granted":
            guard let requestID = event.requestId,let lease = event.lease else {return}
            guard connection == .connected,!paused,intent.grant(requestID:requestID,lease:lease) else {socket?.control(["type":"release","requestId":requestID]);return}
            acquireTimer?.cancel();let epoch = generation
            guard let pipe = socket else {stopTalking();return}
            pipe.beginAudio(lease:lease);audio.flushPlayback()
            Task {
                do {
                    try await audio.startCapture { [weak pipe] data in pipe?.audio(data,lease:lease) }
                    guard generation == epoch,intent.held,intent.requestID == requestID,connection == .connected else {return}
                    acquiring = false;transmitting = true;elapsed = 0
                    let start = Date()
                    talkTimer?.cancel();talkTimer = Task { [weak self] in
                        while !Task.isCancelled {
                            try? await Task.sleep(for:.milliseconds(200))
                            guard !Task.isCancelled,let self,self.intent.requestID == requestID else{return}
                            self.elapsed = Int(Date().timeIntervalSince(start))
                            if self.elapsed >= 30 {self.stopTalking();self.statusMessage = "30 seconds reached. Hold again to keep talking.";return}
                        }
                    }
                } catch {guard generation == epoch else{return};stopTalking();statusMessage = error.localizedDescription}
            }
        case "denied":
            guard event.requestId == intent.requestID else{return};stopTalking()
            statusMessage = event.reason == "empty" ? "Your friends aren’t listening yet." : "Someone else got the mic. Hold again when they finish."
        case "ended":
            guard event.requestId == intent.requestID else{return};stopTalking()
            if event.reason == "expired" {statusMessage = "Your turn ended. Hold again to keep talking."}
        case "closed": leaveChannel();error = event.message ?? "This channel has closed.";Task {await refreshChannels()}
        case "error": stopTalking();statusMessage = event.message
        default: break
        }
    }
    private func receiveAudio(_ data:Data) {
        guard connection == .connected,!paused,!transmitting,let speakerID,speakerID != user?.id,!mutedIDs.contains(speakerID),let packet = PCMFrame.decode(data),packet.lease == receivedLease else{return}
        if let last = receivedSequence,packet.sequence <= last {return}
        receivedSequence = packet.sequence;audio.receive(packet.pcm)
    }
    func beginTalking() {
        guard acceptingInput,canHold,let id = intent.begin() else{return}
        statusMessage = nil;acquiring = true
        socket?.control(["type":"acquire","requestId":id])
        acquireTimer?.cancel();acquireTimer = Task { [weak self] in
            try? await Task.sleep(for:.seconds(4));guard !Task.isCancelled,let self,self.intent.requestID == id,self.acquiring else{return};self.stopTalking();self.statusMessage = "Couldn’t get the mic. Hold to try again."
        }
    }
    func stopTalking() {
        let id = intent.end();acquireTimer?.cancel();talkTimer?.cancel()
        socket?.endAudio();audio.stopCapture();transmitting = false;acquiring = false;elapsed = 0
        if let id {socket?.control(["type":"release","requestId":id])}
    }
    func setPaused(_ value:Bool) {stopTalking();paused = value;audio.flushPlayback();socket?.control(["type":"listen","paused":value])}
    func toggleMute(_ id:String) {if mutedIDs.contains(id){mutedIDs.remove(id)}else{mutedIDs.insert(id)};audio.flushPlayback()}
    func leaveChannel() {disconnectTransport();activeChannel = nil;showRoom = false;paused = false;statusMessage = nil}
    private func disconnectTransport() {
        stopTalking();generation = UUID();connectionTimer?.cancel();socket?.disconnect();socket = nil;audio.stop();speakerID = nil;receivedLease = nil;receivedSequence = nil;connection = .disconnected
    }
    func suspend(_ message:String) {guard activeChannel != nil else{return};disconnectTransport();statusMessage = message}
    func sceneChanged(_ phase:ScenePhase) {
        acceptingInput = phase == .active
        if phase == .inactive {stopTalking()}
        if phase == .background {suspend("You’re paused while Tuned is in the background. Reconnect to listen.")}
    }
    deinit {for observer in observers {NotificationCenter.default.removeObserver(observer)}}
}
