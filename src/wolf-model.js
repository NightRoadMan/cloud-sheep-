import * as T from 'three'
import {coat,satin,sheepHead} from './lamb.js'

const sphere=new T.SphereGeometry(1,32,22)
function add(parent,obj,x=0,y=0,z=0,w=1,h=w,d=w){
  parent.add(obj)
  obj.position.set(x,y,z)
  obj.scale.set(w,h,d)
  return obj
}
const group=(p,...args)=>add(p,new T.Group(),...args)
const part=(p,geo,m,...args)=>add(p,new T.Mesh(geo,m),...args)
const oval=(p,m,...args)=>part(p,sphere,m,...args)
function reshape(fn){
  const g=sphere.clone(),p=g.attributes.position
  for(let i=0;i<p.count;i++)p.setXYZ(i,...fn(p.getX(i),p.getY(i),p.getZ(i)))
  g.computeVertexNormals()
  return g
}
const ear=reshape((x,y,z)=>[x*(1-.65*y),y,z*(1-.55*y)])
const tuft=reshape((x,y,z)=>[x,y*(1-.64*x)+.32*x*x,z*(1-.6*x)])
const nose=reshape((x,y,z)=>[x*(1+.34*y),y,z])
const brush=reshape((x,y,z)=>[x*(1-.34*y),y,z+.68*y*y])
const horn=new T.LatheGeometry([[0,0],[.134,0],[.148,.04],[.143,.092],[.11,.116],
  [.128,.134],[.11,.21],[.082,.226],[.093,.24],[.052,.326],[.027,.35],[0,.36]].map(v=>new T.Vector2(...v)),24)

function fur(pattern){
  return satin(`
    vec3 grey=vec3(.438,.476,.556),cream=vec3(1.,.949,.844);
    ${pattern}
    col*=.91+.135*key+.053*n.y+.01*sin(local.x*240.+local.y*180.+sin(local.z*45.)*2.);
    col+=rim*vec3(.18,.165,.15)+warm*vec3(.12,.068,.01);
  `)
}
const grey=fur('col=grey;'),cream=fur('col=cream;'),pink=fur('col=vec3(1.,.707,.637);')
const face=fur(`
  float side=abs(local.x);
  float line=local.y+.11+.3*side-.45*side*side;
  col=mix(grey,cream,1.-smoothstep(-.033,.033,line));
  vec2 eye=vec2(side-.48,local.y-.12);
  col-=.16*exp(-28.*dot(eye,eye));
  vec2 blush=vec2(side-.68,local.y+.23);
  col+=vec3(.028,-.132,-.10)*exp(-38.*dot(blush,blush));
`)
const ink=satin('col=vec3(.08,.074,.108)+key*.036+rim*.074;')
const shine=new T.MeshBasicMaterial({color:0xfffff6})
const mouth=fur('col=vec3(1.,.37,.45);')
const tailFur=fur('col=mix(grey,cream,smoothstep(.32,.39,local.y+.048*sin(local.x*12.)));')

