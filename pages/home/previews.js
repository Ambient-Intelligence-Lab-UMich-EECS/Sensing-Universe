// Four miniature scenes share a clock, the homepage motion control and the theme.
;(()=>{
 const {PI,sin,cos}=Math,turn=2*PI
 const annual=SensingScope.annual.slice(-15)
 const peak=Math.max(...annual,1)
 const mix=([x,y],[u,v],t)=>[x+(u-x)*t,y+(v-y)*t]
 function render(ctx,color,paint,t){
  const day=document.documentElement.dataset.theme==='light'
  const white=day?'#143350':'#f4fbff'
  ctx.lineJoin=ctx.lineCap='round'
  function path(points,alpha=.5,width=1,fill=0,ink=color){
   ctx.beginPath()
   for(const p of points)ctx.lineTo(...p)
   if(fill){
    ctx.closePath();ctx.fillStyle=ink;ctx.globalAlpha=fill;ctx.fill()
   }
   ctx.strokeStyle=ink;ctx.globalAlpha=alpha;ctx.lineWidth=width;ctx.stroke()
  }
  function ring([x,y],r,alpha,ratio=1){
   ctx.globalAlpha=alpha;ctx.strokeStyle=color;ctx.lineWidth=1
   ctx.beginPath();ctx.ellipse(x,y,r,r*ratio,0,0,turn);ctx.stroke()
  }
  function point([x,y],r,hot=false){
   ctx.fillStyle=color
   for(const [k,a] of [[3.4,.08],[1.9,.2],[1,.95]]){
    ctx.globalAlpha=a;ctx.beginPath();ctx.arc(x,y,k*r,0,turn);ctx.fill()
   }
   if(hot){ctx.globalAlpha=1;ctx.fillStyle=white;ctx.beginPath();ctx.arc(x,y,r*.7,0,turn);ctx.fill()}
  }
  function label([x,y],s,size=12){
   ctx.fillStyle=white;ctx.globalAlpha=.94;ctx.textAlign='center'
   ctx.font='500 '+size+'px "IBM Plex Mono", monospace'
   ctx.fillText(s,x,y)
  }
  ctx.fillStyle=color;ctx.globalAlpha=.18
  for(let x=0;x<320;x+=16)for(let y=8;y<144;y+=16)ctx.fillRect(x,y,1.2,1.2)
  paint({path,ring,point,label,t})
 }

 // Nearby papers form small constellations. Pulses travel between their hubs.
 function network({path,ring,point,t}){
  const hubs=[[51,75],[112,40],[158,95],[209,49],[264,86]].map(([x,y],i)=>
   [x+9*sin(t*.64+2*i),y+8*cos(t*.81+i)])
  for(const [i,j] of [[0,1],[0,2],[1,2],[1,3],[2,3],[2,4],[3,4]]){
   const a=hubs[i],b=hubs[j],p=(t*.39+i*.38+j*.62)%1
   path([a,b],.55,1.25)
   path([mix(a,b,Math.max(0,p-.24)),mix(a,b,p)],.95,1.8)
   point(mix(a,b,p),1.8,true)
  }
  hubs.forEach(([x,y],i)=>{
   const hub=[x,y],angle=t*(i%2?.29:-.32)+i
   let prev
   for(let j=0;j<12;j++){
    const phase=angle+j*turn/12,r=17+21*(1+sin(i+j*4))*.5
    const p=[x+r*1.14*cos(phase),y+r*.86*sin(phase)]
    path([hub,p],.37)
    if(prev&&j%4)path([prev,p],.24)
    point(p,1.1+.85*(1+sin(j*32+i)))
    prev=p
   }
   point(hub,i===2?5.3:4,true)
   const pulse=(.52*t+i*.45)%1
   ring(hub,8+13*pulse,1-pulse)
  })
 }
 function podium({path,label,point,t}){
  for(let i=0;i<6;i++)path([[36+i*8,128-i*4],[268+i*8,128-i*4]],.18)
  for(let i=0;i<12;i++)path([[31+i*20,130],[78+i*20,106]],.2)
  for(const [i,x] of [72,136,200].entries()){
   const y=119-[50,81,34][i]-8*sin(1.9*t+2*i)
   const a=[x,y],b=[x+45,y],c=[x+61,y-9],d=[x+16,y-9]
   path([a,b,[x+45,119],[x,119]],.92,1.2,.21)
   path([b,c,[x+61,110],[x+45,119]],.8,1,.1)
   path([a,b,c,d],1,1.3,.55)
   for(let j=114;j>y+3;j-=5)path([[x+2,j],[x+43,j]],.25)
   label([x+22.5,y+24],[2,1,3][i],19)
   const p=(t*.5+i*.33)%1
   path([mix(a,b,p),mix(d,c,p)],.82,2)
   point(mix(a,b,p),2,true)
  }
 }
 function timeline({path,label,point,ring,t}){
  const cursor=(t*2.7+4)%15
  const tops=annual.map((count,i)=>{
   const x=34+18*i,y=109-count/peak*61
   path([[x,109],[x,y]],i<cursor ? .86 : .31,8)
   return [x,y]
  })
  path([[22,115],[298,115]],.53)
  for(const [i,j] of [[0,10],[3,14],[5,9],[7,13],[9,14]]){
   const a=tops[i],b=tops[j],c=[(a[0]+b[0])/2,Math.min(a[1],b[1])-8*(j-i)]
   const bez=p=>mix(mix(a,c,p),mix(c,b,p),p)
   path(Array.from({length:40},(_,k)=>bez(k/39)),.63,1.25)
   point(bez(1-(t*.41+i*.41)%1),2.25,true)
  }
  point(tops[Math.floor(cursor)],3,true)
  ring(tops[Math.floor(cursor)],5+5*(cursor%1),.87)
  label([34,132],SensingScope.to-14);label([286,132],SensingScope.to)
 }
 function city({path,point,ring,t}){
  const angle=.72+.25*sin(.54*t),c=cos(angle),s=sin(angle)
  const project=(x,y,z=0)=>[160+1.42*(x*c-y*s),91+.48*(x*s+y*c)-z]
  for(let i=-68;i<=68;i+=8){
   path([project(i,-68),project(i,68)],.27)
   path([project(-68,i),project(68,i)],.27)
  }
  const blocks=[[-54,-44,25,24,23],[-15,-42,23,29,51],[24,-42,26,28,28],[-52,-3,26,25,35],[24,0,29,21,18],[-15,17,22,26,25],[24,30,25,15,10]]
  for(const [x,y,w,d,h] of blocks){
   const corners=[[x,y],[x+w,y],[x+w,y+d],[x,y+d]]
   const level=z=>corners.map(([u,v])=>project(u,v,z))
   const top=level(h),base=level(0)
   path([top[1],top[2],base[2],base[1]],.82,1,.2)
   path([top[2],top[3],base[3],base[2]],.78,1,.09)
   path(top,.92,1.15,.46)
   for(let z=5;z<h-3;z+=6)path(level(z).slice(1),.47)
  }
  const sensor=project(-3,-26,65)
  path([project(-3,-26,51),sensor],1,1.5)
  point(sensor,3,true)
  for(let i=0;i<3;i++){
   const phase=(t*.55+i/3)%1
   ring(sensor,6+phase*40,1-phase,.39)
  }
  point(project(-39,9,35),2,true)
  point(project(38,10,18),2,true)
 }
 const scenes=[network,podium,timeline,city]
 const cards=Array.from(document.querySelectorAll('.art'),(el,i)=>{
  const canvas=document.createElement('canvas'),link=el.parentNode
  canvas.setAttribute('aria-hidden','true')
  el.append(canvas);link.style.setProperty('--i',i)
  return {link,canvas,ctx:canvas.getContext('2d'),paint:scenes[i],time:0}
 })
 let last=0,frame=0
 function request(){if(!frame)frame=requestAnimationFrame(draw)}
 function draw(now){
  frame=0
  if(document.hidden)return
  const paused=document.body.classList.contains('paused')
  if(!paused&&now-last<33){request();return}
  const dt=paused?0:Math.min(.08,(now-last)/1000)
  last=now
  for(const card of cards){
   const {link,canvas,ctx,paint}=card
   card.time+=dt*(link.matches(':hover,:focus-visible')?1.85:1)
   ctx.clearRect(0,0,320,144)
   render(ctx,card.color,paint,card.time)
  }
  if(!paused)request()
 }
 function resize(){
  const scale=Math.min(devicePixelRatio,2)
  for(const card of cards){
   const {canvas,ctx}=card
   canvas.width=canvas.clientWidth*scale
   canvas.height=canvas.clientHeight*scale
   // Keep a wide or tall card from stretching stars and buildings.
   const sx=Math.min(canvas.width/320,canvas.height/120)
   const sy=Math.min(canvas.height/144,canvas.width/254)
   ctx.setTransform(sx,0,0,sy,canvas.width/2-160*sx,canvas.height/2-72*sy)
   card.color=getComputedStyle(card.link).color
  }
  request()
 }
 new ResizeObserver(resize).observe(document.querySelector('.portals'))
 new MutationObserver(resize).observe(document.documentElement,{attributeFilter:['data-theme']})
 new MutationObserver(request).observe(document.body,{attributeFilter:['class']})
 document.addEventListener('visibilitychange',request)
 document.fonts.ready.then(resize)
 resize()
})()
