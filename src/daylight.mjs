const phaseSeconds=90
const fadeSeconds=2

function smooth(x){
  const u=Math.max(0,Math.min(1,x))
  return u*u*(3-2*u)
}

// One clock for day, sunset, night and dawn. Tapping changes its position
// immediately. Only the lighting fades, from whatever is currently visible.
export function daylight(){
  let seconds=0,fade=1,from=null
  const sky={phase:0,dusk:0,night:0,dawn:0}
  function toggle(){
    const toNight=Math.round(sky.phase)%4<2
    seconds=toNight?2*phaseSeconds:0
    sky.phase=seconds/phaseSeconds
    from={dusk:sky.dusk,night:sky.night,dawn:sky.dawn}
    fade=0
  }
  function step(dt){
    seconds=(seconds+dt)%(4*phaseSeconds)
    sky.phase=seconds/phaseSeconds
    fade=Math.min(1,fade+dt/fadeSeconds)
    const mix=smooth(fade)
    function light(i,key){
      const distance=Math.abs((sky.phase+6-i)%4-2)
      const value=1-smooth((distance-.25)*2)
      return mix===1?value:from[key]*(1-mix)+value*mix
    }
    sky.dusk=light(1,'dusk')
    sky.night=light(2,'night')
    sky.dawn=light(3,'dawn')
  }
  return {sky,step,toggle}
}
