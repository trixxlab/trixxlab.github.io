export type LabCue =
  | 'wolf' | 'talk' | 'howl' | 'duck' | 'lamp' | 'coffee' | 'flasks' | 'moon' | 'screen' | 'secret'
  | 'click' | 'nav' | 'back' | 'save' | 'unsave' | 'copy' | 'download' | 'open' | 'close' | 'type'
  | 'turn' | 'power' | 'win' | 'undo' | 'hint' | 'on' | 'off'

// Mono one-shots. The low sample rate is sufficient for these muted materials
// and keeps even the longest call small. Web Audio resamples at playback.
const rate = 16000
const tau = 2 * Math.PI
const noise = () => Math.random() * 2 - 1
const peaks: Record<LabCue, number> = {
  wolf: .125, talk: .092, howl: .132, duck: .115, lamp: .12, coffee: .11,
  flasks: .116, moon: .05, screen: .098, secret: .135, click: .076, nav: .084,
  back: .084, save: .096, unsave: .089, copy: .091, download: .099, open: .086,
  close: .086, type: .067, turn: .097, power: .103, win: .146, undo: .091,
  hint: .086, on: .102, off: .094,
}

function smooth(t: number) {
  const u = Math.max(0, Math.min(1, t))
  return u * u * (3 - 2 * u)
}

// A band-pass biquad. Each resonator keeps its own two samples of history.
function resonance(hz: number, q: number) {
  const w = tau * hz / rate
  const alpha = Math.sin(w) / (2 * q)
  const b = alpha / (1 + alpha)
  const a1 = 2 * Math.cos(w) / (1 + alpha)
  const a2 = (1 - alpha) / (1 + alpha)
  let d1 = 0, d2 = 0
  return (input: number) => {
    const y = b * input + d1
    d1 = a1 * y + d2
    d2 = -b * input - a2 * y
    return y
  }
}

