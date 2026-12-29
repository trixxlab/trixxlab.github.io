// Joint anchors use 400 × 455 atlas coordinates. Overlap under the ruff
// lets the head and chest lift while the paws stay on the projector.
const { sin, cos, exp, PI } = Math
const phase = 2 * PI / 16
const clamp = (x:number) => Math.min(1, Math.max(0, x))
const soften = (x:number) => clamp(x)**2 * (3 - 2*clamp(x))
const bell = (t:number, center:number, span:number) => exp(-(((t-center)/span)**2))
type Paint = CanvasRenderingContext2D
type Point = { x:number; y:number }
export type WolfState = {
  eyes: Point; head: Point; velocity: Point; attention: number; turnSpeed: number
  ears: number; farEar: number; excitement: number; howl: number; tracking: boolean
}

export function newWolf(): WolfState {
  return { eyes:{x:0,y:0}, head:{x:0,y:0}, velocity:{x:0,y:0}, attention:0, turnSpeed:0,
    ears:0, farEar:0, excitement:0, howl:-Infinity, tracking:false }
}

// Exact critically damped step. Keep velocity when the mouse changes direction.
function spring(position:number, velocity:number, goal:number, speed:number, dt:number) {
  const offset = position-goal
  const impulse = velocity + speed * offset
  const decay = exp(-speed*dt)
  return [goal + (offset+impulse*dt)*decay, (velocity-speed*impulse*dt)*decay]
}

export function follow(state: WolfState, target: Point, interested:boolean, delta:number) {
  const approach = (a:number,b:number,k:number) => a+(b-a)*(1-exp(-delta*k))
  const speed = Math.hypot(state.eyes.x-target.x,state.eyes.y-target.y)
  state.ears = Math.max(state.ears * exp(-delta * 6), Math.min(1, speed*.95))
  state.farEar = approach(state.farEar,state.ears,9)
  state.excitement = approach(state.excitement,interested ? 1 : .4*state.ears,interested ? 4 : 1.6)
  for (const axis of ['x','y'] as const) {
    state.eyes[axis] = approach(state.eyes[axis],target[axis],28)
    const [angle,rate] = spring(state.head[axis],state.velocity[axis],state.eyes[axis],12,delta)
    state.head[axis] = angle
    state.velocity[axis] = rate
  }
  const [pose,rate] = spring(state.attention,state.turnSpeed,interested ? 1 : 0,interested ? 10 : 8,delta)
  state.attention = pose
  state.turnSpeed = rate
}

const cut = (part:string) => new Path2D(part)
function parts() {
  return {
    tail: cut('M270 439L284 408Q295 381 284 328L312 309 345 303 370 318 393 333V454H276Z'),
    plume: cut('M276 283L270 213H391L391 339L378 351 370 329 362 349 355 337 348 341 334 358 333 336 323 345 308 329 304 355 279 336Z'),
    feet: cut('M30 454V260L149 246 155 223 236 218 272 298Q286 333 289 373L290 405 274 442 271 454Z'),
    haunch: cut('M145 440L162 344Q173 298 214 301L238 303Q286 310 290 384Q292 425 267 450Z'),
    chest: cut('M32 237L102 142 175 117 228 136 269 209 265 285 220 296 166 293 149 315 143 337 130 315 121 326 113 309 107 325 80 298Z'),
    profile: cut('M6 105L57 62 81 74 105 63 130 81 147 67 145 47 222 80 236 136 259 176 238 195 198 174 178 203 172 180 153 197 142 184 102 213 73 224 81 191 6 172Z'),
    farEar: cut('M60 12L103 27 104 66 79 78 57 64Z'),
    ear: cut('M103 8L156 15 147 58 156 78 157 107 147 100 149 109 122 95 104 78 103 66Z'),
    face: cut('M30 92L68 95 80 80 95 55 107 64 141 87 154 73 145 60 214 101 242 174 195 164 203 182 166 186 172 170 113 207 117 191 80 217 50 193Z'),
    leftEar: cut('M26 30L87 41 92 81 78 94 63 113 39 104Z'),
    rightEar: cut('M95 70L112 9H165L151 84 139 93 118 81Z'),
    bow: cut('M4 23H200L250 124 229 125 235 151 214 140 218 162 188 149 191 160 170 150 175 163 163 158 139 190 135 182 96 209 39 230H4Z'),
    calling: cut('M0 0H243L252 139 231 130 254 166 222 155 226 168 203 151 194 176 161 187 163 174 124 200 122 188 85 213 87 197 31 204 0 175Z'),
    vein: cut('M274 421Q281 405 326 377 373 345 346 285'),
    footlight: cut('M171 435Q174 421 212 419C160 394 153 355 192 327Q215 318 241 339'),
    necklight: cut('M103 288Q67 239 106 212Q181 178 157 143'),
  }
}
function joint(ctx:Paint, x:number,y:number, angle:number) {
  ctx.translate(x,y)
  ctx.rotate(angle)
  ctx.translate(-x,-y)
}

