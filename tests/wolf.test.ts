import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { follow, newWolf } from '../src/wolfRig.ts'

test('the eyes lead the turn and the ears respond in sequence at different frame rates', ()=>{
  for (const fps of [30,60,120,144]) {
    const s = newWolf()
    const gaze = {x:.85,y:-.54}
    follow(s,gaze,true,1/fps)
    assert.ok(s.eyes.x > s.head.x && s.head.x > 0)
    assert.ok(s.eyes.y < s.head.y && s.head.y < 0)
    assert.ok(s.ears > s.farEar && s.farEar > 0)
    for (let frame=1; frame<fps; frame++) {
      follow(s,gaze,true,1/fps)
      assert.ok(s.head.x <= gaze.x+1e-6 && s.head.y >= gaze.y-1e-6)
    }
    assert.ok(Math.abs(s.head.x-gaze.x)<.001)
    assert.ok(s.attention>.998 && s.excitement>.97 && s.ears<.01)
    const previous = {...s.head}
    follow(s,{x:-.98,y:.75},false,1/fps)
    assert.ok(Math.abs(s.head.x-previous.x)<.1)
    for (let frame=0; frame<fps*2; frame++) follow(s,{x:0,y:0},false,1/fps)
    assert.ok(Math.abs(s.head.x)<.001 && s.attention<.001)
  }
})
