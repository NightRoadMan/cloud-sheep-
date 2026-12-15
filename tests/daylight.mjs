import assert from 'node:assert/strict'
import {daylight} from '../src/daylight.mjs'

const clock=daylight()
const {sky,step,toggle}=clock
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,`${a} != ${b}`)

// No manual input: preserve sunset, dawn and the six-minute natural cycle.
for(const phase of [1,2,3,0]){
  step(90)
  assert.deepEqual(sky,{phase,dusk:+(phase===1),night:+(phase===2),dawn:+(phase===3)})
}

// A second tap interrupts the lighting fade without queuing another cycle.
toggle()
step(1)
close(sky.night,.5)
toggle()
step(0)
close(sky.night,.5)
step(2)
close(sky.night,0)
close(sky.phase,2/90)

// Even a burst of taps must leave one target. During and after the fade,
// compare each tick against the natural clock starting at that target.
for(const taps of [11,12]){
  const actual=daylight(),reference=daylight()
  for(let i=0;i<taps;i++){
    actual.toggle()
    if(i<taps-1)actual.step(.09)
  }
  reference.step(taps%2*180)
  for(let i=1;i<=3600;i++){
    actual.step(.125)
    reference.step(.125)
    close(actual.sky.phase,reference.sky.phase)
    if(i>=16)assert.deepEqual(actual.sky,reference.sky)
  }
}

// The twilight phases have a single destination as well.
for(const [time,target] of [[90,2],[270,0]]){
  const c=daylight()
  c.step(time)
  c.toggle()
  c.step(2)
  close(c.sky.phase,target+2/90)
  assert.equal(c.sky.night,target/2)
  assert.equal(c.sky.dawn+c.sky.dusk,0)
}
console.log('Day and night toggles, interrupted fades and natural clock speed OK')
