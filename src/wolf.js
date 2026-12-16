import * as T from 'three'
import {wolfModel} from './wolf-model.js'

const H=1672
const {lerp,clamp,damp,smoothstep}=T.MathUtils

// A moving trail leads from the little thief to the actual moving cloud.
function trail(scene,glow){
  const star=new T.Shape()
  for(let i=0;i<8;i++){
    const angle=i*Math.PI/4,r=i%2?.36:1
    if(!i)star.moveTo(r,0)
    else star.lineTo(Math.cos(angle)*r,Math.sin(angle)*r)
  }
  const shape=new T.ShapeGeometry(star)
  const sparkle=new T.MeshBasicMaterial({color:0xffbe37,depthWrite:false})
  const light=new T.MeshBasicMaterial({color:0xfffee3,depthWrite:false})
  const path=Array.from({length:11},()=>{
    const s=new T.Mesh(shape,sparkle)
    const core=new T.Mesh(shape,light)
    core.scale.setScalar(.62)
    core.renderOrder=2
    s.add(core)
    scene.add(s)
    s.visible=false
    return s
  })
  const halo=glow(scene,0xffda55,1,1,.5)
  halo.visible=false
  return (t,amount,from,to,near)=>{
    halo.visible=amount>0
    if(halo.visible){
      halo.position.set(to.x,to.y,700)
      halo.scale.setScalar((near?440:275)+39*Math.sin(6*t))
      halo.material.opacity=amount*(near?.93:.58)
    }
    path.forEach((p,i)=>{
      const u=(i+t*4.2)%path.length/path.length
      p.visible=amount>0&&!near
      if(!p.visible)return
      p.position.set(lerp(from.x,to.x,u)+Math.sin(Math.PI*u)*54,lerp(from.y,to.y,u),985)
      p.scale.setScalar(amount*(13+6*Math.sin(t*6+u*5))*Math.sin(Math.PI*u)**.52)
      p.rotation.z=.24*Math.sin(t*5+i)
    })
  }
}

