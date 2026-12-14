import assert from 'node:assert/strict'
import {score} from '../src/music.mjs'
import {pasture} from '../src/pasture.mjs'

const {pcm,rate,beats}=score()
assert.ok(Math.abs(pcm.length/rate-beats*60/149)<1/rate)
assert.ok(pcm.every(x=>Math.abs(x)<1))
for(let i=0;i<beats;i++){
  const slice=pcm.subarray(i*pcm.length/beats,(i+1)*pcm.length/beats)
  assert.ok(slice.some(x=>Math.abs(x)>.1),'Silent beat '+i)
}

const herd=[]
const field=pasture(herd,()=>.4)
function add(x,y,size,born){
  const h={...field.create(x,y,size,.4,born),size,born,tickled:-50}
  herd.push(h)
  return h
}
add(155,1310,74,-50)
add(690,1400,90,-50)
const world={night:1,rain:0,dancing:false}
function run(seconds){
  for(let i=0;i<seconds*30;i++)field.tick(1/30,field.time,null,()=>assert.fail(),false,world)
}
run(3)
assert.ok(herd.every(h=>h.sleep>.99))
world.dancing=true
run(2)
assert.ok(herd.every(h=>h.sleep<.01))
world.night=0
add(440,1200,49,field.time)
const positions=herd.map(h=>({...h.pos}))
run(40)
assert.deepEqual(herd.map(h=>h.pos),positions)
assert.ok(herd.every(h=>!h.route&&!h.leap&&!h.visit&&h.grazing<.01&&h.sleep<.01))
world.dancing=false
run(1)
assert.ok(herd.every(h=>h.grazing>.9))
run(5)
assert.ok(herd.some(h=>h.step>0))
console.log('Music loop, waking, dancing, new lambs and return to grazing OK')
