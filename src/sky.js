import * as T from 'three'
export function sky(scene,U){
let bg=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:U,vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,.99,1.);}',fragmentShader:`
uniform sampler2D tex;uniform float time;varying vec2 v;
void main(){
float t=time;
vec3 col=texture2D(tex,v).rgb;
float a=smoothstep(.55,1.,v.y);
vec3 sky=mix(vec3(.42,.78,1.),vec3(.058,.39,.87),pow(a,.68));
float glow=length((v-vec2(-.15,.82))*vec2(.7,1.));
sky+=vec3(.38,.22,.09)*exp(-4.*glow);
col=mix(col,sky,smoothstep(.54,.605,v.y));
float wave=sin(v.x*8.-t*.8+v.y*19.)+.5*sin(t*.9-v.x*4.-v.y*30.);
float grass=1.-smoothstep(.36,.42,v.y);
col*=mix(vec3(1.),vec3(1.025,.991,.985)*(.95+.07*wave),grass);
col+=vec3(.11,.044,.008)*exp(-4.*length(v-vec2(.0,.51)));
gl_FragColor=vec4(pow(col,vec3(2.2)),1.);}`}))
bg.frustumCulled=false;scene.add(bg)
const map=new T.TextureLoader().load(document.images[1].src,()=>tex.forEach(t=>t.needsUpdate=true))
map.colorSpace=T.SRGBColorSpace
let tex=Array.from({length:4},(_,i)=>{let m=map.clone();m.repeat.set(.5,.5);m.offset.set(i%2*.5,Math.floor(i/2)*.5);return m})
let clouds=[],cores=[]
function cloud(x,y,w,h,i,z,opacity=1,tint=0xffffff){
let s=new T.Sprite(new T.SpriteMaterial({map:tex[i],color:tint,opacity,transparent:true,depthWrite:false}))
s.position.set(x,1672-y,z);s.scale.set(w,h,1)
scene.add(s);return s}
for(let [i,[x,y,w,h,c]] of [
[460,495,890,320,0],[220,447,408,320,2],[704,444,450,338,1],[375,361,540,438,1],[551,343,516,527,0],
[332,462,408,340,3],[610,446,418,331,2],[462,428,426,407,1],[188,511,280,160,2],[703,513,302,188,3]
].entries()){
let s=cloud(x,y,w,h,c,-850+i,i>4?.76:1,i>4?0xebe9fb:0xffffff)
cores.push({x,y,w,h,s,i})}
for(let i=0;i<5;i++){
let w=160+((i*57)%170)
let s=cloud(0,0,w,w*(.19+.09*(i%3)),i%4,-1250+i,.43+i%3*.12)
clouds.push({s,i,w})}
let halo=cloud(0,0,1,1,2,745)
return {halo,cores,step(t,active){
for(let {s,i,w} of clouds){
 s.position.x=((i*523+t*(9+i%4*4))%1370)-205
 s.position.y=930+Math.sin(i*9)*51+Math.sin(i+t*.71)*8
 s.scale.x=w*(1+.1*Math.sin(t*.77+i))}
let pull=active&&!active.lamb?Math.min(1,(t-active.start)*7)*Math.exp(-Math.hypot(active.x-active.sx,active.y-active.sy)/190):0
for(let {s,x,y,w,h,i} of cores){
 let m=pull?Math.exp(-Math.hypot(active.sx-x,active.sy-y)/180)*pull:0
 s.position.x=x+Math.sin(t*.42)*45+Math.sin(t*.76+i*3)*14+(m?(active.x-active.sx)*m:0)
 s.position.y=1672-y+Math.sin(t*.6+i*2)*11-(m?(active.y-active.sy+35)*m:0)
 s.scale.set(w*(1+.062*Math.sin(t*.67+i)-m*.13),h*(1+.067*Math.cos(t*.86+i)+m*.135),1)
 if(active?.merge){
   const pulse=Math.sin(Math.PI*Math.min(1,(t-active.drop)/.69))
   s.scale.multiplyScalar(1+.17*pulse*Math.exp(-Math.hypot(x-active.x,y-active.y)/260))
 }
 s.material.rotation=.055*Math.sin(t*.54+i)
}
}}
}
