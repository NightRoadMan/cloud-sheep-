// Project the area occupied by each lamb onto the sloping pasture. Stretch the
// vertical axis so a circular clearance in this space covers a wider silhouette.
const BASE=941,HEIGHT=1672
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
  // A sheep moving downhill grows over the course of its stride.
  const gap2=((Math.max(a.size,b.size)+Math.max(c.size,d.size))*radius)**2
  if(distance2(a,c,d)<gap2||distance2(c,a,b)<gap2||
     distance2(b,c,d)<gap2||distance2(d,a,b)<gap2)return false
  return !(cross(a,b,c)*cross(a,b,d)<0&&cross(c,d,a)*cross(c,d,b)<0)
}
function end(h){
  return h.route?.to??h.leap?.top??h.pos
}
export function canEat(h,now){
  return h&&!h.walk&&!h.hug&&h.sleep<.15&&now-h.born>.65&&now-h.fed>1.55
}

export function pasture(herd,random=Math.random){
  let width=BASE
  const slope=x=>x*BASE/width
  const zoom=()=>Math.min(1.36,Math.sqrt(width/BASE))
  // The pasture slopes down to the right. Its projection is linear in
  // hoof height, while drag and path coordinates refer to the body.
  const horizon=x=>1020+slope(x)*.115
  const sizeAt=(x,feet)=>Math.max(21,23+(feet-horizon(x))*.205)*zoom()
  function projected(h,x,y){
    const m=zoom()*h.stature
    return Math.min(sizeAt(x,1520)*h.stature,Math.max(21*m,(23+(y-horizon(x))*.205)*m/(1-.205*m)))
  }
  const destination=(h,x,y)=>point(x,y,projected(h,x,y))
  function inside(p){
    const margin=Math.max(59,1.47*p.size)
    return p.x>=margin&&p.x<=width-margin&&p.y>=992+.128*slope(p.x)+.39*p.size&&p.y+p.size<=1520
  }
  // Preserve individual sheep across rotations. Place the largest first
  // and only search nearby if a narrower screen would overlap two sheep.
  function resize(next){
    const scale=next/width
    width=next
    const placed=[]
    reservation=null
    for(const h of [...herd].sort((a,b)=>b.size-a.size)){
      if(h.toss){
        h.pos.x*=scale
        continue
      }
      const old=h.pos
      h.route=h.leap=h.visit=null
      h.walk=false
      h.stride=0
      h.rest=Math.max(-1.4,Math.min(1.4,h.angle))
      const size=h.baseSize*zoom()
      const x=Math.max(64,Math.min(width-64,old.x*scale)),y=old.y+h.size
      let spot
      for(let factor of [1,.85,.67,.5,.32]){
        for(let i=0;i<6000;i++){
          const a=i*2.399963,r=14*Math.sqrt(i),s=size*factor
          const p=point(x+r*Math.cos(a),y-s+r*.78*Math.sin(a),s)
          if(inside(p)&&placed.every(b=>clear(p,p,b,b))){spot=p;break}
        }
        if(spot)break
      }
      h.pos=spot||point(x,y-size,size)
      h.depth=h.pos.y
      h.size=h.pos.size
      placed.push(h.pos)
    }
  }
  const range=(a,b)=>a+(b-a)*random()
  let nextExit=0,nextLeap=6.4,clock=0,serial=0
  let reservation=null,nextVisit=.92,lastRunner=null,insect=0
  const traits=['shy','friendly','curious','sleepy','bouncy','friendly','curious']
  let nextHug=14
  function create(x,y,size,angle,born,baby=false){
    const pos=point(x,y-size,size)
    const id=serial++
    const stature=baby?.54:Math.min(1.13,Math.max(.81,size/sizeAt(x,y)))
    return {baby,voice:6-id%7,fed:-10,baseSize:size/zoom(),stature,trait:traits[id%traits.length],sleep:0,wakeUntil:0,scaredUntil:0,hideUntil:0,pos,depth:pos.y,angle,rest:angle,step:0,stride:0,
      next:clock+(born<0?[.42,2.1,1.25,3.6,.85,2.05,4.25][id]??range(1,4):range(2.5,4.2)),
      grazing:born<0&&id%3!==2?1:0,route:null,leap:null,lastLeap:-100}
  }
  function free(from,to,ignore){
    if(reservation&&!clear(from,to,reservation,reservation))return false
    return herd.every(h=>h===ignore||h.toss||clear(from,to,h.pos,end(h)))
  }
  function landing(x,y,limit=Infinity){
    // Reserve a clear spot before the puff starts its descent.
    reservation=null
    for(const factor of [1,.82,.66,.48,.31]){
      for(let i=0;i<4600;i++){
        const a=i*2.399963,r=15*Math.sqrt(i)
        const px=x+r*Math.cos(a),py=y+r*Math.sin(a)*.84
        const size=Math.min(limit,Math.max(21,sizeAt(px,py)*factor))
        const p=point(px,py-size,size)
        if(inside(p)&&free(p,p)){
          reservation=p
          return {tx:px,ty:py,size}
        }
      }
    }
    return null
  }
  // Search sideways first to keep the requested depth. A preview does
  // not reserve space until the finger lets go.
  function placement(h,x,y,commit=false){
    const targetX=Math.max(59,Math.min(width-59,x))
    const foot=Math.max(horizon(targetX)+16,Math.min(1520,y+projected(h,targetX,y)))
    // Clamp samples to the front row. Near the bottom edge, a free strip
    // between two paths can be narrower than a step of the spiral.
    for(const [factor,count] of [[1,430],[.92,530],[.84,700],[.76,850],[.69,1000],[.88,2450]]){
      for(let i=0;i<count;i++){
        const a=i*2.399963,r=14*Math.sqrt(i)
        const px=targetX+r*Math.cos(a),py=Math.min(1520,foot+r*.46*Math.sin(a))
        const size=sizeAt(px,py)*h.stature*factor
        const p=point(px,py-size,size)
        if(!inside(p)||!free(p,p,h))continue
        if(commit)reservation=p
        return p
      }
    }
    return null
  }
  function settle(h,spot){
    if(spot!==reservation)return
    reservation=null
    h.pos=spot
    h.depth=spot.y
    h.size=spot.size
    h.baseSize=h.size/zoom()
    halt(h)
  }
  function halt(h){
    h.wakeUntil=clock+4
    h.sleep=0
    h.visit=null
    if(h.route)h.rest=h.angle
    h.route=null
    h.stride=0
    h.leap=null
    h.next=clock+range(1.55,2.7)
  }
  function feed(h,now){
    if(!canEat(h,now)||!herd.includes(h))return false
    halt(h)
    h.fed=now
    h.grazing=0
    return true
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
    const score=h=>h.size+((h.pos.x<width/2)===(!insect)?30:0)-(lastRunner===h?65:0)
    const options=available.filter(h=>!h.walk&&h.trait!=="shy").sort((a,b)=>score(b)-score(a))
    for(const h of options){
      const inward=h.pos.x<width/2?1:-1
      for(const length of [2.65,2.2,1.6,1.1, .8]){
        for(const dir of [inward,-inward]){
          for(const rise of [.31,0,.64,-.27]){
            const y=Math.min(h.depth+.82*h.size,h.pos.y+rise*h.size)
            const to=destination(h,h.pos.x+dir*length*h.size,y)
            if(!inside(to)||!free(h.pos,to,h)||to.x+dir*h.size*1.55>width-65||to.x+dir*h.size*1.55<65)continue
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
      const to=destination(h,h.pos.x+dx,y)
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
      const dir=h.pos.x<width/2?-1:1
      const to=point((dir>0?width:0)+dir*2.45*h.size,h.pos.y,h.size)
      if(!free(h.pos,to,h))continue
      route(h,to,true)
      nextExit=clock+.48
      break
    }
  }
  function skip(available){
    if(clock<nextLeap)return
    const options=available.filter(h=>!h.walk&&!h.route&&clock-h.lastLeap>9)
    options.sort((a,b)=>(b.trait==="bouncy"?130:0)+b.size-(a.trait==="bouncy"?130:0)-a.size)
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
    h.size=h.pos.size=r.from.size+(r.to.size-r.from.size)*progress
    h.baseSize=h.size/zoom()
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
  function shelter(h){
    h.hideUntil=clock+8.5
    h.grazing=0
    if(h.route)halt(h)
    // Try a spot just uphill of a neighbour, then a clear dash to either side.
    const near=herd.filter(b=>b!==h&&!b.walk).sort((a,b)=>
      Math.abs(a.pos.x-h.pos.x)-Math.abs(b.pos.x-h.pos.x))
    const candidates=near.map(b=>destination(h,b.pos.x,b.pos.y-1.09*(h.size+b.size)))
    const side=h.pos.x<width/2?-1:1
    for(const d of [side,-side]){
      for(const k of [2.4,1.35,.72])candidates.push(destination(h,h.pos.x+d*k*h.size,h.pos.y))
    }
    for(const to of candidates){
      const gap=Math.hypot(to.x-h.pos.x,to.y-h.pos.y)
      if(gap>h.size*5||gap<h.size*.42||!inside(to)||!free(h.pos,to,h))continue
      route(h,to,false)
      h.route.duration=h.route.length/(h.size*3.8)+.21
      h.route.rotate=.26
      return
    }
  }
  function shy(h,flies){
    if(h.trait!=='shy'||!flies||h.route||clock<h.scaredUntil)return
    const fly=flies.find(p=>Math.hypot(p.x-h.pos.x,p.y-h.pos.y)<h.size*2+52)
    if(!fly)return
    h.scaredUntil=clock+2.3
    const sign=Math.sign(h.pos.x-fly.x)||1
    for(const k of [2,1,.6]){
      const to=destination(h,h.pos.x+sign*h.size*k,h.pos.y)
      if(!inside(to)||!free(h.pos,to,h))continue
      route(h,to,false)
      h.route.duration=.63
      return
    }
  }
  function befriend(available,onHug){
    if(clock<nextHug||!onHug)return
    nextHug=clock+2
    for(const h of available){
      if(h.trait!=='friendly'||h.visit||h.leap||h.route||h.walk)continue
      for(const b of available){
        if(h===b||b.visit||b.leap||b.route||b.walk)continue
        const dx=b.pos.x-h.pos.x,dy=b.pos.y-h.pos.y
        const sum=h.size+b.size
        if(Math.abs(dy)>.54*sum||Math.abs(dx)>2.9*sum||Math.abs(dx)<1.48*sum)continue
        if(!free(h.pos,point(b.pos.x-Math.sign(dx)*1.62*sum,h.pos.y,h.size),h))continue
        onHug(h,b)
        nextHug=clock+19
        return
      }
    }
  }
  function grow(h){
    if(!h.baby||h.walk||h.hug||h.flight||reservation)return false
    const feet=h.pos.y+h.size
    for(let i=0;i<3400;i++){
      const a=i*2.4,r=Math.sqrt(i)*13
      const x=h.pos.x+r*Math.cos(a),foot=Math.min(1520,feet+r*.52*Math.sin(a))
      const size=Math.max(sizeAt(x,foot),h.size*1.48)
      const p=point(x,foot-size,size)
      if(!inside(p)||!free(p,p,h))continue
      halt(h)
      h.stature=1
      h.pos=p
      h.depth=p.y
      h.size=size
      h.baseSize=size/zoom()
      h.baby=false
      h.grazing=0
      return true
    }
    return false
  }
  function gather(x,y){
    const dist=h=>Math.hypot(h.pos.x-x,h.pos.y-y)
    for(const h of [...herd].sort((a,b)=>dist(b)-dist(a))){
      if(h.walk||h.sleep>.2||h.hug||h.flight||h.leap||h.visit||clock<h.nextCall)continue
      const angle=Math.atan2(y-h.pos.y,x-h.pos.x)
      const length=Math.min(620,dist(h)-120-h.size*1.65)
      if(length<40)continue
      for(const [factor,bias] of [[1,0],[.82,-.45],[.82,.45],[.55,0],[.37,-.65],[.37,.65],[.2,0]]){
        const to=destination(h,h.pos.x+Math.cos(angle+bias)*length*factor,h.pos.y+Math.sin(angle+bias)*length*factor)
        if(!inside(to)||!free(h.pos,to,h))continue
        route(h,to,false)
        h.route.duration=h.route.length/(h.size*3.4)+.3
        h.route.rotate=.32
        h.nextCall=clock+.6
        h.grazing=0
        break
      }
    }
  }
  // The final swipe is a screen-space vector, independent of the direction
  // of the spin. The sheep is airborne and no longer occupies a pasture lane.
  function bowl(h,vx,vy){
    const length=Math.hypot(vx,vy)
    if(!length)return
    halt(h)
    h.grazing=0
    h.walk=true
    const dx=vx/length,dy=vy/length,margin=h.size*3
    const edge=(x,d,limit)=>d===0?Infinity:((d>0?limit+margin:-margin)-x)/d
    const distance=Math.min(edge(h.pos.x,dx,width),edge(h.pos.y,dy,HEIGHT))
    const duration=.32+.69*distance/Math.hypot(width,HEIGHT)
    const speed=distance/duration
    h.toss={vx:dx*speed,vy:dy*speed,age:0,duration,margin}
    for(const other of herd){
      if(other.walk||other.hug||other.visit||other.flight)continue
      const x=other.pos.x-h.pos.x,y=other.pos.y-h.pos.y
      const along=x*dx+y*dy,across=Math.abs(x*dy-y*dx)
      if(along<=0||across>1.55*(h.size+other.size))continue
      halt(other)
      other.leap={start:clock+Math.max(0,along/speed-.43),
        top:other.pos,height:.88,twist:Math.sign(dx)||1}
    }
  }
  function flyOut(h,dt){
    const f=h.toss
    f.age+=dt
    h.pos.x+=dt*f.vx
    h.pos.y+=dt*f.vy
    const {x,y}=h.pos
    return x < -f.margin||x>width+f.margin||y < -f.margin||y>HEIGHT+f.margin
  }
  function tick(dt,now,held,remove,carrying=false,world={}){
    clock+=dt
    const wet=world.rain>.12,night=world.night>.54
    const awake=h=>now-h.fed>1.55&&h!==held&&h!==world.partner&&!h.hug&&!h.visit&&!h.leap&&now-h.born>1.5&&now-h.tickled>1.55
    const ready=herd.filter(h=>!h.walk&&awake(h))
    const available=ready.filter(h=>h.sleep<.16)
    depart(ready)
    if(world.dancing){
      // Give the flock time to land before the next automatic activity.
      nextVisit=Math.max(nextVisit,clock+2.5)
      nextLeap=Math.max(nextLeap,clock+5)
      nextHug=Math.max(nextHug,clock+8)
    }else if(!night&&!wet){
      if(!carrying)invite(available)
      skip(available.filter(h=>!h.visit))
      if(!held&&!carrying)befriend(available,world.onHug)
    }
    for(const h of [...herd]){
      if(h.toss){
        if(flyOut(h,dt))remove(h)
        continue
      }
      if(held===h||world.partner===h||h.hug)continue
      if(world.dancing&&!h.walk){
        // A route can be abandoned in place: its whole path was reserved.
        // Let a jump or a butterfly already on a nose finish naturally.
        if(h.route)halt(h)
        h.next=clock+1.4+h.size*.009
      }else if(!h.walk&&awake(h)){
        if(wet&&h.hideUntil<clock)shelter(h)
        else if(!night&&!wet&&h.sleep<.1)shy(h,world.flies)
      }
      const sleepy=night&&!world.dancing&&!wet&&!h.walk&&awake(h)&&clock>=h.wakeUntil
      if(sleepy&&h.route){h.route=null;h.stride=0;h.rest=h.angle*.58}
      const rate=sleepy&&h.trait==='sleepy'?5.5:3.8
      h.sleep+=(Number(sleepy)-h.sleep)*(1-Math.exp(-dt*rate))
      if(h.visit&&clock>=h.visit.sneeze+1.38)h.visit=null
      if(h.leap&&clock-h.leap.start>=1.08)h.leap=null
      if(h.route){
        if(advance(h)){remove(h);continue}
      }else{
        h.angle+=(h.rest-h.angle)*(1-Math.exp(-dt*3))
        if(!wet&&!night&&!sleepy&&clock>=h.next&&available.includes(h)&&!h.leap&&!h.visit)wander(h)
      }
      const feeding=!world.dancing&&now-h.fed>1.55&&!wet&&!sleepy&&h.sleep<.15&&!h.visit&&!h.leap&&!h.route&&clock<h.next-.42
      h.grazing+=(Number(feeding)-h.grazing)*(1-Math.exp(-dt*5))
    }
  }
  return {grow,gather,bowl,resize,create,halt,feed,perch,landing,projected,placement,settle,tick,release(){reservation=null},get time(){return clock}}
}
