import { chromium } from 'playwright'
import { createServer } from 'vite'
import { effects } from '../Service/wallet.mjs'
import assert from 'node:assert/strict'
const server = await createServer({ root: 'Web', server: { host: '127.0.0.1', port: 0, open: false } })
await server.listen()
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const page = await browser.newPage()
  await page.goto(server.resolvedUrls.local[0] + 'pitch.js')
  const values = await page.evaluate(async (names) => {
    const { transform } = await import('/src/effects.js')
    const ctx = new AudioContext()
    await ctx.resume()
    const source = ctx.createBufferSource()
    source.buffer = await ctx.decodeAudioData(
      await (await fetch('/audio/voice-original.mp3')).arrayBuffer()
    )
    source.loop = true
    const entry = ctx.createMediaStreamDestination()
    source.connect(entry)
    const silent = ctx.createGain()
    silent.gain.value = 0
    silent.connect(ctx.destination)
    const outputs = []
    for (const name of names) {
      const stream = await transform(ctx, entry.stream, name)
      const analyser = ctx.createAnalyser()
      ctx.createMediaStreamSource(stream).connect(analyser).connect(silent)
      outputs.push({ name, analyser, peak: 0, square: 0 })
    }
    source.start()
    const samples = new Float32Array(2048)
    for (let step = 0; step < 60; step++) {
      await new Promise((resolve) => setTimeout(resolve, 50))
      for (const output of outputs) {
        output.analyser.getFloatTimeDomainData(samples)
        for (const sample of samples) {
          output.peak = Math.max(output.peak, Math.abs(sample))
          output.square += sample * sample
        }
      }
    }
    await ctx.close()
    return outputs.map(({ name, peak, square }) => ({
      name,
      peak,
      power: square / samples.length / 60
    }))
  }, effects)
  for (const row of values) {
    console.log(row.name, row.peak, row.power)
    assert.ok(Number.isFinite(row.peak) && row.peak > 0.001)
  }
  assert.equal(new Set(values.map((v) => v.power)).size, 8)
} finally {
  await browser.close()
  await server.close()
}
