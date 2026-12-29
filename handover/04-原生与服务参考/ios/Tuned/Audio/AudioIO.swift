import AVFoundation
import Foundation

/// Half-duplex PCM audio. The capture engine exists only during a granted hold.
/// No recording files, transcripts or replay buffers are created.
final class AudioIO: @unchecked Sendable {
    private let queue = DispatchQueue(label:"tuned.audio",qos:.userInteractive)
    private let lock = NSLock()
    private var captureEpoch = UUID()
    private var captureEnabled = false
    private var queuedCapture = 0
    private var recording: AVAudioEngine?
    private var playback: AVAudioEngine?
    private var player: AVAudioPlayerNode?
    private var playbackEpoch = UUID()
    private var queuedPlayback = 0
    private let wire = AVAudioFormat(commonFormat:.pcmFormatInt16,sampleRate:16000,channels:1,interleaved:false)!
    private let render = AVAudioFormat(commonFormat:.pcmFormatFloat32,sampleRate:16000,channels:1,interleaved:false)!

    static func requestPermission() async -> Bool {
        await withCheckedContinuation { continuation in
            AVAudioApplication.requestRecordPermission { continuation.resume(returning:$0) }
        }
    }
    func startListening(microphoneAllowed: Bool) async throws {
        try await withCheckedThrowingContinuation { (continuation: CheckedContinuation<Void, Error>) in
            queue.async {
                do {
                    self.stopLocked()
                    let session = AVAudioSession.sharedInstance()
                    if microphoneAllowed { try session.setCategory(.playAndRecord,mode:.voiceChat,options:[.defaultToSpeaker,.allowBluetooth]) }
                    else { try session.setCategory(.playback,mode:.default) }
                    try session.setPreferredIOBufferDuration(0.02)
                    try session.setActive(true)
                    let engine = AVAudioEngine(),player = AVAudioPlayerNode()
                    engine.attach(player); engine.connect(player,to:engine.mainMixerNode,format:self.render)
                    engine.prepare(); try engine.start(); player.play()
                    self.playback = engine;self.player = player
                    continuation.resume()
                } catch { continuation.resume(throwing:error) }
            }
        }
    }
    func startCapture(send: @escaping (Data) -> Void) async throws {
        try await withCheckedThrowingContinuation { (continuation: CheckedContinuation<Void, Error>) in
            queue.async {
                do {
                    self.stopCaptureLocked()
                    let engine = AVAudioEngine(),input = engine.inputNode
                    try input.setVoiceProcessingEnabled(true)
                    let format = input.outputFormat(forBus:0)
                    guard format.sampleRate > 0,format.channelCount > 0,let converter = AVAudioConverter(from:format,to:self.wire) else { throw ServiceError(message:"No microphone is available on this audio route.") }
                    self.lock.lock();let epoch = UUID();self.captureEpoch = epoch;self.captureEnabled = true;self.lock.unlock()
                    var pending = Data()
                    input.installTap(onBus:0,bufferSize:1024,format:format) { [weak self] buffer,_ in
                        guard let self else { return }
                        self.lock.lock()
                        let allowed = self.captureEnabled && self.captureEpoch == epoch && self.queuedCapture < 3
                        if allowed { self.queuedCapture += 1 }
                        self.lock.unlock()
                        guard allowed else { return }
                        // Tap buffers are reused by AVAudioEngine: copy before processing off-thread.
                        guard let copy = AVAudioPCMBuffer(pcmFormat:format,frameCapacity:buffer.frameLength) else { self.lock.lock();self.queuedCapture -= 1;self.lock.unlock();return }
                        copy.frameLength = buffer.frameLength
                        let src = UnsafeMutableAudioBufferListPointer(UnsafeMutablePointer(mutating:buffer.audioBufferList))
                        let dst = UnsafeMutableAudioBufferListPointer(copy.mutableAudioBufferList)
                        for i in 0..<src.count { if let s = src[i].mData,let d = dst[i].mData { memcpy(d,s,Int(src[i].mDataByteSize)) } }
                        self.queue.async {
                            self.lock.lock();self.queuedCapture -= 1;let active = self.captureEnabled && self.captureEpoch == epoch;self.lock.unlock()
                            guard active else { return }
                            let capacity = AVAudioFrameCount(ceil(Double(copy.frameLength)*16000/format.sampleRate)+32)
                            guard let converted = AVAudioPCMBuffer(pcmFormat:self.wire,frameCapacity:capacity) else { return }
                            var supplied = false,error: NSError?
                            let result = converter.convert(to:converted,error:&error) { _,status in
                                if supplied { status.pointee = .noDataNow;return nil }
                                supplied = true;status.pointee = .haveData;return copy
                            }
                            guard result != .error,error == nil,let samples = converted.int16ChannelData?[0] else { return }
                            pending.append(Data(bytes:samples,count:Int(converted.frameLength)*2))
                            while pending.count >= PCMFrame.payloadBytes {
                                let packet = Data(pending.prefix(PCMFrame.payloadBytes));pending.removeFirst(PCMFrame.payloadBytes)
                                self.lock.lock();let stillHeld = self.captureEnabled && self.captureEpoch == epoch;self.lock.unlock()
                                if stillHeld { send(packet) }
                            }
                        }
                    }
                    engine.prepare();try engine.start();self.recording = engine
                    continuation.resume()
                } catch { self.stopCaptureLocked();continuation.resume(throwing:error) }
            }
        }
    }
    func stopCapture() {
        lock.lock();captureEnabled = false;captureEpoch = UUID();lock.unlock()
        queue.async { self.stopCaptureLocked() }
    }
    private func stopCaptureLocked() {
        lock.lock();captureEnabled = false;captureEpoch = UUID();lock.unlock()
        if let recording { recording.inputNode.removeTap(onBus:0);recording.stop() }
        recording = nil
    }
    func receive(_ pcm: Data) {
        guard pcm.count == PCMFrame.payloadBytes else { return }
        queue.async {
            guard let player = self.player,self.playback?.isRunning == true else { return }
            // Bound queued playback to 100 ms; stale speech is worse than a short gap.
            guard self.queuedPlayback < 5,let buffer = AVAudioPCMBuffer(pcmFormat:self.render,frameCapacity:320),let out = buffer.floatChannelData?[0] else { return }
            buffer.frameLength = 320
            let bytes = [UInt8](pcm)
            for i in 0..<320 { let value = Int16(bitPattern:UInt16(bytes[i*2]) | (UInt16(bytes[i*2+1]) << 8));out[i] = Float(value)/32768 }
            let epoch = self.playbackEpoch;self.queuedPlayback += 1
            player.scheduleBuffer(buffer,completionCallbackType:.dataPlayedBack) { [weak self] _ in
                guard let self else { return };self.queue.async { if self.playbackEpoch == epoch { self.queuedPlayback = max(0,self.queuedPlayback-1) } }
            }
            if !player.isPlaying { player.play() }
        }
    }
    func flushPlayback() { queue.async { self.playbackEpoch = UUID();self.queuedPlayback = 0;self.player?.stop();if self.playback?.isRunning == true { self.player?.play() } } }
    func stop() {
        lock.lock();captureEnabled = false;captureEpoch = UUID();lock.unlock()
        queue.async { self.stopLocked();try? AVAudioSession.sharedInstance().setActive(false,options:.notifyOthersOnDeactivation) }
    }
    private func stopLocked() {
        stopCaptureLocked();playbackEpoch = UUID();queuedPlayback = 0
        player?.stop();playback?.stop();player = nil;playback = nil
    }
}
