import * as T from 'three'
export function breeze(scene,glow,rand){
let dust=[],butterflies=[]
for(let i=0;i<46;i++){
let n=rand()*8+3
let p=glow(scene,0xfff6a7,n,n,1)
dust.push({p,x:rand()*1000,y:120+rand()*640,s:rand()*27+10})}
for(let j=0;j<2;j++){
let insect=new T.Group(),wings=[]
let wing=new T.Shape()
wing.moveTo(0,0);wing.bezierCurveTo(2,10,20,17,17,7);wing.bezierCurveTo(16,2,12,-2,10,-3);wing.bezierCurveTo(15,-10,4,-14,0,0)
for(let sign of [-1,1]){
let o=new T.Group()
o.scale.x=sign
let outer=new T.Mesh(new T.ShapeGeometry(wing,6),new T.MeshBasicMaterial({color:0x763727,side:T.DoubleSide}))
let inner=outer.clone();inner.material=new T.MeshBasicMaterial({color:j?0xffd349:0xff9128,side:T.DoubleSide});inner.scale.set(.87,.87,1);inner.position.z=.1
o.add(outer,inner);insect.add(o);wings.push(o)}
scene.add(insect);butterflies.push({insect,wings,j})}
return t=>{
for(let {p,x,y,s} of dust){
p.position.set((x+t*s+14*Math.sin(t+x))%1040-40,y+20*Math.sin(t*1.7+x)+10*Math.sin(t*3+y),510)
p.material.opacity=(.5+.45*Math.sin(t*2.5+s))*.85}
for(let {insect:o,wings,j} of butterflies){
let k=t*.84+j*4
o.position.set((j?760:139)+Math.sin(k)*114+45*Math.cos(k*3),588-165*j+82*Math.sin(k*1.6)+Math.sin(t*5)*12,530)
o.rotation.set(.25*Math.sin(k),.35*Math.cos(k),Math.cos(k*1.6)*.74-.15)
o.scale.setScalar(j?.85:.68)
wings.forEach((w,i)=>w.rotation.y=(i?1:-1)*(.72+.72*Math.sin(t*28+j*6)))}
}}
