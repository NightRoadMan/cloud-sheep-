import {breeze} from './breeze'
import {sky} from './sky'
import {field,lens} from './field'
import * as T from 'three'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
const W=941,H=1672,R=new T.WebGLRenderer({antialias:false,preserveDrawingBuffer:true}),canvas=R.domElement
document.body.append(canvas)
const scene=new T.Scene,cam=new T.OrthographicCamera(0,W,H,0,1,4000)
cam.position.z=2000
function resize(){let k=Math.min(1.12,devicePixelRatio*canvas.clientHeight/H);R.setSize(W*k,H*k,false)}
onresize=resize;resize()
document.body.style.setProperty('--pic','url("'+document.images[0].src+'")')
canvas.setAttribute('aria-label','Потяните кусочек облака на траву или верните овечку в облако')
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
function sheep(x,y,size,angle,born=-50){
let root=group(scene),body=group(root),head=group(body),legs=[],eyes=[],ears=[],brows=[]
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
let iris=ball(eye,0x854322,-.014*side,-.002,.058,.101,.126,.065)
ball(eye,0x190f22,-.017*side,.005,.077,.088,.111,.065)
ball(eye,0xffffff,-.048,.056,.139,.033)
ball(eye,0xffecd1,.022,-.047,.136,.013)
let brow=ball(head,0x311f27,side*.2,.226,.297,.084,.025,.034);brows.push(brow)
ball(head,0xb66056,.268*side,-.109,.29,.068,.032,.035)
}
ball(head,dark,0,0,0,.438,.453,.396,new T.SphereGeometry(1,24,18))
ball(head,0xba7867,0,-.198,.284,.288,.189,.211)
ball(head,0x38202a,0,-.148,.487,.081,.046,.039)
const mouth=new T.CatmullRomCurve3([[-.101,-.246,.474],[0,-.284,.476],[.101,-.246,.474]].map(a=>new T.Vector3(...a)))
ball(head,0x482531,0,0,0,1,1,1,new T.TubeGeometry(mouth,10,.012,5))
for(let i=-1;i<=1;i++){
let lock=coat(head,.205,i?.16:.195,.206,false);lock.position.set(.203*i,.366-Math.abs(i)*.022,.121+(.1*i))}
let phase=rand()*6.28,curious=-10,hero=born>=0
herd.push({root,body,head,size,flight:0,fold:0,react(){curious=t},update(){
let age=t-born,f=smooth(age/.42),jump=Math.sin(Math.PI*smooth((age-.08)/.71)),q=phase+t*.93
let look=Math.max(1-smooth((t-curious-1.15)/.7),hero?1-smooth((age-3.6)/1.1):0)
let graze=smooth((Math.sin(q)+.08)*1.7)*(1-look)
let chew=Math.sin(13*t+phase)
body.position.y=.71+.31*f+jump*.57+.016*Math.sin(3*q)
body.scale.y=1-.27*Math.sin(f*Math.PI)+jump*.12-.077*Math.exp(-Math.pow((age-.81)*16,2))
body.rotation.y=angle+.09*Math.sin(q)
head.position.set(0,.246-.887*graze+.027*chew*graze,1.085+.105*graze)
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
}})
if(herd.length>16)removeSheep(herd[0])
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
;[[95,1042,24,1.8],[297,1093,34,-1],[627,1141,27,2.7],[811,1178,34,-1.2],[449,1213,47,1.12],[151,1316,82,.76],[782,1361,92,-.86]].forEach(a=>sheep(...a))
const puff=group(scene);coat(puff,1,1,1);glow(puff,0xfffaff,3.6,3.6,.6)
puff.visible=false
const wind=breeze(scene,glow,rand)
let active=null,particles=[]
function burst(x,y,n,s){
for(let i=0;i<n;i++){let dot=glow(scene,0xfffbe1,s*rand()+6,s*.6,1),a=rand()*6.28
particles.push({dot,x,y,dx:Math.cos(a)*s*3*rand(),dy:(Math.sin(a)-.6)*s*2,start:t,life:.45+rand()*.65})}}
function point(e){let b=canvas.getBoundingClientRect();return [(e.clientX-b.left)*W/b.width,(e.clientY-b.top)*H/b.height]}
function overCloud(x,y){
  return weather.cores.some(({s})=>Math.hypot((x-s.position.x)/s.scale.x,(H-y-s.position.y)/s.scale.y)<.44)
}
function pickSheep(x,y){
  const center=new T.Vector3()
  let nearest=null,best=-Infinity
  // Make even a distant lamb easy to pick up with a fingertip.
  for(const lamb of herd){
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
function take(x,y){
  if(active)return
  const lamb=pickSheep(x,y)
  if(lamb){
    lamb.react()
    active={lamb,x,y,sx:x,sy:y,start:t,home:lamb.root.position.clone(),lifted:false}
  }else if(overCloud(x,y)){
    active={x,y,sx:x,sy:y,start:t}
    burst(x,y,15,25)
    puff.visible=true
  }
}
function move(x,y){
  if(!active||active.drop!=null)return
  Object.assign(active,{x,y})
  if(active.lamb&&Math.hypot(x-active.sx,y-active.sy)>12)active.lifted=true
}
function drop(cancel=false){
  const a=active
  if(!a||a.drop!=null)return
  if(a.lamb){
    if(!a.lifted){active=null;return}
    a.merge=!cancel&&overCloud(a.x,a.y)
    a.drop=t
    if(a.merge)burst(a.x,a.y,24,34)
    return
  }
  if(cancel){active=null;puff.visible=false;return}
  const {x,y}=a,auto=y<980
  Object.assign(a,{drop:t,tx:Math.max(101,Math.min(840,x)),ty:auto?1460:Math.min(1510,Math.max(1060+x*.17,y+82)),duration:auto?1.12:.25})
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
let a=active
weather.halo.visible=false
if(a?.lamb)returnToSky(a)
else if(a){
let {x,y,start,sx,sy}=a,k=a.drop!=null?smooth((t-a.drop)/a.duration):0
if(a.drop!=null){x+=(a.tx-x)*k;y+=(a.ty-(28+(a.ty-1020)*.205)*.72-y)*k}
let size
weather.halo.visible=true
puff.position.set(x,H-y,760);puff.rotation.y=t*1.7
puff.scale.setScalar((39+Math.max(0,y-940)*.129)*smooth((t-start)*6))
let h=weather.halo;h.position.set(x,H-y,865);h.scale.setScalar(puff.scale.x*3.6);h.material.opacity=.96*(1-k);if(k>=1){impactAt=t;U.impact.value.set(x,H-a.ty,0);herd.forEach(h=>h.react());size=28+(a.ty-1020)*.205;sheep(x,a.ty,size,x>500?-.32:.32,t);burst(x,a.ty-size,32,42);puff.visible=false;active=null}}
else weather.halo.visible=false
particles=particles.filter(p=>{let z=(t-p.start)/p.life;p.dot.position.set(p.x+p.dx*z,H-p.y-p.dy*z-42*z*z,890);p.dot.material.opacity=1-z;if(z<1)return true;scene.remove(p.dot);p.dot.material.dispose()})
wind(t);U.impact.value.z=t-impactAt;weather.step(t,active);herd.forEach(h=>h.update());render()}
if(location.hash=="#film")window.frame=n=>{t=n/30;if(n>=32&&n<33.25)take(410,470);if(n>=32&&n<=96){let u=smooth((n-32)/64);move(410+110*Math.sin(6*u)+20*u,470+905*u)}if(n>=96&&n<97.25)drop()
if(n>=187.5&&n<188.75)take(399,1340)
if(n>=187.5&&n<=255){
 const u=smooth((n-187.5)/67.5)
 move(399+89*u-76*Math.sin(u*6.28),1340-937*u)
}
if(n>=255&&n<256.25)drop()
draw(t)}
else requestAnimationFrame(function loop(ms){draw(ms*.001);requestAnimationFrame(loop)})
