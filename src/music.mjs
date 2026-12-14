// APT. (ROSÉ & Bruno Mars), instrumental chiptune arrangement for the meadow.
// Render once on the first tap. The audio device loops the score even on
// phones where a busy WebGL frame could delay a JavaScript sequencer.
const bpm=149, bars=24, rate=24000
const step=rate*60/bpm/4
const beats=bars*4
export function score(){
  const pcm=new Float32Array(Math.round(step*bars*16))
  let seed=3157
  const noise=()=>((seed=seed*16807%2147483647)/2147483647)*2-1
  // The lead and its answer use different pulse widths. Smooth the edges
  // over a few samples to take the sting out of the high register.
  function note(at,len,key,level,width=.35,bend=0){
    const start=Math.round(at*step),n=Math.round(len*step)
    const hz=440*2**((key-69)/12)/rate
    let phase=0,v=0
    for(let j=0;j<n;j++){
      phase+=hz*(1+bend*(j/n)**3)
      phase-=Math.floor(phase)
      const wave=width===0?1-4*Math.abs(phase-.5):2*((phase<width?1:0)-width)
      v+=.53*(wave-v)
      const env=Math.min(1,j/78,(n-1-j)/240)*(1-.32*j/n)
      pcm[(start+j)%pcm.length]+=level*env*v
    }
  }
  function drum(at,kind,gain){
    const start=Math.round(at*step)
    const n=Math.round(rate*[.19,.15,.066][kind])
    let phase=0,prev=0
    for(let i=0;i<n;i++){
      const t=i/rate,r=noise()
      let v
      if(!kind){
        phase+=(54+154*Math.exp(-t*51))/rate
        v=Math.sin(Math.PI*2*phase)*Math.exp(-t*20)+.3*r*Math.exp(-t*390)
      }else if(kind===1){
        v=(r*.75+prev*.25)*Math.exp(-t*24)+.54*Math.sin(1190*t)*Math.exp(-t*39)
      }else v=(r-prev)*Math.exp(-t*65)
      pcm[(start+i)%pcm.length]+=gain*v*Math.min(1,(n-i)/100)
      prev=r
    }
  }
  // Sixteenth-note offsets, MIDI pitch and length. The chant trades
  // places with a second voice, then returns with a higher counterline.
  const hook=[[0,70,3],[4,70,1],[6,72,1.55],[8,70,1],[10,70,1.65],[12,72,2]]
  const answer=[[0,70,2],[4,67,1],[6,70,1.8],[8,72,1.8],[10,70,1.8],[12,72,3.6]]
  const bridge=[
    [[0,75,3.6],[4,72,1.5],[6,72,1.6],[8,75,3.5],[12,72,1.7],[14,72,1.6]],
    [[0,75,3.7],[4,72,1.7],[6,75,3.4],[10,79,1.2],[12,77,2.5]],
    [[0,75,3.4],[4,72,3.3],[8,75,3.4],[12,72,3.3]],
    [[0,75,3.6],...answer.slice(2)],
    [[0,68,3.8],[4,72,1.7],[6,75,1.6],[8,80,3],[12,79,3]],
    [[0,77,3],[4,74,1.7],[6,70,1.7],[8,75,3.3],[12,77,3.4]],
    [[0,79,5.5],[6,75,1.7],[8,72,3.4],[12,70,1.7],[14,67,1.6]],
    [[0,72,2],[4,72,1.7],[6,74,3.7],[10,75,3.6]]
  ]
  for(let bar=0;bar<bars;bar++){
    const at=bar*16,part=bar%4,verse=bar>=8&&bar<16
    const root=verse&&bar>=12?[32,34,36,36][part]:36
    const phrase=verse?bridge[bar-8]:part===3?answer:hook
    for(const [i,key,len] of phrase){
      const bend=!verse&&len>=2?-.115:0
      note(at+i,len,key,.097,verse?.25:.46,bend)
      note(at+i,len,key-12,.064,0,bend)
      note(at+i+3,len,key,.019,.25,bend)
    }
    for(const i of [0,6,10])drum(at+i,0,.39)
    for(const i of [4,12])drum(at+i,1,.25)
    for(let i=0;i<16;i+=2)drum(at+i,2,i%4?.105:.045)
    if(part===3)for(const i of [14,15])drum(at+i,1,i===14?.12:.17)
    const bass=bar<4?[[0,0,4],[10,0,1.8],[14,-2,1.7]]:
      [[0,0,3.6],[4,12,1.5],[6,0,3.2],[10,7,1.8],[12,12,1.7],[14,verse?7:-2,1.5]]
    for(const [i,key,len] of bass){
      note(at+i,len,root+key,.21,0)
      note(at+i,len,root+key+12,.034,.25)
    }
    if(bar>=4){
      const chord=[root+24,root+(root===36?27:28),root+31,root+36]
      for(const i of [2,6,10,14]){
        const pitch=chord[(i-2)/4]
        note(at+i,1.22,pitch,.05,.2)
        if(bar>=16)note(at+i+1,.86,pitch+12,.033,.32)
      }
      if(bar%8===7)for(let i=0;i<4;i++)note(at+14+i*.5,.48,chord[3-i]+12,.058,.35)
    }
  }
  return {pcm,rate,beats}
}

export function musicPlayer(ctx,output){
  const {pcm,rate,beats}=score()
  const buffer=ctx.createBuffer(1,pcm.length,rate)
  buffer.copyToChannel(pcm,0)
  let source,gain,start
  return {
    play(){
      source=ctx.createBufferSource()
      source.buffer=buffer
      source.loop=true
      gain=ctx.createGain()
      source.connect(gain).connect(output)
      start=ctx.currentTime
      source.start(start)
    },
    stop(){
      gain.gain.setTargetAtTime(0,ctx.currentTime,.014)
      source.stop(ctx.currentTime+.09)
      source=null
    },
    beat(){
      if(!source||ctx.state!=='running')return null
      return Math.max(0,ctx.currentTime-start-(ctx.outputLatency||0))*beats/buffer.duration
    }
  }
}
