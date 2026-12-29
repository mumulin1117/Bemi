export async function transform(ctx, raw, name) {
  let node = ctx.createMediaStreamSource(raw)
  if (name === 'chipmunk' || name === 'giant') {
    await ctx.audioWorklet.addModule(window.bemiAssets?.['/pitch.js'] || '/pitch.js')
    node = node.connect(
      new AudioWorkletNode(ctx, 'pitch', {
        processorOptions: { ratio: name === 'giant' ? 0.68 : 1.48 }
      })
    )
  } else if (name === 'space' || name === 'ghost') {
    const delay = ctx.createDelay()
    delay.delayTime.value = name === 'space' ? 0.23 : 0.11
    const feedback = ctx.createGain()
    feedback.gain.value = name === 'space' ? 0.36 : 0.55
    const mix = ctx.createGain()
    node.connect(delay).connect(feedback).connect(delay)
    feedback.connect(mix)
    node.connect(mix)
    node = mix
  } else if (name === 'robot') {
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.frequency.value = 72
    gain.gain.value = 0
    osc.connect(gain.gain)
    osc.start()
    node = node.connect(gain)
  } else if (name === 'underwater' || name === 'retro') {
    const filter = ctx.createBiquadFilter()
    filter.type = name === 'retro' ? 'bandpass' : 'lowpass'
    filter.frequency.value = name === 'retro' ? 1350 : 430
    filter.Q.value = 1.4
    node = node.connect(filter)
  }
  const output = ctx.createMediaStreamDestination()
  node.connect(output)
  return output.stream
}
