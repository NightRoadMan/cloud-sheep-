import * as T from 'three'
export function field(scene,U,rand){
let anchors=[],anchor=0,pos=[],colors=[],bend=[],idx=[]
function point(x,y,z,w,c,l){
anchors.push(anchor);pos.push(x,1672-y,z);bend.push(w);colors.push(...c.map(a=>a*l))}
function blade(x,y,h,w,lean,c,z){
anchor=x;let j=pos.length/3
for(let k=0;k<=3;k++){
let a=k/3,b=a*a,X=x+lean*b
for(let side of [-1,1])point(X+w*(1-a)*side,y-h*a,z,h*b,c,(.75+.47*a)*(1+.075*side))
if(k){idx.push(j,j+1,j+2,j+2,j+1,j+3);j+=2}
}}
function flower(x,y,h,r,z){
let tilt=rand()*.54+.42,off=rand()*6
blade(x,y,h,1,0,[.42,.63,.19],z)
function disk(cx,cy,rx,ry,a,c,d){
anchor=x;let j=pos.length/3
point(x+cx,y-h+cy*tilt,z+d,h,c,.94)
for(let k=0;k<=8;k++){
let u=rx*Math.cos(k*.785398),v=ry*Math.sin(k*.785398)
point(x+cx+u*Math.cos(a)-v*Math.sin(a),y-h+(cy+u*Math.sin(a)+v*Math.cos(a))*tilt,z+d,h,c,1-.13*Math.sin(a))
if(k)idx.push(j,j+k,j+k+1)
}}
let col=rand()<.12?[1,.79,.38]:[1,.99,.96]
for(let k=0;k<9;k++){let a=k*.69813+off;disk(Math.cos(a)*r*.57,Math.sin(a)*r*.57,r*.52,r*.222,a,col,1)}
disk(0,0,r*.36,r*.41,0,[1,.7,.14],2)}
for(let i=0;i<4400;i++){
let x=rand()*980-20,y=984+x*.128+rand()*(800-x*.128),d=(y-980)/700
let z=y-1100,h=(5+d*d*87)*(.35+rand()),c=rand()
let bright=.82+.16*Math.sin(.014*x+.038*y)+.12*Math.sin(.033*y-.018*x)
let col=[.215+c*.38,.43+c*.30,.084+c*.08].map(v=>v*bright)
for(let j=0;j<3;j++)blade(x+rand()*h*.16,y,h*(.62+rand()*.45),.52+h*.031,h*(rand()-.4)*.91,col,z+j*.1)
if(rand()<.047 && (d<.44||y>1560||x<90||x>850||rand()<.2))flower(x,y,h*1.19+6,(1.75+d*d*14)*(.53+rand()),z+2)
}
let geo=new T.BufferGeometry();geo.setAttribute("anchor",new T.Float32BufferAttribute(anchors,1))
for(let [k,arr,n] of [['position',pos,3],['tint',colors,3],['bend',bend,1]])geo.setAttribute(k,new T.Float32BufferAttribute(arr,n))
geo.setIndex(idx)
let grass=new T.Mesh(geo,new T.ShaderMaterial({side:T.DoubleSide,uniforms:U,vertexShader:`
uniform vec3 seasons;uniform float span;uniform vec4 air,light;attribute float anchor;attribute vec3 tint;attribute float bend;uniform float time;uniform vec3 impact;varying vec3 color;
void main(){
vec3 p=position;float t=time;
float wind=sin(.016*anchor+.022*p.z-2.65*t)+.43*sin(.032*anchor-.056*p.z-3.86*t)+.1*sin(.068*anchor-5.*t);
float width=span/941.;
p.x+=(width-1.)*anchor;
float dist=distance(impact.xy,vec2(anchor*width,572.-p.z));
float wave=exp(-abs(dist-impact.z*315.)*.021)*exp(-impact.z*1.6);
p.x+=(.165+.29*wind+.72*air.x+.29*light.w+wave*smoothstep(-45.,45.,anchor*width-impact.x)*2.-wave)*bend;
p.y-=bend*(.064*wind*wind+.035*wind+.41*wave);
color=tint*(.99+.076*wind);
if(tint.g>tint.r){
  color=mix(color,vec3(color.g*1.24,color.g*.79,color.b*.79),seasons.x);
}else if(tint.b>.3){
  color=mix(color,vec3(1.,.66,.81),seasons.z*.9);
}
color=mix(color,vec3(.43,.59,.76)+.46*color.g,seasons.y);
gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
fragmentShader:'varying vec3 color;void main(){gl_FragColor=vec4(pow(color,vec3(2.2)),1.);}' }))
grass.frustumCulled=false
scene.add(grass)
}
export function lens(R,cam,scene,U){
const target=new T.WebGLRenderTarget(1,1,{samples:2})
let post=new T.Scene()
post.add(new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
uniforms:{dream:U.dream,party:U.party,span:U.span,light:U.light,air:U.air,pic:{value:target.texture}},vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:`
varying vec2 v;uniform float dream;uniform vec3 party;uniform float span;uniform sampler2D pic;uniform vec4 air,light;
void main(){
float blur=1.-smoothstep(.007,.105,v.y);
vec3 c=texture2D(pic,v).rgb;
if(blur>.001){
vec2 p=vec2(1.,0.);float sum=1.;
for(int i=0;i<24;i++){
 p=mat2(-.73737,.67549,-.67549,-.73737)*p;
 vec3 a=texture2D(pic,v+p*sqrt(float(i)+.5)*vec2(2.54/span,.00152)*blur).rgb;
 float w=1.+pow(a.g,5.)*3.;sum+=w;c+=a*w;
}c/=sum;}
c=pow(c,vec3(.454545));c*=1.-.135*dot((v-.5)*vec2(1.3,1.),(v-.5)*vec2(1.3,1.));
c+=vec3(.062,.02,.001)*exp(-4.*length(v-vec2(.06,.73)));
// Colour the ground, clouds and wool together. Preserve bright firefly cores.
float ground=1.-smoothstep(.512,.56,v.y);
float haze=sin(v.x*13.+v.y*56.+air.w*.36)+.6*sin(v.x*24.-air.w*.47+v.y*97.);
float mist=exp(-pow(abs(v.y-.381+haze*.012)*16.,2.));
c=mix(c,vec3(1.,.897,.826),light.z*mist*.55);
c=mix(c,c*vec3(1.08,.8,.725)+vec3(.092,.027,.064),light.x*(.36+.64*ground));
c+=light.z*vec3(.067,.032,.018)*ground;
float star=smoothstep(.54,.99,c.r)*smoothstep(.63,1.,c.g)*(1.-smoothstep(.35,.86,c.b));
vec3 blue=c*vec3(.42,.54,.8)+vec3(.002,.016,.075);
float vignette=dream*(1.-smoothstep(330.,367.,length((v-vec2(.5,1190./1672.))*vec2(span,1672.))));
float beamLight=party.x*smoothstep(.36,.83,c.r)*.39;
c=mix(c,blue,light.y*(1.-vignette)*(1.-beamLight)*(ground+(1.-ground)*smoothstep(.31,.89,c.r))*(1.-star));
c=mix(c,c*vec3(.72,.8,.91)+vec3(.025,.052,.074),light.w*ground);
if(party.x>0.){
  vec2 ray=vec2((v.x-.682)*span/1672.,v.y-.928);
  float angle=atan(ray.x,-ray.y);
  float beam=pow(max(0.,cos(angle*16.+sin(party.y*.46)*3.)),9.);
  vec3 tint=.55+.45*cos(angle*5.+party.y*.83+vec3(0.,2.1,4.2));
  c+=party.x*tint*(.045+.19*beam)*smoothstep(.04,.2,length(ray));
}
gl_FragColor=vec4(c,1.);}` })))
return ()=>{target.setSize(R.domElement.width,R.domElement.height);R.setRenderTarget(target);R.render(scene,cam);R.setRenderTarget(null);R.render(post,cam)}
}