// Fit a curved smile to the cream lower half of the long muzzle.
const muzzle=(x,y)=>.57+.486*Math.sqrt(Math.max(0,1-(x/.452)**2-((y+.248)/.295)**2))
function line(p,points,r){
  const path=new T.CatmullRomCurve3(points.map(([x,y])=>new T.Vector3(x,y,muzzle(x,y)+.004)))
  part(p,new T.TubeGeometry(path,24,r,8),ink)
}
export function wolfModel(scene,glow){
  const root=group(scene),body=group(root,0,1.23,0)
  const shadow=glow(root,0x202407,4.6,.72,.75)
  shadow.position.set(.13,.02,-1.13)
  const contact=glow(root,0x20200a,2.53,.32,.85)
  contact.position.set(0,0,-.89)
  coat(body,.96,.97,1.173)
  const head=group(body,0,.56,.897)
  const mask=group(head),costume=sheepHead(mask)
  costume.sprigs.visible=costume.giggle.visible=false
  costume.lids.forEach(l=>l.visible=false)
  const wolf=group(head)
  oval(wolf,face,0,0,0,.79,.727,.692)
  oval(wolf,cream,0,-.248,.57,.452,.295,.486)
  oval(wolf,grey,0,-.071,.587,.316,.178,.393)
  part(wolf,nose,ink,0,-.116,1.008,.188,.137,.115)
  oval(wolf,shine,-.043,-.068,1.112,.037,.015,.008)
  line(wolf,[[0,-.218],[0,-.303],[0,-.38]],.014)
  line(wolf,[[-.33,-.28],[-.24,-.343],[0,-.38],[.24,-.343],[.33,-.28]],.019)
  const tongue=oval(wolf,mouth,0,-.416,.948,.092,.119,.042)
  const ears=[],eyes=[],legs=[]
  for(const side of [-1,1]){
    const half=group(wolf)
    half.scale.x=side
    const e=group(half,.51,.4,-.074)
    part(e,ear,grey,0,.24,0,.263,.51,.175)
    part(e,ear,pink,0,.266,.083,.178,.382,.129)
    ears.push(e)
    part(half,horn,cream,.205,.616,.145).rotation.z=-.124
    const eye=group(half,.371,.079,.58)
    eye.rotation.y=.398
    oval(eye,ink,0,0,0,.131,.151,.095)
    oval(eye,shine,-side*.031,.048,.09,.038)
    oval(eye,shine,side*.047,-.016,.09,.015)
    oval(half,cream,.361,.308,.536,.128,.046,.041).rotation.z=-.266
    eyes.push(eye)
    for(let i=0;i<3;i++){
      part(half,tuft,i===0?grey:cream,.653-i*.045,-.054-i*.13,.042,.321-i*.029,.123,.27).rotation.z=.13-.27*i
    }
    for(const front of [-1,1]){
      const leg=group(body,.37*side,-.468,front*.557)
      oval(leg,cream,0,-.251,0,.155,.412,.156)
      oval(leg,grey,0,-.62,.057,.176,.155,.213)
      for(const dx of [-.081,0,.081])oval(leg,grey,dx,-.671,.181,.081,.099,.119)
      legs.push(leg)
    }
  }
  const tail=group(body,0,.02,-.914)
  part(tail,brush,tailFur,0,.536,0,.258,.68,.258)
  const pom=oval(body,cream,0,.03,-1.101,.19)
  function pose(t,yaw,step,run,reveal,lift,hop){
    const bounce=run*.077*Math.abs(Math.cos(step))+.015*Math.sin(4*t)
    body.position.y=1.21+bounce+hop
    body.rotation.set(0,yaw,-.052*run*Math.cos(step)+.127*lift*Math.sin(6*t))
    shadow.visible=contact.visible=lift<.08
    contact.material.opacity=.85*(1-hop*1.8-run*.31)
    shadow.scale.x=3.5+1.1*Math.abs(Math.sin(yaw))
    shadow.material.opacity=.75-hop*.52
    const peek=T.MathUtils.smoothstep(reveal,.15,.92)
    const tuck=Math.sin(reveal*Math.PI)
    wolf.visible=reveal>=.5
    mask.visible=!wolf.visible
    head.position.set(0,.377+.19*peek-.36*tuck,.955-.38*tuck)
    head.scale.setScalar(1-.77*tuck+.13*Math.sin(Math.PI*peek))
    head.rotation.set(.028+.07*run*Math.cos(step*2)-.18*hop,-yaw*(.28+.26*peek)+.12*Math.sin(t*2),.14*Math.sin(3*t)+.22*hop)
    tail.rotation.set(-1.09+.22*Math.sin(6*t),0,.42*Math.sin(14*t))
    tail.scale.setScalar(.001+peek)
    pom.visible=peek<.54
    tongue.visible=lift>.1||hop>.17||Math.sin(t*4)>.43
    tongue.scale.y=.108+.018*Math.sin(t*20)
    const blink=1-.97*Math.pow(Math.max(0,Math.cos(2.53*t)),110)
    for(let i=0;i<2;i++){
      const twitch=.089*Math.sin(t*6+i)+.16*run*Math.sin(step*2)
      ears[i].rotation.z=-.30+twitch-.37*lift
      costume.ears[i].rotation.z=(i?1:-1)*(-.51+twitch)
      costume.eyes[i].scale.y=eyes[i].scale.y=blink
      if(i===1)eyes[i].scale.y*=1-Math.min(.97,2.4*hop)
    }
    legs.forEach((leg,i)=>{
      const swing=step+(i===1||i===2?Math.PI:0)
      leg.rotation.x=.71*run*Math.cos(swing)+lift*.48*Math.sin(t*12+i*2)+(i%2?-1:1)*hop
      leg.scale.y=1-.17*run*Math.max(0,Math.sin(swing))
    })
    return bounce
  }
  root.visible=false
  return {root,body,head,pose}
}
