import * as T from 'three'
export function breeze(scene,glow,rand,U){
let dust=[],butterflies=[]
for(let i=0;i<46;i++){
let n=rand()*8+3
let p=glow(scene,0xfff6a7,n,n,1)
dust.push({p,x:rand()*1000,y:120+rand()*640,s:rand()*27+10})}
const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)}
const ellipse=new T.CircleGeometry(1,12)
const wing=new T.Shape()
wing.moveTo(0,0)
wing.bezierCurveTo(2,10,20,17,17,7)
wing.bezierCurveTo(16,2,12,-2,10,-3)
wing.bezierCurveTo(15,-10,4,-14,0,0)
const outline=new T.ShapeGeometry(wing,10)
for(let j=0;j<2;j++){
  const insect=new T.Group(),wings=[]
  function piece(parent,geo,color,x,y,z,w,h,tilt=0){
    const m=new T.Mesh(geo,new T.MeshBasicMaterial({color,side:T.DoubleSide}))
    parent.add(m)
    m.position.set(x,y,z)
    m.scale.set(w,h,1)
    m.rotation.z=tilt
  }
  const ink=0x482339
  for(const sign of [-1,1]){
    const o=new T.Group()
    o.scale.x=sign
    piece(o,outline,ink,0,0,0,1,1)
    piece(o,outline,j?0xffbc24:0xff6923,0,0,.15,.86,.88)
    piece(o,ellipse,j?0xffff95:0xffc937,6,4,.23,6,2.3,.63)
    piece(o,ellipse,0xffe776,5,-3.7,.23,2,3.3,.75)
    for(const [x,y] of [[16,8],[14,10],[13,2],[10,-6]])piece(o,ellipse,0xfffada,x,y,.33,.72,.72)
    piece(insect,ellipse,ink,sign*2,7,.3,.28,3.8,-sign*.49)
    piece(insect,ellipse,ink,sign*3.8,10,.3,.61,.61)
    insect.add(o);wings.push(o)
  }
  piece(insect,ellipse,ink,0,0,.6,1.37,6.9)
  piece(insect,ellipse,ink,0,5,.65,1.8,1.7)
  scene.add(insect)
  butterflies.push({insect,wings,j})
}
function grab(x,y){
  let best=Math.max(50,Math.min(89,22/U.pixel.value)),picked=null
  for(const fly of butterflies){
    const p=fly.insect.position
    const d=Math.hypot(x-p.x,1672-y-p.y)
    if(d<best){best=d;picked=fly}
  }
  return picked
}
function step(t,clock,herd,drag){

  const width=U.span.value/941
  for(let {p,x,y,s} of dust){
    p.position.set(((x+t*s+14*Math.sin(t+x))%1040-40)*width,y+20*Math.sin(t*1.7+x)+10*Math.sin(t*3+y),510)
    p.material.opacity=(.5+.45*Math.sin(t*2.5+s))*.85
  }
  for(const fly of butterflies){
    const {insect:o,wings,j}=fly
    const k=t*.84+j*4
    const home=new T.Vector3((j?760:139)*width+Math.sin(k)*114+45*Math.cos(k*3),588-165*j+82*Math.sin(k*1.6)+Math.sin(t*5)*12,530)
    let bank=Math.cos(k*1.6)*.62-.15,scale=j?1.38:1.28,rest=0
    const runner=herd.find(h=>h.visit?.insect===j)
    if(drag?.fly===fly){
      fly.launch=null
      const caught=smooth((t-drag.start)/.13)
      home.set(drag.x,1672-drag.y+52*caught,960)
      scale+=caught*.92
      bank=-.16+.22*Math.sin(6*t)
      if(drag.target){
        const h=drag.target
        const aim=h.nose.getWorldPosition(new T.Vector3())
        aim.y+=.12*h.size
        aim.z=960
        home.lerp(aim,.92)
        scale=1.38
        rest=.64
      }
      fly.seen=clock
      fly.last=home.clone()
    }else if(runner){
      const {start,dir,land,sneeze}=runner.visit
      const {size,nose}=runner
      const cruise=home.clone()
      const elapsed=clock-start,away=clock-sneeze
      const approach=smooth(elapsed/.58),settle=smooth((clock-land+.88)/.88)
      const anchor=nose.getWorldPosition(new T.Vector3())
      anchor.x+=dir*size*.043
      anchor.y+=size*.104
      anchor.z+=size*.20
      // Keep the flight relative to the animated muzzle, even on the inhale.
      const lead=anchor.clone()
      lead.x+=dir*size*(.8+.24*Math.sin(9*elapsed))
      lead.y+=size*(.37+.31*Math.cos(12*elapsed))
      lead.lerp(anchor,settle)
      lead.y+=size*.46*Math.sin(Math.PI*settle)
      if(runner.visit.from){
        const landProgress=smooth(elapsed/(land-start))
        home.copy(runner.visit.from).lerp(anchor,landProgress)
        home.y+=18*Math.sin(Math.PI*landProgress)
      }else home.lerp(lead,approach)
      rest=settle
      bank=bank*(1-approach)+approach*(-dir*.34+.33*Math.sin(elapsed*9)*(1-rest))
      scale+=(Math.max(1.19,size*.022)-scale)*approach
      scale*=1-.21*rest
      if(away>=0){
        fly.launch??=o.position.clone()
        const flight=smooth(away/1.32)
        const jet=1-Math.exp(-away*6)
        const lift=fly.launch.clone()
        lift.x+=dir*size*jet*(1.28+.52*Math.cos(8*away))
        lift.y+=size*(2.1*jet+.37*Math.sin(10*away))
        lift.lerp(cruise,flight)
        home.copy(lift)
        rest=0
        bank+=dir*1.8*Math.sin(away*7)*Math.exp(-away*2.5)
        scale+=(1-scale)*flight
      }
      fly.seen=clock
      fly.last=home.clone()
    }else{
      fly.launch=null
      if(fly.last)home.lerp(fly.last,1-smooth((clock-fly.seen)/.55))
    }
    o.position.copy(home)
    o.rotation.set(.16*Math.sin(k),.13*Math.cos(k),bank)
    o.scale.setScalar(scale*Math.min(1.35,Math.sqrt(width)))
    const fold=(.61+.57*Math.sin(33*t+j*6))*(1-rest)+(.84+.25*Math.cos(9*t))*rest
    wings.forEach((w,i)=>w.rotation.y=(i?1:-1)*fold)
  }
}
return {step,grab,butterflies}
}
