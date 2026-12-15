import * as T from 'three'
import {model} from './lamb.js'
const H=1672,pi=Math.PI
const {smoothstep:smooth,clamp}=T.MathUtils
const colors=[[1,.39,.42],[1,.63,.23],[1,.9,.32],[.39,.95,.49],[.31,.84,1],[.42,.48,1],[.84,.39,1]]
function texture(draw){
  const c=document.createElement('canvas')
  c.width=c.height=256
  const g=c.getContext('2d')
  g.translate(128,128)
  draw(g)
  const map=new T.CanvasTexture(c)
  map.colorSpace=T.SRGBColorSpace
  return map
}
function sprite(parent,map,z){
  const s=new T.Sprite(new T.SpriteMaterial({map,transparent:true,depthWrite:false}))
  s.position.z=z
  parent.add(s)
  return s
}
function round(g,x,y,r,color){
  g.fillStyle=color
  g.beginPath()
  g.arc(x,y,r,0,pi*2)
  g.fill()
}
function thought(g){
  const fill=g.createRadialGradient(-42,-63,4,5,10,127)
  fill.addColorStop(0,'#fff')
  fill.addColorStop(.65,'#f6f5ff')
  fill.addColorStop(1,'#c4cfff')
  g.shadowBlur=10;g.shadowColor='#6fa5ff'
  round(g,0,0,113,fill)
  g.shadowBlur=0
  round(g,-46,-70,15,'white')
}
function badge(type){
  return texture(g=>{
    thought(g)
    g.lineWidth=12
    g.strokeStyle='#725ada'
    g.fillStyle='#725ada'
    if(type===0){
      g.rotate(-.3)
      round(g,0,0,48,'#9075ff')
      g.beginPath();g.ellipse(0,0,84,19,0,0,pi*2);g.stroke()
      round(g,60,-51,12,'#ffc449')
    }else if(type===1){
      g.fillStyle='#ff455a'
      g.fill(new Path2D('M0 75C-35 74-114-58-7-47C108-63 37 76 0 75'))
      g.fillStyle='#4bae5c'
      g.fill(new Path2D('M0 -30Q-22 -25-54 -63L-16 -56L0 -85L12 -58L48 -69Q35 -36 0 -30'))
      for(const [x,y] of [[-28,-9],[28,-9],[0,4],[-14,29],[14,29]])round(g,x,y,5,'#fff2ae')
    }else{
      g.fillStyle='#539df7'
      g.fill(new Path2D('M-79 -41Q27 -46 42 38Q82 22 79 -33Q-9 -21 -13 54Q-47 57 -79 -41'))
      round(g,0,17,35,'#ffc545')
      round(g,33,-41,12,'#ffbd38')
    }
  })
}
const orb=new T.SphereGeometry(1,24,16)
function ball(parent,color,x,y,z,w,h=w,d=w){
  const m=new T.Mesh(orb,new T.MeshStandardMaterial({color,roughness:.53}))
  m.position.set(x,y,z)
  m.scale.set(w,h,d)
  parent.add(m)
  return m
}
// A miniature 3D dream over the sky, shared by all sleeping sheep.
function dreamStage(scene){
  const stage=new T.Group(),body=new T.Group(),head=new T.Group()
  stage.visible=false
  scene.add(stage)
  const cloud=sprite(stage,texture(g=>{
    const sky=g.createRadialGradient(-20,40,0,0,0,116)
    sky.addColorStop(0,'#a1dafa');sky.addColorStop(.86,'#8476de');sky.addColorStop(1,'#ffdeff')
    round(g,0,0,114,sky)
    for(let i=0;i<36;i++){
      const a=2.4*i,r=105*Math.sqrt((i+1)/36)
      round(g,Math.sin(a)*r,Math.cos(a)*r,1+i%3*.6,'#fff5bf')
    }
    round(g,-65,-67,9,'#ffffffaa')
    round(g,-48,-81,4,'white')
  }),-4)
  cloud.scale.setScalar(6.3)
  stage.add(body);body.add(head)
  const {legs,ears,lids,giggle,sprigs}=model(body,head,true)
  sprigs.visible=giggle.visible=false
  lids.forEach(l=>l.visible=false)
  head.position.set(0,.34,.91)
  ears.forEach((e,i)=>e.rotation.z=(i?1:-1)*-.43)
  const planet=ball(stage,0x9777ff,-1.42,1.22,.1,.43)
  const ring=new T.Mesh(new T.TorusGeometry(1.56,.093,8,44),new T.MeshBasicMaterial({color:0xffbf52}))
  ring.rotation.set(1.29,-.34,-.3)
  planet.add(ring)
  const helmet=ball(head,0x77daff,0,0,0,1.06)
  helmet.material.transparent=true;helmet.material.opacity=.25
  helmet.material.depthWrite=false
  ball(helmet,0xffffff,-.52,.49,.713,.13,.064,.025)
  const berry=ball(stage,0xf62948,1.17,-.47,1.2,.87,1.12,.87)
  for(let i=0;i<20;i++){
    const y=-.84+i*.084,z=Math.sqrt(1-y*y),a=i*2.4
    ball(berry,0xffda82,z*Math.cos(a),y,z*Math.sin(a),.036,.066,.036)
  }
  for(let i=-1;i<=1;i++)ball(berry,0x54a936,i*.39,.94,.19,.19,.4,.14).rotation.z=-i
  const wings=[-1,1].map(s=>{
    const wing=new T.Group()
    body.add(wing)
    wing.position.set(.54*s,.36,-.23)
    for(let i=0;i<3;i++)ball(wing,0xbbefff,s*(.51+i*.08),.17+i*.21,0,.59,.165,.15).rotation.z=s*.41
    return wing
  })
  return (age,type,w)=>{
    stage.visible=age<4.6
    if(!stage.visible)return
    const k=smooth(age,0,.32)*(1-smooth(age,4.14,4.6))
    stage.position.set(w/2,1190,1100)
    stage.scale.setScalar(k*127)
    helmet.visible=planet.visible=type===0
    berry.visible=type===1
    wings.forEach((wing,i)=>{
      wing.visible=type===2
      wing.rotation.z=(i?1:-1)*Math.sin(age*8)*.57
    })
    const f=Math.sin(age*3)
    planet.position.y=1.12+.17*f
    berry.rotation.y=age
    body.position.set(type===1?-.94:0,.25+.32*f,0)
    body.rotation.set(.14*f,type===1?.95:.54+.47*f,type===1?0:.28*f)
    head.rotation.set(type===1?.33+.22*Math.sin(age*9):-.16,-.3,.14*f)
    legs.forEach((l,i)=>l.rotation.x=(i%2?1:-1)*Math.sin(age*7)*.71)
  }
}

