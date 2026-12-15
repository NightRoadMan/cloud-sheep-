import * as T from 'three'
import {satin} from './lamb.js'

const H=1672,clamp=T.MathUtils.clamp
// One continuous coat over the muzzle and forehead. The little blaze
// narrows between the eyes and broadens across the bridge of the nose.
function fur(pattern){
  return satin(`
    vec3 honey=vec3(.94,.535,.195),cream=vec3(1.,.968,.882);
    vec3 p=abs(local);
    ${pattern}
    float fiber=sin(local.x*520.+sin(local.y*43.)*2.+local.z*288.)*.011;
    col*=.882+.125*key+.063*n.y+fiber;
    col+=rim*vec3(.17,.168,.18)+warm*vec3(.096,.037,.002);
    col+=vec3(-.07,-.1,-.052)*max(0.,-n.y);
  `)
}
export function corgi(scene,glow){
  const rust=fur('col=honey;')
  const cream=fur('col=cream;')
  const coat=fur('col=mix(honey,cream,smoothstep(.03,.12,-local.y+local.z*.42));')
  const face=fur(`
    float w=.16-.067*local.y+.18*smoothstep(.0,.45,-local.y);
    float marking=max(w-p.x,-local.y-.13-p.x*.21);
    col=mix(honey,cream,smoothstep(-.032,.032,marking));
    col-=.11*exp(-28.*dot(vec2(p.x-.46,local.y-.11),vec2(p.x-.46,local.y-.11)));
    col+=vec3(.12,-.09,-.04)*exp(-55.*dot(vec2(p.x-.59,local.y+.18),vec2(p.x-.59,local.y+.18)));
  `)
  const pink=fur('col=vec3(.94,.506,.46);')
  const ink=satin('col=vec3(.135,.092,.103)+key*.039+rim*.034;')
  const shine=new T.MeshBasicMaterial({color:0xfffee9})
  const round=new T.SphereGeometry(1,28,20)
  function make(parent,mesh,x,y,z,w=1,h=w,d=w){
    parent.add(mesh)
    mesh.position.set(x,y,z)
    mesh.scale.set(w,h,d)
    return mesh
  }
  const oval=(p,m,...args)=>make(p,new T.Mesh(round,m),...args)
  const group=(p,...args)=>make(p,new T.Group(),...args)
  const dog=group(scene,0,0,0)
  const shadow=glow(dog,0x242006,4,.58,.77)
  shadow.position.set(.08,.03,-1.4)
  const body=group(dog,0,.71,0)
  oval(body,coat,0,0,-.15,.58,.556,1.025)
  oval(body,cream,0,.09,.53,.575,.61,.54)
  const tail=group(body,0,.07,-1)
  oval(tail,rust,0,.16,-.19,.17,.21,.34).rotation.x=.66
  oval(tail,cream,0,.315,-.37,.14,.158,.16)
  const head=group(body,0,.675,.65)
  oval(head,face,0,0,0,.771,.696,.647)
  const ear=new T.SphereGeometry(1,28,24),pos=ear.attributes.position
  for(let i=0;i<pos.count;i++){
    const k=1-pos.getY(i)*.57
    pos.setXYZ(i,pos.getX(i)*k,pos.getY(i),pos.getZ(i)*k)
  }
  ear.computeVertexNormals()
  const ears=[],eyes=[],feet=[]
  for(const side of [-1,1]){
    const e=group(head,.5*side,.48,-.012)
    ears.push(e)
    make(e,new T.Mesh(ear,rust),0,.13,0,.31,.56,.198)
    make(e,new T.Mesh(ear,pink),0,.154,.088,.216,.42,.147)
    const eye=group(head,.335*side,.022,.562)
    eyes.push(eye)
    oval(eye,ink,0,0,0,.119,.139,.083)
    oval(eye,shine,-.03,.043,.079,.036)
    oval(eye,shine,.037,-.028,.074,.015)
    oval(head,cream,.344*side,.255,.527,.092,.042,.049).rotation.z=-.25*side
    oval(head,cream,.141*side,-.172,.587,.245,.166,.193)
    oval(head,cream,.49*side,-.268,.045,.298,.189,.327).rotation.z=side*.22
    for(const front of [-1,1]){
      const f=group(body,.303*side,-.27,front*.586-.113)
      oval(f,front>0?cream:rust,0,-.1,0,.174,.25,.186)
      oval(f,cream,0,-.319,.046,.18,.132,.218)
      feet.push(f)
    }
  }
  oval(head,ink,0,-.094,.773,.137,.097,.083)
  oval(head,shine,-.036,-.063,.843,.029,.012,.012)
  oval(head,ink,0,-.317,.594,.195,.157,.08)
  const tongue=oval(head,pink,0,-.398,.655,.11,.139,.056)
  oval(body,satin('col=vec3(.14,.62,.66)+.08*key;'),0,.29,.591,.61,.14,.552)
  oval(body,satin('col=vec3(.99,.74,.21)+.23*key;'),0,.138,1.108,.102,.108,.049)
  dog.visible=false
  const dots=Array.from({length:24},()=>glow(scene,0xffed99,20,20,0))
  let x=0,y=0,w=0,yaw=0,step=0,run=0,until=0,next=1.8,lastCall=0
  const path=[]
  function command(px,py,width,t,first=false){
    if(first)path.length=0
    const tx=clamp(px,95,width-95),ty=clamp(py,1130+px/width*95,1518)
    if(!dog.visible){x=tx<width/2?-115:width+115;y=ty;dog.visible=true}
    until=t+12
    const end=path.at(-1)
    if(end&&Math.hypot(tx-end.x,ty-end.y)<32)return
    path.push({x:tx,y:ty})
    if(path.length>96)path.splice(1,2)
  }
  function update(t,dt,width,world,meadow){
    if(width!==w){
      if(w)x*=width/w
      path.length=0
      w=width
    }
    if(!world.night&&!world.dancing&&meadow.time>=next&&!dog.visible){
      command(width*.49,1450,width,t,true)
      until=t+10
    }
    if(!dog.visible)return
    if(t>until&&!path.length){
      path.push({x:x<w/2?-230:w+230,y,exit:true})
    }
    const target=path[0],speed=530*Math.min(1.8,Math.sqrt(w/941))
    let distance=0
    if(target){
      const dx=target.x-x,dy=target.y-y,len=Math.hypot(dx,dy)
      distance=Math.min(len,dt*speed)
      const f=distance/(len||1)
      x+=dx*f;y+=dy*f
      if(len>3)yaw=T.MathUtils.damp(yaw,Math.atan2(dx,Math.max(50,dy)),14,dt)
      if(len<=distance+.1){
        path.shift()
        if(target.exit){dog.visible=false;next=meadow.time+36}
        else if(!path.length||t>lastCall+.65){
          meadow.gather(x,y)
          lastCall=t
        }
      }
    }else yaw=T.MathUtils.damp(yaw,.22*Math.sin(t*.96),5,dt)
    for(const [i,p] of dots.entries()){
      const j=Math.floor(i*Math.max(1,path.length/dots.length)),point=path[j]
      p.visible=!!point&&!point.exit
      if(p.visible){p.position.set(point.x,H-point.y,635);p.material.opacity=.9}
    }
    run=T.MathUtils.damp(run,Number(distance>0),12,dt)
    const scale=(48+.093*(y-1100))*Math.min(1.33,Math.sqrt(w/941))
    step+=distance*4/scale
    dog.position.set(x,H-y,y-1098)
    dog.scale.setScalar(scale)
    body.rotation.y=yaw
    body.position.y=.71+.014*Math.sin(4*t)+run*.132*Math.abs(Math.cos(step))
    head.rotation.set(.06+.055*Math.sin(step*2)*run,-yaw*.24,.15*Math.sin(t*2.6))
    tongue.scale.y=.132+.032*Math.sin(14*t)
    tail.rotation.y=.84*Math.sin(t*19)
    const blink=1-.95*Math.pow(Math.max(0,Math.cos(2.7*t)),120)
    eyes.forEach(e=>e.scale.y=blink)
    ears.forEach((e,i)=>e.rotation.z=(i?1:-1)*(-.46+.13*run*Math.sin(2*step)+.073*Math.cos(5*t+i)))
    feet.forEach((f,i)=>f.rotation.x=run*(i===1||i===2?1:-1)*.78*Math.sin(step))
    shadow.scale.x=3.3+1.25*Math.abs(Math.sin(yaw))
  }
  return {command,update,hit:(px,py)=>dog.visible&&Math.hypot(px-x,py-y+dog.scale.x)<dog.scale.x*1.28}
}
