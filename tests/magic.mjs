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
// Airborne sheep pass above their neighbours and exit the scene.
m.bowl(front,1,0)
assert.ok(little.leap)
assert.ok(front.walk)
const released={...front.pos}
const remove=h=>{
  assert.equal(h,front)
  assert.ok(h.pos.x>941+2*h.size)
  herd.splice(herd.indexOf(h),1)
}
for(let i=0;i<100;i++)m.tick(1/60,m.time,null,remove,true)
assert.equal(front.pos.y,released.y)
assert.ok(!herd.includes(front))
assert.ok(!little.leap)
add(151,1316,82)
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
// A blocked lane, weather or a turn of the screen must not reverse a throw.
for(const width of [941,3230])for(const [vx,vy] of [[-1,0],[0,-1],[0,1],[2,-3],[-4,1],[1,0]]){
  const animals=[]
  const field=pasture(animals)
  const h={...field.create(470,1300,65,0,-20),size:65,born:-20,tickled:-20}
  animals.push(h)
  field.resize(width)
  const start={...h.pos}
  field.bowl(h,vx,vy)
  const onExit=item=>{
    const {x,y}=item.pos
    assert.ok(x < -h.size||x>width+h.size||y < -h.size||y>1672+h.size)
    animals.pop()
  }
  for(let i=0;i<70;i++)field.tick(1/60,i/60,null,onExit,false,{rain:1,dancing:true})
  const dx=h.pos.x-start.x,dy=h.pos.y-start.y
  assert.ok(Math.abs(dx*vy-dy*vx)<1e-6)
  assert.ok(dx*vx+dy*vy>0)
  assert.equal(animals.length,0)
}

// Rotating mid-flight must not put the departing sheep back on the grass.
const rotated=[]
const landscape=pasture(rotated)
const flying={...landscape.create(470,1220,55,0,-20),size:55,born:-20,tickled:-20}
rotated.push(flying)
landscape.bowl(flying,1,0)
landscape.tick(.13,.13,null,()=>assert.fail())
landscape.resize(3200)
assert.ok(flying.walk&&flying.toss.vx>0)
for(let i=1;i<50;i++)landscape.tick(.1,i*.1,null,()=>rotated.pop())
assert.equal(rotated.length,0)
assert.ok(flying.pos.x>3200)
console.log('Directional launch, jumping, herding, growth and rotation OK')
