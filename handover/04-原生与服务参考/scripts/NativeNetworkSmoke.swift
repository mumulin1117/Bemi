import Foundation

final class Inbox: @unchecked Sendable {
    let lock = NSLock()
    private var events:[ServerEvent] = []
    private var frames:[Data] = []
    func event(_ value:ServerEvent){lock.lock();events.append(value);lock.unlock()}
    func audio(_ value:Data){lock.lock();frames.append(value);lock.unlock()}
    func pop(_ predicate:(ServerEvent)->Bool)->ServerEvent?{lock.lock();defer{lock.unlock()};guard let i = events.firstIndex(where:predicate)else{return nil};return events.remove(at:i)}
    func popAudio()->Data?{lock.lock();defer{lock.unlock()};return frames.isEmpty ? nil : frames.removeFirst()}
    func wait(_ predicate:@escaping (ServerEvent)->Bool)async throws -> ServerEvent {
        let end = Date().addingTimeInterval(5)
        while Date()<end {if let event = pop(predicate){return event};try await Task.sleep(nanoseconds:5_000_000)}
        throw ServiceError(message:"Timed out waiting for native WebSocket event")
    }
    func waitAudio()async throws -> Data {
        let end = Date().addingTimeInterval(5)
        while Date()<end {if let frame = popAudio(){return frame};try await Task.sleep(nanoseconds:5_000_000)}
        throw ServiceError(message:"Timed out waiting for native PCM")
    }
}
@main struct NativeNetworkSmoke {
    static func main()async throws {
        let base = URL(string:CommandLine.arguments[1])!
        let anon = APIClient(base:base)
        let a:IdentityResponse = try await anon.request("POST","v1/identities",body:["name":"Native A","avatar":"mia"])
        let b:IdentityResponse = try await anon.request("POST","v1/identities",body:["name":"Native B","avatar":"alex"])
        let apiA = APIClient(base:base,token:a.token),apiB = APIClient(base:base,token:b.token)
        let room:Channel = try await apiA.request("POST","v1/channels",body:["name":"Native Voice Test"])
        let joined:Channel = try await apiB.request("POST","v1/channels/join",body:["code":room.code])
        guard joined.members.count == 2 else {throw ServiceError(message:"Membership mismatch")}
        let first = VoiceSocket(),second = VoiceSocket(),inA = Inbox(),inB = Inbox()
        first.onEvent = inA.event;second.onEvent = inB.event;second.onAudio = inB.audio
        first.connect(base:base,token:a.token,channelID:room.id);second.connect(base:base,token:b.token,channelID:room.id)
        _ = try await inA.wait{$0.type == "welcome"};_ = try await inB.wait{$0.type == "welcome"}
        first.control(["type":"listen","paused":false]);second.control(["type":"listen","paused":false])
        _ = try await inA.wait{$0.type == "state" && $0.channel?.members.filter{$0.listening == true}.count == 2}
        first.control(["type":"acquire","requestId":"native-press"])
        let grant = try await inA.wait{$0.type == "granted"}
        let pcm = Data((0..<640).map{UInt8($0 % 256)})
        first.beginAudio(lease:grant.lease!);first.audio(pcm,lease:grant.lease!)
        let packet = PCMFrame.decode(try await inB.waitAudio())!
        guard packet.pcm == pcm,packet.sequence == 0,packet.lease == grant.lease else {throw ServiceError(message:"Audio corruption")}
        first.endAudio();first.control(["type":"release","requestId":"native-press"])
        _ = try await inA.wait{$0.type == "ended"}
        first.disconnect();second.disconnect()
        let _:OK = try await apiA.request("DELETE","v1/me");let _:OK = try await apiB.request("DELETE","v1/me")
        print("PASS: real Swift URLSession REST + two native WebSocket clients + PCM round trip + release")
    }
}
