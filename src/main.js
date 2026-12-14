import {pasture} from './pasture.mjs'
import {soundControls} from "./sound.js"
import {breeze} from './breeze'
import {sky} from './sky'
import {field,lens} from './field'
import * as T from 'three'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
const W=941,H=1672,R=new T.WebGLRenderer({antialias:false,preserveDrawingBuffer:true}),canvas=R.domElement
document.body.append(canvas)
const audio=soundControls(canvas)
const scene=new T.Scene,cam=new T.OrthographicCamera(0,W,H,0,1,4000)
cam.position.z=2000
function resize(){let k=Math.min(1.12,devicePixelRatio*canvas.clientHeight/H);R.setSize(W*k,H*k,false)}
onresize=resize;resize()
document.body.style.setProperty('--pic','url("'+document.images[0].src+'")')
canvas.setAttribute('aria-label','Перетащите бабочку на нос овечки. Подёргайте облако или потяните его кусочек на траву или верните овечку в облако. Потрите шерсть, чтобы пощекотать овечку.')
let U={tex:{value:new T.TextureLoader().load(document.images[0].src)},time:{value:0},impact:{value:new T.Vector3(0,0,10)}}
const weather=sky(scene,U),render=lens(R,cam,scene)
scene.add(new T.HemisphereLight(0xfffaff,0xa0a2da,1.85))
function light(c,i,x,y,z){let l=new T.DirectionalLight(c,i);l.position.set(x,y,z);scene.add(l)}
light(0xffe5ba,2.25,-4,5,1);light(0xfffadc,3,-2,3,-4);light(0xb6cdff,.6,3,2,1)
let seed=39;function rand(){return (seed=seed*16807%2147483647)/2147483647}
function group(p){let g=new T.Group;p.add(g);return g}
let sphere=new T.SphereGeometry(1,12,9),mats={}
function ball(p,c,x,y,z,w,h=w,d=w,geo=sphere){
let m=new T.Mesh(geo,mats[c]??=new T.MeshStandardMaterial({color:c,roughness:.84}));p.add(m);m.position.set(x,y,z);m.scale.set(w,h,d);return m}
field(scene,U,rand)
seed=48
// Curled fleece with broad soft ridges and a fine halo of short fibres.
function fleeceGeo(n){
let g=new T.SphereGeometry(1,n,n/2),p=g.attributes.position,v=new T.Vector3()
for(let i=0;i<p.count;i++){
v.fromBufferAttribute(p,i)
let {x,y,z}=v,f=Math.sin(x*11+z*3)*Math.cos(y*10+z*6)+Math.cos(z*13-y*4)*Math.sin(x*6+y*9)
let b=Math.cos(28*x-15*y)*Math.cos(24*y+9*z)*Math.sin(21*z+15*x)
v.multiplyScalar(1+.054*f+.016*b+.009*Math.sin(x*51+y*27)*Math.cos(z*55-y*21))
p.setXYZ(i,v.x,v.y,v.z)}
g.computeVertexNormals()
let norm=g.attributes.normal
for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).normalize().lerp(new T.Vector3().fromBufferAttribute(norm,i),.56).normalize();norm.setXYZ(i,v.x,v.y,v.z)}
return g}
let wool=fleeceGeo(116),small=fleeceGeo(48),cream=0xfff5e6,dark=0x543746
function coat(parent,w,h,d,large=true){
let m=ball(parent,cream,0,0,0,w,h,d,large?wool:small)
m.material.onBeforeCompile=s=>{
s.vertexShader='varying vec3 local;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nlocal=position;')
s.fragmentShader='varying vec3 local;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
float grain=fract(sin(dot(floor(local*133.),vec3(2.3,63.1,8.63)))*6352.);
float fiber=pow(1.-max(0.,dot(normal,normalize(vViewPosition))),3.);
float shade=1.-smoothstep(-.93,.5,local.y);
outgoingLight*=mix(vec3(1.08,1.04,1.),vec3(.68,.69,.87),shade)*(.9+.14*grain);
outgoingLight+=fiber*vec3(.31,.205,.15)+vec3(.065,.039,.031);
#include <opaque_fragment>`)}
if(large){
let g=new T.BufferGeometry(),v=[],p=wool.attributes.position
for(let i=0;i<3800;i++){
let j=117+Math.floor(rand()*(p.count-234)),a=new T.Vector3().fromBufferAttribute(p,j),b=a.clone().multiplyScalar(1.014+rand()*.038)
v.push(...a.toArray(),b.x+rand()*.02,b.y+.01,b.z)}
g.setAttribute('position',new T.Float32BufferAttribute(v,3))
m.add(new T.LineSegments(g,new T.LineBasicMaterial({color:0xffefdf,transparent:true,opacity:.12,depthWrite:false})))}
return m}
let pad=document.createElement('canvas');pad.width=pad.height=128;let ctx=pad.getContext('2d'),grad=ctx.createRadialGradient(64,64,0,64,64,64)
for(let [n,a] of [[0,1],[.45,.65],[1,0]])grad.addColorStop(n,'rgba(255,255,255,'+a+')')
ctx.fillStyle=grad;ctx.fillRect(0,0,128,128)
let soft=new T.CanvasTexture(pad)
function glow(p,c,w,h,o){let m=new T.Sprite(new T.SpriteMaterial({map:soft,color:c,transparent:true,opacity:o,depthWrite:false}));p.add(m);m.scale.set(w,h,1);return m}
let herd=[],t=0,impactAt=-12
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
function sheep(x,y,size,angle,born=-50){
let root=group(scene),body=group(root),head=group(body),legs=[],eyes=[],pupils=[],ears=[],brows=[]
root.position.set(x,H-y,y-1100);root.scale.setScalar(size)
let shadow=glow(root,0x152204,3.68,.72,.75);shadow.position.set(.23,.015,-1.1)
let contact=glow(root,0x132305,2,.4,.8);contact.position.set(0,0,-.51)
let fleece=coat(body,.92,.85,1.07,size>58)
let tail=coat(body,.235,.225,.24,false);tail.position.set(0,.09,-1.02)
for(let side of [-1,1]){
for(let j of [-1,1]){
let leg=group(body);leg.position.set(j*.37,-.51,side*.41)
ball(leg,dark,0,-.24,0,.109,.332,.108)
ball(leg,0x352433,0,-.465,.02,.115,.12,.136)
legs.push(leg)}
let ear=group(head);ear.position.set(side*.292,.12,.015);ears.push(ear)
ball(ear,dark,side*.216,0,0,.29,.132,.11)
ball(ear,0xe28e83,side*.241,-.005,.043,.214,.092,.085)
let eye=group(head);eye.position.set(.181*side,.042,.332);eye.rotation.y=.32*side;eyes.push(eye)
ball(eye,0x321d2d,0,.008,0,.126,.161,.083)
ball(eye,0xfff4dc,0,0,.013,.12,.149,.079)
const pupil=group(eye);pupils.push(pupil)
let iris=ball(pupil,0x854322,-.014*side,-.002,.058,.101,.126,.065)
ball(pupil,0x190f22,-.017*side,.005,.077,.088,.111,.065)
ball(pupil,0xffffff,-.048,.056,.139,.033)
ball(pupil,0xffecd1,.022,-.047,.136,.013)
let brow=ball(head,0x311f27,side*.2,.226,.297,.084,.025,.034);brows.push(brow)
ball(head,0xb66056,.268*side,-.109,.29,.068,.032,.035)
}
ball(head,dark,0,0,0,.438,.453,.396,new T.SphereGeometry(1,24,18))
ball(head,0xba7867,0,-.198,.284,.288,.189,.211)
const nose=ball(head,0x38202a,0,-.148,.487,.081,.046,.039)
const mouth=new T.CatmullRomCurve3([[-.101,-.246,.474],[0,-.284,.476],[.101,-.246,.474]].map(a=>new T.Vector3(...a)))
const sprigs=group(head)
sprigs.position.set(-.06,-.277,.487)
for(const side of [-1,1]){
  const leaf=ball(sprigs,side>0?0x9fcc35:0x599a24,side*.116,.006,.012,.134,.023,.012)
  leaf.rotation.z=.12+side*.21
}
const smile=ball(head,0x482531,0,0,0,1,1,1,new T.TubeGeometry(mouth,10,.012,5))
const giggle=group(head)
giggle.position.set(0,-.274,.476)
ball(giggle,0x481a2b,0,0,0,.12,.078,.024)
ball(giggle,0xff8591,0,-.035,.018,.077,.029,.012)
const lids=eyes.map(eye=>{
  const arc=new T.CatmullRomCurve3([[-.093,-.02,0],[0,.036,.018],[.093,-.02,0]].map(a=>new T.Vector3(...a)))
  const lid=ball(head,0x261122,0,0,0,1,1,1,new T.TubeGeometry(arc,10,.021,6))
  lid.position.copy(eye.position);lid.position.z+=.055
  lid.rotation.y=eye.rotation.y
  return lid
})
for(let i=-1;i<=1;i++){
let lock=coat(head,.205,i?.16:.195,.206,false);lock.position.set(.203*i,.366-Math.abs(i)*.022,.121+(.1*i))}
let phase=rand()*6.28,curious=-10,hero=born>=0
herd.push({...meadow.create(x,y,size,angle,born),root,body,head,nose,size,born,walk:null,tickled:-10,voiceUntil:-10,lastHearts:-10,
tickle(){
  this.react()
  this.tickled=t
  const duration=audio.bleat(this.root.position.x/W,this.size)
  if(duration)this.voiceUntil=t+duration
  if(t-this.lastHearts>.76){this.lastHearts=t;affection(this)}
},flight:0,fold:0,react(){curious=t},update(){
if(!this.flight){
  root.position.set(this.pos.x,H-this.pos.y-size,this.pos.y+size-1100)
}
nose.scale.set(.081,.046,.039)
giggle.scale.set(1,1,1)
pupils.forEach(p=>p.position.set(0,0,0))
angle=this.angle
let age=t-born,f=smooth(age/.42),jump=Math.sin(Math.PI*smooth((age-.08)/.71)),q=phase+t*.93
let look=Math.max(1-smooth((t-curious-1.15)/.7),hero?1-smooth((age-3.6)/1.1):0,this.leap?smooth((meadow.time-this.leap.start)/.19):active?.lamb===this?1:0)
let graze=this.grazing*(1-look)*(.97+.03*Math.sin(5*q))
let chew=Math.sin(13*t+phase)
body.position.y=.71+.31*f+jump*.57+.016*Math.sin(3*q)
body.scale.y=1-.27*Math.sin(f*Math.PI)+jump*.12-.077*Math.exp(-Math.pow((age-.81)*16,2))
body.rotation.y=angle+.09*Math.sin(q)
head.position.set(.06*Math.sin(3*q)*graze,.246-.908*graze+.045*chew*graze,1.085+.108*graze)
giggle.position.y=-.274-.02*chew*graze
smile.position.y=graze*.017*chew
const bite=graze*(.5+.5*Math.sin(q*3.8))
sprigs.visible=bite>.16
sprigs.scale.setScalar(bite)
sprigs.position.y=-.277+smile.position.y
sprigs.rotation.z=.23*chew
head.rotation.set(.045+.96*graze-.09*look+.036*chew*graze,-angle*.43*look+.24*Math.cos(q),.112*Math.sin(q*2)+look*.16)
head.scale.setScalar(.001+f*(1.16+.09*look)+jump*.06)
tail.rotation.x=Math.sin(t*6+phase)*.46
legs.forEach((l,i)=>{l.scale.y=f;l.rotation.x=(i<2?1:-1)*jump*.72;l.rotation.z=(i%2?1:-1)*jump*.48})
eyes.forEach(e=>e.scale.y=1-.965*Math.pow(Math.max(0,Math.cos(2*q)),158))
ears.forEach((e,i)=>{e.rotation.z=(i?1:-1)*(-.38+.088*Math.sin(4*q)+jump*.81+.27*look+.155*Math.sin(16*t)*Math.pow(Math.sin(q),8));brows[i].rotation.z=(i?1:-1)*(-.12+Math.sin(q*2)*.18)})
fleece.scale.x=.77+.15*f+.08*Math.sin(f*3.14);shadow.material.opacity=.78-jump*.43
const {flight,fold}=this
shadow.visible=contact.visible=flight===0
if(flight){
  body.rotation.z=.1*flight*Math.sin(q*4)
  legs.forEach((leg,i)=>{
    leg.rotation.x+=flight*.5*Math.sin(10*t+i*2.4)
    leg.scale.y*=1-fold
  })
  head.scale.multiplyScalar(1-fold)
  head.position.multiplyScalar(1-fold)
  tail.scale.setScalar(.23*(1-fold))
}else body.rotation.z=0
const laugh=(1-smooth((t-this.tickled-.46)/.51))*(1-flight)
const beat=Math.sin(24*t+phase)
const hop=laugh*Math.pow(.5+.5*Math.sin(15*t+phase),2)
const closed=laugh>.38||(!!this.leap&&meadow.time-this.leap.start>.3&&meadow.time-this.leap.start<.69)
eyes.forEach(e=>e.visible=!closed)
lids.forEach(e=>e.visible=closed)
const calling=smooth((this.voiceUntil-t)/.24)*(1-flight)
smile.visible=!closed&&!calling
giggle.visible=closed||!!calling
if(calling)giggle.scale.set(.8,.85*calling,1)
if(laugh){
  giggle.scale.y=.84+.19*beat
  body.position.y+=hop*.31
  body.scale.y*=1+(.06*beat-.04)*laugh
  body.rotation.z+=.105*beat*laugh
  head.rotation.x-=laugh*(.25+.1*beat)
  head.rotation.z+=.17*laugh*Math.sin(17*t+phase)
  ears.forEach((ear,i)=>ear.rotation.z+=(i?1:-1)*laugh*(.42+.32*beat))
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
    leg.rotation.x+=air*(i<2?-1:1)*(.88+.32*Math.cos(2*Math.PI*u))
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
  nose.scale.set(.081,.046,.039).multiplyScalar(1+perch*(.16*Math.sin(35*t)+.34*inhale))
  pupils.forEach((p,i)=>p.position.set((i?-1:1)*.035*perch,-.047*perch+.026*watch,0))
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
}})
}
function removeSheep(lamb){
  herd.splice(herd.indexOf(lamb),1)
  scene.remove(lamb.root)
  lamb.root.traverse(m=>{
    if(m.isSprite||m.isLineSegments)m.material.dispose()
    if(m.isLineSegments||m.geometry?.type==='TubeGeometry')m.geometry.dispose()
  })
}
function smooth(x){x=Math.min(1,Math.max(0,x));return x*x*(3-2*x)}
;[[95,1042,24,1.8],[297,1093,34,-1],[627,1141,27,2.7],[811,1178,34,-1.2],[449,1213,47,1.12],[151,1316,82,.76],[685,1420,92,-.86]].forEach(a=>sheep(...a))
const puff=group(scene);coat(puff,1,1,1);glow(puff,0xfffaff,3.6,3.6,.6)
puff.visible=false
const wind=breeze(scene,glow,rand)
let active=null,particles=[]
function burst(x,y,n,s,dir=0){
for(let i=0;i<n;i++){let dot=glow(scene,0xfffbe1,s*rand()+6,s*.6,1),a=rand()*6.28
particles.push({dot,x,y,dx:dir?dir*s*(2+rand()*4):Math.cos(a)*s*3*rand(),dy:dir?s*(rand()*4-1):(Math.sin(a)-.6)*s*2,start:t,life:.45+rand()*.65})}}
function point(e){let b=canvas.getBoundingClientRect();return [(e.clientX-b.left)*W/b.width,(e.clientY-b.top)*H/b.height]}
function overCloud(x,y){
  return weather.cores.some(({s})=>Math.hypot((x-s.position.x)/s.scale.x,(H-y-s.position.y)/s.scale.y)<.44)
}
function pickSheep(x,y){
  const center=new T.Vector3()
  let nearest=null,best=-Infinity
  // Make even a distant lamb easy to pick up with a fingertip.
  for(const lamb of herd){
    if(lamb.walk)continue
    for(const part of [lamb.body,lamb.head]){
      part.getWorldPosition(center)
      const d=Math.hypot(center.x-x,center.y-H+y)
      const radius=Math.max(45,lamb.size*(part===lamb.body?1.12:.84))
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
    if(h.walk||t-h.born<.45)continue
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
function take(x,y){
  if(active)return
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
    active={lamb,x,y,sx:x,sy:y,start:t,home:lamb.root.position.clone(),lifted:false,travel:0}
  }else if(overCloud(x,y)){
    active={cloud:true,x,y,sx:x,sy:y,start:t,travel:0}
  }
}
function move(x,y){
  if(!active||active.drop!=null)return
  const a=active
  if(a.fly)offerButterfly(a,x,y)
  if(a.cloud){
    a.travel+=Math.hypot(x-a.x,y-a.y)
    if(a.detached==null&&y>665&&y-a.sy>110){
      a.detached=t
      burst(x,y,12,23)
    }
  }
  if(a.lamb&&!a.lifted){
    const radius=Math.max(48,a.lamb.size)
    const dx=x-a.sx,dy=y-a.sy,distance=Math.hypot(dx,dy)
    a.travel+=Math.hypot(x-a.x,y-a.y)
    // Short strokes on the fleece tickle. A deliberate pull lifts the lamb.
    if(dy<-(a.rubbing?1.55:.95)*radius||distance>(a.rubbing?2.6:1.88)*radius){
      a.lifted=true
    }else if(a.travel-distance>12||Math.abs(dx)>.36*radius){
      if(a.travel-distance>12)a.rubbing=true
      a.lamb.tickle()
    }
  }
  Object.assign(a,{x,y})
}
function drop(cancel=false){
  const a=active
  if(!a||a.drop!=null)return
  if(a.fly){
    if(!cancel&&a.target){
      meadow.perch(a.target,a.fly.j,a.fly.insect.position.clone())
    }
    active=null
    return
  }
  if(a.lamb){
    if(!a.lifted){active=null;return}
    a.merge=!cancel&&overCloud(a.x,a.y)
    a.drop=t
    if(a.merge)burst(a.x,a.y,24,34)
    return
  }
  if(cancel||(a.detached==null&&(a.travel>20||t-a.start>.32))||a.y<665&&a.detached!=null){
    active=null;puff.visible=false;return
  }
  if(a.detached==null)a.detached=t
  const {x,y}=a,auto=y<980
  const target=meadow.landing(Math.max(96,Math.min(845,x)),auto?1460:Math.min(1510,Math.max(1060+x*.17,y+82)))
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
canvas.onpointermove=e=>{if(e.pointerId===pointer)move(...point(e))}
canvas.onpointerup=e=>{
  if(e.pointerId!==pointer)return
  move(...point(e));pointer=null;drop()
}
canvas.onlostpointercapture=canvas.onpointercancel=e=>{
  if(e.pointerId===pointer){pointer=null;drop(true)}
}
function returnToSky(a){
  if(!a.lifted)return
  const {lamb,home,merge}=a,{root,size}=lamb
  const k=a.drop==null?0:smooth((t-a.drop)/(merge?.69:.52))
  const carry=merge?1:1-k
  const mix=T.MathUtils.lerp
  const x=mix(home.x,a.x,carry)
  const y=mix(H-home.y-size,a.y,carry)-(merge?45*k:Math.sin(k*Math.PI)*58)
  const scale=mix(size,Math.min(89,Math.max(64,size)),carry)
  const ready=merge||overCloud(x,y)
  const dissolve=merge?smooth(k*1.55):0
  root.position.set(x,H-y-scale,695)
  root.scale.setScalar(scale*(1-.97*dissolve))
  root.position.y+=scale*.97*dissolve
  lamb.flight=carry
  lamb.fold=dissolve
  if(ready){
    const h=weather.halo
    h.visible=true
    h.position.set(x,H-y,920)
    h.scale.setScalar(scale*(3.4+1.9*k))
    h.material.opacity=merge?(.22+.78*dissolve)*(1-smooth((k-.64)/.36)):.22
  }
  if(k>=1){
    if(merge){
      removeSheep(lamb)
      burst(x,y,14,20)
    }else{
      root.position.copy(home)
      root.scale.setScalar(size)
      lamb.flight=0
      lamb.react()
      impactAt=t
      U.impact.value.set(home.x,home.y,0)
    }
    active=null
  }
}
function draw(now){
t=now;U.time.value=t
const dt=lastTime===null?0:Math.min(.25,Math.max(0,t-lastTime))
lastTime=t
meadow.tick(dt,t,active?.lamb??active?.target,removeSheep,!!active?.fly)
let a=active
weather.halo.visible=false
if(a?.lamb)returnToSky(a)
else if(a?.cloud&&a.detached!=null){
puff.visible=true
let {x,y,start,sx,sy}=a,k=a.drop!=null?smooth((t-a.drop)/a.duration):0
if(a.drop!=null){x+=(a.tx-x)*k;y+=(a.ty-a.size*.72-y)*k}
let size
weather.halo.visible=true
puff.position.set(x,H-y,760);puff.rotation.y=t*1.7
puff.scale.setScalar((39+Math.max(0,y-940)*.129)*smooth((t-a.detached)*7))
let h=weather.halo;h.position.set(x,H-y,865);h.scale.setScalar(puff.scale.x*3.6);h.material.opacity=.96*(1-k);if(k>=1){impactAt=t;U.impact.value.set(x,H-a.ty,0);herd.forEach(h=>h.react());size=a.size;meadow.release();sheep(x,a.ty,size,x>500?-.32:.32,t);burst(x,a.ty-size,32,42);puff.visible=false;active=null}}
else weather.halo.visible=false
particles=particles.filter(p=>{let z=(t-p.start)/p.life;p.dot.position.set(p.x+p.dx*z,H-p.y-p.dy*z-42*z*z,890);p.dot.material.opacity=1-z;if(z<1)return true;scene.remove(p.dot);p.dot.material.dispose()})
animateHearts();U.impact.value.z=t-impactAt;weather.step(t,active,dt);herd.forEach(h=>h.update());wind.step(t,meadow.time,herd,active);render()}
if(location.hash=="#film")window.frame=n=>{t=n/30;if(n>=32&&n<33.25)take(410,470);if(n>=32&&n<=96){let u=smooth((n-32)/64);move(410+110*Math.sin(6*u)+20*u,470+905*u)}if(n>=96&&n<97.25)drop()
if(n>=187.5&&n<188.75)take(herd.at(-1).pos.x,herd.at(-1).pos.y)
if(n>=187.5&&n<=255){
 const u=smooth((n-187.5)/67.5)
 move(399+89*u-76*Math.sin(u*6.28),1340-937*u)
}
if(n>=255&&n<256.25)drop()
draw(t)}
else requestAnimationFrame(function loop(ms){draw(ms*.001);requestAnimationFrame(loop)})
