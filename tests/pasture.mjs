import assert from 'node:assert/strict'
import {pasture,clear} from '../src/pasture.mjs'
const herd=[]
let seed=177,t=0,leaps=0,departures=0,steps=0
const meadow=pasture(herd,()=> (seed=seed*16807%2147483647)/2147483647)
function add(x,y,size,born=-50){
  herd.push({...meadow.create(x,y,size,.2,born),born,size,tickled:-10})
}
for(const args of [[95,1042,24],[297,1093,34],[627,1141,27],[811,1178,34],[449,1213,47],[151,1316,82],[685,1420,92]])add(...args)
let held=null
function frame(dt){
  t+=dt
  const before=herd.map(h=>h.leap)
  meadow.tick(dt,t,held,h=>{departures++;herd.splice(herd.indexOf(h),1)})
  for(let i=0;i<herd.length;i++){
    const h=herd[i]
    if(h.leap&&!before.includes(h.leap))leaps++
    if(h.stride>0)steps++
    const a=h.pos
    for(const other of herd.slice(i+1)){
      const b=other.pos
      assert.ok(clear(a,a,b,b),'Collision at time '+t)
    }
  }
}
for(let n=0;n<900;n++){
  frame(1/60)
  if(n%120===0)console.log(Math.round(t),herd.map(h=>Math.round(h.pos.x)+(h.leap?'!':h.route?'>':h.grazing>.6?'*':'')).join(' '))
}
assert.ok(steps>100&&leaps>0)
assert.ok(herd.every(h=>h.step>0))
const p=herd[5]
meadow.halt(p)
held=p
const home={...p.pos}
for(let j=0;j<18;j++){
  const slot=meadow.landing(home.x,home.y+p.size)
  assert.ok(slot,'No spot for lamb '+j)
  for(let i=0;i<12;i++)frame(.045)
  add(slot.tx,slot.ty,slot.size,t)
  meadow.release()
  assert.deepEqual(p.pos,home)
  assert.ok(herd.includes(p))
}
held=null
for(let i=0;i<5000;i++)frame(i%33===0?.24:.025)
assert.equal(herd.length,10)
assert.equal(departures,15)
console.log({leaps,departures,steps})

// Clear endpoints alone are insufficient if two sheep cross in between.
const at=(x,y)=>({x,y,size:24})
assert.equal(clear(at(0,0),at(300,300),at(0,300),at(300,0)),false)
assert.equal(clear(at(0,0),at(300,0),at(120,0),at(120,0)),false)
assert.equal(clear(at(0,0),at(300,0),at(0,200),at(300,200)),true)

// Follow successive butterflies, interrupt a run and let the next one finish.
const flock=[]
let state=177
const garden=pasture(flock,()=> (state=state*16807%2147483647)/2147483647)
for(const [x,y,s] of [[151,1316,82],[685,1420,92]]){
  flock.push({...garden.create(x,y,s,.6,-50),size:s,born:-50,tickled:-50})
}
let interrupted=false,perched=false,finished=false
const insects=new Set()
for(let i=1;i<=60*36;i++){
  garden.tick(1/60,i/60,null,()=>assert.fail())
  const runners=flock.filter(h=>h.visit)
  assert.ok(runners.length<=1)
  const h=runners[0]
  if(!h)continue
  const v=h.visit
  insects.add(v.insect)
  if(!interrupted&&garden.time>v.start+.4){
    garden.halt(h)
    assert.ok(!h.visit&&!h.route)
    interrupted=true
  }else if(garden.time>v.land&&garden.time<v.sneeze){
    assert.ok(!h.route&&!h.leap)
    perched=true
  }else if(garden.time>v.sneeze)finished=true
}
assert.ok(interrupted&&perched&&finished&&insects.size===2)

// Holding a butterfly reserves it even if the automatic chase timer is due.
const players=[]
const field=pasture(players,()=>.67)
const lamb={...field.create(470,1300,72,.5,-50),size:72,born:-50,tickled:-50}
players.push(lamb)
for(let i=0;i<30;i++)field.tick(.1,i*.1,lamb,()=>assert.fail(),true)
assert.ok(!lamb.visit)
field.perch(lamb,1,{x:430,y:470,z:900})
assert.equal(lamb.visit.insect,1)
assert.equal(lamb.route,null)
assert.ok(lamb.visit.sneeze>lamb.visit.land)
const stop=lamb.visit.sneeze
for(let i=0;i<17;i++)field.tick(.1,3+i*.1,null,()=>assert.fail())
assert.ok(field.time>stop&&lamb.visit&&!lamb.route)
field.halt(lamb)
assert.equal(lamb.visit,null)