// An aperture closes over the iris, pupil and reflection together.
function eye(ctx:Paint, x:number,y:number, slope:number, blink:number, aim:Point, mirror=false) {
  ctx.save()
  ctx.translate(x,y)
  ctx.rotate(slope)
  ctx.scale(1,.9)
  if (mirror) ctx.scale(-1,1)
  ctx.fillStyle = '#091139'
  ctx.beginPath()
  ctx.moveTo(-14,1)
  ctx.quadraticCurveTo(-3,-14,16,-7)
  ctx.quadraticCurveTo(8,12,-14,5)
  ctx.fill()
  const aperture = 1-blink
  const rim = new Path2D()
  rim.moveTo(-12,2)
  rim.quadraticCurveTo(-1,5-aperture*18,13,-3)
  rim.quadraticCurveTo(-1,5+aperture*10,-12,2)
  ctx.lineWidth = 1.35
  ctx.strokeStyle = '#63f9ff'
  ctx.stroke(rim)
  ctx.clip(rim)
  const glow = ctx.createRadialGradient(0,1,1,0,0,11)
  glow.addColorStop(0, '#b5ffff')
  glow.addColorStop(.6,'#10ddff')
  glow.addColorStop(1,'#0678ed')
  ctx.fillStyle = glow
  ctx.fillRect(-14,-10,28,20)
  // Convert screen motion into visor coordinates, including head roll
  // and the reflection of the far socket.
  const transform = ctx.getTransform().inverse()
  const u = transform.a*aim.x + transform.c*aim.y
  const v = transform.b*aim.x + transform.d*aim.y
  ctx.translate(6.6*u,3.8*v)

  ctx.fillStyle = '#0281dc'
  ctx.beginPath()
  ctx.ellipse(0,0,5.1,7,-.1,0,2*PI)
  ctx.fill()
  ctx.fillStyle = '#031f52'
  ctx.beginPath()
  ctx.ellipse(0,0,2.7,6,0,0,2*PI)
  ctx.fill()
  ctx.fillStyle = '#fff'
  ctx.fillRect(-2-1.6*u,-4-v,3.6,3.6)
  ctx.fillStyle = '#88fcff'
  ctx.fillRect(2,1,2.4,2.4)
  ctx.restore()
}

function gleam(ctx:Paint, line:Path2D, start:number, hue:string) {
  ctx.save()
  ctx.globalAlpha = .8
  ctx.lineCap = 'round'
  ctx.lineWidth = 2.4
  ctx.strokeStyle = hue
  ctx.setLineDash([8,280])
  ctx.lineDashOffset = -start*288
  ctx.stroke(line)
  ctx.restore()
}

