// Project the area occupied by each lamb onto the sloping pasture. Stretch the
// vertical axis so a circular clearance in this space covers a wider silhouette.
const WIDTH=941
const ratio=1.47
const radius=1.56
const clamp=v=>Math.max(0,Math.min(1,v))
const smooth=v=>clamp(v)**2*(3-2*clamp(v))
const point=(x,y,size)=>({x,y,size})
const cross=(a,b,p)=>(b.x-a.x)*(p.y-a.y)-(b.y-a.y)*(p.x-a.x)

function distance2(p,a,b){
  const dx=b.x-a.x,dy=(b.y-a.y)*ratio
  const u=p.x-a.x,v=(p.y-a.y)*ratio
  const f=clamp((u*dx+v*dy)/(dx*dx+dy*dy||1))
  return (u-f*dx)**2+(v-f*dy)**2
}

// Test the entire path, including its endpoints. Two routes must be disjoint
// even if one animal stops moving midway through a step.
export function clear(a,b,c,d){
  const gap2=((a.size+c.size)*radius)**2
  if(distance2(a,c,d)<gap2||distance2(c,a,b)<gap2||
     distance2(b,c,d)<gap2||distance2(d,a,b)<gap2)return false
  return !(cross(a,b,c)*cross(a,b,d)<0&&cross(c,d,a)*cross(c,d,b)<0)
}
function inside(p){
  const margin=Math.max(59,1.47*p.size)
  return p.x>=margin&&p.x<=WIDTH-margin&&p.y>=992+.128*p.x+.39*p.size&&p.y+p.size<=1520
}
function end(h){
  return h.route?.to??h.leap?.top??h.pos
}
export function pasture(herd,random=Math.random){
  const range=(a,b)=>a+(b-a)*random()
  let nextExit=0,nextLeap=6.4,clock=0,serial=0
  let reservation=null,nextVisit=.92,lastRunner=null,insect=0
  function create(x,y,size,angle,born){
    const pos=point(x,y-size,size)
    const id=serial++
    return {pos,depth:pos.y,angle,rest:angle,step:0,stride:0,
      next:clock+(born<0?[.42,2.1,1.25,3.6,.85,2.05,4.25][id]??range(1,4):range(2.5,4.2)),
      grazing:born<0&&id%3!==2?1:0,route:null,leap:null,lastLeap:-100}
  }
  function free(from,to,ignore){
    if(reservation&&!clear(from,to,reservation,reservation))return false
    return herd.every(h=>h===ignore||clear(from,to,h.pos,end(h)))
  }
  function landing(x,y){
    // Reserve a clear spot before the puff starts its descent.
    reservation=null
    for(const factor of [1,.82,.66,.48,.31]){
      for(let i=0;i<4600;i++){
        const a=i*2.399963,r=15*Math.sqrt(i)
        const px=x+r*Math.cos(a),py=y+r*Math.sin(a)*.84
        const size=Math.max(21,(23+(py-1020-px*.115)*.205)*factor)
        const p=point(px,py-size,size)
        if(inside(p)&&free(p,p)){
          reservation=p
          return {tx:px,ty:py,size}
        }
      }
    }
    return null
  }
  function halt(h){
    h.visit=null
    if(h.route)h.rest=h.angle
    h.route=null
    h.stride=0
    h.leap=null
    h.next=clock+range(1.55,2.7)
  }
  function perch(h,id,from){
    halt(h)
    const dir=Math.sign(h.angle)||1
    h.rest=.66*dir
    h.visit={insect:id,dir,from,start:clock,arrive:clock,land:clock+.32,sneeze:clock+1.58}
    h.next=clock+3.7
    nextVisit=clock+range(6,10)
    lastRunner=h
    insect=1-id
  }
  function route(h,to,exit){
    const from={...h.pos},dx=to.x-from.x,dy=to.y-from.y
    const heading=Math.atan2(dx,dy*1.6)
    const turn=Math.atan2(Math.sin(heading-h.angle),Math.cos(heading-h.angle))
    const length=Math.hypot(dx,dy*ratio)
    const speed=exit?Math.max(115,h.size*2.65):h.size*range(.82,1.23)
    h.route={from,to,start:clock,heading,turn,rotate:.25+Math.abs(turn)*.16,
      length,duration:length/speed+.35}
    h.walk=exit
    h.rest=heading
  }
  // Reserve the whole run before the butterfly invites a sheep to follow.
  function invite(available){
    if(clock<nextVisit)return
    const score=h=>h.size+((h.pos.x<WIDTH/2)===(!insect)?30:0)-(lastRunner===h?65:0)
    const options=available.filter(h=>!h.walk).sort((a,b)=>score(b)-score(a))
    for(const h of options){
      const inward=h.pos.x<WIDTH/2?1:-1
      for(const length of [2.65,2.2,1.6,1.1, .8]){
        for(const dir of [inward,-inward]){
          for(const rise of [.31,0,.64,-.27]){
            const y=Math.min(h.depth+.82*h.size,h.pos.y+rise*h.size)
            const to=point(h.pos.x+dir*length*h.size,y,h.size)
            if(!inside(to)||!free(h.pos,to,h)||to.x+dir*h.size*1.55>WIDTH-65||to.x+dir*h.size*1.55<65)continue
            route(h,to,false)
            const r=h.route
            r.rotate=.66+Math.abs(r.turn)*.12
            r.duration=r.length/(h.size*2.85)+.32
            const arrive=clock+r.rotate*.77+r.duration
            h.visit={dir,insect,start:clock,arrive,land:arrive+.88,sneeze:arrive+2.38}
            lastRunner=h
            insect=1-insect
            nextVisit=h.visit.sneeze+range(5.8,10.6)
            return
          }
        }
      }
    }
    nextVisit=clock+.65
  }
  function wander(h){
    for(let i=0;i<32;i++){
      const dir=random()<.5?-1:1
      const length=h.size*range(.72,2.35)*(i<18?1:.55)
      const dx=dir*length,dy=range(-.63,.63)*length
      const y=Math.max(h.depth-h.size*.82,Math.min(h.depth+h.size*.82,h.pos.y+dy))
      const to=point(h.pos.x+dx,y,h.size)
      if(!inside(to)||!free(h.pos,to,h))continue
      route(h,to,false)
      return
    }
    h.next=clock+range(.8,1.6)
  }
  function depart(available){
    if(clock<nextExit||herd.filter(h=>!h.walk).length<=10)return
    // An outer sheep whose way is clear can leave without crossing the flock.
    for(const h of available.sort((a,b)=>Number(b.size>=55)-Number(a.size>=55))){
      const dir=h.pos.x<WIDTH/2?-1:1
      const to=point((dir>0?WIDTH:0)+dir*2.45*h.size,h.pos.y,h.size)
      if(!free(h.pos,to,h))continue
      route(h,to,true)
      nextExit=clock+.48
      break
    }
  }
  function skip(available){
    if(clock<nextLeap)return
    const options=available.filter(h=>!h.walk&&!h.route&&clock-h.lastLeap>9)
    options.sort((a,b)=>b.size-a.size)
    for(const h of options){
      const height=range(.66,.99)
      const top=point(h.pos.x,h.pos.y-height*h.size,h.size)
      if(!free(h.pos,top,h))continue
      h.leap={top,height,start:clock,twist:random()<.5?-1:1}
      h.lastLeap=clock
      h.next=clock+range(1.5,3.3)
      nextLeap=clock+range(3.3,5.35)
      return
    }
    nextLeap=clock+.35
  }
  function advance(h){
    const r=h.route
    const elapsed=clock-r.start
    const u=clamp((elapsed-r.rotate*.77)/r.duration)
    const f=smooth(elapsed/r.rotate)
    h.angle=r.heading-r.turn*(1-f)
    // Short acceleration and braking ramps with constant speed in between.
    const a=Math.min(.25,.32/r.duration)
    const progress=(u<a?u*u/(2*a):u>1-a?1-a-(1-u)**2/(2*a):u-a/2)/(1-a)
    const x=r.from.x+(r.to.x-r.from.x)*progress
    const y=r.from.y+(r.to.y-r.from.y)*progress
    h.step+=Math.hypot(x-h.pos.x,(y-h.pos.y)*ratio)*4.65/h.size
    h.pos.x=x
    h.pos.y=y
    h.stride=clamp(Math.min(u,1-u)/a)
    if(u<1)return false
    h.route=null
    h.next=clock+range(2.15,4.95)
    h.rest=Math.max(-1.48,Math.min(1.48,h.angle))*.74
    if(h.visit){
      h.rest=.69*h.visit.dir
      h.next=h.visit.sneeze+range(2.5,3.9)
    }
    return h.walk
  }
  function tick(dt,now,held,remove,carrying=false){
    clock+=dt
    const available=herd.filter(h=>!h.walk&&h!==held&&!h.visit&&!h.leap&&now-h.born>1.5&&now-h.tickled>1.55)
    depart(available)
    if(!carrying)invite(available)
    skip(available.filter(h=>!h.visit))
    for(const h of [...herd]){
      if(held===h)continue
      if(h.visit&&clock>=h.visit.sneeze+1.38)h.visit=null
      if(h.leap&&clock-h.leap.start>=1.08)h.leap=null
      if(h.route){
        if(advance(h)){remove(h);continue}
      }else{
        h.angle+=(h.rest-h.angle)*(1-Math.exp(-dt*3))
        if(clock>=h.next&&available.includes(h)&&!h.leap&&!h.visit)wander(h)
      }
      const feeding=!h.visit&&!h.leap&&!h.route&&clock<h.next-.42
      h.grazing+=(Number(feeding)-h.grazing)*(1-Math.exp(-dt*5))
    }
  }
  return {create,halt,perch,landing,tick,release(){reservation=null},get time(){return clock}}
}
