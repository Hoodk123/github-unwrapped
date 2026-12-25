/**
 * An original lofi loop, played live with Web Audio so there is nothing to
 * download. It starts as soft chords, and gains parts as layers come off.
 */

const BEAT = 60 / 74
const STEP = BEAT / 4
const SWING = STEP * 0.32
const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12)

// Dm9, G13, Cmaj9, Am9: root first, then the voicing.
const CHORDS = [
  [38, 53, 57, 60, 64],
  [31, 53, 57, 59, 64],
  [36, 52, 55, 59, 62],
  [33, 52, 55, 59, 60],
]
const SCALE = [72, 74, 76, 79, 81, 84]

/** Schedules the music on any audio context, live or offline. */
export class Lofi {
  readonly out: GainNode
  /** How much of the band is playing: 0 is chords alone, 3 is everyone. */
  parts = 0
  #ctx: BaseAudioContext
  #warm: BiquadFilterNode
  #noise: AudioBuffer
  #step = 0
  #at: number

  constructor(ctx: BaseAudioContext, start: number) {
    this.#ctx = ctx
    this.#at = start
    this.out = ctx.createGain()
    const limiter = ctx.createDynamicsCompressor()
    limiter.threshold.value = -14
    this.#warm = ctx.createBiquadFilter()
    this.#warm.type = 'lowpass'
    this.#warm.frequency.value = 2400
    this.#warm.connect(limiter).connect(this.out)

    this.#noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
    const data = this.#noise.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
    this.#crackle(start)
  }

  /** Dust on the record: faint hiss with the odd pop. */
  #crackle(start: number) {
    const ctx = this.#ctx
    const buffer = ctx.createBuffer(1, ctx.sampleRate * 5, ctx.sampleRate)
    const data = buffer.getChannelData(0)
    for (let i = 0; i < data.length; i++) {
      data[i] = (Math.random() * 2 - 1) * 0.012
      if (Math.random() < 0.00012) data[i] += (Math.random() - 0.5) * 0.7
    }
    const source = ctx.createBufferSource()
    source.buffer = buffer
    source.loop = true
    const gain = ctx.createGain()
    gain.gain.value = 0.22
    source.connect(gain).connect(this.#warm)
    source.start(start)
  }

  #tone(type: OscillatorType, midi: number, at: number, length: number, level: number, attack = 0.01) {
    const osc = this.#ctx.createOscillator()
    osc.type = type
    osc.frequency.value = hz(midi)
    osc.detune.value = Math.random() * 10 - 5 // A slightly worn tape.
    const gain = this.#ctx.createGain()
    gain.gain.setValueAtTime(0, at)
    gain.gain.linearRampToValueAtTime(level, at + attack)
    gain.gain.exponentialRampToValueAtTime(0.0005, at + length)
    osc.connect(gain).connect(this.#warm)
    osc.start(at)
    osc.stop(at + length)
    return osc
  }