let paths:ReturnType<typeof parts>
export function drawWolf(ctx: Paint, atlas: HTMLImageElement, time: number, state: WolfState) {
  const layers = paths ??= parts()
  ctx.setTransform(1,0,0,1,0,0)
  ctx.clearRect(0,0,ctx.canvas.width,ctx.canvas.height)
  ctx.translate(34,40)
  function draw(layer:keyof typeof layers, pose=0) {
    ctx.save()
    ctx.clip(layers[layer])
    ctx.drawImage(atlas,pose%3*400,Math.floor(pose/3)*455,400,455,0,0,400,455)
    ctx.restore()
  }
  const clock = time % 16
  const a = clock * phase
  const {head, attention, eyes} = state
  const howlTime = time-state.howl
  const howl = soften(howlTime/.86) * soften((2.64-howlTime)/.84)
  // Quick inhale, longer release. A smaller wave reaches the shoulders
  // before the ruff and the chest settles back onto the anchored legs.
  const cycle = a*4 + .31*sin(3*a) + .21*sin(4*a)
  const breath = (.5 - .5 * cos(cycle + .23*(1-cos(cycle)))) * (1-.36*howl)
  const lift = sin(cycle-.45)
  const swing = 5*a + .45*sin(2*a) + .36*sin(3*a)
  const beat = 16*a + .7*sin(4*a)
  const wag = (p:number) => (.125*sin(swing-p)+.052*sin(9*a-p)+.035*sin(2*a))*(1-.66*howl)
    + state.excitement*(.07+.146*sin(beat-p*1.35))*(.82+.18*cos(3*a))
  ctx.save()
  joint(ctx,267,421, wag(0))
  draw('tail')
  gleam(ctx,layers.vein,time/3.2,'#ffd7ff')
  joint(ctx,330,325, .08*sin(swing-1.42) + .55*wag(1.05))
  draw('plume')
  ctx.restore()
  draw('feet')
  ctx.save()
  ctx.translate(-4.3*breath + 2.4*head.x, -7.5*breath-3.8*howl)
  joint(ctx,160,262,-.017*breath-.007*lift)
  const callPose = howl<=.27 ? 0 : howl<.5 ? 3 : howl<.8 ? 4 : 5
  draw('chest',callPose)
  if (!callPose) gleam(ctx,layers.necklight,time/4+.34,'#c7ffff')
  const twitch = (t:number) => bell(t,2.85,.093) - .52*bell(t,3.02,.12) + .67*bell(t,3.35,.1)
    + bell(t,7.77,.12) - .55*bell(t,7.91,.1) + .84*bell(t,14.18,.16)
  const reflex = twitch(clock) + state.ears*.73
  const near = .34*reflex+.056*sin(6*a)+head.x*.126
  const far = -.235*twitch(clock-.18)-.048*sin(7*a+.33)+head.y*.082-.25*state.farEar
  const blink = Math.max(...[1.9,5.05,5.42,8.77,10.48,13.47,15.2].map((t,i)=>{
    const d = clock-t
    const duration = i===2 ? .72 : i===3 ? 1.24 : 1
    return soften(1 - Math.max(0,Math.abs(d)-.018) / ((d<0?.08:.138)*duration))
  }))
  const nod = .024*sin(3*a)+.019*sin(5*a)+.02*breath+.012*lift
  const greeting = bell(attention,.5,.26)
  ctx.translate(6*head.x+state.velocity.x*.52,6*head.y+greeting*9-1.55*lift)
  if (howl>.27) {
    const pose = callPose
    const liftAngle = pose===3 ? (howl-.39)*.84 :
      pose===4 ? (howl-.56)*.87 : (howl-1)*.86
    joint(ctx,132,166,.52*nod+liftAngle)
    draw('calling',pose)
  } else if (attention > .32 && attention < .71) {
    // Fold the ears while the muzzle crosses the chest.
    const turn = (attention-.32)/.39
    ctx.translate(20*turn-2, -8*turn-10)
    joint(ctx,145,163, .16-.31*turn)
    draw('bow',1)
  } else if (attention >= .71) {
    const settle = soften((1-attention)/.29)
    ctx.translate(-10*settle,16*settle)
    joint(ctx,123,155,nod + .18*head.x-.075*head.y+.04*sin(2*a)-.13*settle)
    ctx.save()
    joint(ctx,74,89,far-.55*settle)
    draw('leftEar',2)
    ctx.restore()
    draw('face',2)
    ctx.save()
    joint(ctx,122,77,near+.84*settle)
    draw('rightEar',2)
    ctx.restore()
    const squeeze = Math.max(blink,soften((.88-attention)*6))
    eye(ctx,83,129,.65,squeeze,eyes,true)
    eye(ctx,123,122,-.55,squeeze,eyes)
  } else {
    const dip = soften(attention/.32)
    joint(ctx,128,158,nod - .235*head.y*(1-dip)*(1-soften(howl/.27)) + .063*head.x + howl*1.51 - dip*.38)
    ctx.save()
    joint(ctx,91,67,far-.54*dip)
    draw('farEar')
    ctx.restore()
    draw('profile')
    ctx.save()
    joint(ctx,125,81,near-.58*dip)
    draw('ear')
    ctx.restore()
    eye(ctx,81,111,-.38,Math.max(blink,soften((attention-.10)*5)),eyes)
  }
  ctx.restore()
  ctx.save()
  joint(ctx,255,427, .012*breath)
  draw('haunch')
  gleam(ctx,layers.footlight,time/4+.65,'#afffff')
  ctx.restore()
}