function render(context: AudioContext, cue: LabCue) {
  const mix = new Float32Array(rate * (cue === 'howl' ? 3 : 1))
  let frames = 0
  function layer(start: number, duration: number, sample: (t: number, u: number) => number) {
    const offset = Math.round(start * rate)
    const length = Math.round(duration * rate)
    frames = Math.max(frames, offset + length)
    for (let i = 0; i < length; i++) mix[offset + i] += sample(i / rate, i / length)
  }

  // Soft attacks, damped bodies and bent pitches for physical impacts.
  function strike(at: number, length: number, gain: number, from: number, to = from, attack = .002) {
    let phase = 0
    layer(at, length, (t, u) => {
      phase += tau / rate * (to + (from - to) * (1 - u) ** 3)
      return gain * smooth(t / attack) * (1 - u) ** 3 * Math.sin(phase)
    })
  }

  function air(at: number, length: number, gain: number, from: number, to: number, attack = .003) {
    const a = resonance(from, 1.4), b = resonance(to, 1.8)
    layer(at, length, (t, u) => {
      const x = noise()
      return gain * smooth(t / attack) * smooth((1 - u) / .7) * ((1 - u) * a(x) + u * b(x))
    })
  }

  function tap(at: number, hz: number, gain = 1) {
    air(at, .022, gain * .8, hz * 6, hz * 2, .001)
    strike(at, .061, gain, hz, hz * .67)
    strike(at, .033, gain * .33, hz * 2.64, hz * 2.51)
  }

  function bubble(at: number, hz: number, gain: number) {
    strike(at, .095, gain, hz, hz * 2.27, .005)
    air(at, .023, .34 * gain, 620, 1500)
  }

  // A noisy glottal pulse through throat and muzzle resonances. The mouth
  // rounds as the pitch lifts, then opens again as the wolf runs out of air.
  function call(long: boolean, soft = false) {
    const throat = resonance(425, 1.65), muzzle = resonance(810, 3.2)
    const open = resonance(1210, 3.7), rasp = resonance(1950, 4)
    let phase = 0, flutter = 0, pressure = 1
    const length = long ? 2.06 : soft ? .206 : .346
    layer(long ? .295 : .032, length, (t, u) => {
      const lift = smooth(u / (long ? .245 : .58))
      const fall = smooth((u - (long ? .7 : .57)) / (long ? .3 : .43))
      const round = lift * (1 - fall)
      const pitch = long
        ? 187 + 216 * lift - 55 * smooth((u - .25) / .5) - 131 * fall
        : soft ? 128 + 81 * lift - 33 * fall : 149 + 153 * lift - 117 * fall
      flutter = .996 * flutter + .004 * noise()
      const wobble = .009 * Math.sin(30 * t + Math.sin(11 * t)) + flutter * .26
      phase += pitch * (1 + wobble) / rate
      if (phase >= 1) {
        phase--
        pressure = 1 + noise() * (long ? .055 : .2)
      }
      const pulse = phase < .48 ? .55 * Math.sin(Math.PI * phase / .48)
        : phase < .744 ? -Math.sin(Math.PI * (phase - .48) / .264) : 0
      const breath = (long ? .19 - .13 * round : soft ? .62 : .39) * noise()
      const source = pressure * pulse + breath
      const voice = throat(source) + .42 * muzzle(source)
        + (.53 - .38 * round) * open(source) + .17 * rasp(source)
      const amplitude = smooth(u / (long ? .146 : .21)) * smooth((1 - u) / (long ? .24 : .54))
      return voice * amplitude * (1 + .055 * Math.sin(23 * t) + flutter)
    })
  }

  switch (cue) {
    case 'howl': {
      // The rig lifts for .86 s, holds, and lowers between 1.8 and 2.64 s.
      air(0, .34, .41, 630, 1540, .17)
      air(.014, 2.62, .225, 270, 660, .41)
      call(true)
      air(2.06, .48, .24, 1120, 370, .15)
      // Quiet, dark outdoor reflections. No feedback loop or persistent nodes.
      for (const [seconds, depth] of [[.073, .13], [.217, .077]]) {
        const delay = Math.round(seconds * rate)
        const echo = resonance(582, .65)
        for (let i = frames - 1; i >= delay; i--) mix[i] += depth * echo(mix[i - delay])
      }
      break
    }
    case 'wolf':
    case 'talk':
      air(0, .149, .91, 540, 1260, .018)
      call(false, cue === 'talk')
      air(cue === 'talk' ? .152 : .282, .126, .53, 1080, 490, .027)
      break
    case 'duck': {
      // Compressing the rubber and letting it spring back excites the reed twice.
      for (const [at, duration, root, amount] of [[0, .142, 410, 1], [.156, .11, 349, .72]]) {
        const reed = resonance(1180, 2.6)
        let phase = 0
        layer(at, duration, (t, u) => {
          phase += tau / rate * root * (1 + .62 * Math.sin(4.09 * u) + .027 * Math.sin(176 * t))
          const buzz = Math.tanh(2.5 * (Math.sin(phase) - .38))
          return amount * smooth(u / .13) * smooth((1 - u) / .54) * (.4 * Math.sin(phase) + reed(buzz))
        })
        air(at, duration, .32, 2070, 740, .013)
      }
      break
    }
    case 'lamp':
      tap(0, 526, .78)
      tap(.038, 225)
      strike(.044, .218, .35, 136, 88)
      air(.048, .183, .39, 1760, 312, .03)
      break
    case 'coffee':
      for (const [at, strength] of [[0, .81], [.124, .52]]) {
        strike(at, .21, strength, 867)
        strike(at, .156, strength * .64, 1441)
        strike(at, .126, strength * .38, 2286)
        air(at, .032, strength * .69, 2410, 940)
      }
      air(.04, .36, .44, 670, 1450, .08)
      tap(.303, 173, .64)
      break
    case 'flasks':
      air(0, .466, .33, 368, 1190, .083)
      for (const at of [0, .083, .136, .254, .385]) {
        bubble(at, 290 + 123 * noise(), .88 + .21 * noise())
      }
      break
    case 'moon':
      air(0, .726, 1, 295, 1410, .206)
      air(.135, .651, .53, 1710, 471, .184)
      break
    case 'screen':
      tap(0, 389)
      strike(.021, .162, .46, 156, 509, .029)
      air(.017, .146, .58, 630, 2380, .024)
      break
    case 'secret':
    case 'win': {
      const win = cue === 'win'
      strike(.008, .425, 1, win ? 318 : 217, 96, .031)
      air(0, .51, .87, 510, 2510, .096)
      air(.147, .546, .61, 1900, 360, .081)
      for (let i = 0; i < 10; i++) {
        const at = .061 + Math.random() * .36
        const hz = 1250 + noise() * 517
        strike(at, .074, .22, hz, hz * (win ? .73 : 1.25))
      }
      break
    }
    case 'click': tap(0, 361); break
    case 'type':
      tap(0, 447)
      air(.026, .019, .56, 1790, 830)
      break
    case 'nav':
    case 'back': {
      const forward = cue === 'nav'
      tap(0, forward ? 314 : 279)
      air(0, .129, .59, forward ? 390 : 1790, forward ? 1790 : 390, .018)
      break
    }
    case 'save': bubble(0, 291, .86); tap(.068, 416, .69); break
    case 'unsave': tap(0, 393); strike(.025, .117, .68, 332, 155); break
    case 'copy': tap(0, 469, .72); tap(.054, 411); break
    case 'download':
      air(0, .194, .79, 1560, 321, .04)
      strike(.007, .149, .56, 488, 137, .031)
      tap(.132, 235)
      break
    case 'open':
      tap(0, 208, .6)
      air(0, .176, .84, 260, 1370, .042)
      break
    case 'close':
      air(0, .114, .9, 1370, 260, .018)
      tap(.069, 196, .7)
      break
    case 'turn':
      air(0, .059, 1, 860, 1910)
      tap(.016, 284)
      tap(.043, 465, .32)
      break
    case 'power':
      strike(0, .182, .88, 112, 326, .012)
      air(0, .155, .58, 631, 1460, .026)
      break
    case 'undo': tap(0, 437, .52); tap(.035, 251); break
    case 'hint':
      strike(0, .208, .84, 395, 454, .009)
      strike(0, .112, .33, 893, 1040, .01)
      air(0, .163, .65, 570, 1420, .023)
      break
    case 'on':
    case 'off': {
      const up = cue === 'on'
      tap(0, up ? 381 : 253)
      strike(.019, .18, .64, up ? 153 : 314, up ? 314 : 153, .014)
      break
    }
  }

  const buffer = context.createBuffer(1, frames, rate)
  let peak = .001
  for (let i = 0; i < frames; i++) peak = Math.max(peak, Math.abs(mix[i]))
  const samples = buffer.getChannelData(0)
  for (let i = 0; i < frames; i++) samples[i] = mix[i] * peaks[cue] / peak
  return buffer
}

