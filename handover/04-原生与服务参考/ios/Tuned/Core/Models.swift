import Foundation

struct Person: Codable, Identifiable, Equatable {
    var id: String
    var name: String
    var avatar: String
    var listening: Bool?
}
struct Channel: Codable, Identifiable, Equatable {
    let id: String
    var name: String
    var description: String
    let number: Int
    let ownerId: String
    var code: String
    var members: [Person]
}
struct IdentityResponse: Decodable { let user: Person; let token: String }
struct ServerEvent: Decodable {
    let type: String
    var protocolVersion: Int?
    var channel: Channel?
    var speakerId: String?
    var lease: UInt32?
    var requestId: String?
    var expiresAt: Double?
    var reason: String?
    var message: String?
    enum CodingKeys: String, CodingKey { case type, channel, speakerId, lease, requestId, expiresAt, reason, message; case protocolVersion = "protocol" }
}
struct OK: Decodable { let ok: Bool }

/// Independent from SwiftUI/AVFoundation, so press/release races are testable.
struct TalkIntent {
    private(set) var requestID: String?
    private(set) var lease: UInt32?
    private(set) var held = false
    mutating func begin() -> String? {
        guard !held else { return nil }
        held = true; let id = UUID().uuidString; requestID = id; lease = nil; return id
    }
    mutating func grant(requestID: String, lease: UInt32) -> Bool {
        guard held, self.requestID == requestID, self.lease == nil else { return false }
        self.lease = lease; return true
    }
    mutating func end() -> String? {
        defer { held = false; lease = nil; requestID = nil }
        return requestID
    }
}

enum PCMFrame {
    static let sampleRate = 16_000
    static let samples = 320
    static let payloadBytes = samples * 2
    static func encode(pcm: Data, lease: UInt32, sequence: UInt32) -> Data? {
        guard pcm.count == payloadBytes else { return nil }
        var frame = Data()
        for value in [lease, sequence] {
            frame.append(UInt8((value >> 24) & 255)); frame.append(UInt8((value >> 16) & 255))
            frame.append(UInt8((value >> 8) & 255)); frame.append(UInt8(value & 255))
        }
        frame.append(pcm); return frame
    }
    static func decode(_ data: Data) -> (lease: UInt32, sequence: UInt32, pcm: Data)? {
        guard data.count == payloadBytes + 8 else { return nil }
        let b = [UInt8](data.prefix(8))
        func uint(_ i: Int) -> UInt32 { (UInt32(b[i]) << 24) | (UInt32(b[i+1]) << 16) | (UInt32(b[i+2]) << 8) | UInt32(b[i+3]) }
        return (uint(0), uint(4), data.dropFirst(8))
    }
}

enum EndpointPolicy {
    static func validate(_ raw: String, allowLocalHTTP: Bool) -> URL? {
        guard let c = URLComponents(string: raw.trimmingCharacters(in: .whitespacesAndNewlines)),
              let host = c.host, !host.isEmpty, c.user == nil, c.password == nil,
              c.query == nil, c.fragment == nil, c.path.isEmpty || c.path == "/" else { return nil }
        if c.scheme == "https" { return c.url }
        guard allowLocalHTTP, c.scheme == "http" else { return nil }
        let octets = host.split(separator: ".").compactMap { Int($0) }
        let privateIPv4 = octets.count == 4 && octets.allSatisfy { (0...255).contains($0) } &&
            (octets[0] == 10 || octets[0] == 127 || (octets[0] == 192 && octets[1] == 168) || (octets[0] == 172 && (16...31).contains(octets[1])))
        return (privateIPv4 || host == "localhost" || host.hasSuffix(".local")) ? c.url : nil
    }
}