export function magic(scene,glow,U,weather,audio,burst){
  const stage=dreamStage(scene)
  let dream=-20,kind=0,storm=-20,comet=-20,night=false,holding=false
  let celebration=-20,complete=false
  const badges=[0,1,2].map(badge),bubbles=[]
  const white=texture(g=>round(g,0,0,107,'#fff9f8'))
  const starMap=texture(g=>{
    const path=new Path2D()
    for(let i=0;i<10;i++){
      const a=i*pi/5-pi/2,r=i%2?56:109
      path.lineTo(r*Math.cos(a),r*Math.sin(a))
    }
    path.closePath()
    g.lineJoin='round';g.lineWidth=14;g.strokeStyle='#fffcab';g.stroke(path)
    const fill=g.createLinearGradient(-40,-80,17,95)
    fill.addColorStop(0,'#ffffdb');fill.addColorStop(1,'#ffac26')
    g.fillStyle=fill;g.fill(path)
  })
  const star=sprite(scene,starMap,950)
  const halo=glow(scene,0xffb823,211,211,.83)
  halo.material.blending=T.AdditiveBlending
  const tail=Array.from({length:16},()=>glow(scene,0xffce56,38,38,.7))
  for(const p of tail)p.material.blending=T.AdditiveBlending
  const sparks=Array.from({length:44},()=>sprite(scene,starMap,944))
  const smoke=Array.from({length:32},()=>sprite(scene,weather.halo.material.map,898))
  const beads=colors.map(color=>{
    const s=sprite(scene,white,930)
    s.material.color.setRGB(...color,T.SRGBColorSpace)
    return s
  })
  const bolt=sprite(scene,texture(g=>{
    g.lineCap='round'
    g.shadowColor='#7bdfff'
    g.shadowBlur=13
    for(const [path,width] of [['M-15 -120L-42 -69L-17 -72L-48 -20L-4 -36L-29 15L-6 7L-36 108',5],['M-11 -24L24 -2L16 16L48 38M-27 -63L-77 -32L-69 -19L-93 -2',2]]){
      g.strokeStyle='#97ceff';g.lineWidth=width*2.4;g.stroke(new Path2D(path))
      g.strokeStyle='white';g.lineWidth=width;g.stroke(new Path2D(path))
    }
  }),-790)
  bolt.scale.set(540,646,1)
  let smokeIndex=0,sparkIndex=0
  function particle(list,index,x,y,t,size,dx,dy,life){
    const p=list[index%list.length]
    p.userData={x,y,t,size,dx,dy,life}
  }
  function poof(h,t){
    const x=h.pos.x,y=h.pos.y
    for(let i=0;i<14;i++){
      const a=2.4*i,r=h.size*(1.13+i%4*.35)
      particle(smoke,smokeIndex++,x,y,t,h.size*2.7,Math.cos(a)*r,Math.sin(a)*r,.51+i%4*.08)
    }
    burst(x,y,24,36)
    audio.poof?.(x/U.span.value,h.size)
  }
  function shake(t){
    storm=t
    audio.thunder?.(.5,1)
  }
  function section(x){
    const half=Math.min(1260,U.span.value*.42,innerWidth/innerHeight*H*.43)
    return clamp(Math.floor(3.5+3.5*(x-U.span.value/2)/half),0,6)
  }
  function paint(a,x,y,t){
    if(!a.lifted||a.lockedBand||U.air.value.y<.17)return
    const band=weather.band(x,y)
    if(band>=0){
      if(a.lamb.band!==band||!a.painted)a.colorAt=t
      a.lamb.band=band
      a.painted=true
    }else if(a.painted){
      a.lockedBand=true
      if(t-a.colorAt<.12)a.lamb.band=section(a.x)
    }else{
      // A fast touch can cross the entire arc between two pointer events.
      const n=Math.ceil(Math.hypot(x-a.x,y-a.y)/6)
      for(let i=1;i<n;i++){
        if(weather.band(a.x+(x-a.x)*i/n,a.y+(y-a.y)*i/n)<0)continue
        a.painted=true
        a.lamb.band=section(a.x+(x-a.x)*i/n)
        a.lockedBand=true
        break
      }
    }
  }
  function hit(x,y,t){
    if(t-dream<4.6){dream=-20;return {dream:true}}
    if(star.visible&&Math.hypot(x-star.position.x,H-y-star.position.y)<91){
      holding=true
      return {star:true,x,y}
    }
    const b=bubbles.find(s=>s.visible&&Math.hypot(x-s.position.x,H-y-s.position.y)<s.scale.x*.54)
    if(b){
      dream=t
      kind=b.userData.kind
      audio.chime?.(x/U.span.value,1)
      return {dream:true}
    }
  }
  function release(h,t){
    holding=false;comet=t-5.2
    if(!h)return
    h.gold=t
    h.react()
    audio.chime?.(h.pos.x/U.span.value,1)
    burst(h.pos.x,h.pos.y,20,29)
  }
  function update(t,herd,world,active){
    const w=U.span.value
    const dark=world.night>.48
    if(active?.painted&&t-active.colorAt>.12)active.lockedBand=true
    const all=new Set(herd.map(h=>h.band).filter(i=>i!=null)).size===7
    if(all&&!complete){
      celebration=t
      audio.chime?.(.5,1)
      for(const h of herd)burst(h.pos.x,h.pos.y,9,21)
    }
    world.parade=t-celebration
    complete=all
    world.festival=t-celebration<7
    if(dark&&!night)comet=t
    night=dark
    if(dark&&t-comet>8&&!holding)comet=t
    holding=!!active?.star
    const u=(t-comet)/5
    star.visible=halo.visible=holding||dark&&u>=0&&u<1
    if(star.visible){
      const px=holding?active.x:w/2+Math.min(w*.38,645,innerWidth/innerHeight*H*.36)*(1-2*u)
      const py=holding?active.y:137+u*643
      star.position.set(px,H-py,945)
      halo.position.set(px,H-py,944)
      star.scale.setScalar(holding?99:72+7*Math.sin(t*6))
      star.material.rotation=.41*Math.sin(t*4)
    }
    for(const [i,p] of tail.entries()){
      p.visible=star.visible&&!holding
      if(!p.visible)continue
      p.position.set(star.position.x+i*11,star.position.y+i*10,940)
      p.material.opacity=.7-i*.042
      p.scale.setScalar(60-3*i)
    }
    const age=t-storm
    U.party.value.z=smooth(age,0,.38)*(1-smooth(age,3,5.7))
    bolt.visible=age>.42&&age<1.09
    if(bolt.visible){
      bolt.position.set(w*.5+54,882,-790)
      bolt.material.opacity=1-smooth(age,.54,1.09)
    }
    const showing=active?.lifted&&world.dew>.15
    for(const [i,s] of beads.entries()){
      s.visible=!!showing
      if(!s.visible)continue
      s.position.set(w/2+(i-3)*48,1370,935)
      s.scale.setScalar(active.lamb.band===i?59:37)
      s.material.opacity=herd.some(h=>h.band===i)?1:.49
    }
    for(const [i,h] of herd.entries()){
      const {fleece}=h
      fleece.charge=smooth(age,.48,.65)*(1-smooth(age,2.9,4.6))
      const gold=1-smooth(t-h.gold,16,19)
      if(h.band!=null)fleece.tint.fromArray(colors[h.band])
      else fleece.tint.setScalar(1)
      if(world.festival&&h.band!=null){
        const pulse=Math.max(0,Math.cos((world.parade-h.band*.14)*pi*1.2))
        fleece.tint.multiplyScalar(1+pulse*.42)
      }
      if(gold&&!h.aura){
        h.aura=glow(h.root,0xffbe22,4.6,4.6,0)
        h.aura.position.set(0,1.28,-1.95)
        h.aura.material.blending=T.AdditiveBlending
      }
      if(h.aura)h.aura.material.opacity=gold*(.39+.06*Math.sin(4*t))
      if(gold){
        fleece.tint.lerp(golden,gold)
        if(t-h.spark>.10){
          h.spark=t
          particle(sparks,sparkIndex++,h.root.position.x+(Math.random()-.5)*h.size*2.6,
            H-h.root.position.y-h.size,t,14+Math.random()*19,16,-h.size*1.5,.95)
        }
      }
      if(dark&&h.sleep>.58&&!world.dancing&&t-dream>=4.6){
        if(!bubbles[i]){
          const b=bubbles[i]=sprite(scene,badges[i%3],842)
          b.userData.kind=i%3
          b.userData.dot=sprite(scene,white,841)
        }
        const b=bubbles[i],size=clamp(h.size*1.53,81,151)
        const x=clamp(h.pos.x,w/2-Math.min(w,innerWidth/innerHeight*H)*.5+size/2,
          w/2+Math.min(w,innerWidth/innerHeight*H)*.5-size/2)
        b.visible=b.userData.dot.visible=true
        b.scale.setScalar(size*smooth(h.sleep,.58,.9))
        b.position.set(x,H-h.pos.y+h.size*1.21+size*.72+Math.sin(2*t+i)*9,842)
        b.userData.dot.position.set(x-9,b.position.y-size*.59,841)
        b.userData.dot.scale.setScalar(size*.145)
      }
    }
    for(const [i,b] of bubbles.entries())if(b&&!(dark&&herd[i]?.sleep>.58&&!world.dancing&&t-dream>=4.6))b.visible=b.userData.dot.visible=false
    U.dream.value=smooth(t-dream,0,.32)*(1-smooth(t-dream,4.14,4.6))
    stage(t-dream,kind,w)
    for(const list of [smoke,sparks])for(const p of list){
      const d=p.userData,f=(t-d.t)/d.life
      p.visible=f>=0&&f<1
      if(!p.visible)continue
      p.position.set(d.x+d.dx*f,H-d.y-d.dy*f,p.position.z)
      p.scale.setScalar(d.size*(1-f*.55))
      p.material.opacity=1-smooth(f,.13,1)
      p.material.rotation=f*.9
    }
  }
  const golden=new T.Vector3(1.5,1.07,.42)
  return {update,paint,hit,release,shake,poof}
}
