import baa from './baa.js'
import {musicPlayer} from './music.mjs'

const between=(a,b)=>a+Math.random()*(b-a)
const tau=2*Math.PI
export function meadowAudio(ctx){
  const master=ctx.createGain()
  master.gain.value=0
  master.connect(ctx.destination)
  function pan(x){
    const p=ctx.createStereoPanner()
    p.pan.value=x
    p.connect(master)
    return p
  }
  function volume(destination,level=1){
    const node=ctx.createGain()
    node.gain.value=level
    node.connect(destination)
    return node
  }
  function sway(param,rate,depth){
    const wave=ctx.createOscillator()
    wave.frequency.value=rate
    wave.connect(volume(param,depth))
    wave.start()
  }
  // Independent noise layers for the breeze, distant gusts and grass rustle.
  for(const [freq,q,level,rate,side] of [
    [310,.78,.21,.078,-.35],[510,1.1,.12,.121,.56],
    [2350,.84,.023,.27,-.68],[3700,1.3,.015,.32,.62]
  ]){
    const sr=24000, noise=ctx.createBuffer(1,Math.round(sr*between(3,5)),sr)
    const samples=noise.getChannelData(0)
    for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1
    const src=ctx.createBufferSource(), b=ctx.createBiquadFilter()
    src.buffer=noise
    src.loop=true
    b.type='bandpass'
    b.frequency.value=freq
    b.Q.value=q
    const gain=volume(pan(side),level)
    sway(b.frequency,rate*.83,freq*.28)
    sway(gain.gain,rate,level*.48)
    sway(gain.gain,rate*2.31,level*.24)
    src.connect(b).connect(gain)
    src.start()
  }

  const rain=volume(master,0)
  const shower=ctx.createBufferSource()
  shower.buffer=ctx.createBuffer(2,72000,24000)
  for(let channel=0;channel<2;channel++){
    const data=shower.buffer.getChannelData(channel)
    let drop=0
    for(let i=0;i<data.length;i++){
      if(Math.random()<.006)drop=Math.random()
      drop*=.983
      data[i]=between(-1,1)*(.19+drop)
    }
  }
  const filter=ctx.createBiquadFilter()
  filter.type='lowpass'
  filter.frequency.value=4700
  shower.loop=true
  shower.connect(filter).connect(rain)
  shower.start()

  // Each phrase uses a different pitch contour, pause and distance.
  const songs=[
    [[0,.19,2010,3160,2400],[.24,.12,2170,2930,3150],[.39,.18,3290,2770,1990]],
    [[0,.22,1630,2120,1830],[.32,.26,2330,1730,2690]],
    [[0,.11,3210,3730,2650],[.135,.11,3260,3660,2630],[.27,.12,3250,3550,2550],[.43,.17,2600,2990,2140]],
    [[0,.25,2250,1650,2340],[.29,.12,2500,3010,3200],[.46,.22,3000,2100,1710]]
  ]
  let phrase=0
  function bird(at){
    const notes=songs[phrase]
    phrase=(phrase+1+Math.floor(Math.random()*3))%songs.length
    const out=pan(between(-.84,.84)),pitch=between(.88,1.14)
    const level=between(.024,.055),tempo=between(.87,1.22)
    for(const [offset,length,a,b,c] of notes){
      const start=at+offset*tempo,d=length*tempo,voice=ctx.createOscillator()
      const g=volume(out,0),f0=between(.985,1.015)*pitch
      const curve=Float32Array.from({length:64},(_,i)=>{
        const k=i/63
        return f0*(a*(1-k)**2+2*b*k*(1-k)+c*k*k+37*Math.sin(k*tau*4))
      })
      voice.frequency.setValueCurveAtTime(curve,start,d)
      g.gain.setValueAtTime(0,start)
      g.gain.linearRampToValueAtTime(level,start+d*.18)
      g.gain.exponentialRampToValueAtTime(level*.6,start+d*.65)
      g.gain.exponentialRampToValueAtTime(.0001,start+d)
      voice.connect(g)
      voice.start(start)
      voice.stop(start+d+.01)
    }
  }

  const calls=baa.map(encoded=>{
    const pcm=atob(encoded),sample=ctx.createBuffer(1,pcm.length/2,24000)
    const data=sample.getChannelData(0)
    for(let i=0;i<data.length;i++){
      const v=pcm.charCodeAt(i*2)+256*pcm.charCodeAt(i*2+1)
      data[i]=(v>=32768?v-65536:v)/32768
    }
    return sample
  })
  let nextVoice=0,variation=0
  function bleat(x,size,at=ctx.currentTime){
    if(at<nextVoice)return
    // Play one complete field recording. Repeated strokes must not restart it.
    const src=ctx.createBufferSource()
    src.buffer=calls[variation]
    variation=(variation+1)%calls.length
    src.connect(volume(pan((x-.5)*1.12),.56+.19*Math.min(1,size/90)))
    src.start(at)
    nextVoice=at+src.buffer.duration+.24
    return src.buffer.duration
  }
  // A rising intake of breath, then a short noisy attack and a descending "oo".
  function achoo(x,size,at,breath){
    const out=pan((x-.5)*1.15)
    const pitch=(1.2-.0029*size)*between(.97,1.04)
    function envelope(curve,length){
      const gain=volume(out,0)
      gain.gain.setValueCurveAtTime(curve,at,length)
      return gain
    }
    const air=ctx.createBufferSource()
    air.buffer=ctx.createBuffer(1,14400,24000)
    const samples=air.buffer.getChannelData(0)
    for(let i=0;i<samples.length;i++)samples[i]=between(-1,1)
    const filter=ctx.createBiquadFilter()
    filter.type='bandpass'
    filter.Q.value=.82
    filter.frequency.setValueAtTime(breath?800:5100,at)
    filter.frequency.exponentialRampToValueAtTime(breath?2600:950,at+.29)
    const hiss=breath?[0,.03,.11,.19,.27,.16,0]:[0,.97,.84,.38,.16,.055,0]
    air.connect(filter).connect(envelope(hiss,breath?.35:.245))
    air.start(at)
    const contour=breath?[238,327,369,449,490,455]:[386,612,770,547,410,342,266,304]
    const tone=breath?[0,.017,.068,.12,.082,0]:[0,.044,.19,.31,.23,.14,.066,0]
    for(const harmon of [1,2,3]){
      const voice=ctx.createOscillator(),length=breath?.34:.39
      voice.frequency.setValueCurveAtTime(contour.map(v=>v*harmon*pitch),at,length)
      voice.connect(envelope(tone.map(v=>v/harmon**1.7),length))
      voice.start(at)
      voice.stop(at+length)
    }
  }
  function crunch(x){
    const out=pan((x-.5)*1.1)
    for(let i=0;i<3;i++){
      const start=ctx.currentTime+.14+i*.345
      const src=ctx.createBufferSource()
      src.buffer=ctx.createBuffer(1,4200,24000)
      const data=src.buffer.getChannelData(0)
      let level=0
      for(let j=0;j<data.length;j++){
        if(Math.random()<.006)level=Math.random()
        level*=.965
        data[j]=between(-1,1)*(.2+level)
      }
      const filter=ctx.createBiquadFilter()
      filter.type='bandpass'
      filter.frequency.value=between(1800,3200)
      const g=volume(out,0)
      g.gain.setValueCurveAtTime([0,.72,.45,.22,.14,.06,0],start,.17)
      src.connect(filter).connect(g)
      src.start(start)
    }
  }
  // A rising bubble as the wool dissolves, a lower, damped bounce on grass.
  function puff(x,size,at,rising){
    const out=pan((x-.5)*1.16)
    const pitch=1.12-.0016*Math.min(size,150)
    function pop(start,length,contour,level){
      for(const ratio of [1,2]){
        const osc=ctx.createOscillator()
        const gainNode=volume(out,0),gain=gainNode.gain
        osc.frequency.setValueCurveAtTime(contour.map(f=>f*pitch*ratio),start,length)
        gain.setValueAtTime(0,start)
        const peak=level*(ratio===1?1:.19)
        gain.linearRampToValueAtTime(peak,start+.008)
        gain.exponentialRampToValueAtTime(peak*.38,start+length*.32/ratio)
        gain.exponentialRampToValueAtTime(.0001,start+length/ratio)
        osc.connect(gainNode)
        osc.start(start)
        osc.stop(start+length)
      }
    }
    if(rising){
      pop(at,.29,[280,370,565,650,665,655,630],.37)
    }else{
      pop(at,.28,[335,192,143,132,124,120],.46)
      pop(at+.099,.15,[238,174,158,155],.105)
      // A short brush of grass at contact, using the existing noise buffer.
      const brush=ctx.createBufferSource(),filter=ctx.createBiquadFilter()
      brush.buffer=shower.buffer
      filter.channelCount=1
      filter.channelCountMode='explicit'
      filter.type='bandpass'
      filter.frequency.setValueAtTime(2350,at)
      filter.frequency.exponentialRampToValueAtTime(650,at+.125)
      const g=volume(out,0)
      g.gain.setValueCurveAtTime([0,.52,.24,.13,.055,0],at,.125)
      brush.connect(filter).connect(g)
      brush.start(at,0,.13)
    }
  }
  // Individual notes use one field recording so successive taps form a scale.
  function sing(x,h){
    const src=ctx.createBufferSource(),at=ctx.currentTime
    const key=[0,2,4,5,7,9,11][h.voice]+(h.baby?12:0)
    const rate=.8*2**(key/12)
    src.buffer=calls[0]
    src.playbackRate.value=rate
    const d=Math.min(.68,src.buffer.duration/rate)
    const gain=volume(pan(x-.5),.51)
    gain.gain.setValueAtTime(.51,at+d*.61)
    gain.gain.exponentialRampToValueAtTime(.0001,at+d)
    src.connect(gain)
    src.start(at)
    src.stop(at+d)
    return d
  }
  function chime(x){
    const out=pan(x-.5)
    for(const [i,hz] of [784,988,1175,1568].entries()){
      const at=ctx.currentTime+i*.072,o=ctx.createOscillator(),g=volume(out,0)
      o.frequency.value=hz
      g.gain.setValueAtTime(0,at)
      g.gain.linearRampToValueAtTime(.074,at+.009)
      g.gain.exponentialRampToValueAtTime(.0001,at+.61)
      o.connect(g);o.start(at);o.stop(at+.62)
    }
  }
  function airPop(x,storm){
    const at=ctx.currentTime+(storm?.54:0),d=storm?1.82:.42
    const src=ctx.createBufferSource(),b=ctx.createBiquadFilter(),g=volume(pan(x-.5),0)
    src.buffer=shower.buffer
    b.type='lowpass'
    b.frequency.setValueAtTime(storm?660:3600,at)
    b.frequency.exponentialRampToValueAtTime(storm?93:340,at+d*.53)
    g.gain.setValueCurveAtTime(storm?[0,1.4,.52,1.4,.77,.9,.46,.33,.15,0]:[0,1.1,.45,.28,.12,0],at,d)
    src.connect(b).connect(g)
    src.start(at,0,d)
    if(!storm)puff(x,65,at,true)
  }
  return {master,bird,bleat,rain,crunch,sing,chime,
    poof:x=>airPop(x,false),thunder:x=>airPop(x,true),
    cloud:(x,size,at=ctx.currentTime)=>puff(x,size,at,true),
    landing:(x,size,at=ctx.currentTime)=>puff(x,size,at,false),
    inhale:(x,size,at=ctx.currentTime)=>achoo(x,size,at,true),
    sneeze:(x,size,at=ctx.currentTime)=>achoo(x,size,at,false)}

}

