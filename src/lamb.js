import * as T from 'three'
const V=T.Vector3,pi=Math.PI,tau=2*pi
const sphere=new T.SphereGeometry(1,20,14)
const materials=new Map()
function part(parent,geo,mat,x=0,y=0,z=0,w=1,h=w,d=w){
  if(typeof mat==='number'){
    if(!materials.has(mat))materials.set(mat,new T.MeshStandardMaterial({color:mat,roughness:.72}))
    mat=materials.get(mat)
  }
  const m=new T.Mesh(geo,mat)
  parent.add(m)
  m.position.set(x,y,z)
  m.scale.set(w,h,d)
  return m
}
function group(parent,x=0,y=0,z=0){
  const o=new T.Group()
  o.position.set(x,y,z)
  parent.add(o)
  return o
}

// Soft key, reflected sky and a warm rim. The spatial accents stay attached
// to the local surface while the light follows the normals in camera space.
export function satin(shade){
  return new T.ShaderMaterial({
    vertexShader:`varying vec3 local,N;
      void main(){
        local=position;
        N=normalMatrix*normal;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`varying vec3 local,N;
      void main(){
        vec3 n=normalize(N);
        float key=dot(n,normalize(vec3(-.52,.84,.3)));
        float rim=pow(1.-clamp(n.z,0.,1.),2.);
        float warm=smoothstep(.33,1.,n.x);
        vec3 col;
        ${shade}
        gl_FragColor=vec4(pow(max(col,vec3(0.)),vec3(2.2)),1.);
        #include <colorspace_fragment>
      }`
  })
}
// Wool and its fine guard hairs share the same displaced surface.
const fluff={tint:{value:new T.Vector3(1,1,1)},charge:{value:0},stroke:{value:new T.Vector4(0,0,0,0)},gust:{value:new T.Vector2()}}
export function comb(x,y,r,pressure,time,tilt){
  fluff.stroke.value.set(x,y,r,pressure)
  fluff.gust.value.set(time,tilt)
}
const bend=`
  varying float pressure;
  uniform vec4 stroke;
  uniform float charge;
  uniform vec3 tint;
  uniform vec2 gust;
  vec3 softSurface(vec3 p){
    vec3 world=(modelMatrix*vec4(p,1.)).xyz;
    float press=stroke.w*exp(-dot(world.xy-stroke.xy,world.xy-stroke.xy)/(stroke.z*stroke.z+.01));
    pressure=press;
    float ripple=sin(p.y*11.+gust.x*3.)*.008+.009*gust.y;
    return p*(1.+.14*charge-.24*press)+vec3(ripple*p.y,.006*sin(gust.x*3.+world.x*.04),0.);
  }
`
const porcelain=satin(`
  float valley=1.-smoothstep(.824,.993,length(local));
  float contact=exp(-4.0*dot(local-vec3(0.,.34,1.),local-vec3(0.,.34,1.)));
  col=vec3(.904,.908,.945)+key*vec3(.123,.12,.111)+n.y*.029+local.y*.061;
  col+=vec3(.125,.068,.007)*warm+rim*vec3(.055,.055,.042);
  col-=valley*.19+contact*.204;
  col=min(col,vec3(.93))+.079*(1.-exp(-max(vec3(0.),col-.93)*10.));
`)
porcelain.uniforms=fluff
porcelain.vertexShader=bend+porcelain.vertexShader.replace('vec4(position,1.)','vec4(softSurface(position),1.)')
porcelain.fragmentShader='uniform vec3 tint; varying float pressure;'+porcelain.fragmentShader.replace(
  'vec3 n=normalize(N);',
  'vec3 n=normalize(N+vec3(dFdx(pressure),dFdy(pressure),0.)*8.);'
).replace('max(col,vec3(0.))','max(col*tint*(1.-.16*pressure),vec3(0.))')
const ivory=satin(`
  col=vec3(.913,.915,.953)+key*.091+n.y*.023+vec3(.096,.051,.003)*warm+rim*.065;
`)
const charcoal=satin(`
  vec3 p=vec3(abs(local.x),local.y,local.z);
  float cheek=exp(-38.*dot(p-vec3(.47,-.245,.50),p-vec3(.47,-.245,.50)));
  float roots=exp(-26.*dot(p-vec3(.44,.32,.2),p-vec3(.44,.32,.2)));
  float tuft=exp(-30.*dot(p-vec3(.2,.55,.29),p-vec3(.2,.55,.29)));
  col=vec3(.263,.246,.251)+.041*key+.014*n.y;
  col+=vec3(.092,.042,.044)*cheek+vec3(.088,.048,.007)*warm+vec3(.054,.053,.08)*rim;
  col-=(roots+tuft)*.112;
  col-=.078*exp(-42.*dot(p-vec3(.54,.216,.35),p-vec3(.54,.216,.35)));
`)
const velvet=satin('col=vec3(.266,.226,.25)+key*.06+rim*.021;')
const ebony=satin('col=vec3(.11,.102,.114)+key*.015+rim*.028;')

// Sample a smooth union of tufts radially. This produces a single closed
// surface with rounded seams, even at grazing angles.
function woolShape(segments){
  const tufts=[]
  for(const [y,r,n,a,s] of [[-.516,.397,5,.32,.372],[-.215,.62,8,.034,.369],[.22,.621,8,.36,.38],[.51,.38,5,.91,.36]]){
    for(let i=0;i<n;i++){
      const u=a+i*tau/n
      tufts.push([r*Math.cos(u),y+.014*Math.sin(5*u),r*Math.sin(u),s+.011*Math.cos(4*u+a)])
    }
  }
  tufts.push([0,.57,0,.36],[0,-.57,0,.35])
  const geo=new T.SphereGeometry(1,segments,segments*.625),p=geo.attributes.position
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
    let lo=.58,hi=1.12
    for(let k=0;k<12;k++){
      const d=(lo+hi)/2
      let f=d-.695
      for(const [a,b,c,s] of tufts){
        const dist=Math.sqrt((d*x-a)**2+(d*y-b)**2+(d*z-c)**2)-s
        const h=Math.max(.047-Math.abs(dist-f),0)
        f=Math.min(f,dist)-h*h/.188
      }
      if(f>0)hi=d
      else lo=d
    }
    p.setXYZ(i,x*hi,y*hi,z*hi)
  }
  geo.computeVertexNormals()
  const normals=geo.attributes.normal
  for(let i=0;i<p.count;i+=segments+1){
    const avg=new V().fromBufferAttribute(normals,i).add(new V().fromBufferAttribute(normals,i+segments)).normalize()
    for(const j of [i,i+segments])normals.setXYZ(j,avg.x,avg.y,avg.z)
  }
  return geo
}
const wool=[woolShape(56),woolShape(112)]
function fur(surface,count){
  const samples=[],directions=[],strand=[]
  const {position,normal}=surface.attributes
  for(let i=0;i<count;i++){
    const n=Math.floor((.01+i*.61803399)%1*position.count)
    const p=new V().fromBufferAttribute(position,n)
    const dir=new V().fromBufferAttribute(normal,n)
    const twist=Math.sin(i*337.1)
    const tangent=new V(Math.cos(i*33.),twist,Math.sin(i*33.)).cross(dir).normalize()
    p.addScaledVector(tangent,.038*twist)
    for(const u of [0,.5,.5,1]){
      const v=p.clone().addScaledVector(dir,(.059+.031*twist)*u-.009)
      v.addScaledVector(tangent,.022*Math.sin(3.9*u))
      samples.push(...v.toArray())
      directions.push(...dir.toArray())
      strand.push(u,twist)
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(samples,3))
  g.setAttribute('normal',new T.Float32BufferAttribute(directions,3))
  g.setAttribute('strand',new T.Float32BufferAttribute(strand,2))
  return g
}
const hairs=[fur(wool[0],420),fur(wool[1],2400)]
const silk=new T.ShaderMaterial({
  uniforms:fluff,transparent:true,depthWrite:false,
  vertexShader:bend+`
    attribute vec2 strand;varying vec4 color;
    void main(){
      float u=strand.x;
      vec3 n=normalize(normalMatrix*normal);
      vec3 p=(modelViewMatrix*vec4(softSurface(position+normal*charge*u*(.24+.11*strand.y)),1.)).xyz;
      float wind=.032*sin(gust.x*4.+position.y*12.+strand.y)+.07*gust.y;
      p.x+=length(modelMatrix[0].xyz)*wind*u*u;
      float key=dot(n,vec3(-.52,.84,.3));
      float edge=1.-abs(n.z);
      vec3 hue=vec3(.8,.79,.84)+key*.23+vec3(.22,.17,.09)*edge+strand.y*.042;
      color=vec4(hue*tint,(.125+charge*.66+.59*edge*edge)*(1.-u*.82));
      gl_Position=projectionMatrix*vec4(p,1.);
    }`,
  fragmentShader:`
    varying vec4 color;
    void main(){gl_FragColor=vec4(pow(max(color.rgb,vec3(0.)),vec3(2.2)),color.a);}`
})
export function coat(parent,w,h,d,large=true){
  const o=part(parent,wool[large?1:0],porcelain,0,0,0,w,h,d)
  o.onBeforeRender=()=>{
    fluff.tint.value.set(1,1,1)
    fluff.charge.value=0
    porcelain.uniformsNeedUpdate=true
  }
  return o
}

// Horizontal sections of the face: the forehead tapers, the muzzle projects
// forwards, and the chin rounds back under the smile.
const profile=new T.CatmullRomCurve3([
  [0,-.63,.18],[.25,-.601,.16],[.49,-.529,.121],[.606,-.445,.083],
  [.667,-.312,.05],[.68,-.144,.025],[.64,.066,0],[.542,.281,-.024],
  [.421,.476,-.033],[.279,.579,-.036],[0,.65,-.035]
].map(a=>new V(...a)))
const slices=Array.from({length:61},(_,i)=>profile.getPoint(i/60))
function surface(x,y){
  const i=Math.max(1,slices.findIndex(p=>p.y>=y))
  const p=slices[i-1].clone().lerp(slices[i],(y-slices[i-1].y)/(slices[i].y-slices[i-1].y))
  return p.z+Math.sqrt(Math.max(0,p.x*p.x-x*x))*(1.035-.22*y)
}
const face=new T.LatheGeometry(slices.map(p=>new T.Vector2(p.x,p.y)),48)
const fp=face.attributes.position
for(let i=0;i<fp.count;i++){
  const p=slices[i%slices.length]
  fp.setZ(i,p.z+fp.getZ(i)*(1.035-.22*p.y))
}
face.computeVertexNormals()
const noseGeo=sphere.clone(),np=noseGeo.attributes.position
for(let i=0;i<np.count;i++)np.setX(i,np.getX(i)*(1+.32*np.getY(i)))
noseGeo.computeVertexNormals()

// The horn curls both outwards and backwards. Each ridge narrows towards
// the pointed tip, leaving a pocket for the soft ear in front of it.
function hornShape(){
  const path=new T.CatmullRomCurve3([
    [.298,.388,.026],[.467,.471,-.036],[.666,.458,-.113],
    [.774,.34,-.149],[.787,.18,-.095],[.737,.074,.028],
    [.697,.063,.174],[.648,.102,.314],[.606,.173,.381]
  ].map(a=>new V(...a)))
  const length=128,sides=16
  const g=new T.TubeGeometry(path,length,1,sides,false)
  const p=g.attributes.position,colors=[]
  for(let i=0;i<=length;i++){
    const t=i/length,c=path.getPointAt(t)
    const groove=Math.pow(.5+.5*Math.cos(tau*(t*6+t*t*2.6)),7)
    const radius=(.134-.03*t-.103*t**3)*(1-.072*groove)
    for(let j=0;j<=sides;j++){
      const k=i*(sides+1)+j
      const v=new V().fromBufferAttribute(p,k).sub(c).multiplyScalar(radius).add(c)
      p.setXYZ(k,v.x,v.y,v.z)
      const shade=(1-.16*groove)*(.83+.17*Math.sin(t*pi))
      colors.push(shade,shade,shade)
    }
  }
  g.computeVertexNormals()
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  return g
}
const horn=hornShape(),honey=new T.MeshStandardMaterial({color:0xffdc74,vertexColors:true,roughness:.69,emissive:0x643403})
const earGeo=sphere.clone(),ep=earGeo.attributes.position
for(let i=0;i<ep.count;i++){
  const f=ep.getX(i)
  ep.setXYZ(i,.185+f*.218,ep.getY(i)*.088*(1-.42*f)-.042*f*f,ep.getZ(i)*.068-.147*f)
}
earGeo.computeVertexNormals()
const turned=points=>new T.LatheGeometry(points.map(a=>new T.Vector2(...a)),18)
const shank=turned([[0,-.71],[.116,-.71],[.112,-.669],[.088,-.614],[.069,-.542],[.063,-.44],[.069,-.31],[.086,-.15],[.103,0],[0,0]])
const hoof=turned([[0,-.83],[.109,-.83],[.12,-.818],[.119,-.763],[.114,-.703],[.106,-.689],[0,-.689]])
const curve=(points,r)=>new T.TubeGeometry(new T.CatmullRomCurve3(points.map(v=>new V(...v))),14,r,7)
const traced=(arr,r)=>curve(arr.map(([x,y])=>[x,y,surface(x,y)+.005]),r)
const smileGeo=traced([[-.135,-.423],[-.1,-.47],[0,-.49],[.1,-.47],[.135,-.423]],.012)
const philtrum=traced([[0,-.239],[0,-.346],[0,-.49]],.007)
const lidGeo=curve([[-.049,-.016,0],[0,.043,.006],[.049,-.016,0]],.018)
function lipShape(width,base,height){
  const g=new T.PlaneGeometry(1,1,20,6),p=g.attributes.position
  for(let i=0;i<p.count;i++){
    const u=p.getX(i)*2,x=width*u
    const y=base+.036*u*u-height*Math.sqrt(Math.max(0,1-u*u))*(.5-p.getY(i))
    p.setXYZ(i,x,y,surface(x,y)+.022)
  }
  g.computeVertexNormals()
  return g
}
const opened=lipShape(.153,-.43,.105),pink=lipShape(.076,-.486,.035)
{
  const p=pink.attributes.position
  for(let i=0;i<p.count;i++)p.setZ(i,p.getZ(i)+.008)
}

export function model(body,head,large){
  const legs=[]
  const fleece=coat(body,1,.977,1.095,large)
  const fibers=new T.LineSegments(hairs[large?1:0],silk)
  fleece.add(fibers)
  fleece.tint=new T.Vector3(1,1,1)
  fleece.charge=0
  // Materials are shared. Set the current coat for both render passes.
  fleece.onBeforeRender=fibers.onBeforeRender=function(){
    fluff.tint.value.copy(fleece.tint)
    fluff.charge.value=fleece.charge
    this.material.uniformsNeedUpdate=true
  }
  // Reuse both meshes. Hysteresis avoids toggling as the sheep takes a step.
  fleece.detail=size=>{
    if(large?size>48:size<56)return
    large=!large
    fleece.geometry=wool[large?1:0]
    fibers.geometry=hairs[large?1:0]
  }
  const tail=part(body,sphere,ivory,0,.02,-1.02,.165,.17,.145)
  for(const side of [-1,1]){
    for(const j of [-1,1]){
      const leg=group(body,j*.318,-.50,side*.425)
      part(leg,shank,0x423b44)
      part(leg,hoof,0x221f26)
      legs.push(leg)
    }
  }
  return {legs,fleece,tail,...sheepHead(head)}
}

export function sheepHead(head){
  const eyes=[],ears=[],lids=[],pupils=[]
  part(head,face,charcoal)
  for(const side of [-1,1]){
    const half=group(head)
    half.scale.x=side
    part(half,horn,honey)
    const ear=group(head,.445*side,.315,.258)
    ear.scale.x=side
    part(ear,earGeo,0x3e3642)
    ears.push(ear)
    const x=.42*side,y=-.05,z=surface(x,y)
    const eye=group(head,x,y,z)
    eye.rotation.y=.59*side
    const pupil=group(eye)
    part(pupil,sphere,ebony,0,0,-.001,.071,.091,.05)
    part(pupil,sphere,0x9d948c,-.004,.01,.047,.027,.027,.009)
    eyes.push(eye);pupils.push(pupil)
    const lid=part(head,lidGeo,0x19151a,x,y,z+.016)
    lid.rotation.y=eye.rotation.y
    lids.push(lid)
  }
  for(const [x,y,z,r] of [[-.315,.55,.158,.182],[-.17,.611,.251,.195],[.31,.554,.165,.183],[.172,.598,.27,.204],[.039,.649,.132,.233],[-.025,.599,.324,.197]]){
    part(head,sphere,ivory,x,y,z,r,r*.956,r)
  }
  const nose=part(head,noseGeo,velvet,0,-.211,surface(0,-.211)-.004,.148,.108,.064)
  part(head,philtrum,0x21171e)
  const smile=part(head,smileGeo,0x180f14)
  const giggle=group(head,0,-.46,.68)
  part(giggle,opened,0x54171d,0,.46,-.68)
  part(giggle,pink,0xff9296,0,.46,-.68)
  const sprigs=group(head,-.04,-.46,surface(0,-.46)+.031)
  for(const side of [-1,1]){
    const leaf=part(sprigs,sphere,side>0?0x9fcc35:0x599a24,side*.116,.006,.012,.134,.023,.012)
    leaf.rotation.z=.12+side*.21
  }
  return {eyes,ears,lids,pupils,nose,smile,giggle,sprigs}
}
