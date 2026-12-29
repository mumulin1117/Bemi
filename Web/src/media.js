import { transform } from './effects'
import { storeKey, bridge, native, asset } from './common'
function stop(stream) {
  for (const track of stream?.getTracks() || []) track.stop()
}
export class Media {
  peers = new Map()
  status = { ids: [], connected: false }
  emit = () => {}
  update(values) {
    this.status = { ...this.status, ...values }
    this.emit(this.status)
  }
  send(type, data = {}) {
    if (this.ws?.readyState !== WebSocket.OPEN) return false
    this.ws.send(JSON.stringify({ type, ...data }))
    return true
  }
  connect() {
    const url = new URL('/ws', location.href)
    url.protocol = location.protocol === 'https:' ? 'wss:' : 'ws:'
    const ws = (this.ws = new WebSocket(url))
    ws.onopen = () => this.send('auth', { token: sessionStorage.getItem(storeKey) })
    ws.onmessage = (e) => this.receive(JSON.parse(e.data)).catch(() => this.error('media'))
    ws.onclose = (e) => {
      if (this.ws !== ws) return
      this.release()
      this.closePeers()
      if (this.status.call) this.finish('lost')
      this.update({ connected: false, ids: [], speaker: null })
      if (e.code === 4001 || e.code === 4002) return this.error('expired')
      this.retry = setTimeout(() => this.connect(), Math.min(10000, 1000 * 2 ** (this.retries || 0)))
      this.retries = (this.retries || 0) + 1
    }
  }
  destroy() {
    clearTimeout(this.retry)
    this.release()
    this.finish()
    this.closePeers()
    const ws = this.ws
    this.ws = null
    ws?.close()
    this.room = null
    this.state = null
    this.update({ connected: false, ids: [], room: null, speaker: null })
  }
  enter(id) {
    this.release()
    this.closePeers()
    this.room = id
    const paused = !!this.state.prefs.quiet
    this.update({ room: id, ids: [], paused, speaker: null, joined: false, micDenied: false })
    this.send('enter', { room: id, paused })
  }
  leave() {
    this.release()
    this.closePeers()
    this.send('leave')
    this.room = null
    this.update({ room: null, ids: [], speaker: null })
  }
  pause() {
    this.release()
    this.closePeers()
    const paused = !this.status.paused
    this.send('pause', { paused })
    this.update({ paused })
  }
  tone(frequency) {
    if (this.state.prefs.tones === false) return
    if (typeof AudioContext === 'undefined') return
    const ctx = new AudioContext()
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    gain.gain.value = 0.045
    osc.frequency.value = frequency
    osc.connect(gain).connect(ctx.destination)
    osc.onended = () => ctx.close()
    osc.start()
    osc.stop(ctx.currentTime + 0.08)
  }
  async hold() {
    if (
      this.key ||
      this.status.paused ||
      !this.status.joined ||
      !this.status.connected ||
      this.status.call
    )
      return
    const key = (this.key = crypto.randomUUID())
    this.update({ taking: true, micDenied: false })
    try {
      const ctx = (this.context = new AudioContext())
      await ctx.resume()
      if (key !== this.key) return
      if (native) await bridge('prepareAudio')
      if (key !== this.key) return
      const raw = await navigator.mediaDevices.getUserMedia({ audio: true })
      if (key !== this.key) return stop(raw)
      this.raw = raw
      raw.getAudioTracks()[0].onended = () => this.release()
      raw.getAudioTracks()[0].onmute = () => this.release()
      const { effect, until } = this.state.user
      const audio = await transform(ctx, raw, until > Date.now() ? effect : 'original')
      if (key !== this.key) return stop(audio)
      this.stream = audio
      this.send('take', { room: this.room, key })
      this.limit = setTimeout(
        () => this.release(),
        Math.min(30000, until > Date.now() ? until - Date.now() : 30000)
      )
    } catch {
      if (key !== this.key) return
      this.release()
      this.update({ micDenied: true })
      this.error('mic')
    }
  }
  release() {
    if (!this.key) return
    const key = this.key
    const wasTalking = this.status.talking
    this.key = null
    clearTimeout(this.limit)
    stop(this.raw)
    stop(this.stream)
    this.raw = this.stream = null
    this.context?.close().catch(() => {})
    this.closePeers()
    this.send('release', { key })
    this.update({ taking: false, talking: false })
    if (wasTalking) this.tone(420)
  }
  closePeer(id) {
    const peer = this.peers.get(id)
    if (!peer) return
    this.peers.delete(id)
    peer.pc.close()
    peer.audio?.remove()
  }
  closePeers() {
    for (const id of this.peers.keys()) this.closePeer(id)
  }
  async peer(id, offer) {
    const pc = new RTCPeerConnection({ iceServers: this.state.ice })
    const call = this.status.call?.id
    const peer = { pc, candidates: [] }
    this.peers.set(id, peer)
    const signal = (data) => this.send('signal', { to: id, data, call, room: this.room })
    pc.onicecandidate = (e) => {
      if (e.candidate) signal({ candidate: e.candidate })
    }
    pc.ontrack = (e) => {
      if (call) return this.update({ remote: e.streams[0] })
      const audio = (peer.audio = document.createElement('audio'))
      audio.autoplay = true
      audio.srcObject = e.streams[0]
      audio.muted = this.state.people.some((p) => p.id === id && p.muted)
      document.body.append(audio)
      audio.play().catch(() => this.error('play'))
    }
    pc.onconnectionstatechange = () => {
      if (this.peers.get(id) !== peer) return
      if (pc.connectionState === 'failed') {
        if (call) {
          this.send('hang', { id: call })
          this.finish('lost')
        } else this.closePeer(id)
      }
      if (call && pc.connectionState === 'connected') this.update({ started: Date.now() })
      if (call && pc.connectionState === 'disconnected') this.degrade()
    }
    const stream = call ? this.status.local : this.stream
    if (stream) for (const track of stream.getTracks()) pc.addTrack(track, stream)
    if (offer) {
      await pc.setLocalDescription(await pc.createOffer())
      if (this.peers.get(id) === peer) signal({ description: pc.localDescription })
    }
    return peer
  }
  degrade() {
    const camera = this.status.local?.getVideoTracks()[0]
    if (camera?.enabled) {
      camera.enabled = false
      this.update({ camera: false, weak: true })
    }
  }
  async quality() {
    if (!this.status.started) return
    for (const { pc } of this.peers.values()) {
      const report = await pc.getStats()
      report.forEach((row) => {
        if (
          row.type === 'candidate-pair' &&
          row.state === 'succeeded' &&
          row.currentRoundTripTime > 0.8
        )
          this.degrade()
        if (row.type === 'remote-inbound-rtp' && row.fractionLost > 0.15) this.degrade()
      })
    }
  }
  async video(id, incoming) {
    this.leave()
    const attempt = (this.attempt = crypto.randomUUID())
    try {
      if (native) await bridge('prepareAudio')
      const local = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 640 } },
        audio: true
      })
      if (attempt !== this.attempt) return stop(local)
      this.update({
        local,
        camera: true,
        mic: true,
        weak: false,
        call: { id: incoming, peer: id, phase: 'ringing' }
      })
      if (incoming) this.send('answer', { id: incoming })
      else if (!this.send('call', { to: id })) this.finish('lost')
    } catch {
      if (incoming) this.send('hang', { id: incoming })
      this.finish('denied')
    }
  }
  finish(reason) {
    this.attempt = null
    stop(this.status.local)
    this.closePeers()
    this.update({ local: null, remote: null, call: null, started: null, reason })
  }
  hang() {
    const call = this.status.call
    if (call?.id) this.send('hang', { id: call.id })
    let reason = 'cancelled'
    if (call?.phase === 'active') reason = 'ended'
    if (call?.phase === 'incoming') reason = 'declined'
    this.finish(reason)
  }
  async receive(p) {
    const me = this.state.user.id
    const call = this.status.call
    switch (p.type) {
      case 'ready':
        this.retries = 0
        this.update({ connected: true })
        if (this.room) this.send('enter', { room: this.room, paused: this.status.paused })
        return this.refresh()
      case 'sync':
        return this.refresh()
      case 'closed':
        this.leave()
        return this.error('room')
      case 'error':
        if (p.action === 'take') this.release()
        if (p.action === 'enter') this.leave()
        if (p.action === 'call' || p.action === 'answer') this.finish(p.error)
        if (p.action !== 'signal') this.error(p.error)
        return
      case 'grant':
        if (this.key !== p.key || p.room !== this.room) return this.send('release', { key: p.key })
        this.update({ taking: false, talking: true })
        this.tone(780)
        if (this.state.prefs.haptics !== false && native) bridge('haptic').catch(() => {})
        return
      case 'presence':
        if (this.room !== p.room) return
        if (this.status.talking && p.speaker !== me) this.release()
        this.update({ joined: true, ids: p.ids, speaker: p.speaker })
        for (const id of this.peers.keys()) {
          if (!p.ids.includes(id) || (p.speaker !== me && p.speaker !== id)) this.closePeer(id)
        }
        if (this.status.talking && p.speaker === me) {
          for (const id of p.ids)
            if (id !== me && !this.peers.has(id)) this.peer(id, true).catch(() => this.closePeer(id))
        }
        return
      case 'sticker':
        if (
          this.room !== p.room ||
          this.status.paused ||
          this.state.people.some((x) => x.id === p.from && x.muted)
        )
          return
        this.update({ sticker: p.name })
        new Audio(asset('/audio/sticker-' + p.name + '.wav')).play().catch(() => this.error('play'))
        clearTimeout(this.float)
        this.float = setTimeout(() => this.update({ sticker: null }), 2200)
        return
      case 'incoming':
        this.release()
        this.update({ call: { id: p.id, peer: p.from, phase: 'incoming' } })
        return this.openVideo(p.from)
      case 'ring':
        if (!call) return this.send('hang', { id: p.id })
        return this.update({ call: { ...call, id: p.id } })
      case 'connected':
        if (call?.id !== p.id) return
        this.update({ call: { ...call, phase: 'active' } })
        if (p.caller === me) await this.peer(call.peer, true)
        return
      case 'end':
        if (call?.id === p.id) this.finish(p.reason)
        return
      case 'signal': {
        if (p.call ? call?.id !== p.call : !this.room || this.room !== p.room || this.status.paused)
          return
        if (!p.call && ![me, p.from].includes(this.status.speaker)) return
        let peer = this.peers.get(p.from)
        if (!peer) peer = await this.peer(p.from, false)
        const { pc, candidates } = peer
        const { description, candidate } = p.data
        if (description) {
          await pc.setRemoteDescription(description)
          if (description.type === 'offer') {
            await pc.setLocalDescription(await pc.createAnswer())
            this.send('signal', {
              to: p.from,
              call: p.call,
              room: this.room,
              data: { description: pc.localDescription }
            })
          }
          for (const ice of candidates.splice(0)) await pc.addIceCandidate(ice)
        }
        if (candidate) {
          if (pc.remoteDescription) await pc.addIceCandidate(candidate)
          else candidates.push(candidate)
        }
        return
      }
    }
  }
}
