export type LabCue = 'wolf' | 'duck' | 'lamp' | 'coffee' | 'flasks' | 'moon' | 'screen' | 'secret'

// Each interaction is a one-shot. The caller owns the audio context and mute state.
export function playLabCue(context: AudioContext, cue: LabCue): void {
  if (context.state === 'closed') return
  const now = context.currentTime

  function emit(source: AudioScheduledSourceNode, onset: number, duration: number,
    level: number, attack: number, filter?: BiquadFilterNode) {
    const start = now + onset
    const end = start + duration
    const volume = context.createGain()
    volume.gain.setValueAtTime(0, start)
    volume.gain.linearRampToValueAtTime(level, start + attack)
    volume.gain.exponentialRampToValueAtTime(level * 0.4, start + (duration + attack) / 2)
    volume.gain.exponentialRampToValueAtTime(0.00001, end)
    const output = filter ? source.connect(filter) : source
    output.connect(volume).connect(context.destination)
    source.start(start)
    source.stop(end)
  }

  function sweep(wave: OscillatorType, onset: number, duration: number, level: number,
    frequencies: number[], attack = 0.004) {
    const osc = context.createOscillator()
    osc.type = wave
    osc.frequency.setValueAtTime(frequencies[0], now + onset)
    for (let i = 1; i < frequencies.length; i++) {
      osc.frequency.exponentialRampToValueAtTime(frequencies[i], now + onset + duration * i / (frequencies.length - 1))
    }
    emit(osc, onset, duration, level, attack)
  }

  function air(onset: number, duration: number, level: number, from: number, to: number, attack = 0.003) {
    const source = context.createBufferSource()
    source.buffer = context.createBuffer(1, Math.ceil(duration * context.sampleRate), context.sampleRate)
    const samples = source.buffer.getChannelData(0)
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
    const filter = context.createBiquadFilter()
    filter.type = 'bandpass'
    filter.Q.value = 1.6
    filter.frequency.setValueAtTime(from, now + onset)
    filter.frequency.exponentialRampToValueAtTime(to, now + onset + duration)
    emit(source, onset, duration, level, attack, filter)
  }

  switch (cue) {
    case 'wolf': {
      const howl = [236, 391, 433, 424, 436, 386, 244]
      air(0, 0.59, 0.051, 1700, 540, 0.06)
      sweep('sine', 0.018, 0.59, 0.046, howl, 0.12)
      sweep('triangle', 0.018, 0.59, 0.013, howl.map(hz => hz * 2), 0.085)
      break
    }
    case 'duck':
      // The squeeze and release of a rubber squeaker.
      sweep('sawtooth', 0, 0.112, 0.037, [537, 822, 584, 307], 0.012)
      sweep('triangle', 0.116, 0.108, 0.045, [366, 663, 498, 344])
      air(0.013, 0.18, 0.061, 2400, 1250)
      break
    case 'lamp':
      air(0, 0.032, 0.15, 5200, 1820)
      air(0.041, 0.044, 0.09, 3350, 960)
      sweep('triangle', 0.039, 0.15, 0.04, [265, 124, 101])
      break
    case 'coffee':
      sweep('sine', 0, 0.156, 0.023, [2160, 2130])
      sweep('sine', 0, 0.12, 0.017, [3295, 3288])
      air(0.025, 0.32, 0.093, 740, 3300, 0.079)
      sweep('sine', 0.235, 0.13, 0.045, [355, 197, 149])
      break
    case 'flasks':
      for (const onset of [0, 0.062, 0.158, 0.31]) {
        const hz = 290 + Math.random() * 290
        sweep('sine', onset, 0.096, 0.055, [hz, hz * 2.5, hz * 3.2])
      }
      break
    case 'moon':
      air(0, 0.61, 0.063, 480, 4200, 0.18)
      sweep('sine', 0.035, 0.54, 0.021, [617, 909, 941, 1008], 0.16)
      break
    case 'screen':
      air(0, 0.025, 0.107, 4300, 1150)
      sweep('triangle', 0.008, 0.087, 0.043, [552, 1450, 1630])
      break
    case 'secret':
      air(0, 0.385, 0.088, 420, 5100, 0.07)
      sweep('sine', 0.02, 0.28, 0.037, [156, 289, 106])
      for (let i = 0; i < 7; i++) {
        const hz = 1500 + 1400 * Math.random()
        sweep('sine', 0.06 * i, 0.108, 0.012, [hz, hz * 1.22])
      }
      break
  }
}
