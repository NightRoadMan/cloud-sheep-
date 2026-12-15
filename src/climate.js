import * as T from 'three'

const smooth=T.MathUtils.smoothstep
const clamp=T.MathUtils.clamp
export function climate(scene,U,audio){
  const state={night:0,rain:0,tilt:0,dawn:0,dusk:0,dew:0}
  // A manual sunset should not advance the season clock.
  const seasons=U.seasons={value:new T.Vector3()}
  const light=U.light={value:new T.Vector4()}
  const air=U.air={value:new T.Vector4()}
  const timeButton=document.querySelector('#time')
  const phone=document.querySelector('#tilt')
  let phase=0,seek=0,wet=-100,elapsed=0,tilt=0,enabled=false
  function label(){
    const i=Math.round(phase)%4
    timeButton.dataset.phase=i
    timeButton.title=['Перейти к закату','Перейти к ночи','Перейти к рассвету','Перейти ко дню'][i]
    timeButton.setAttribute('aria-label',timeButton.title)
  }
  label()
  timeButton.onclick=()=>{
    seek=Math.max(Math.round(phase),seek)+1
  }
  function orient(e){
    if(!enabled||e.gamma==null||e.beta==null)return
    const angle=(screen.orientation?.angle??window.orientation??0)*Math.PI/180
    const rad=Math.PI/180
    // Project gravity into the screen's horizontal axis, including landscape.
    tilt=clamp((Math.cos(angle)*Math.sin(e.gamma*rad)*Math.cos(e.beta*rad)+
      Math.sin(angle)*Math.sin(e.beta*rad))*2.6,-1,1)
  }
  const Sensor=window.DeviceOrientationEvent
  phone.hidden=!(Sensor&&navigator.maxTouchPoints)
  phone.onclick=async()=>{
    if(!enabled&&Sensor.requestPermission){
      try{
        if(await Sensor.requestPermission()!=='granted')throw Error()
      }catch{
        phone.title='Доступ к наклону выключен в браузере'
        phone.setAttribute('aria-label',phone.title)
        phone.dataset.denied='true'
        return
      }
    }
    delete phone.dataset.denied
    enabled=!enabled
    tilt=0
    if(enabled)window.addEventListener('deviceorientation',orient)
    else window.removeEventListener('deviceorientation',orient)
    phone.setAttribute('aria-pressed',String(enabled))
    phone.title=enabled?'Выключить наклон':'Включить наклон'
    phone.setAttribute('aria-label',phone.title)
  }
  function shower(){wet=elapsed}
  function step(dt){
    elapsed+=dt
    const previous=Math.round(phase)
    phase=phase<seek?Math.min(seek,phase+dt/4):phase+dt/90
    if(Math.round(phase)!==previous)label()
    const weight=i=>1-smooth(Math.abs((phase+6-i)%4-2),.25,.75)
    const year=elapsed/360
    const season=i=>1-smooth(Math.abs((year+6-i)%4-2),.28,.72)
    seasons.value.set(season(1),season(2),season(3)) // autumn, winter, spring
    const dusk=weight(1),night=weight(2),dawn=weight(3)
    const age=elapsed-wet
    const rain=smooth(age,0,.8)*(1-smooth(age,6,8))
    const dew=smooth(age,6.6,8.8)*(1-smooth(age,16,21))
    state.tilt+=(tilt-state.tilt)*(1-Math.exp(-dt*5))
    Object.assign(state,{night,dawn,dusk,rain,dew})
    light.value.set(dusk,night,dawn,rain)
    air.value.set(state.tilt,dew,phase%4,elapsed)
    audio.weather?.(rain,night)
    const dim=Math.round(100-65*night-18*rain-9*dusk)
    if(dim!==state.dim){
      document.body.style.setProperty('--light',dim+'%')
      state.dim=dim
    }
    drops.visible=rain>0||dew>0||night>0||seasons.value.y>0
  }
  // Four types of light in one draw call: rain, splashes, dew and fireflies.
  const geometry=new T.BufferGeometry(),seeds=[]
  let seed=487261
  const random=()=> (seed=seed*16807%2147483647)/2147483647
  for(let i=0;i<810;i++)seeds.push(random(),random(),random(),i<350?0:i<435?1:i<511?2:i<560?3:4)
  geometry.setAttribute('seed',new T.Float32BufferAttribute(seeds,4))
  geometry.setAttribute('position',new T.BufferAttribute(new Float32Array(seeds.length/4*3),3))
  const drops=new T.Points(geometry,new T.ShaderMaterial({
    uniforms:U,depthWrite:false,transparent:true,
    vertexShader:`
    attribute vec4 seed;
    uniform vec4 light,air;uniform vec3 party;
    uniform float time,pixel,span;
    uniform vec3 seasons;
    varying vec4 data;varying vec3 disco;
    void main(){
      disco=vec3(0.);
      float k=seed.w,t=air.w,x=seed.x*941.,y=0.,z=650.;
      float reach=0.,alpha=0.,a=air.x*.42+.12;
      float ground=990.+x*.13+seed.y*560.;
      float width=span/941.;
      if(k<.5){
        float f=fract(seed.z+t*(.73+.47*seed.y));
        float start=506.+abs(x-470.)*.114;
        y=mix(start,ground,f);
        x=span*.5+air.x*94.+(x-470.)*.83*min(1.53,sqrt(width))+(y-start)*a+sin(t*2.+seed.y*7.)*8.;
        reach=15.+seed.y*24.;
        alpha=light.w*(.24+.46*seed.z)*smoothstep(0.,.13,f);
        if(seed.z<.48)z=-210.;
      }else if(k<1.5){
        float f=fract(seed.z+t*1.7);
        y=ground; reach=6.+16.*f;alpha=light.w*(1.-f)*.8;
      }else if(k<2.5){
        y=ground; reach=10.+seed.z*15.;
        alpha=air.y*pow(.5+.5*cos(t*3.+seed.x*195.),5.);
        z=y-1094.;
      }else if(k<3.5){
        y=835.+seed.y*690.+sin(t*1.3+seed.x*20.)*35.;
        x+=cos(t*.77+seed.z*43.)*48.;
        reach=29.+seed.y*37.+party.x*42.;
        y+=party.x*63.*sin(party.y*1.57+seed.z*27.);
        disco=party.x*(.56+.52*cos(seed.x*33.+party.y*.6+vec3(0.,2.1,4.2)));
        alpha=light.y*(.62+.38*sin(seed.x*71.+t*2.4));
      }
      if(k>3.5){
        y=fract(seed.z+t*(.055+.065*seed.y))*1672.;
        x+=18.*sin(t+seed.x*136.)+air.x*37.;
        reach=6.+seed.y*10.;
        alpha=seasons.y*(1.-light.w)*(.47+.5*seed.z);
      }
      if(k>.5)x*=width;
      data=vec4(k,alpha,a,seed.z);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(x,1672.-y,z,1.);
      gl_PointSize=max(1.,reach*pixel);
    }`,
    fragmentShader:`
    varying vec4 data;varying vec3 disco;
    void main(){
      vec2 p=gl_PointCoord*2.-1.;
      float d=length(p),f;
      vec3 c=vec3(.72,.91,1.);
      if(data.x<.5){
        f=(1.-smoothstep(.01,.115,abs(p.x-data.z*p.y)))*(1.-smoothstep(.56,1.,d));
      }else if(data.x<1.5){
        f=1.-smoothstep(.03,.22,abs(length(p*vec2(1.,3.))-.74));
      }else if(data.x<2.5){
        f=exp(-d*d*17.)+(1.-smoothstep(0.,.15,min(abs(p.x),abs(p.y))))*(1.-smoothstep(.08,1.,d));
        c=vec3(1.);
      }else if(data.x<3.5){
        f=exp(-d*d*5.)*.56+exp(-d*d*69.)*2.;
        c=mix(vec3(1.,.67,.012),vec3(1.,1.,.18),1.-smoothstep(.05,.22,d));
        c=mix(c,disco*2.4,clamp(length(disco),0.,1.));
      }
      if(data.x>3.5){c=vec3(.92,.97,1.);f=1.-smoothstep(.1,.93,d);}
      gl_FragColor=vec4(c,clamp(f*data.y,0.,1.));
    }`
  }))
  drops.frustumCulled=false
  drops.renderOrder=5
  scene.add(drops)
  return {state,step,shower}
}