export function soundControls(canvas){
  const button=document.querySelector('#sound')
  const music=document.getElementById('music')
  const Audio=window.AudioContext||window.webkitAudioContext
  if(!Audio){button.hidden=music.hidden=true;return {beat:()=>null,bleat(){},inhale(){},sneeze(){}}}
  let player,playing=false
  let ctx,mix,muted=false,nextSong=0,dark=false,lastWet=-1
  try{muted=localStorage.getItem('meadow-muted')==='yes'}catch{}
  function update(){
    const on=!!ctx&&ctx.state==='running'&&!muted&&!document.hidden
    button.setAttribute('aria-pressed',String(on))
    button.title=on?'Выключить звук':'Включить звук'
    button.setAttribute('aria-label',button.title)
    music.setAttribute('aria-pressed',String(playing))
    music.title=playing?'Выключить музыку и танцы':'Включить музыку и танцы'
    music.setAttribute('aria-label',music.title)
  }
  function schedule(){
    if(!ctx||ctx.state!=='running'||muted||document.hidden)return
    if(!dark&&!playing&&ctx.currentTime>=nextSong){
      mix.bird(ctx.currentTime+.32)
      nextSong=ctx.currentTime+between(1.85,4.7)
    }
  }
  function start(){
    if(muted||document.hidden)return
    if(!ctx){
      ctx=new Audio()
      mix=meadowAudio(ctx)
      ctx.onstatechange=()=>{update();schedule()}
      setInterval(schedule,400)
    }
    if(ctx.state!=='running')ctx.resume().catch(update)
    mix.master.gain.setTargetAtTime(.82,ctx.currentTime,.13)
    update()
    schedule()
  }
  function stop(){
    if(ctx){
      mix.master.gain.setTargetAtTime(0,ctx.currentTime,.025)
      setTimeout(()=>{if(muted||document.hidden)ctx.suspend().catch(update)},160)
    }
    update()
  }
  function mute(value){
    muted=value
    try{localStorage.setItem('meadow-muted',muted?'yes':'no')}catch{}
    if(muted){
      if(playing)player.stop()
      playing=false
      stop()
    }else start()
  }
  button.onclick=()=>mute(!!ctx&&ctx.state==='running'&&!muted)
  music.onclick=()=>{
    playing=!playing
    if(playing){
      mute(false)
      player??=musicPlayer(ctx,mix.master)
      player.play()
    }else player.stop()
    update()
  }
  for(const ev of ['pointerdown','pointerup','touchend','click']){
    canvas.addEventListener(ev,()=>{if(!ctx||ctx.state!=='running')start()},{passive:true})
  }
  document.querySelector('#wheat').addEventListener('pointerdown',start)
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden)stop()
    else if(ctx)start()
  })
  update()
  const play=name=>(x,size)=>{
    if(mix&&!muted&&!document.hidden)return mix[name](x,size)
  }
  return {beat:()=>playing?player.beat():null,weather(wet,night){
    dark=night>.45||wet>.34
    if(mix&&Math.abs(lastWet-wet)>.014){
      mix.rain.gain.setTargetAtTime(wet*.41,ctx.currentTime,.1)
      lastWet=wet
    }
  },sing:play('sing'),poof:play('poof'),chime:play('chime'),thunder:play('thunder'),cloud:play('cloud'),landing:play('landing'),
    crunch:play('crunch'),bleat:play('bleat'),inhale:play('inhale'),sneeze:play('sneeze')}
}
