import {wolfGame} from './wolf.js'
import {magic} from './magic.js'
import {earOfWheat,feedControls} from './wheat.js'
import {canEat,pasture} from './pasture.mjs'
import {soundControls} from "./sound.js"
import {dance,notes} from './dance.js'
import {breeze} from './breeze'
import {sky} from './sky'
import {field,lens} from './field'
import * as T from 'three'
import {climate} from './climate'
import {model,coat,comb} from './lamb.js'
let W=941
const H=1672,R=new T.WebGLRenderer({antialias:false,preserveDrawingBuffer:true}),canvas=R.domElement
const game=document.getElementById('game')
const landscape=document.getElementById('landscape'),vapor=document.getElementById('vapor')
game.append(canvas)
const audio=soundControls(canvas)
// Some mobile browsers suppress the first synthetic click after a drag.
// Handle the touch directly, leaving mouse and keyboard clicks intact.
for(const button of document.querySelectorAll('#sound,#music,#tilt,#time')){
  button.addEventListener('touchend',e=>{
    if(!e.cancelable||e.touches.length)return
    const {clientX,clientY}=e.changedTouches[0]
    e.preventDefault()
    if(button.contains(document.elementFromPoint(clientX,clientY)))button.click()
  },{passive:false})
}
const scene=new T.Scene,cam=new T.OrthographicCamera(0,W,H,0,1,4000)
cam.position.z=2000