type Voice = { source: AudioBufferSourceNode; gain: GainNode; start: number; cue: LabCue }
type Bank = { clips: Map<LabCue, AudioBuffer>; voices: Map<string, Voice> }
const banks = new WeakMap<AudioNode, Bank>()

function group(cue: LabCue) {
  switch (cue) {
    case 'howl': case 'moon': case 'power': return cue
    case 'talk': case 'wolf': return 'voice'
    case 'duck': case 'lamp': case 'coffee': case 'flasks': return 'object'
    case 'turn': case 'undo': case 'hint': return 'board'
    case 'win': case 'secret': return 'reward'
    default: return 'interface'
  }
}

// Discard transient effects when the tab or channel goes quiet. A suspended
// context would otherwise finish the sound on the next visit to the tab.
export function stopLabCues(destination: AudioNode) {
  const bank = banks.get(destination)
  if (!bank) return
  const now = destination.context.currentTime
  for (const { source, gain } of bank.voices.values()) {
    gain.gain.setTargetAtTime(0, now, .003)
    source.stop(now + .019)
  }
  bank.voices.clear()
}

// The caller owns the context and mixer. Repeated input gets a new take
// without accumulating long tails, even when the audio clock is suspended.
export function playLabCue(context: AudioContext, cue: LabCue, destination: AudioNode, sample?: AudioBuffer): void {
  if (context.state === 'closed' || !Object.hasOwn(peaks, cue)) return
  let bank = banks.get(destination)
  if (!bank) {
    bank = { clips: new Map(), voices: new Map() }
    banks.set(destination, bank)
  }
  const { clips, voices } = bank
  const channel = group(cue)
  const previous = voices.get(channel)
  const now = context.currentTime
  if (previous) {
    const gap = cue === 'howl' ? 2.64 : cue === 'type' ? .048 : .022
    if (previous.cue === cue && now - previous.start < gap) return
    if (previous.start === now) previous.source.stop(now)
    else {
      previous.gain.gain.setTargetAtTime(0, now, .003)
      previous.source.stop(now + .019)
    }
  }
  let clip = sample ?? clips.get(cue)
  if (!clip) {
    clip = render(context, cue)
    clips.set(cue, clip)
  }
  const source = context.createBufferSource()
  const gain = context.createGain()
  source.buffer = clip
  const reply = sample && cue === 'talk'
  source.playbackRate.value = (reply ? .85 : 1) + noise() * (cue === 'howl' ? .009 : cue === 'type' ? .103 : .052)
  gain.gain.value = (reply ? .62 : .95) + noise() * .05
  source.connect(gain).connect(destination)
  source.onended = () => {
    source.disconnect()
    gain.disconnect()
    if (voices.get(channel)?.source === source) voices.delete(channel)
  }
  voices.set(channel, { source, gain, start: now, cue })
  // Let the muzzle lift before the recorded howl begins. The fallback includes the lift.
  source.start(now + (sample && cue === 'howl' ? .32 : 0))
}
