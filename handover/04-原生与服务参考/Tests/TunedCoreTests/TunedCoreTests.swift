import XCTest
@testable import TunedCore
final class TunedCoreTests:XCTestCase {
    func testLateGrantAfterReleaseNeverOpensMicrophone() {
        var intent = TalkIntent();let id = intent.begin()!
        XCTAssertEqual(intent.end(),id)
        XCTAssertFalse(intent.grant(requestID:id,lease:42));XCTAssertFalse(intent.held)
    }
    func testOldGrantCannotOpenNewPress() {
        var intent = TalkIntent();let first = intent.begin()!;_ = intent.end();let next = intent.begin()!
        XCTAssertFalse(intent.grant(requestID:first,lease:1));XCTAssertTrue(intent.grant(requestID:next,lease:2));XCTAssertFalse(intent.grant(requestID:next,lease:3))
        XCTAssertNil(intent.begin());XCTAssertEqual(intent.lease,2)
    }
    func testPCMFrameRoundTripAndByteOrder() {
        let pcm = Data((0..<640).map{UInt8($0 % 256)})
        let frame = PCMFrame.encode(pcm:pcm,lease:0x01020304,sequence:0x05060708)!
        XCTAssertEqual(Array(frame.prefix(8)),[1,2,3,4,5,6,7,8])
        let decoded = PCMFrame.decode(frame)!
        XCTAssertEqual(decoded.lease,0x01020304);XCTAssertEqual(decoded.sequence,0x05060708);XCTAssertEqual(decoded.pcm,pcm)
        XCTAssertNil(PCMFrame.decode(Data(repeating:0,count:647)));XCTAssertNil(PCMFrame.encode(pcm:Data(),lease:1,sequence:0))
    }
    func testProductionEndpointRejectsCleartextAndEmbeddedCredentials() {
        XCTAssertNotNil(EndpointPolicy.validate("https://voice.example.com",allowLocalHTTP:false))
        for raw in ["http://voice.example.com","http://192.168.1.2:8787","https://secret@voice.example.com","https://voice.example.com/?token=x","ftp://voice.example.com"] {XCTAssertNil(EndpointPolicy.validate(raw,allowLocalHTTP:false),raw)}
    }
    func testDebugHTTPIsRestrictedToLocalAddresses() {
        for raw in ["http://192.168.1.2:8787","http://10.0.0.3:8787","http://172.16.0.2","http://my-mac.local:8787","http://localhost:8787"] {XCTAssertNotNil(EndpointPolicy.validate(raw,allowLocalHTTP:true),raw)}
        for raw in ["http://8.8.8.8","http://999.1.1.1","http://172.32.0.1","http://example.com"] {XCTAssertNil(EndpointPolicy.validate(raw,allowLocalHTTP:true),raw)}
    }
    func testWelcomeDecodesProtocolAndNullFloor() throws {
        let data = Data(#"{"type":"welcome","protocol":1,"speakerId":null,"lease":null}"#.utf8)
        let event = try JSONDecoder().decode(ServerEvent.self,from:data);XCTAssertEqual(event.protocolVersion,1);XCTAssertNil(event.lease)
    }
}
