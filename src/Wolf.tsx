import { useEffect, useRef } from 'react'
import { drawWolf, follow, newWolf } from './wolfRig'

type Props = { howl:number; alert:boolean; resting:boolean }
export default function Wolf({ howl, alert, resting }:Props) {
  const ref = useRef<HTMLCanvasElement>(null)
  const cues = useRef({ howl, alert })
  useEffect(() => { cues.current = { howl, alert } }, [howl, alert])
  const state = useRef(newWolf())

  useEffect(() => {
    const node = ref.current!
    const ctx = node.getContext('2d')
    if (!ctx) return
    const atlas = new Image()
    const rig = state.current
    let frame = 0, last = -1, lastHowl = cues.current.howl
    let lastCycle = -1
    let timeline:Animation | undefined
    let cursor = { x:0, y:0, at:-Infinity, touch:false }
    function look(e:PointerEvent) {
      cursor = { x:e.clientX, y:e.clientY, at:performance.now(), touch:e.pointerType !== "mouse" }
    }
    function leave() { cursor.at = -Infinity }
    const render = () => {
      if (resting && node.dataset.ready) return
      // The CSS timeline shares pause, playback and video seeking with the lab.
      timeline ??= node.getAnimations()[0]
      const time = Number(timeline?.currentTime ?? 0)/1000
      const dt = last<0 ? 0 : Math.min(.09,Math.max(0,time-last))
      last = time
      const age = performance.now()-cursor.at
      const t = time * Math.PI / 8
      let x = -.19+.26*Math.sin(2*t)+.06*Math.sin(7*t)
      let y = .2*Math.sin(4*t)+.07*Math.sin(3*t)
      let engaged = cues.current.alert
      rig.tracking = age < (cursor.touch ? 2400 : Infinity) && !resting
      if (rig.tracking) {
        const {left,top,width,height} = node.getBoundingClientRect()
        // The nose moves right and down while turning. Map the full visible
        // area on each side so even a pointer on the far left still guides it.
        const ox = left + width*(.23+.044*rig.attention)
        const oy = top + height*(.29+.03*rig.attention)
        const dx = cursor.x-ox, dy = cursor.y-oy
        const reach = (d:number, span:number, size:number) =>
          Math.atan(2.35*d/Math.max(size*.32,span)) / 1.17
        x = reach(dx,dx<0 ? ox : innerWidth-ox,width)
        y = reach(dy,dy<0 ? oy : innerHeight-oy,height)
        if (dx > width * (rig.attention>.5 ? -.12 : .08) && Math.abs(dy)<height*1.12) engaged = true
      }
      // A tiny fixation shift breaks up a long stare without overriding aim.
      x += .04*Math.tanh(6*Math.sin(5*t+.45*Math.sin(3*t)))
      y += .032*Math.sin(7*t+.3)
      const cycle = Math.floor((time-10.64)/16)
      const moon = lastHowl !== cues.current.howl
      // Only start a spontaneous call during a quiet moment. Finish an
      // existing one before responding to another tap on the moon.
      const idle = cycle > lastCycle && !engaged && !rig.tracking
      if ((moon || idle) && time-rig.howl > 3) {
        rig.howl = time
        // Keep spontaneous calls silent so the background loop stays peaceful.
        if (moon) node.dispatchEvent(new Event('lab:howl', { bubbles:true }))
      }
      lastHowl = cues.current.howl
      lastCycle = cycle
      const calling = time-rig.howl < 2.64
      follow(rig, {x,y},engaged && !calling,dt)
      drawWolf(ctx,atlas,time,rig)
      if (!node.dataset.ready) node.dataset.ready = 'true'
      if (!resting) frame=requestAnimationFrame(render)
    }
    atlas.onload = render
    atlas.src = './lab/loup.webp'
    window.addEventListener('pointermove',look,{passive:true})
    window.addEventListener('pointerdown',look,{passive:true})
    document.documentElement.addEventListener('pointerleave',leave)
    window.addEventListener('blur',leave)
    return () => {
      atlas.onload=null
      cancelAnimationFrame(frame)
      window.removeEventListener('pointermove',look)
      window.removeEventListener('pointerdown',look)
      document.documentElement.removeEventListener('pointerleave',leave)
      window.removeEventListener('blur',leave)
    }
  },[resting])
  return <canvas className="wolf-rig" ref={ref} width={504} height={510}/>
}
