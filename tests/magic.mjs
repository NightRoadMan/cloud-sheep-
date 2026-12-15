import assert from 'node:assert/strict'
import {pasture,clear} from '../src/pasture.mjs'

const herd=[]
const m=pasture(herd,()=>.49)
function add(x,y,size,baby=false){
  const h={...m.create(x,y,size,0,-20,baby),size,born:-20,tickled:-20}
  herd.push(h)
  return h
}
const front=add(151,1316,82)
const neighbour=add(685,1420,92)
const little=add(435,1310,31,true)
function separated(){
  for(const [i,h] of herd.entries()){
    for(const k of herd.slice(i+1))assert.ok(clear(h.pos,h.pos,k.pos,k.pos))
  }
}
function frames(n){
  for(let i=0;i<n;i++){
    m.tick(1/60,m.time,null,()=>assert.fail(),true)
    separated()
  }
}
const lane=m.bowl(front,1)
assert.equal(lane.roll,1)
assert.ok(little.leap)
frames(15)
assert.ok(front.turn>0&&front.pos.x>151)
frames(92)
assert.ok(!front.route&&!front.turn)
assert.ok(!little.leap)
const start=herd.map(h=>({...h.pos}))
m.gather(120,1450)
assert.ok(herd.some(h=>h.route))
frames(100)
assert.ok(herd.some((h,i)=>h.pos.x<start[i].x))
assert.ok(m.landing(420,1290))
assert.ok(!m.grow(little),'Do not override the landing reservation')
m.release()
const old=little.size
assert.ok(m.grow(little))
assert.ok(little.size>=old*1.48)
assert.equal(little.stature,1)
assert.equal(little.baby,false)
assert.equal(m.grow(little),false)
assert.equal(m.grow(neighbour),false)
separated()
m.resize(3090)
assert.ok(little.size>old)
m.resize(941)
separated()
console.log('Rolling, jumping, herding, growth and rotation OK')
