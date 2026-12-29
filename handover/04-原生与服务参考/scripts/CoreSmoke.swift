import Foundation
@main struct CoreSmoke {
    static func main() throws {
        var tests = 0
        var intent = TalkIntent();let first = intent.begin()!;assert(intent.begin() == nil);assert(intent.end() == first)
        assert(!intent.grant(requestID:first,lease:1));tests += 1
        let second = intent.begin()!;assert(!intent.grant(requestID:first,lease:1));assert(intent.grant(requestID:second,lease:2));assert(!intent.grant(requestID:second,lease:3));assert(intent.lease == 2);tests += 1
        _ = intent.end();assert(!intent.held && intent.lease == nil);tests += 1
        let pcm = Data((0..<640).map{UInt8($0 % 256)}),frame = PCMFrame.encode(pcm:Data((0..<640).map{UInt8($0 % 256)}),lease:0x01020304,sequence:0x05060708)!
        assert(Array(frame.prefix(8)) == [1,2,3,4,5,6,7,8]);let decoded = PCMFrame.decode(frame)!;assert(decoded.pcm == pcm && decoded.lease == 0x01020304 && decoded.sequence == 0x05060708);assert(PCMFrame.decode(Data()) == nil);tests += 1
        assert(EndpointPolicy.validate("https://voice.example.com",allowLocalHTTP:false) != nil)
        for raw in ["http://192.168.1.2","http://example.com","https://secret@voice.example.com","https://voice.example.com?token=x"] {assert(EndpointPolicy.validate(raw,allowLocalHTTP:false) == nil)};tests += 1
        for raw in ["http://192.168.1.2:8787","http://10.0.0.3","http://172.16.1.2","http://localhost:8787"] {assert(EndpointPolicy.validate(raw,allowLocalHTTP:true) != nil)}
        for raw in ["http://8.8.8.8","http://172.32.1.1","http://example.com"] {assert(EndpointPolicy.validate(raw,allowLocalHTTP:true) == nil)};tests += 1
        let event = try JSONDecoder().decode(ServerEvent.self,from:Data(#"{"type":"welcome","protocol":1,"lease":null}"#.utf8));assert(event.protocolVersion == 1 && event.lease == nil);tests += 1
        print("PASS: \(tests) native core checks (press/release races, PCM wire format, endpoint policy, event decoding)")
    }
}
