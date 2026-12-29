import Foundation

struct ServiceError: LocalizedError {
    let message: String
    var errorDescription: String? { message }
}
struct APIClient {
    let base: URL
    var token: String?
    func request<T: Decodable>(_ method: String, _ path: String, body: [String: String]? = nil, enrollmentKey: String? = nil) async throws -> T {
        let url = base.appendingPathComponent(path)
        var request = URLRequest(url: url)
        request.httpMethod = method; request.timeoutInterval = 15
        request.setValue("application/json", forHTTPHeaderField: "Content-Type")
        if let token { request.setValue("Bearer \(token)", forHTTPHeaderField: "Authorization") }
        if let enrollmentKey, !enrollmentKey.isEmpty { request.setValue(enrollmentKey, forHTTPHeaderField: "X-Enrollment-Key") }
        if let body { request.httpBody = try JSONEncoder().encode(body) }
        let (data, response) = try await URLSession.shared.data(for: request)
        guard let http = response as? HTTPURLResponse else { throw ServiceError(message: "The server did not respond.") }
        guard (200..<300).contains(http.statusCode) else {
            let message = (try? JSONDecoder().decode([String:String].self, from: data)["error"]) ?? "Couldn’t complete this request (\(http.statusCode))."
            throw ServiceError(message: message)
        }
        return try JSONDecoder().decode(T.self, from: data)
    }
}
