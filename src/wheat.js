import * as T from 'three'

const seed=new T.SphereGeometry(1,9,7)
const gold=new T.MeshStandardMaterial({color:0xffc43a,roughness:.65,emissive:0x693407})
const straw=new T.MeshStandardMaterial({color:0xffde71,roughness:.72})
const leaf=new T.MeshStandardMaterial({color:0xa4da46,roughness:.8})
// Local origin at the mouth. Shorten the visible stalk after each bite.
export function earOfWheat(head){
  const ear=new T.Group()
  function part(material,x,y,w,h,angle=0){
    const mesh=new T.Mesh(seed,material)
    mesh.position.set(x,y,0)
    mesh.scale.set(w,h,w)
    mesh.rotation.z=angle
    ear.add(mesh)
  }
  part(straw,0,.35,.019,.39)
  part(leaf,-.081,.27,.045,.158,.64)
  part(leaf,.076,.22,.042,.14,-.64)
  for(let i=0;i<4;i++){
    for(const side of [-1,1])part(gold,side*.055,.38+.085*i,.049,.1,-side*.61)
  }
  part(straw,0,.752,.052,.11)
  ear.position.set(0,-.46,.743)
  ear.visible=false
  head.add(ear)
  return ear
}

export function feedControls(canvas,{start,move,finish,point}){
  const source=document.querySelector('#wheat'),treat=document.querySelector('#treat')
  let pointer=null,last=null
  const track=e=>{
    if(e.pointerId!==pointer)return
    last=e
    const aim=move(...point(e))
    treat.toggleAttribute('data-ready',!!aim)
    const x=aim?.x??e.clientX,y=aim?.y??e.clientY-32
    treat.style.transform='translate('+(x-30)+'px,'+(y-30)+'px) scale('+(aim?.scale??1)+')'
  }
  function end(cancel){
    if(pointer===null)return
    pointer=last=null
    source.removeAttribute('data-dragging')
    finish(cancel)
  }
  source.onpointerdown=e=>{
    if(e.button!==0||pointer!==null||!start())return
    pointer=e.pointerId
    source.setPointerCapture(pointer)
    source.setAttribute('data-dragging','')
    track(e)
  }
  source.onpointermove=track
  source.onpointerup=e=>{
    if(e.pointerId!==pointer)return
    track(e)
    end(false)
  }
  source.onlostpointercapture=source.onpointercancel=e=>{
    if(e.pointerId===pointer)end(true)
  }
  // A keyboard activation offers a stalk to the closest awake sheep.
  source.onclick=e=>{
    if(e.detail!==0||!start())return
    const b=canvas.getBoundingClientRect()
    move(...point({clientX:b.left+b.width/2,clientY:b.top+b.height*.8}),true)
    finish(false)
  }
  return {cancel:()=>end(true),update(awake){
    if(pointer===null)source.disabled=!awake
    else if(last)track(last)
  }}
}