document.body.style.setProperty('--pic','url("'+landscape.src+'")')
canvas.setAttribute('aria-label','Поймайте волка в овечьей шубке и перетащите на облако. Перетащите бабочку на нос овечки. Подёргайте облако или потяните его кусочек на траву или верните овечку в облако. Потрите шерсть, чтобы пощекотать овечку. Перетащите на неё колосок, пока она не спит.')
let U={tex:{value:new T.Texture(landscape)},time:{value:0},impact:{value:new T.Vector3(0,0,10)}}
U.pixel={value:1}
U.span={value:W}
const weather=sky(scene,U,vapor)
const climateSystem=climate(scene,U,audio),climateState=climateSystem.state
const render=lens(R,cam,scene,U)
const cursor={at:-10,x:0,y:0}
const stroke={x:0,y:0,r:1,pressure:0}
scene.add(new T.HemisphereLight(0xfffaff,0xa0a2da,1.85))
function light(c,i,x,y,z){let l=new T.DirectionalLight(c,i);l.position.set(x,y,z);scene.add(l)}
light(0xffe5ba,2.25,-4,5,1);light(0xfffadc,3,-2,3,-4);light(0xb6cdff,.6,3,2,1)
let seed=39;function rand(){return (seed=seed*16807%2147483647)/2147483647}
function group(p){let g=new T.Group;p.add(g);return g}
field(scene,U,rand)
seed=48
let pad=document.createElement('canvas');pad.width=pad.height=128;let ctx=pad.getContext('2d'),grad=ctx.createRadialGradient(64,64,0,64,64,64)
for(let [n,a] of [[0,1],[.45,.65],[1,0]])grad.addColorStop(n,'rgba(255,255,255,'+a+')')
ctx.fillStyle=grad;ctx.fillRect(0,0,128,128)
let soft=new T.CanvasTexture(pad)
function glow(p,c,w,h,o){let m=new T.Sprite(new T.SpriteMaterial({map:soft,color:c,transparent:true,opacity:o,depthWrite:false}));p.add(m);m.scale.set(w,h,1);return m}
let herd=[],t=0,impactAt=-12
const danceNotes=notes(scene)
let beat=0,danceMix=0
let motionSeed=177
const meadow=pasture(herd,()=> (motionSeed=motionSeed*16807%2147483647)/2147483647)
let lastTime=null
const heartShape=new T.Shape()
heartShape.moveTo(0,-.9)
heartShape.bezierCurveTo(-2, .45,-.65,1.42,0,.53)
heartShape.bezierCurveTo(.65,1.42,2,.45,0,-.9)
const heartGeo=new T.ExtrudeGeometry(heartShape,{depth:.12,bevelThickness:.1,bevelSize:.07,bevelSegments:3,curveSegments:12})
const hearts=[]
function affection(lamb){
  const size=Math.max(48,lamb.size)
  for(let i=0;i<3;i++){
    const m=new T.Mesh(heartGeo,new T.MeshStandardMaterial({color:[0xff4163,0xff7892,0xff4768][i],roughness:.36,emissive:0x76101a}))
    scene.add(m)
    hearts.push({m,i,size,start:t+i*.115,x:lamb.root.position.x,y:lamb.root.position.y+lamb.size*1.94})
  }
}
function animateHearts(){
  for(let j=hearts.length-1;j>=0;j--){
    const {m,i,size,start,x,y}=hearts[j],a=(t-start)/1.09
    if(a>=1){
      scene.remove(m);m.material.dispose();hearts.splice(j,1);continue
    }
    m.visible=a>=0
    if(!m.visible)continue
    const side=[-.58,.49,.02][i]
    m.position.set(x+size*(side*(.5+a)+.14*Math.sin(6*a+2*i)),y+size*(.16+1.42*a),940)
    m.rotation.set(.18*Math.cos(6*a),.45*Math.sin(7*a+i),-side*.48+.12*Math.sin(8*a))
    m.scale.setScalar(size*(i===2?.21:.15)*smooth(a/.15)*(1-smooth((a-.61)/.39)))
  }
}
function sheep(x,y,size,angle,born=-50,baby=false){
let root=group(scene),body=group(root),head=group(body)
root.position.set(x,H-y,y-1100);root.scale.setScalar(size)
let shadow=glow(root,0x152204,3.68,.72,.75);shadow.position.set(.23,.015,-1.1)
let contact=glow(root,0x132305,2,.4,.8);contact.position.set(0,0,-.51)
const {legs,eyes,ears,lids,pupils,fleece,tail,nose,smile,giggle,sprigs}=model(body,head,size>52)
const danceParts={legs,ears,shadow,contact,eyes,lids,smile,giggle}
const snack=earOfWheat(head)
let phase=rand()*6.28,curious=-10,hero=born>=0
herd.push({...meadow.create(x,y,size,angle,born,baby),landed:-10,root,body,head,nose,fleece,size,born,gold:-100,spark:-100,grew:-100,spin:0,walk:null,fed:-10,tickled:-10,voiceUntil:-10,lastHearts:-10,
tickle(){
  this.react()
  this.tickled=t
  const duration=audio.bleat(this.root.position.x/W,this.size)
  if(duration)this.voiceUntil=t+duration
  if(t-this.lastHearts>.76){this.lastHearts=t;affection(this)}
},flight:0,fold:0,react(){curious=t},update(){
if(!this.flight){
  size=this.size
  const lift=this.toss?Math.sin(Math.PI*Math.min(1,this.toss.age/this.toss.duration)):0
  const scale=size*(1+lift*.19)
  root.scale.setScalar(scale)
  root.position.set(this.pos.x,H-this.pos.y-scale,this.toss?770+lift*120:this.pos.y+size-1100)
}
fleece.detail(root.scale.x)
nose.scale.set(.148,.108,.064)
giggle.scale.set(1,1,1)
pupils.forEach(p=>p.position.set(0,0,0))
angle=this.angle
let age=t-born,f=smooth(age/.42),jump=Math.sin(Math.PI*smooth((age-.08)/.71)),q=phase+t*.93
let look=Math.max(1-smooth((t-curious-1.15)/.7),hero?1-smooth((age-3.6)/1.1):0,this.leap?smooth((meadow.time-this.leap.start)/.19):active?.lamb===this?1:0)
const tracked=this.trait==='curious'?smooth((t-cursor.at-1.5)/.9):1
const since=t-this.fed
const eating=since<1.55
const tempted=active?.wheat&&active.diner===this&&canEat(this,t)
let graze=(eating||tempted?0:this.grazing)*(1-look)*tracked*(.97+.03*Math.sin(5*q))
let chew=Math.sin(13*t+phase)
body.position.y=.72+.596*f+jump*.57+.016*Math.sin(3*q)
body.scale.y=1-.27*Math.sin(f*Math.PI)+jump*.12-.077*Math.exp(-Math.pow((age-.81)*16,2))
body.rotation.y=angle+.09*Math.sin(q)
head.position.set(.06*Math.sin(3*q)*graze,.304-.876*graze+.045*chew*graze,.937+.22*graze)
giggle.position.y=-.46
smile.position.y=graze*.008*chew
const bite=graze*(.5+.5*Math.sin(q*3.8))
sprigs.visible=bite>.16
sprigs.scale.setScalar(bite)
sprigs.position.y=-.46+smile.position.y
sprigs.rotation.z=.23*chew
head.rotation.set(.045+.96*graze-.09*look+.036*chew*graze,-angle*(.25+.23*look)*(1-graze)+.17*Math.cos(q),.112*Math.sin(q*2)+look*.16)
head.scale.setScalar(.001+f*(1+.025*look)+jump*.033)
tail.rotation.x=Math.sin(t*6+phase)*.46
legs.forEach((l,i)=>{l.scale.y=f;l.rotation.x=(i<2?1:-1)*jump*.72;l.rotation.z=(i%2?1:-1)*jump*.48})
eyes.forEach(e=>e.scale.y=1-.965*Math.pow(Math.max(0,Math.cos(2*q)),158))
ears.forEach((e,i)=>{e.rotation.z=(i?1:-1)*(-.535+.068*Math.sin(4*q)+jump*.81+.034*look+.155*Math.sin(16*t)*Math.pow(Math.sin(q),8))})
fleece.scale.x=.80+.20*f+.08*Math.sin(f*3.14);shadow.material.opacity=.78-jump*.43
const flight=this.toss?1:this.flight,fold=this.fold
shadow.visible=contact.visible=flight===0
if(flight){
  body.rotation.z=.1*flight*Math.sin(q*4)
  legs.forEach((leg,i)=>{
    leg.rotation.x+=flight*.5*Math.sin(10*t+i*2.4)
    leg.scale.y*=1-fold
  })
  head.scale.multiplyScalar(1-fold)
  head.position.multiplyScalar(1-fold)
  tail.scale.setScalar(.16*(1-fold))
}else body.rotation.z=0
const laugh=(1-smooth((t-this.tickled-.46)/.51))*(1-flight)
const laughBeat=Math.sin(24*t+phase)
const hop=laugh*Math.pow(.5+.5*Math.sin(15*t+phase),2)
const closed=laugh>.38||(!!this.leap&&meadow.time-this.leap.start>.3&&meadow.time-this.leap.start<.69)
eyes.forEach(e=>e.visible=!closed)
lids.forEach(e=>e.visible=closed)
const calling=smooth((this.voiceUntil-t)/.24)*(1-flight)
smile.visible=!closed&&!calling
giggle.visible=closed||!!calling
if(calling)giggle.scale.set(.8,.85*calling,1)
if(laugh){
  giggle.scale.y=.84+.19*laughBeat
  body.position.y+=hop*.31
  body.scale.y*=1+(.06*laughBeat-.04)*laugh
  body.rotation.z+=.105*laughBeat*laugh
  head.rotation.x-=laugh*(.25+.1*laughBeat)
  head.rotation.z+=.17*laugh*Math.sin(17*t+phase)
  ears.forEach((ear,i)=>ear.rotation.z+=(i?1:-1)*laugh*(.42+.32*laughBeat))
  legs.forEach((leg,i)=>leg.rotation.x+=(i<2?-1:1)*hop*.55)
  shadow.material.opacity-=.35*hop
}
if(this.route){
  const {step,stride}=this
  head.rotation.y*=.36
  head.rotation.x+=.06*Math.sin(step*2)*stride
  body.position.y+=stride*.057*Math.abs(Math.sin(step))
  body.rotation.z+=stride*.045*Math.sin(step)
  legs.forEach((leg,i)=>{
    const swing=step+(i===0||i===3?0:Math.PI)
    leg.rotation.x+=stride*.56*Math.cos(swing)
    leg.scale.y*=1-.27*stride*Math.max(0,Math.sin(swing))
  })
}
if(this.leap){
  const {height,twist,start}=this.leap
  const elapsed=meadow.time-start
  const anticipation=Math.sin(Math.PI*smooth(elapsed/.23))
  const u=Math.min(1,Math.max(0,(elapsed-.23)/.57))
  const air=4*u*(1-u)
  const squash=anticipation+Math.sin(Math.PI*smooth((elapsed-.8)/.28))
  body.position.y+=height*air-.16*squash
  body.scale.y*=1-.16*squash+.065*air
  body.scale.x=1+.09*squash
  body.rotation.z+=twist*air*.25
  body.rotation.x=.24*Math.sin(u*2*Math.PI)
  head.rotation.x-=.21*air
  head.rotation.z-=twist*.23*air
  ears.forEach((ear,i)=>ear.rotation.z+=(i?1:-1)*air*(.44+.48*Math.cos(u*3*Math.PI)))
  legs.forEach((leg,i)=>{
    leg.rotation.x+=air*(i<2?1:-1)*(.6-.21*Math.cos(2*Math.PI*u))
    leg.rotation.z+=air*(i%2?1:-1)*.58
  })
  shadow.material.opacity-=air*.52
  contact.material.opacity=.8*(1-air)
}else{
  body.scale.x=1
  body.rotation.x=0
  contact.material.opacity=.8
}
if(this.visit){
  const {dir,start,land,sneeze}=this.visit
  const u=meadow.time-sneeze
  const watch=smooth((meadow.time-start)/.34)*(1-smooth((u-.49)/.68))
  const perch=smooth((meadow.time-land+.61)/.61)*(1-smooth(u/.12))
  const inhale=smooth((u+.55)/.47)*(1-smooth((u+.08)/.16))
  const snap=smooth((u+.04)/.14)*(1-smooth((u-.1)/.29))
  const wobble=u>0?Math.sin(u*24)*Math.exp(-u*4.6):0
  const bounce=Math.sin(Math.PI*smooth(u/.44))
  const gallop=this.stride*watch
  head.rotation.y=T.MathUtils.lerp(head.rotation.y,-dir*(.15-.07*perch),watch)
  head.rotation.x-=watch*.18+.44*inhale-.77*snap
  head.rotation.z+=dir*(.16*perch+.32*wobble)
  head.position.y+=.15*inhale-.23*snap
  head.position.z+=.12*snap
  nose.scale.set(.148,.108,.064).multiplyScalar(1+perch*(.16*Math.sin(35*t)+.34*inhale))
  pupils.forEach((p,i)=>p.position.set((i?-1:1)*.013*perch,-.013*perch+.006*watch,0))
  body.position.y+=.32*bounce+.12*inhale+.14*gallop*Math.abs(Math.sin(this.step))
  body.scale.y+=.1*inhale-.14*snap
  body.rotation.z-=dir*(.115*snap+.08*wobble)
  shadow.material.opacity-=.25*bounce
  ears.forEach((ear,i)=>ear.rotation.z+=(i?1:-1)*(.5*inhale-.71*snap+.39*wobble+.12*perch*Math.sin(21*t)))
  legs.forEach((leg,i)=>leg.rotation.x+=(i<2?-1:1)*(.63*bounce+.3*gallop*Math.sin(this.step)))
  if(u>-.53&&u<.31){
    smile.visible=false
    giggle.visible=true
    giggle.scale.set(.57+.53*snap,.82+.48*snap,1)
  }
  if(u>=-.05&&u<.36){
    eyes.forEach(e=>e.visible=false)
    lids.forEach(e=>e.visible=true)
  }
  if(u>=-.44&&!this.visit.breath){
    this.visit.breath=true
    audio.inhale(this.pos.x/W,size)
  }
  if(u>=0&&!this.visit.puff){
    this.visit.puff=true
    const at=nose.getWorldPosition(new T.Vector3())
    audio.sneeze(at.x/W,size)
    burst(at.x,H-at.y,21,size*.29,dir)
  }
}
const {tilt,rain,dusk,dawn,night}=climateState
const nap=this.sleep
const friendly=this.hug
const interested=this.trait==='curious'&&t-cursor.at<2.4&&!flight&&nap<.05&&!this.visit&&!friendly
if(interested){
  const gaze=Math.max(0,1-smooth((t-cursor.at-1.5)/.9))
  const yaw=T.MathUtils.clamp((cursor.x-root.position.x)/340,-1,1)
  const pitch=T.MathUtils.clamp((cursor.y-this.pos.y)/460,-1,1)
  head.rotation.y+=gaze*.53*yaw
  head.rotation.x+=gaze*.31*pitch
  pupils.forEach(p=>p.position.set(.017*gaze*yaw,-.014*gaze*pitch,0))
}
if(!flight&&!friendly&&!this.visit&&!this.leap){
  const balance=(1-nap)*tilt
  const startle=rain*.6+Number(meadow.time<this.scaredUntil)
  body.rotation.z-=balance*.17
  head.rotation.z+=balance*.32
  body.position.y+=(.07*Math.abs(balance)+.055*startle)*Math.abs(Math.sin(8*q))
  legs.forEach((leg,i)=>{
    const step=(i===1||i===2?-1:1)*Math.sin(14*t+phase)
    leg.rotation.z+=.19*balance
    leg.scale.y*=1-.22*Math.max(0,step)*Math.abs(balance)
  })
  ears.forEach((ear,i)=>ear.rotation.z+=(i?1:-1)*startle*(.35+.16*Math.sin(19*t)))
  head.rotation.x-=startle*.13
}
if(nap>.001){
  body.position.y-=nap*(.512+.024*Math.cos(q*2))
  body.scale.y*=1-nap*(.095+.012*Math.cos(q*2))
  head.rotation.x+=nap*.5
  head.rotation.z-=nap*.36
  head.rotation.y+=nap*(angle>0?-1:1)*.7
  head.position.y-=.35*nap
  head.position.z-=.18*nap
  legs.forEach(l=>l.scale.y*=1-.93*nap)
}
const hug=friendly?.amount||0
if(hug>0){
  const side=friendly.side
  const mix=T.MathUtils.lerp
  body.rotation.y=mix(body.rotation.y,side*1.39,hug)
  body.rotation.z*=1-hug
  head.rotation.set(mix(head.rotation.x,-.055+.09*Math.sin(9*t)*side,hug),
    mix(head.rotation.y,-side*.11,hug),mix(head.rotation.z,.12*side,hug))
  head.position.y=mix(head.position.y,.32,hug)
  head.position.z=mix(head.position.z,.94,hug)
  sprigs.visible=false
}
if(nap>.45||hug>.48){
  eyes.forEach(e=>e.visible=false)
  lids.forEach(e=>e.visible=true)
}
snack.visible=eating&&since<1.22&&!flight
if((eating||tempted)&&!flight){
  const bite=eating?.5-.5*Math.cos(since*18):0
  const amount=tempted?.64:1-smooth((since-1.17)/.38)
  body.rotation.y*=1-.59*amount
  head.rotation.y*=1-amount
  head.rotation.x+=amount*(-.18+bite*.24)
  head.rotation.z+=amount*.09
  ears.forEach((ear,i)=>ear.rotation.z+=(i?1:-1)*amount*(.18+bite*.35))
  if(snack.visible){
    snack.rotation.z=(angle>0?-1:1)*(1.96+.16*bite)
    snack.scale.set(.93,1-smooth((since-.09)/1.13),1)
    smile.visible=false
    giggle.visible=true
    giggle.scale.set(.78,.31+.73*bite,1)
    eyes.forEach(e=>e.visible=since<.28)
    lids.forEach(e=>e.visible=since>=.28)
  }
}
// Compress on contact, then spring back without sliding the hooves.
const sinceLanding=t-this.landed
if(sinceLanding<.43&&!flight){
  const squash=Math.sin(19*sinceLanding)*Math.exp(-8*sinceLanding)
  body.scale.y*=1-.17*squash
  body.scale.x*=1+.09*squash
  body.position.y*=1-.17*squash
  ears.forEach((ear,i)=>ear.rotation.z+=(i?1:-1)*.53*squash)
}
if(this.toss||this.spin){
  const turns=this.spin+(this.toss?Math.sign(this.spin)*this.toss.age*15:0)
  const tuck=this.toss?1:Math.min(1,Math.abs(this.spin))
  body.rotation.set(0,0,turns)
  body.position.y-=.24*tuck
  head.position.z*=1-.42*tuck
  legs.forEach(l=>l.scale.y*=1-.87*tuck)
  eyes.forEach(e=>e.visible=false)
  lids.forEach(e=>e.visible=true)
}
const growth=t-this.grew
if(growth<.65&&!flight){
  const spring=Math.sin(19*growth)*Math.exp(-growth*6)
  body.scale.set(1-.16*spring,1+.25*spring,1)
  body.position.y+=Math.sin(Math.PI*growth/.65)*.4
  ears.forEach((e,i)=>e.rotation.z+=(i?1:-1)*spring*.7)
}
if(fleece.charge>.1&&!flight){
  body.position.y+=.14*fleece.charge*Math.abs(Math.sin(t*18))
  ears.forEach((e,i)=>e.rotation.z+=(i?1:-1)*fleece.charge*.96)
}
if(this.riding){
  shadow.visible=contact.visible=false
  legs.forEach((l,i)=>{
    l.scale.y*=.79
    l.rotation.z+=(i%2?1:-1)*(.72+.1*Math.sin(t*10))
  })
  body.rotation.z+=.087*Math.sin(t*10)
  head.rotation.z+=.15*Math.sin(t*8)
  smile.visible=false
  giggle.visible=true
}
if(danceMix>0&&!this.riding&&!this.spin&&!flight&&!friendly&&!this.walk&&!this.leap&&!this.visit){
  const amount=danceMix*(1-nap)*(1-laugh)*smooth((age-.6)/.46)*smooth(sinceLanding/.4)
  if(climateState.festival&&this.band!=null){
    const wave=Math.max(0,Math.sin((climateState.parade-this.band*.14)*Math.PI*1.2))
    body.position.y+=amount*.5*wave**4
  }
  dance(this,danceParts,beat,amount*((eating||tempted) ? .28 : 1),phase)
}
shadow.position.x=.23+.8*(dawn-dusk)
shadow.position.y=.015+.095*(dusk+dawn)
shadow.scale.set(3.68+2.1*(dawn+dusk),.72+.32*(dawn+dusk),1)
shadow.material.opacity*=1-.62*night-.39*rain
}})
}
function removeSheep(lamb){
  herd.splice(herd.indexOf(lamb),1)
  scene.remove(lamb.root)
  lamb.root.traverse(m=>{if(m.isSprite)m.material.dispose()})
}
function smooth(x){x=Math.min(1,Math.max(0,x));return x*x*(3-2*x)}
;[[95,1042,24,1.8],[297,1093,34,-1],[627,1141,27,2.7],[811,1178,34,-1.2],[449,1213,47,1.12],[151,1316,82,.76],[685,1420,92,-.86]].forEach(a=>sheep(...a))
const puff=group(scene);coat(puff,1,1,1);glow(puff,0xfffaff,3.6,3.6,.6)
puff.visible=false
const wind=breeze(scene,glow,rand,U)
let active=null,particles=[]
const wolf=wolfGame(scene,glow,weather,meadow,herd,audio,burst,removeSheep,affection)
const tricks=magic(scene,glow,U,weather,audio,burst)
function burst(x,y,n,s,dir=0){
for(let i=0;i<n;i++){let dot=glow(scene,0xfffbe1,s*rand()+6,s*.6,1),a=rand()*6.28
particles.push({dot,x,y,dx:dir?dir*s*(2+rand()*4):Math.cos(a)*s*3*rand(),dy:dir?s*(rand()*4-1):(Math.sin(a)-.6)*s*2,start:t,life:.45+rand()*.65})}}
// Keep both pasture reservations intact during a greeting. Blend the two
// actual animated nose positions towards a shared contact, even at unequal sizes.
const hugs=[]
let childCount=0
function greet(a,b,carry=null){
  if(a.hug||b.hug||a.walk||b.walk||(!carry&&active))return
  const dir=carry?(b.pos.x>W/2?1:-1):Math.sign(b.pos.x-a.pos.x)||1
  for(const h of [a,b]){
    meadow.halt(h)
    h.react()
    h.grazing=0
    h.hug={side:h===a?dir:-dir,amount:0}
  }
  const size=carry?carry.size:a.size
  const x=carry?b.pos.x-dir*b.size*1.63:(a.pos.x+b.pos.x)*.5
  const y=H-(carry?b.pos.y:(a.pos.y+b.pos.y)*.5)+b.size*.53
  const left=(dir>0?size:b.size)*2.76,right=(dir>0?b.size:size)*2.76
  const cx=T.MathUtils.clamp(x,left+8,W-right-8)
  const cy=Math.max(y,Math.max(size,b.size)*1.54+128)
  hugs.push({a,b,start:t,carry,size,cx,cy,met:false})
}
function animateHugs(){
  for(let i=hugs.length-1;i>=0;i--){
    const h=hugs[i],{a,b,carry,cx,cy,size}=h
    const age=t-h.start
    const approach=smooth(age/.52),back=smooth((age-1.63)/.68)
    const amount=approach*(1-back)
    for(const lamb of [a,b])lamb.hug.amount=amount
    if(age>.51&&!h.met){
      h.met=true
      affection({size:Math.max(size,b.size),root:{position:{x:cx,y:cy-size*.98}}})
      audio.bleat(cx/W,size)
    }
    if(age<2.31)continue
    hugs.splice(i,1)
    for(const lamb of [a,b]){
      lamb.hug=null
      lamb.root.scale.setScalar(lamb.size)
      meadow.halt(lamb)
      lamb.react()
    }
    if(carry&&!active&&herd.length<11&&++childCount%3===1){
      const slot=meadow.landing(cx,H-cy+92,Math.min(39,Math.max(22,Math.min(a.size,b.size)*.52)))
      if(slot){
        meadow.release()
        sheep(slot.tx,slot.ty,slot.size,.28,t,true)
        burst(slot.tx,slot.ty-slot.size,24,28)
      }
    }
  }
}
function nuzzle(){
  const nose=new T.Vector3()
  for(const {a,b,start,carry,size,cx,cy} of hugs){
    const back=smooth((t-start-1.63)/.68)
    for(const h of [a,b]){
      const root=h.root
      if(h===a&&carry){
        root.scale.setScalar(T.MathUtils.lerp(size,h.size,back))
        root.position.lerp(carry.position,1-back)
      }
      h.nose.getWorldPosition(nose)
      const amount=h.hug.amount
      root.position.x+=(cx-nose.x)*amount
      root.position.y+=(cy+Math.sin(t*10)*2*h.hug.side-nose.y)*amount
      root.position.z+=(630-root.position.z)*amount
      if(amount>.03||h===a&&carry&&back<.95){
        for(const part of root.children)if(part.isSprite&&part!==h.aura)part.visible=false
      }
    }
  }
}
function point(e){let b=canvas.getBoundingClientRect();return [(e.clientX-b.left)*W/b.width,(e.clientY-b.top)*H/b.height]}
function overCloud(x,y){
  return weather.cores.some(({s})=>Math.hypot((x-s.position.x)/s.scale.x,(H-y-s.position.y)/s.scale.y)<.44)
}
function pickSheep(x,y,ignore){
  const center=new T.Vector3()
  let nearest=null,best=-Infinity
  // Make even a distant lamb easy to pick up with a fingertip.
  for(const lamb of herd){
    if(lamb.walk||lamb.riding||lamb.hug||lamb===ignore)continue
    for(const part of [lamb.body,lamb.head]){
      part.getWorldPosition(center)
      const d=Math.hypot(center.x-x,center.y-H+y)
      const radius=Math.max(45,Math.min(84,20*W/canvas.clientWidth),lamb.size*(part===lamb.body?1.12:.84))
      if(d<=radius&&center.z>best){
        nearest=lamb
        best=center.z
      }
    }
  }
  return nearest
}
function offerButterfly(a,x,y){
  const point=new T.Vector3()
  let best=Infinity,target=null
  for(const h of herd){
    if(h.walk||h.riding||h.hug||t-h.born<.45)continue
    // Include the head as well as the nose. Hold the selection as the sheep
    // lifts its face from the grass and moves away from the original touch.
    h.nose.getWorldPosition(point)
    const nose=Math.hypot(x-point.x,H-y-point.y)
    h.head.getWorldPosition(point)
    const head=Math.hypot(x-point.x,H-y-point.y)
    const d=Math.min(nose,head)/Math.max(56,h.size*.94)
    if(d<1&&d<best){target=h;best=d}
  }
  if(!target&&a.target&&Math.hypot(x-a.lockX,y-a.lockY)<Math.max(78,a.target.size*1.45))target=a.target
  if(target&&target!==a.target){
    a.lockX=x
    a.lockY=y
    meadow.halt(target)
    target.react()
  }
  a.target=target
}
const food=feedControls(canvas,{
  point,
  start(){
    if(active||pointer!==null||!herd.some(h=>canEat(h,t)))return false
    active={wheat:true,diner:null}
    return true
  },
  move(x,y,keyboard=false){
    if(!active?.wheat)return
    let target=pickSheep(x,y)
    if(keyboard)target=herd.filter(h=>canEat(h,t)).sort((a,b)=>b.size-a.size)[0]
    // Keep the selection while the head rises from the grass.
    if(!target&&active.diner&&Math.hypot(active.lockX-x,active.lockY-y)<45&&
       Math.hypot(active.diner.pos.x-x,active.diner.pos.y-y)<active.diner.size*2.3)target=active.diner
    if(!canEat(target,t))target=null
    if(target!==active.diner)Object.assign(active,{diner:target,lockX:x,lockY:y})
    if(!target)return
    const mouth=target.head.localToWorld(new T.Vector3(0,-.46,.74))
    const box=canvas.getBoundingClientRect()
    return {x:box.left+mouth.x*box.width/W,y:box.top+(H-mouth.y)*box.height/H,
      scale:T.MathUtils.clamp(target.size*box.height/H/48,.5,.95)}
  },
  finish(cancel){
    if(!active?.wheat)return
    const h=active.diner
    active=null
    if(cancel||!meadow.feed(h,t))return
    h.react()
    affection(h)
    audio.crunch?.(h.pos.x/W)
  }
})
function follow(x,y){
  Object.assign(cursor,{x,y,at:t})
}
function take(x,y){
  follow(x,y)
  if(active)return
  active=tricks.hit(x,y,t)
  if(active)return
  if(wolf.grab(x,y)){
    active={wolf:true,x,y}
    return
  }
  const fly=wind.grab(x,y)
  if(fly){
    const owner=herd.find(h=>h.visit?.insect===fly.j)
    if(owner)meadow.halt(owner)
    active={fly,x,y,start:t}
    return
  }
  const lamb=pickSheep(x,y)
  if(lamb){
    meadow.halt(lamb)
    lamb.react()
    active={lamb,x,y,sx:x,sy:y,start:t,scale:lamb.size,lifted:false,travel:0,twist:0,lastX:x,lastY:y,trail:[{x,y}]}
  }else if(overCloud(x,y)){
    active={cloud:true,x,y,sx:x,sy:y,start:t,travel:0}
  }
}
function move(x,y){
  if(!active||active.drop!=null)return
  const a=active
  if(a.fly)offerButterfly(a,x,y)
  if(a.star)a.target=pickSheep(x,y)
  if(a.cloud){
    a.travel+=Math.hypot(x-a.x,y-a.y)
    if(a.detached==null&&!a.rain&&y<665&&a.travel-Math.hypot(x-a.sx,y-a.sy)>120){
      a.rain=true
      climateSystem.shower()
    }
    if(a.rain&&!a.storm&&a.travel-Math.hypot(x-a.sx,y-a.sy)>680&&t-a.start<4){
      a.storm=true
      tricks.shake(t)
    }
    if(!a.rain&&a.detached==null&&y>665&&y-a.sy>110){
      a.detached=t
      burst(x,y,12,23)
    }
  }
  if(a.lamb&&!a.lifted){
    const radius=Math.max(48,a.lamb.size)
    Object.assign(stroke,{x,y:H-y,r:radius*.63,pressure:1})
    const dx=x-a.sx,dy=y-a.sy,distance=Math.hypot(dx,dy)
    a.travel+=Math.hypot(x-a.x,y-a.y)
    // Keep a short tail of the stroke. Pointerup often repeats the last
    // point, and a tiny wobble just before release should not reverse it.
    if(x!==a.x||y!==a.y){
      a.trail.push({x,y})
      while(a.trail.length>2){
        const p=a.trail[1]
        if(Math.hypot(x-p.x,y-p.y)<22&&a.trail.length<24)break
        a.trail.shift()
      }
    }
    // Accumulate signed turning of the stroke. A back-and-forth rub
    // reverses direction without enclosing a loop.
    const vx=x-a.lastX,vy=y-a.lastY
    if(Math.hypot(vx,vy)>8){
      if(a.vx!=null){
        const turn=Math.atan2(a.vx*vy-a.vy*vx,a.vx*vx+a.vy*vy)
        if(Math.abs(turn)<2.42)a.twist+=turn
      }
      a.vx=vx;a.vy=vy;a.lastX=x;a.lastY=y
      if(Math.abs(a.twist)>3.4&&a.travel>radius*1.45)a.spinning=true
      if(a.spinning)a.lamb.spin=-a.twist
    }
    // Short strokes on the fleece tickle. A deliberate pull lifts the lamb.
    if(a.spinning){a.lamb.grazing=0}
    else if(Math.abs(dy)>(a.rubbing?1.55:.95)*radius||distance>(a.rubbing?2.6:1.88)*radius){
      a.lifted=true
      a.liftAt=t
      a.facing=T.MathUtils.clamp(a.lamb.angle,-.52,.52)
    }else if(a.travel-distance>12||Math.abs(dx)>.36*radius){
      if(a.travel-distance>12)a.rubbing=true
      a.lamb.tickle()
    }
  }
  if(a.lifted){
    tricks.paint(a,x,y,t)
    const target=pickSheep(x,y,a.lamb)
    if(target&&target!==a.friend){
      meadow.halt(target)
      target.react()
    }
    a.friend=target
  }
  Object.assign(a,{x,y})
}
function drop(cancel=false){
  const a=active
  if(!a||a.drop!=null)return
  if(a.wolf){
    wolf.drop(!cancel&&overCloud(a.x,a.y),a.x,a.y)
    active=null
    return
  }
  if(a.dream||a.star){
    if(a.star)tricks.release(!cancel&&a.target,t)
    active=null
    return
  }
  if(a.fly){
    if(!cancel&&a.target){
      meadow.perch(a.target,a.fly.j,a.fly.insect.position.clone())
    }
    active=null
    return
  }
  if(a.lamb){
    if(cancel)a.lamb.spin=0
    if(!a.lifted){
      const h=a.lamb
      if(!cancel&&a.spinning){
        const dx=a.x-a.trail[0].x,dy=a.y-a.trail[0].y
        if(Math.hypot(dx,dy)>6)meadow.bowl(h,dx,dy)
        else meadow.bowl(h,a.vx,a.vy)
        audio.landing?.(a.x/W,h.size)
        burst(h.pos.x,h.pos.y+h.size,9,17)
      }else if(!cancel&&a.travel<26&&t-a.start<.56){
        const length=audio.sing?.(a.x/W,h)
        if(length)h.voiceUntil=t+length
        h.react()
        h.grazing=0
      }
      active=null
      return
    }
    if(!cancel&&a.friend&&!a.friend.walk){
      a.lamb.flight=0
      const size=meadow.projected(a.lamb,a.friend.pos.x,a.friend.pos.y)
      greet(a.lamb,a.friend,{size,position:new T.Vector3(a.x,H-a.y-size,695)})
      active=null
      return
    }
    a.merge=!cancel&&overCloud(a.x,a.y)
    if(!cancel&&!a.merge&&onGrass(a.x,a.y)){
      a.spot=meadow.placement(a.lamb,a.x,a.y,true)
    }
    const root=a.lamb.root
    a.fromX=root.position.x
    a.fromY=H-root.position.y-root.scale.x
    a.drop=t
    if(a.merge){
      audio.cloud?.(a.x/W,a.lamb.size)
      burst(a.x,a.y,24,34)
    }
    return
  }
  if(cancel||(a.detached==null&&(a.travel>20||t-a.start>.32))||a.y<665&&a.detached!=null){
    active=null;puff.visible=false;return
  }
  if(a.detached==null)a.detached=t
  const {x,y}=a,auto=y<980
  const target=meadow.landing(Math.max(96,Math.min(W-96,x)),auto?1460:Math.min(1510,Math.max(1060+x*941/W*.17,y+82)))
  if(!target){
    burst(x,y,18,32)
    active=null
    puff.visible=false
    return
  }
  const distance=Math.hypot(target.tx-x,target.ty-target.size-y)
  Object.assign(a,{...target,drop:t,duration:auto?1.12:Math.min(.72,.25+distance/930)})
}
let pointer=null
canvas.onpointerdown=e=>{
  if(pointer!==null||active||e.button!==0)return
  take(...point(e))
  if(active){pointer=e.pointerId;canvas.setPointerCapture(pointer)}
}
canvas.onpointermove=e=>{
  const [x,y]=point(e)
  follow(x,y)
  if(e.pointerId===pointer)move(x,y)
}
canvas.onpointerup=e=>{
  if(e.pointerId!==pointer)return
  move(...point(e));pointer=null;drop()
}
canvas.onlostpointercapture=canvas.onpointercancel=e=>{
  if(e.pointerId===pointer){pointer=null;drop(true)}
}
// Keep the projected shadow on the field while the wool floats above it.
const guide=glow(scene,0x172405,1,1,0)
guide.visible=false
function onGrass(x,y){return y>=966+112*x/W}
function heldSize(a){
  const {lamb,x,y}=a
  const depth=meadow.projected(lamb,x,Math.min(y,1520))
  const skySize=68*Math.min(1.36,Math.sqrt(W/941))*lamb.stature
  // Keep the sheep easy to see when lifting it above the horizon.
  return T.MathUtils.lerp(skySize,depth,smooth((y-740)/265))
}
function carrySheep(a,dt){
  if(!a.lifted)return
  const {lamb,merge,spot}=a,{root}=lamb
  const mix=T.MathUtils.lerp
  const released=a.drop!=null
  const progress=released?smooth((t-a.drop)/(merge?.69:spot?.38:.52)):0
  const dissolve=merge?smooth(progress*1.55):0
  const amount=merge?1:1-progress
  const target=spot??lamb.pos
  // Let the face turn towards the viewer as the sheep comes closer.
  lamb.angle=mix(lamb.angle,a.facing,1-Math.exp(-dt*6))
  const preview=released?spot:!a.friend&&onGrass(a.x,a.y)&&meadow.placement(lamb,a.x,a.y)
  let x,y,scale
  if(!released){
    const lift=smooth((t-a.liftAt)/.15)
    const desired=heldSize(a)
    const settled=preview?mix(desired,preview.size,.74):desired
    a.scale+=(settled-a.scale)*(1-Math.exp(-dt*21))
    scale=a.scale
    x=mix(lamb.pos.x,a.x,lift)
    y=mix(lamb.pos.y,Math.min(a.y,1520-scale)-.34*scale,lift)
  }else{
    scale=merge?a.scale:mix(a.scale,target.size,progress)
    x=merge?a.x:mix(a.fromX,target.x,progress)
    y=merge?a.y-45*progress:mix(a.fromY,target.y,progress)-Math.sin(progress*Math.PI)*(spot?.28*scale:58)
  }
  if(preview){
    const foot=H-preview.y-preview.size
    const ease=1-Math.exp(-dt*24)
    if(!a.shadow)a.shadow=new T.Vector2(preview.x,foot)
    a.shadow.x=mix(a.shadow.x,preview.x,ease)
    a.shadow.y=mix(a.shadow.y,foot,ease)
    guide.visible=true
    guide.position.set(a.shadow.x,a.shadow.y,preview.y+preview.size-1101)
    guide.scale.set(preview.size*(3.72-.3*progress),preview.size*.74,1)
    guide.material.opacity=(.49+.25*progress)*(1-climateState.night*.55)
  }
  const visibleScale=scale*(1-.97*dissolve)
  root.position.set(x,H-y-visibleScale,785)
  root.scale.setScalar(visibleScale)
  lamb.flight=amount
  lamb.fold=dissolve
  if(merge||overCloud(a.x,a.y)){
    const h=weather.halo
    h.visible=true
    h.position.set(x,H-y,920)
    h.scale.setScalar(scale*(3.4+1.9*progress))
    h.material.opacity=merge?(.22+.78*dissolve)*(1-smooth((progress-.64)/.36)):.22
  }
  if(progress<1)return
  guide.visible=false
  if(merge){
    removeSheep(lamb)
    burst(x,y,14,20)
  }else{
    if(spot){
      meadow.settle(lamb,spot)
      lamb.landed=t
      lamb.rest=a.facing
      audio.landing?.(spot.x/W,spot.size)
    }
    lamb.flight=0
    lamb.react()
    impactAt=t
    U.impact.value.set(target.x,H-target.y-target.size,0)
  }
  active=null
}
function draw(now){
t=now;U.time.value=t
const dt=lastTime===null?0:Math.min(.25,Math.max(0,t-lastTime))
lastTime=t
climateSystem.step(dt)
tricks.update(t,herd,climateState,active)
const playingBeat=audio.beat()??(climateState.festival?t*2.5:null)
climateState.dancing=playingBeat!==null
if(climateState.dancing)beat=playingBeat
danceMix=T.MathUtils.damp(danceMix,Number(climateState.dancing),9,dt)
if(!climateState.dancing&&danceMix<.002)danceMix=0
U.party.value.x=danceMix*climateState.night
U.party.value.y=beat
U.pixel.value=canvas.width/W
stroke.pressure*=Math.exp(-dt*4.6)
comb(stroke.x,stroke.y,stroke.r,stroke.pressure,t,climateState.tilt)
animateHugs()
climateState.flies=wind.butterflies.map(({insect:{position:p}})=>({x:p.x,y:H-p.y}))
climateState.onHug=greet
climateState.partner=active?.friend
meadow.tick(dt,t,active?.lamb??active?.target,removeSheep,!!active?.fly||!!active?.wheat,climateState)
for(const h of herd){
  if(!h.baby)continue
  if(climateState.night>.52)h.sawNight=true
  // A direct switch to day also ends the night, without a dawn phase.
  if(h.sawNight&&climateState.night<.48)h.readyToGrow=true
  if(h.readyToGrow&&!active&&meadow.grow(h)){
    h.grew=t
    h.react()
    tricks.poof(h,t)
  }
}
food.update(herd.some(h=>canEat(h,t)))
let a=active
weather.halo.visible=false
guide.visible=false
if(a?.lamb)carrySheep(a,dt)
else if(a?.cloud&&a.detached!=null){
  puff.visible=true
  let {x,y}=a
  const k=a.drop!=null?smooth((t-a.drop)/a.duration):0
  if(a.drop!=null){
    x+=(a.tx-x)*k
    y+=(a.ty-a.size*.72-y)*k
  }
  puff.position.set(x,H-y,760)
  puff.rotation.y=t*1.7
  puff.scale.setScalar((39+Math.max(0,y-940)*.129)*smooth((t-a.detached)*7))
  const h=weather.halo
  h.visible=true
  h.position.set(x,H-y,865)
  h.scale.setScalar(puff.scale.x*3.6)
  h.material.opacity=.96*(1-k)
  if(k>=1){
    impactAt=t
    U.impact.value.set(x,H-a.ty,0)
    herd.forEach(h=>h.react())
    meadow.release()
    sheep(x,a.ty,a.size,x>W/2?-.32:.32,t)
    audio.landing?.(x/W,a.size)
    burst(x,a.ty-a.size,32,42)
    puff.visible=false
    active=null
  }
}
else weather.halo.visible=false
particles=particles.filter(p=>{let z=(t-p.start)/p.life;p.dot.position.set(p.x+p.dx*z,H-p.y-p.dy*z-42*z*z,890);p.dot.material.opacity=1-z;if(z<1)return true;scene.remove(p.dot);p.dot.material.dispose()})
animateHearts();U.impact.value.z=t-impactAt;weather.step(t,active,dt);herd.forEach(h=>h.update());nuzzle()
wolf.update(t,dt,climateState,active,overCloud)
danceNotes(herd,beat,danceMix);wind.step(t,meadow.time,herd,active);render()}
function resize(){
  const view=canvas.getBoundingClientRect()
  const next=Math.max(941,Math.round(H*view.width/view.height))
  if(next!==W){
    // Cancel transitory gestures while the layout is being remapped.
    food.cancel()
    pointer=null
    active=null
    puff.visible=false
    hugs.length=0
    for(const h of herd){
      if(h.toss)continue
      h.flight=h.fold=h.spin=0
      h.hug=null
    }
    W=U.span.value=cam.right=next
    cam.updateProjectionMatrix()
    meadow.resize(W)
    wolf.resize(W)
    for(const h of herd)h.update()
    for(const fly of wind.butterflies)fly.last=null
  }
  const k=Math.min(devicePixelRatio*view.height/H,Math.sqrt(2000000/(W*H)),1.12)
  if(canvas.width!==Math.floor(W*k)||canvas.height!==Math.floor(H*k))R.setSize(W*k,H*k,false)
}
resize()
window.addEventListener('resize',resize)
new ResizeObserver(resize).observe(canvas)
if(location.hash=="#film")window.frame=n=>{t=n/30;if(n>=32&&n<33.25)take(410,470);if(n>=32&&n<=96){let u=smooth((n-32)/64);move(410+110*Math.sin(6*u)+20*u,470+905*u)}if(n>=96&&n<97.25)drop()
if(n>=187.5&&n<188.75)take(herd.at(-1).pos.x,herd.at(-1).pos.y)
if(n>=187.5&&n<=255){
 const u=smooth((n-187.5)/67.5)
 move(399+89*u-76*Math.sin(u*6.28),1340-937*u)
}
if(n>=255&&n<256.25)drop()
draw(t)}

async function start(){
  // Reuse the decoded images for WebGL, including in the offline build.
  await Promise.all([landscape.decode(),vapor.decode()])
  U.tex.value.needsUpdate=true
  const first=await new Promise(requestAnimationFrame)
  draw(location.hash==='#film'?0:first*.001)
  // Give the browser a frame to present the fully textured scene.
  await new Promise(requestAnimationFrame)
  const loader=document.getElementById('loading')
  window.removeEventListener('error',loadFailed)
  if(location.hash!=='#film')requestAnimationFrame(function loop(ms){
    draw(ms*.001)
    requestAnimationFrame(loop)
  })
  if(loader.animate&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
    await loader.animate([{opacity:1},{opacity:0}],{duration:380,easing:'ease-out',fill:'forwards'}).finished
  }
  loader.remove()
  game.inert=false
}
start().catch(error=>{console.error(error);loadFailed()})
