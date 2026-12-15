import {vapor} from './vapor.js'
import * as T from 'three'
export function sky(scene,U,vaporImage){
U.party={value:new T.Vector3()}
U.dream={value:0}
let bg=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:U,vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,.99,1.);}',fragmentShader:`
uniform vec4 light,air;
uniform vec3 seasons;
uniform float span;
uniform vec3 bow,party;
float hash(vec2 p){
  vec3 a=fract(p.xyx*vec3(.1031,.103,.0973));
  a+=dot(a,a.yzx+33.33);
  return fract((a.x+a.y)*a.z);
}
uniform sampler2D tex;uniform float time;varying vec2 v;
void main(){
float t=time;
float width=span/941.;
vec2 uv=v;
// Continue the photographed hills to the sides. Reproject the slope at
// each seam, keeping the foot of the meadow aligned with the grass mesh.
float extent=max(1.,width*.73);
float u=(v.x-.5)*extent+.5;
float wide=smoothstep(1.,1.75,extent);
u+=wide*.06*sin(13.*v.x+7.*v.y);
uv.x=1.-abs(mod(u,2.)-1.);
float land=1.-smoothstep(.39,.51,v.y);
uv.y+=land*smoothstep(.0,.16,v.y)*(v.x-uv.x)*.072;
uv.y+=min(1.,extent-1.)*.014*sin(v.x*17.+v.y*12.)*smoothstep(.0,.21,v.y);
uv.y+=wide*.012*sin(v.x*40.-v.y*11.)*smoothstep(.36,.46,v.y);
vec3 col=texture2D(tex,uv).rgb;
float meadow=1.-smoothstep(.41,.46,v.y+.072*v.x);
float luminance=dot(col,vec3(.22,.69,.09));
vec3 snow=mix(vec3(.59,.73,.91),vec3(1.,.995,.966),smoothstep(.13,.87,luminance));
col=mix(col,vec3(col.g*1.19,col.g*.79,col.b*.81),seasons.x*meadow*.92);
col=mix(col,snow,seasons.y*(.24+.75*meadow));
col+=vec3(.062,.047,.039)*seasons.z*meadow;
float a=smoothstep(.55,1.,v.y);
vec3 sky=mix(vec3(.42,.78,1.),vec3(.058,.39,.87),pow(a,.68));
float glow=length((v-vec2(-.15,.82))*vec2(.7,1.));
sky+=vec3(.38,.22,.09)*exp(-4.*glow);
float dusk=light.x,night=light.y,dawn=light.z;
vec2 px=v*vec2(span,1672.);
float h=smoothstep(.486,.94,v.y);
vec3 sunset=mix(vec3(1.,.745,.365),vec3(1.,.398,.416),smoothstep(0.,.42,h));
sky=mix(sky,mix(sunset,vec3(.286,.208,.592),smoothstep(.19,1.,h)),dusk);
sky=mix(sky,mix(vec3(1.,.803,.657),vec3(.277,.595,.927),h),dawn);
sky=mix(sky,mix(vec3(.216,.315,.604),vec3(.066,.102,.272),h),night);
vec2 sun=vec2((305.+dusk*432.-dawn*137.)*width,1550.-dusk*615.-dawn*576.);
float d=length(px-sun)/min(1.42,sqrt(width));
vec3 sunshine=(1.-night)*(vec3(1.,.72,.34)*(.52*exp(-d/118.)+.35*exp(-d/53.))+
    (1.-smoothstep(46.,50.,d))*vec3(.81,.91,.7));
if(night>0.){
  vec2 grid=mat2(.94,.341,-.341,.94)*px/49.;
  vec2 cell=floor(grid);
  float r=hash(cell);
  vec2 pt=(fract(grid)-.047-.906*vec2(r,hash(cell+10.)))*49.;
  float f=dot(pt,pt);
  float sparkle=exp(-f*.34)+.09*exp(-f*.044);
  if(r>.89)sparkle+=exp(-abs(pt.x*pt.y)*.54-f*.018);
  sky+=night*sparkle*(.67+.33*sin(t*2.+r*45.))*smoothstep(.18,.49,hash(cell-35.));
  vec2 moon=px-vec2(642.*width,1552.);
  float m=length(moon);
  sky+=night*vec3(.47,.71,1.)*exp(-m/93.)*.6;
  float crescent=(1.-smoothstep(56.,58.,m))*smoothstep(50.,52.,length(moon-vec2(22.,19.)));
  sky=mix(sky,vec3(.99,.972,.854),night*crescent*(1.-party.x));
  if(party.x>0. && m<89.){
    vec2 q=moon/80.;
    vec3 n=vec3(q,sqrt(max(0.,1.-dot(q,q))));
    vec2 tile=vec2(atan(n.x,n.z)*6.+party.y*.81,asin(clamp(q.y,-1.,1.))*6.);
    vec2 seam=abs(fract(tile)-.5);
    float edge=1.-smoothstep(.38,.51,max(seam.x,seam.y));
    vec3 hue=.56+.42*cos(hash(floor(tile))*5.+vec3(.7,2.1,3.9));
    float spec=pow(max(0.,dot(n,normalize(vec3(-.43,.41,1.)))),11.);
    vec3 glass=mix(vec3(.19,.21,.45),hue,edge)*(.71+.3*n.z)+edge*spec*.89;
    glass+=.42*pow(1.-n.z,3.);
    sky=mix(sky,glass,(1.-smoothstep(78.,81.,m))*party.x);
  }
}
sky=mix(sky,vec3(.382,.514,.633)+.23*(1.-h),light.w*.48);
vec3 rainbow=vec3(0.);
float opacity=0.;
if(air.y>0.){
  // Signed distance to a circular arc keeps each colour the same
  // thickness all the way to the horizon, even on an ultrawide screen.
  float offset=length(px-vec2(span*.5,bow.x))-bow.y;
  float dist=.943+offset/bow.z;
  float hue=clamp((1.015-dist)/.145,0.,1.)*.78;
  rainbow=.14+.86*clamp(abs(fract(hue+vec3(0.,.6667,.3333))*6.-3.)-1.,0.,1.);
  float band=smoothstep(.85,.901,dist)*(1.-smoothstep(.989,1.035,dist));
  opacity=.72*air.y*band*smoothstep(.461,.533,v.y)*(1.-night*.84);
}
// The HDR sun can exceed white. Mask the disc and halo under the
// rainbow before compositing, so its colours survive the final exposure.
sky+=sunshine*(1.-smoothstep(.0,.57,opacity));
col=mix(col,sky,smoothstep(.502,.535,v.y));
float wave=sin(v.x*8.-t*.8+v.y*19.)+.5*sin(t*.9-v.x*4.-v.y*30.);
float grass=1.-smoothstep(.36,.42,v.y);
col*=mix(vec3(1.),vec3(1.025,.991,.985)*(.95+.07*wave),grass);
col+=vec3(.11,.044,.008)*exp(-4.*length(v-vec2(.0,.51)));
col=mix(min(col,vec3(1.)),rainbow,opacity);
gl_FragColor=vec4(pow(col,vec3(2.2)),1.);}`}))
bg.frustumCulled=false;scene.add(bg)
const bow=U.bow={value:new T.Vector3()}
const map=new T.Texture(vaporImage)
map.colorSpace=T.SRGBColorSpace
let tex=Array.from({length:4},(_,i)=>{let m=map.clone();m.repeat.set(.5,.5);m.offset.set(i%2*.5,Math.floor(i/2)*.5);return m})
let clouds=[],cores=[]
function cloud(x,y,w,h,i,z,opacity=1,tint=0xffffff){
let s=new T.Sprite(new T.SpriteMaterial({map:tex[i],color:tint,opacity,transparent:true,depthWrite:false}))
s.position.set(x,1672-y,z);s.scale.set(w,h,1)
scene.add(s);return s}
const gas=vapor(scene,tex,cloud,U.time)
for(let [i,[x,y,w,h,c]] of [
[460,495,890,320,0],[220,447,408,320,2],[704,444,450,338,1],[375,361,540,438,1],[551,343,516,527,0],
[332,462,408,340,3],[610,446,418,331,2],[462,428,426,407,1],[188,511,280,160,2],[703,513,302,188,3]
].entries()){
let s=gas.bank(x,y,w,h,c,i)
cores.push({x,y,w,h,s,i})}
for(let i=0;i<12;i++){
let w=160+((i*57)%170)
let s=cloud(0,0,w,w*(.19+.09*(i%3)),i%4,-1250+i,.43+i%3*.12)
clouds.push({s,i,w})}
let halo=cloud(0,0,1,1,2,745)
function band(x,y){
  if(U.air.value.y<.17||y>889)return -1
  const {x:cy,y:r,z:s}=bow.value
  const u=(.072-(Math.hypot(x-U.span.value*.5,1672-y-cy)-r)/s)/.145
  return u<-.08||u>1.08?-1:Math.max(0,Math.min(6,Math.floor(u*7)))
}
return {halo,cores,band,step(t,active,dt){
gas.stir(t,active,dt)
const width=U.span.value/941,spread=Math.min(1.53,Math.sqrt(width))
const landscape=T.MathUtils.smoothstep(U.span.value,1120,2150)
const lift=landscape*U.air.value.y
// Fit the arc by its height above the mountains and its half chord.
const rise=222+132*landscape
const half=Math.min(1260,U.span.value*(.455-.10*landscape))
const radius=(half*half+rise*rise)/(2*rise)
bow.value.set(794+rise-radius,radius,426+76*landscape)
for(let {s,i,w} of clouds){
 s.visible=i<Math.round(5*Math.sqrt(width))
 s.material.opacity=(.43+i%3*.12)*(1-.78*lift)
 s.position.x=U.air.value.x*48+((i*523+t*(9+i%4*4))%(U.span.value+429))-205
 s.position.y=930+Math.min(1,width-1)*(i%3)*96+Math.sin(i*9)*51+Math.sin(i+t*.71)*8
 s.scale.x=w*(1+.1*Math.sin(t*.77+i))}
const sx=spread*(1-.18*lift),sy=1-.23*lift
for(let {s,x,y,w,h,i} of cores){
 s.position.x=U.span.value*.5+(x-470.5)*sx+U.air.value.x*(92+i*2)+Math.sin(t*.42)*45+Math.sin(t*.76+i*3)*14
 s.position.y=1672-420-(y-420)*sy+118*lift-112*U.party.value.x+Math.sin(t*.6+i*2)*11
 s.scale.set(w*sx*(1+.064*Math.sin(t*.67+i)),h*sy*(1+.077*Math.cos(t*.86+i)),1)
 if(active?.merge){
   const pulse=Math.sin(Math.PI*Math.min(1,(t-active.drop)/.69))
   s.scale.multiplyScalar(1+.17*pulse*Math.exp(-Math.hypot(x-active.x,y-active.y)/260))
 }
 s.material.color.setHex(i>4?0xf5f0ff:0xffffff).multiplyScalar(1-U.light.value.w*.53-U.party.value.z*.32)
 s.rotation.z=.055*Math.sin(t*.54+i)
}
}}
}
