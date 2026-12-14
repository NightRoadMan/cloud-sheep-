import * as T from 'three'

// A small mesh per bank allows the near and far parts to move independently.
// The displacement falls off in world space around the point being held.
export function vapor(scene,textures,cloud,time){
  const origin=new T.Vector2(470,1250),pull=new T.Vector2(),velocity=new T.Vector2()
  const grid=new T.PlaneGeometry(1,1,52,34)
  function bank(x,y,w,h,c,i){
    const material=new T.MeshBasicMaterial({
      map:textures[c],color:i>4?0xf5f0ff:0xffffff,transparent:true,
      opacity:i>4?.66:.93,depthWrite:false,side:T.DoubleSide,forceSinglePass:true
    })
    material.onBeforeCompile=shader=>{
      Object.assign(shader.uniforms,{seconds:time,centerOfPull:{value:origin},
        offsetOfPull:{value:pull},layer:{value:i}})
      shader.vertexShader=`uniform float seconds,layer;
        uniform vec2 centerOfPull,offsetOfPull;
      `+shader.vertexShader.replace('#include <project_vertex>',`
        vec4 pos=modelMatrix*vec4(transformed,1.);
        vec2 d=pos.xy-centerOfPull;
        float strength=exp(-dot(d,d)/59500.);
        float phase=seconds*.84+layer*1.64;
        float flow=sin(phase+pos.y*.028+sin(pos.x*.023-phase));
        float curl=cos(pos.x*.026-phase+.72*flow);
        vec2 eddy=vec2(flow,curl)+.29*vec2(sin(pos.y*.09+phase*2.),cos(pos.x*.086-phase*2.));
        float speed=length(offsetOfPull);
        pos.xy+=eddy*(5.2+speed*strength*.05);
        pos.xy+=strength*(offsetOfPull*(.43+.032*layer)+vec2(-d.y,d.x)*.00105*speed*sin(phase));
        vec4 mvPosition=viewMatrix*pos;
        gl_Position=projectionMatrix*mvPosition;
      `)
    }
    const s=new T.Mesh(grid,material)
    s.scale.set(w,h,1);s.position.set(x,1672-y,-850+i)
    s.frustumCulled=false
    scene.add(s)
    return s
  }
  const wisps=Array.from({length:21},(_,i)=>{
    const s=cloud(0,0,1,1,i%4,-785+i,0,i%2?0xf4f5ff:0xffffff)
    s.visible=false
    return {s,x:0,y:0,vx:0,vy:0,alpha:0}
  })
  let last=null
  const goal=new T.Vector2()
  function stir(t,a,dt){
    const held=a?.cloud&&a.detached==null
    if(held&&a!==last){
      origin.set(a.sx,1672-a.sy)
      pull.multiplyScalar(.25)
      velocity.multiplyScalar(.15)
      last=a
    }
    goal.set(0,0)
    if(held)goal.set(a.x-a.sx,a.sy-a.y).clampLength(0,213)
    // A low-damping spring rolls the cloud back through its resting shape.
    const n=Math.max(1,Math.ceil(dt*90)),step=dt/n
    for(let k=0;k<n;k++){
      velocity.x+=((goal.x-pull.x)*148-velocity.x*11)*step
      velocity.y+=((goal.y-pull.y)*148-velocity.y*11)*step
      pull.addScaledVector(velocity,step).clampLength(0,240)
    }
    const dx=held?a.x-a.sx:0,dy=held?a.sy-a.y:0
    const reach=Math.hypot(dx,dy)
    for(let i=0;i<wisps.length;i++){
      const p=wisps[i],s=p.s,u=(i+.5)/wisps.length
      const angle=6.8*i+i*.53+t*(1.55+u)
      const r=(12+33*(1-u))*(.76+.36*Math.sin(i*7+t))
      const x=origin.x+u*dx+Math.sin(angle)*r
      const y=origin.y+u*dy+Math.cos(angle)*r
      if(!s.visible&&!held)continue
      if(!s.visible){
        p.x=x;p.y=y;p.vx=p.vy=0
        s.visible=true
      }
      if(held){
        const f=7+u*15
        for(let k=0;k<n;k++){
          p.vx+=((x-p.x)*f*f-p.vx*f*1.49)*step
          p.vy+=((y-p.y)*f*f-p.vy*f*1.49)*step
          p.x+=p.vx*step;p.y+=p.vy*step
        }
        p.alpha+=(.185+.22*u-p.alpha)*(1-Math.exp(-dt*10))
      }else{
        p.vx*=Math.exp(-dt*6)
        p.vy*=Math.exp(-dt*6)
        p.x+=dt*(p.vx+42*Math.sin(angle)+15)
        p.y+=dt*(p.vy+40*Math.cos(angle)+39)
        p.alpha*=Math.exp(-dt*(2.6+u))
        if(p.alpha<.009)s.visible=false
      }
      const size=held?180-64*u+Math.sin(i*3+t*2)*22+Math.min(42,reach*.1):s.scale.x+dt*94
      s.position.set(p.x,p.y,s.position.z)
      s.scale.set(size,size*(.82+.14*Math.sin(angle)),1)
      s.material.rotation=angle*.31
      s.material.opacity=p.alpha
    }
  }
  return {bank,stir}
}
