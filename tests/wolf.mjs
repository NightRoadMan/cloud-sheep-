import assert from 'node:assert/strict'
import * as T from 'three'
import {pasture,canEat} from '../src/pasture.mjs'
import {wolfGame} from '../src/wolf.js'

function game(width){
  const scene=new T.Scene()
  const glow=parent=>{
    const sprite=new T.Sprite()
    parent.add(sprite)
    return sprite
  }
  const herd=[],field=pasture(herd,()=>.42)
  for(const x of [290,685]){
    herd.push({...field.create(x,1390,81,0,-20),root:new T.Group(),size:81,
      born:-20,tickled:-10,landed:-10,react(){}})
  }
  const cloud=new T.Sprite()
  cloud.position.set(width/2,1240,0)
  const weather={cores:Array(8).fill({s:cloud})}
  const removed=[]
  const remove=h=>{
    assert.ok(herd.includes(h))
    assert.ok(h.root.position.x<0||h.root.position.x>width)
    removed.push(h)
    herd.splice(herd.indexOf(h),1)
  }
  const wolf=wolfGame(scene,glow,weather,field,herd,{},()=>{},remove,()=>{})
  const resize=w=>{width=w;wolf.resize(w);field.resize(w)}
  resize(width)
  const world={night:0}
  function advance(seconds,active=null){
    for(let i=0;i<Math.round(seconds*30);i++){
      field.tick(1/30,field.time,null,remove,false,world)
      wolf.update(field.time,1/30,world,active,()=>false)
    }
  }
  function catchWolf(){
    assert.ok(wolf.grab(wolf.root.position.x,1672-wolf.root.position.y-wolf.root.scale.x))
  }
  return {herd,wolf,advance,removed,resize,catchWolf,world}
}

for(const width of [941,3470]){
  const g=game(width)
  g.advance(12)
  const h=g.wolf.rider
  assert.ok(h?.riding)
  assert.ok(!canEat(h,12))
  assert.equal(g.herd.length,2)
  g.advance(2)
  assert.equal(g.wolf.rider,h)
  assert.ok(!h.route&&!h.visit&&!h.hug&&!h.leap)
  g.advance(4)
  assert.equal(g.removed.length,1)
  assert.equal(g.removed[0],h)
  assert.equal(g.herd.length,1)
  assert.equal(g.wolf.root.visible,false)
  g.advance(19)
  assert.ok(g.wolf.root.visible&&!g.wolf.rider)
  g.catchWolf()
  g.wolf.drop(false,100,890)
  g.advance(1)
  assert.ok(g.wolf.root.visible)
  g.catchWolf()
  g.wolf.drop(true,width/2,410)
  g.advance(60)
  assert.equal(g.wolf.root.visible,false)
  assert.equal(g.herd.length,1)
}

const rescue=game(941)
rescue.advance(13)
const rider=rescue.wolf.rider
assert.ok(rescue.wolf.grab(rider.root.position.x,1672-rider.root.position.y-rider.root.scale.x))
rescue.advance(.15,{wolf:true,x:470,y:420})
rescue.wolf.drop(true,470,420)
rescue.resize(3370)
rescue.advance(2)
assert.ok(!rider.riding&&canEat(rider,15))
assert.equal(rescue.removed.length,0)
assert.equal(rescue.wolf.root.visible,false)

const night=game(941)
night.world.night=1
night.advance(15)
assert.equal(night.wolf.root.visible,false)
night.world.night=0
night.advance(13)
assert.ok(night.wolf.rider)
night.resize(3620)
night.advance(6)
assert.equal(night.removed.length,1)
console.log('Wolf escape, rescue, missed drops, cloud, rotation and overnight play OK')