// A shower must not invalidate a reserved path. After rain the flock can
// settle to sleep, and a manual interaction can wake a single animal.
const group=[]
let weatherSeed=623
const hill=pasture(group,()=> (weatherSeed=weatherSeed*16807%2147483647)/2147483647)
for(const [x,y,size] of [[95,1042,24],[297,1093,34],[627,1141,27],[811,1178,34],[449,1213,47],[151,1316,82],[685,1420,92]]){
  group.push({...hill.create(x,y,size,.6,-50),size,born:-50,tickled:-50})
}
function run(seconds,world){
  for(let i=0;i<seconds*30;i++){
    hill.tick(1/30,hill.time,null,()=>assert.fail(),false,world)
    for(const [j,h] of group.entries()){
      for(const b of group.slice(0,j)){
        assert.ok(clear(h.pos,h.pos,b.pos,b.pos),'Crowding during a change of weather')
      }
    }
  }
}
assert.equal(new Set(group.map(h=>h.trait)).size,5)
run(.8,{})
run(.2,{rain:1})
assert.ok(group.some(h=>h.hideUntil>hill.time&&h.route))
run(7,{rain:1})
run(7,{night:1})
assert.ok(group.every(h=>h.sleep>.98&&!h.route&&!h.visit&&!h.leap))
hill.halt(group[2])
run(1,{night:1})
assert.equal(group[2].sleep,0)
assert.ok(group[4].sleep>.98)
run(6,{})
assert.ok(group.every(h=>h.sleep<.01))
// Cover two complete cycles of the former daytime nap timer.
for(let i=0;i<64;i++){
  run(.5,{night:0})
  assert.ok(group.every(h=>h.sleep<.01))
}
const baby=hill.landing(460,1260,30)
assert.ok(baby&&baby.size<=30)
hill.release()
for(let i=0;i<8;i++){
  run(6,{rain:1})
  run(7,{night:1})
  run(11,{flies:[{...group[0].pos}]})
}

// Rotating into a wide pasture and back preserves all sheep, including
// those asleep and those just fed. The wide margins are also playable.
const ids=[...group]
const sleeper=group[1],diner=group[4]
sleeper.sleep=1
assert.equal(hill.feed(sleeper,hill.time),false)
assert.equal(hill.feed(diner,hill.time),true)
assert.equal(hill.feed(diner,hill.time),false)
for(const width of [3618,941,2972,1700,941]){
  hill.resize(width)
  assert.ok(ids.every((h,i)=>h===group[i]))
  assert.equal(sleeper.sleep,1)
  assert.equal(diner.fed,hill.time)
  for(const [i,h] of group.entries()){
    assert.ok(h.pos.x>=h.size&&h.pos.x<=width-h.size)
    assert.equal(h.pos.size,h.size)
    for(const b of group.slice(0,i))assert.ok(clear(b.pos,b.pos,h.pos,h.pos))
  }
  const edge=hill.landing(width-120,1390)
  assert.ok(edge&&edge.tx>width*.5&&edge.tx<width)
  hill.release()
}
const dinnerSpot={...diner.pos}
run(1,{night:1})
assert.deepEqual(diner.pos,dinnerSpot)
assert.ok(!diner.sleep&&!diner.grazing&&!diner.route&&!diner.leap)
run(1,{})
assert.equal(hill.feed(diner,hill.time),true)

// Changing depth grows the same individual, keeps the requested hoof
// position and reserves room until the landing animation is over.
const moving=[]
const slope=pasture(moving,()=>.41)
function animal(x,y,size,baby=false){
  const h={...slope.create(x,y,size,.4,-50,baby),size,born:-50,tickled:-10}
  moving.push(h)
  return h
}
const distant=animal(297,1093,34)
const scale=slope.projected(distant,350,1350)
assert.ok(scale>100)
assert.ok(scale>slope.projected(distant,350,1200))
assert.ok(scale<slope.projected(distant,350,1510))
const oldPos={...distant.pos}
const preview=slope.placement(distant,350,1350)
assert.deepEqual(distant.pos,oldPos)
const spot=slope.placement(distant,350,1350,true)
assert.deepEqual(spot,preview)
assert.ok(Math.abs(spot.size-scale)<.001)
slope.settle(distant,spot)
assert.equal(distant.size,spot.size)
assert.equal(distant.depth,spot.y)
assert.equal(distant.baseSize,spot.size)
const other=animal(735,1150,34)
const second=slope.placement(other,350,1350,true)
assert.ok(second&&clear(spot,spot,second,second))
slope.settle(other,second)
const far=slope.placement(distant,297,1059,true)
slope.settle(distant,far)
assert.ok(Math.abs(distant.size-34)<.001)
const youngster=animal(500,1200,27,true)
assert.ok(slope.projected(youngster,350,1350)<scale*.7)
slope.resize(3000)
const wide=slope.placement(distant,1350,1350,true)
slope.settle(distant,wide)
assert.ok(wide.size>125)
assert.ok(distant.baseSize<wide.size)
slope.resize(941)
assert.ok(distant.size>80)

// A moving neighbour reserves the corridor into the foreground. The
// dragged sheep must still fit in front, clear of that entire corridor.
const crowded=[]
const row=pasture(crowded)
for(const [x,y,size] of [[297,1093,34],[151,1316,82],[685,1420,92],[449,1213,47]]){
  crowded.push({...row.create(x,y,size,.4,-50),size,born:-50})
}
const [heldBack,walker,front]=crowded
walker.route={to:{x:282,y:1259,size:85}}
const gap=row.placement(heldBack,360,1432,true)
assert.ok(gap&&gap.y>1300&&gap.size>80)
assert.ok(clear(gap,gap,walker.pos,walker.route.to))
assert.ok(clear(gap,gap,front.pos,front.pos))
row.settle(heldBack,gap)
assert.equal(heldBack.size,gap.size)
