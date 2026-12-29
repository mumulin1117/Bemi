// 用两段交错的延迟窗口改变音高，淡入淡出避免跳变产生爆音。
class PitchProcessor extends AudioWorkletProcessor {
  constructor(options) {
    super()
    this.ratio = options.processorOptions.ratio
    this.buffer = new Float32Array(sampleRate)
    this.position = 0
    this.phase = 0
  }
  process(inputs, outputs) {
    const input = inputs[0][0]
    const output = outputs[0][0]
    if (!input) return true
    const width = sampleRate * 0.055
    const ring = this.buffer
    for (let i = 0; i < output.length; i++) {
      ring[this.position] = input[i]
      let value = 0
      for (const offset of [0, 0.5]) {
        const phase = (this.phase + offset) % 1
        const pos = (this.position + ring.length - 1 - width * phase) % ring.length
        const index = Math.floor(pos)
        const sample = ring[index] + (pos - index) * (ring[(index + 1) % ring.length] - ring[index])
        value += sample * (0.5 - 0.5 * Math.cos(phase * 2 * Math.PI))
      }
      output[i] = value
      this.phase = (1 + this.phase + (1 - this.ratio) / width) % 1
      this.position = (this.position + 1) % ring.length
    }
    return true
  }
}
registerProcessor('pitch', PitchProcessor)
