import { chromium } from 'playwright'
import { iceServers } from '../Service/realtime.mjs'
import assert from 'node:assert/strict'
const browser = await chromium.launch({ channel: 'chrome', headless: true })
try {
  const page = await browser.newPage()
  await page.goto('http://127.0.0.1:49317')
  const result = await page.evaluate(async (ice) => {
    const a = new RTCPeerConnection({ iceServers: ice, iceTransportPolicy: 'relay' })
    const b = new RTCPeerConnection({ iceServers: ice, iceTransportPolicy: 'relay' })
    const context = new AudioContext()
    await context.resume()
    const analyser = context.createAnalyser()
    const silent = context.createGain()
    silent.gain.value = 0
    analyser.connect(silent).connect(context.destination)
    b.ontrack = (e) => {
      if (e.track.kind !== 'audio') return
      const stream = new MediaStream([e.track])
      const player = document.createElement('audio')
      player.muted = true
      player.autoplay = true
      player.srcObject = stream
      document.body.append(player)
      player.play()
      context.createMediaStreamSource(stream).connect(analyser)
    }
    const source = context.createBufferSource()
    const sample = await fetch('/audio/voice-original.mp3')
    source.buffer = await context.decodeAudioData(await sample.arrayBuffer())
    source.loop = true
    const dest = context.createMediaStreamDestination()
    source.connect(dest)
    source.start()
    const image = new Image()
    image.src = '/images/jamie-portrait.jpg'
    await image.decode()
    const canvas = document.createElement('canvas')
    canvas.width = 320
    canvas.height = 240
    const draw = () => canvas.getContext('2d').drawImage(image, 0, 0, 320, 240)
    draw()
    let peak = 0
    const samples = new Float32Array(analyser.fftSize)
    const timer = setInterval(() => {
      draw()
      analyser.getFloatTimeDomainData(samples)
      for (const value of samples) peak = Math.max(peak, Math.abs(value))
    }, 100)
    const stream = canvas.captureStream(10)
    stream.addTrack(dest.stream.getAudioTracks()[0])
    for (const track of stream.getTracks()) a.addTrack(track, stream)
    const channel = a.createDataChannel('check')
    const received = new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('中继连接超时')), 20000)
      b.ondatachannel = (e) =>
        (e.channel.onmessage = (event) => {
          clearTimeout(timer)
          resolve(event.data)
        })
    })
    channel.onopen = () => channel.send('Bemi')
    async function gather(pc) {
      const complete = new Promise((resolve) => {
        pc.onicecandidate = (e) => {
          if (!e.candidate) resolve()
        }
      })
      await pc.setLocalDescription()
      await complete
      return pc.localDescription
    }
    await b.setRemoteDescription(await gather(a))
    await a.setRemoteDescription(await gather(b))
    const data = await received
    await new Promise((resolve) => setTimeout(resolve, 3000))
    const receivedTracks = [...(await b.getStats()).values()]
      .filter((s) => s.type === 'inbound-rtp')
      .map((s) => ({
        kind: s.kind,
        bytes: s.bytesReceived,
        frames: s.framesDecoded,
        energy: s.totalAudioEnergy
      }))
    clearInterval(timer)
    await context.close()
    const stats = [...(await a.getStats()).values()]
    const pair = stats.find(
      (x) => x.type === 'candidate-pair' && x.state === 'succeeded' && x.nominated
    )
    const types = [pair.localCandidateId, pair.remoteCandidateId].map(
      (id) => stats.find((x) => x.id === id).candidateType
    )
    a.close()
    b.close()
    return {
      data,
      types,
      receivedTracks,
      peak,
      sourcePeak: Math.max(...source.buffer.getChannelData(0).slice(0, 48000))
    }
  }, iceServers('relay-test'))
  console.log(result)
  assert.equal(result.data, 'Bemi')
  assert.deepEqual(result.types, ['relay', 'relay'])
  assert.ok(result.receivedTracks.some((s) => s.kind === 'audio' && s.bytes > 0 && result.peak > 0.001))
  assert.ok(result.receivedTracks.some((s) => s.kind === 'video' && s.bytes > 0 && s.frames > 0))
} finally {
  await browser.close()
}