export function wolfGame(scene,glow,weather,meadow,herd,audio,burst,removeSheep,affection){
  const model=wolfModel(scene,glow),{root,head,body}=model
  const hint=trail(scene,glow)
  const center=new T.Vector3()
  let width=941,size=101,x=0,feet=1486,yaw=0,run=0,stride=0,reveal=0
  let phase='waiting',age=0,delay=2.8,side=-1,goal=0,pace=0
  let rider=null,rescue=null,release=null,hintUntil=0
  const grabOrigin=new T.Vector3()

  function enter(next){
    phase=next
    age=0
  }
  function resize(w){
    if(w===width)return
    const ratio=w/width
    width=w
    size=101*Math.min(1.37,Math.sqrt(w/941))
    feet=w>1600?1455:1486
    x*=ratio
    goal*=ratio
    if(rescue)rescue.x*=ratio
    if(phase==='ride')pace*=ratio
    if(phase==='held'||phase==='return'){
      goal=x=clamp(x,size*1.75,width-size*1.75)
      enter('sneak')
    }
    if(phase==='gone'){root.visible=false;hint(0,0)}
  }
  function near(p,px,py,r){
    return Math.hypot(px-p.x,py-H+p.y)<r
  }
  function grab(px,py){
    if(!root.visible||phase==='gone'||phase==='held')return false
    const onBack=rider&&near(rider.root.position,px,py+rider.root.scale.x*1.22,rider.root.scale.x*1.6)
    const onTail=near(body.localToWorld(center.set(0,.3,-1.32)),px,py,size*.66)
    if(!onBack&&!onTail&&!near(body.getWorldPosition(center),px,py,size*1.23)&&
       !near(head.getWorldPosition(center),px,py,size*1.16))return false
    if(rider){
      const h=rider
      rescue={h,x:h.root.position.x,y:h.root.position.y,size:h.root.scale.x,elapsed:0}
      rider=null
    }
    grabOrigin.copy(root.position)
    x=clamp(x,1.64*size,width-1.64*size)
    enter('held')
    hintUntil=meadow.time+3
    return true
  }
  function drop(success,px,py){
    release={x:root.position.x,y:root.position.y,px,py}
    if(success){
      enter('gone')
      audio.cloud?.(px/width,size)
      burst(px,py,28,43)
    }else{
      enter('return')
      hintUntil=meadow.time+2.4
    }
  }
  // The sheep keeps its place reserved. Until both characters have cleared
  // the edge, grabbing either one can still save that exact sheep.
  function steal(now){
    const choices=herd.filter(h=>!h.walk&&!h.hug&&!h.leap&&!h.visit&&h.sleep<.12&&!h.flight&&
      now-h.born>2&&now-h.fed>2&&now-h.tickled>2&&now-h.landed>2)
    const score=h=>Math.hypot(x-h.pos.x,feet-size-h.pos.y)-h.size*.72
    choices.sort((a,b)=>score(a)-score(b))
    const target=choices[0]
    if(!target)return
    const dx=target.pos.x-x
    if(Math.abs(dx)>size*2.4){
      goal=clamp(target.pos.x,size*1.95,width-size*1.95)
      return
    }
    rider=target
    meadow.halt(rider)
    rider.riding=true
    rider.grazing=0
    rider.react()
    side=x<width/2?1:-1
    audio.bleat?.(target.pos.x/width,target.size)
    burst(target.pos.x,target.pos.y,12,28)
    enter('ride')
  }
  function update(t,dt,world,active,overCloud){
    if(rescue){
      const {h}=rescue
      rescue.elapsed+=dt
      const u=smoothstep(rescue.elapsed,0,.68)
      h.root.position.set(lerp(rescue.x,h.pos.x,u),lerp(rescue.y,H-h.pos.y-h.size,u)+152*Math.sin(u*Math.PI),756)
      h.root.scale.setScalar(lerp(rescue.size,h.size,u))
      if(u===1){
        rescue=null
        h.riding=false
        h.landed=t
        meadow.halt(h)
        affection(h)
        audio.landing?.(h.pos.x/width,h.size)
      }
    }
    age+=dt
    if(phase==='waiting'){
      if(age<delay||world.night>.4||world.dancing||active)return
      x=side<0?-size*2.5:width+size*2.5
      yaw=-side*1.25
      goal=width*(side<0?.44:.56)
      root.visible=true
      reveal=0
      enter('sneak')
    }
    if(phase==='gone'&&!root.visible)return
    hint(t,0)
    let px=x,py=H-feet,scale=size,depth=651
    let turn=-side*(.68+.16*Math.sin(t*2)),distance=0,hop=0,lift=0
    let show=phase!=='sneak'
    if(phase==='sneak'){
      const loop=age%5.2
      show=loop>2.1&&loop<4.45
      hop=.52*Math.sin(Math.PI*smoothstep(loop,2.26,2.93))
      if(age>=7.6&&!active&&!world.dancing&&world.night<.35)steal(t)
      if(phase==='sneak'){
        if(!show||age>7.6){
          const dx=goal-x
          distance=Math.sign(dx)*Math.min(Math.abs(dx),dt*Math.max(335,width*.3+130))
          x+=distance
          px=x
          if(distance)turn=Math.sign(distance)*1.19
        }
        if(age>4.5&&age<5.2)goal=width*(side<0?.65:.35)
        if(loop>2.32&&loop<2.63&&age<5)hintUntil=meadow.time+1.45
      }
    }
    if(phase==='ride'){
      show=true
      turn=side*1.32
      if(age>1.63){
        distance=side*dt*pace
        x+=distance
        px=x
        if(x < -size*2.65||x>width+size*2.65){
          removeSheep(rider)
          rider=null
          root.visible=false
          delay=18
          enter('waiting')
          return
        }
      }else pace=(Math.abs((side>0?width:0)-x)+size*2.65)/4.9
      hop=.32*Math.sin(Math.PI*smoothstep(age,.72,1.27))
    }
    if(phase==='held'){
      const k=smoothstep(age,0,.18)
      lift=k
      px=lerp(grabOrigin.x,active.x,k)
      py=lerp(grabOrigin.y,H-active.y-size*.53,k)
      depth=865
      turn=.29
    }else if(phase==='return'||phase==='gone'){
      const gone=phase==='gone',u=smoothstep(age,0,gone?.72:.51)
      lift=gone?1:1-u
      px=lerp(release.x,gone?release.px:x,u)
      py=lerp(release.y,gone?H-release.py+65:py,u)+Math.sin(Math.PI*u)*72
      depth=865
      if(gone)scale*=1-u
      if(u===1){
        if(gone){
          root.visible=false
          audio.chime?.(px/width)
          burst(px,H-py,15,32)
          return
        }
        goal=x
        enter('sneak')
      }
    }
    const open=Number(show)
    reveal+=clamp(open-reveal,-dt*3.9,dt*3.9)
    run=damp(run,Number(!!distance),10,dt)
    yaw=damp(yaw,turn,6,dt)
    stride+=Math.abs(distance)*3.55/size+run*dt*3
    root.position.set(px,py,depth)
    root.scale.setScalar(scale)
    const bounce=model.pose(t,yaw,stride,run,reveal,lift,hop)
    const escaping=phase==='ride'&&age>1&&age<3
    const guiding=phase==='held'||(meadow.time<hintUntil&&phase!=='gone')
    if(guiding||escaping){
      const nearCloud=phase==='held'&&overCloud(active.x,active.y)
      body.getWorldPosition(center)
      center.y+=size*(rider?1.84:.66)
      hint(t,1,center,weather.cores[7].s.position,nearCloud)
    }
    if(rider){
      const u=smoothstep(age,0,.85)
      const h=rider,s=lerp(h.size,size*.64,u)
      const back=x-Math.sin(yaw)*size*.41
      const seat=py+size*(1.84+bounce+hop+.038*Math.sin(t*10))
      h.angle=damp(h.angle,side*.49,7,dt)
      h.root.position.set(lerp(h.pos.x,back,u),lerp(H-h.pos.y-h.size,seat,u)+175*Math.sin(u*Math.PI),775)
      h.root.scale.setScalar(s)
    }
  }
  return {resize,update,grab,drop,root,get phase(){return phase},get rider(){return rider}}
}
