import { playLabCue, stopLabCues, type LabCue } from './labSounds'

export type Levels = { music: number; effects: number }
export const defaults: Levels = { music: 36, effects: 72 }
export type TrackStatus = 'idle' | 'loading' | 'playing' | 'error'

// Created on a user gesture. One clock for the site, expanded lab and game.
export class LabMixer {
  private readonly context = new AudioContext({ sampleRate: 32000 })
  private readonly music = this.context.createGain()
  private readonly effects = this.context.createGain()
  private readonly samples = new Map<LabCue, AudioBuffer>()
  private readonly downloads = new AbortController()
  private track?: AudioBufferSourceNode
  private loading = false
  private pendingSamples = false
  private enabled = false
  private levels = defaults
  private pauseTimer?: number
  private status: (value: TrackStatus) => void

  constructor(status: (value: TrackStatus) => void) {
    this.status = status
    this.music.gain.value = this.effects.gain.value = 0
    this.music.connect(this.context.destination)
    this.effects.connect(this.context.destination)
  }

  private async decode(file: string) {
    const response = await fetch('./audio/' + file + '.mp3', {signal: this.downloads.signal})
    if (!response.ok) throw new Error('Audio unavailable')
    return this.context.decodeAudioData(await response.arrayBuffer())
  }

  private async loadWolf() {
    this.pendingSamples = true
    await Promise.all((['howl','wolf'] as const).map(async cue => {
      if (this.samples.has(cue)) return
      try { this.samples.set(cue, await this.decode(cue)) }
      catch { /* The synthesized call also works offline. */ }
    }))
    this.pendingSamples = false
  }

  private async loadMusic() {
    this.loading = true
    this.status('loading')
    try {
      const buffer = await this.decode('pixel-drift')
      if (this.downloads.signal.aborted) return
      // Decode once, then wrap at the exact sample boundary without a media seek.
      const source = this.context.createBufferSource()
      source.buffer = buffer
      source.loop = true
      source.connect(this.music)
      this.music.gain.cancelScheduledValues(this.context.currentTime)
      this.music.gain.setValueAtTime(0, this.context.currentTime)
      this.track = source
      source.start()
      this.volume()
      this.status('playing')
    } catch {
      if (!this.downloads.signal.aborted) this.status('error')
    } finally { this.loading = false }
  }

  private volume() {
    const now = this.context.currentTime
    const active = this.enabled && !document.hidden
    this.music.gain.setTargetAtTime(active ? .68 * (this.levels.music / 100) ** 1.4 : 0, now, active ? .06 : .012)
    this.effects.gain.setTargetAtTime(active ? this.levels.effects / 100 : 0, now, .009)
  }

  update(enabled: boolean, levels: Levels) {
    this.enabled = enabled
    this.levels = levels
    this.visibility()
    if (!enabled) return
    if (levels.effects && !this.pendingSamples && this.samples.size < 2) void this.loadWolf()
    if (levels.music && !this.track && !this.loading) void this.loadMusic()
  }

  visibility = () => {
    clearTimeout(this.pauseTimer)
    if (!this.enabled || document.hidden || !this.levels.effects) stopLabCues(this.effects)
    this.volume()
    if (this.enabled && !document.hidden) {
      this.resume()
    } else {
      this.pauseTimer = window.setTimeout(() => { void this.context.suspend() }, 85)
    }
  }

  resume() {
    if (this.enabled && !document.hidden && this.context.state !== 'running') {
      void this.context.resume().catch(() => { /* Retry on the next gesture. */ })
    }
  }

  play(cue: LabCue) {
    if (!this.enabled || !this.levels.effects || document.hidden) return
    playLabCue(this.context, cue, this.effects, this.samples.get(cue === 'talk' ? 'wolf' : cue))
  }

  dispose() {
    clearTimeout(this.pauseTimer)
    this.downloads.abort()
    this.track?.stop()
    void this.context.close()
  }
}
