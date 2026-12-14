import * as T from 'three'

const tau=2*Math.PI
const smooth=(x,a,b)=>T.MathUtils.smoothstep(x,a,b)

// Keep the hooves on the pasture between hops. The body leads the step,
// then the head and ears follow, with a slight delay for each lamb.
export function dance(h,parts,beat,amount,phase){
  const {body,head}=h
  const {legs,ears,shadow,contact,eyes,lids,smile,giggle}=parts
  const mirror=Math.sin(phase)<0?-1:1
  const b=beat+.038*Math.sin(phase)
  const sway=Math.sin(Math.PI*b)*mirror
  const bounce=.5-.5*Math.cos(tau*b)
  const bar=beat%16
  const finale=smooth(bar,12,12.65)*(1-smooth(bar,15.55,16))
  const air=bounce*(.18+.13*Math.sin(phase)**2+finale*.36)
  const kick=Math.sin(Math.PI*b)*amount
  const lean=amount*(.12+.08*finale)*sway
  body.rotation.y=T.MathUtils.lerp(body.rotation.y,.24*mirror+.41*sway,amount)
  body.rotation.z+=lean
  body.position.y+=amount*(air-.075*(1-bounce))
  body.scale.y*=1+amount*(bounce-.5)*.15
  body.scale.x*=1-amount*(bounce-.5)*.095
  head.rotation.y-=amount*(.12*mirror+.29*sway)
  head.rotation.z+=amount*.2*Math.sin(Math.PI*(b-.18))*mirror
  head.rotation.x+=amount*(.15*Math.cos(tau*(b-.1))-.1)
  for(const [i,leg] of legs.entries()){
    const side=i%2?1:-1
    const front=i>=2?1:-1
    leg.rotation.x-=front*(kick*side*.58+finale*amount*bounce*.74)
    leg.rotation.z+=side*amount*bounce*(.23+.31*finale)-lean
    leg.scale.y*=1-.22*Math.max(0,side*front*kick)
  }
  ears.forEach((ear,i)=>ear.rotation.z+=(i?1:-1)*amount*(.23-.32*Math.cos(tau*(b-.16))))
  shadow.material.opacity*=1-.55*amount*air
  contact.material.opacity*=1-.85*amount*bounce
  if(amount>.55&&finale>.45&&bounce>.37){
    eyes.forEach(e=>e.visible=false)
    lids.forEach(e=>e.visible=true)
    smile.visible=false
    giggle.visible=true
  }
}

// Coloured notes drift out of the flock. Reuse the same sprites
// through the whole song, independent of the number of sheep.
export function notes(scene){
  const sheet=document.createElement('canvas')
  sheet.width=sheet.height=96
  const c=sheet.getContext('2d')
  c.shadowColor='#47304b88'
  c.shadowBlur=5
  c.shadowOffsetY=4
  c.fillStyle='white'
  c.fill(new Path2D('M47 66C48 86 10 91 10 73C10 61 25 54 36 57V13Q36 6 43 10C48 19 76 20 74 42Q68 31 47 29Z'))
  const map=new T.CanvasTexture(sheet)
  const colors=[0xffe671,0xff99b9,0x82efff]
  const sprites=colors.map(color=>{
    const s=new T.Sprite(new T.SpriteMaterial({map,color,depthWrite:false,transparent:true}))
    s.visible=false
    scene.add(s)
    return s
  })
  return (herd,beat,amount)=>{
    for(const [i,s] of sprites.entries()){
      const count=Math.floor(beat)-i
      const age=beat-Math.floor(beat)+i
      const h=herd[(count*3+Math.floor(count/3))%herd.length]
      s.visible=!!h&&amount>.01&&count>=0&&!h.flight&&!h.walk&&!h.hug
      if(!s.visible)continue
      const side=count%2?1:-1
      const size=Math.max(41,h.size)
      s.position.set(h.root.position.x+size*side*(.83+.24*Math.sin(age*2)),
        h.root.position.y+h.size*2.48+size*.53*age,900)
      s.scale.setScalar(size*.76)
      s.material.rotation=side*(.29+.18*Math.sin(age*3))
      s.material.opacity=amount*smooth(age,0,.32)*(1-smooth(age,1.12,2.6))
      s.material.color.setHex(colors[count%3])
    }
  }
}