  #hiss(at: number, length: number, level: number, type: BiquadFilterType, frequency: number, to: AudioNode) {
    const source = this.#ctx.createBufferSource()
    source.buffer = this.#noise
    const filter = this.#ctx.createBiquadFilter()
    filter.type = type
    filter.frequency.value = frequency
    const gain = this.#ctx.createGain()
    gain.gain.setValueAtTime(level, at)
    gain.gain.exponentialRampToValueAtTime(0.0005, at + length)
    source.connect(filter).connect(gain).connect(to)
    source.start(at, Math.random())
    source.stop(at + length)
  }

  #keys(midi: number, at: number, length: number, level: number) {
    this.#tone('sine', midi, at, length, level, 0.03)
    this.#tone('triangle', midi, at, length * 0.7, level * 0.35, 0.02)
    this.#tone('sine', midi + 12, at, 0.5, level * 0.22)
  }

  /** Queue everything due before this time. */
  schedule(until: number) {
    for (; this.#at < until; this.#at += STEP, this.#step++) {
      const s = this.#step % 16
      const at = this.#at + (s % 2 ? SWING : 0)
      const [root, ...voicing] = CHORDS[Math.floor(this.#step / 16) % CHORDS.length]
      if (s === 0) voicing.forEach((n, i) => this.#keys(n, at + i * 0.025, BEAT * 3.6, 0.075))
      if (s === 10) voicing.slice(1).forEach((n) => this.#keys(n, at, BEAT * 1.4, 0.04))

      if (this.parts >= 1) {
        if (s === 0 || s === 7) this.#tone('sine', root, at, BEAT * 1.5, 0.26, 0.02)
        if (s === 14) this.#tone('sine', root + 7, at, BEAT * 0.5, 0.16, 0.02)
      }
      if (this.parts >= 2) {
        if (s === 0 || s === 7 || s === 10) {
          const kick = this.#tone('sine', 45, at, 0.22, 0.5, 0.003)
          kick.frequency.setValueAtTime(110, at)
          kick.frequency.exponentialRampToValueAtTime(42, at + 0.12)
        }
        if (s === 4 || s === 12) this.#hiss(at + 0.012, 0.16, 0.2, 'bandpass', 1700, this.#warm)
        if (s % 2 === 0) this.#hiss(at, 0.045, s % 4 ? 0.09 : 0.05, 'highpass', 6500, this.out)
      }
      if (this.parts >= 3 && s % 2 === 0 && Math.random() < 0.24) {
        this.#keys(SCALE[Math.floor(Math.random() * SCALE.length)], at, BEAT * 1.6, 0.045)
      }
    }
  }

  /** A note that always fits the harmony, for things people touch. */
  pluck(step: number) {
    this.#keys(SCALE[step % SCALE.length], this.#ctx.currentTime + 0.01, 0.9, 0.07)
  }

  rip(length: number) {
    this.#hiss(this.#ctx.currentTime, length, 0.22, 'bandpass', 2600, this.out)
    for (let t = 0; t < length; t += 0.03 + Math.random() * 0.04) {
      this.#hiss(this.#ctx.currentTime + t, 0.03, 0.18, 'highpass', 3000, this.out)
    }
  }
}

const KEY = 'unwrapped-muted'
let ctx: AudioContext | null = null
let lofi: Lofi | null = null
let parts = 0
let muted = false
try { muted = localStorage.getItem(KEY) === '1' } catch { /* Storage can be blocked. */ }

const VOLUME = 0.8

export const sound = {
  get muted() { return muted },

  /** Browsers only allow this from a tap, click or key press. */
  start() {
    if (muted || !window.AudioContext) return
    if (!ctx) {
      ctx = new AudioContext()
      lofi = new Lofi(ctx, ctx.currentTime + 0.1)
      lofi.parts = parts
      lofi.out.gain.setValueAtTime(0, ctx.currentTime)
      lofi.out.gain.linearRampToValueAtTime(VOLUME, ctx.currentTime + 2)
      lofi.out.connect(ctx.destination)
      setInterval(() => {
        if (ctx!.state === 'running') lofi!.schedule(ctx!.currentTime + 0.4)
      }, 120)
    }
    if (!document.hidden) void ctx.resume()
  },

  toggle() {
    muted = !muted
    try { localStorage.setItem(KEY, muted ? '1' : '0') } catch { /* Not remembered, still works. */ }
    if (muted) void ctx?.suspend()
    else this.start()
  },

  /** The band fills out as the parcel comes apart. */
  progress(share: number) {
    parts = Math.min(3, Math.floor(share * 6))
    if (lofi) lofi.parts = parts
  },

  pluck(step: number) { if (ctx?.state === 'running') lofi!.pluck(step) },
  rip(length = 0.5) { if (ctx?.state === 'running') lofi!.rip(length) },
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden) void ctx?.suspend()
  else if (!muted) void ctx?.resume()
})
