;(()=>{
 const $=id=>document.getElementById(id), scope=window.SensingScope
 for(const b of document.querySelectorAll('[data-count]')){
  const v=scope[b.dataset.count]
  b.textContent=(Array.isArray(v)?v.length:v).toLocaleString('en-US')
 }
 $('period').textContent=scope.from+'–'+scope.to
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 const sky=$('sky'),canvas=$('galaxy'),g=canvas.getContext('2d'),hint=$('starHint')
 const url=p=>'pages/universe/index.html#'+encodeURIComponent(p[0])
 const tau=2*Math.PI
 let seed=147
 function random(){seed=seed*16807%2147483647;return seed/2147483647}
 const jitter=()=>random()+random()+random()-1.5
 const stars=SensingStars.map((paper,i)=>{
  const r=Math.pow(random(),.76)
  const arm=i%5
  return {paper,r,a:arm*tau/5-4.65*r+jitter()*(.49+.14*r)+(random()<.19?random()*tau:0),
   height:jitter()*(.045+.13*(1-r)**3),phase:random()*tau,size:.46+random()**4*1.75,
   color:r<.13?0:r<.29?1:arm===3||arm===1?4:arm===2?3:2}
 })
 const labels=[['pu2013wisee',.25,.18,2],['wang2016llap',.82,.27,3],['chen2021magx',.66,.79,4]]
 const selected=labels.map(([k,x,y,color])=>{
  const star=stars.find(s=>s.paper[0]===k)
  if(!star)return null
  star.beacon=true
  const a=document.createElement('a'),detail=document.createElement('small')
  a.href=url(star.paper)
  detail.textContent=star.paper[2]
  a.append(star.paper[1],detail)
  a.style.left=x*100+'%';a.style.top=y*100+'%'
  $('beacons').append(a)
  return {star,x,y,color,a}
 }).filter(Boolean)
 let w,h,cx,cy,radius,dpr,light,palette,sprites,theta=0,tilt=.49,drag,paused=reduced.matches
 let frame=0,last=0,visible=true,hover=null,started=performance.now()
 function glow(color){
  const c=document.createElement('canvas');c.width=c.height=64
  const ctx=c.getContext('2d'),gr=ctx.createRadialGradient(32,32,0,32,32,32)
  for(const [pos,alpha] of [[0,'ff'],[.07,'ff'],[.16,'9a'],[.34,'39'],[.68,'0d'],[1,'00']])gr.addColorStop(pos,color+alpha)
  ctx.fillStyle=gr;ctx.fillRect(0,0,64,64)
  return c
 }
 function theme(){
  light=document.documentElement.dataset.theme==='light'
  palette=light?['#d88e24','#3883c8','#1a63c3','#008d88','#785ada']:['#fff2c5','#c8e9ff','#62a7ff','#5cf5e0','#bf95ff']
  sprites=palette.map(glow)
  for(const item of selected)item.a.style.setProperty('--star',palette[item.color])
  request()
 }
 function resize(){
  w=canvas.clientWidth;h=canvas.clientHeight
  dpr=Math.min(devicePixelRatio||1,2)
  canvas.width=w*dpr;canvas.height=h*dpr
  g.setTransform(dpr,0,0,dpr,0,0)
  cx=w*.5;cy=h*.48;radius=Math.min(w*.44,h*.70)
  request()
 }
 function dot(x,y,size,color){
  g.drawImage(sprites[color],x-size,y-size,2*size,2*size)
 }
 function orbit(rx,ry,rotation,opacity){
  g.globalAlpha=opacity;g.beginPath()
  g.ellipse(cx,cy,rx,ry,rotation,0,tau);g.stroke()
 }
 function draw(now){
  frame=0
  if(!visible||document.hidden||!radius)return
  const moving=!paused&&!drag
  if(moving && now-last<30){request();return}
  if(moving)theta+=Math.min(60,now-last)*.000053
  last=now
  const spin=moving?Math.max(0,1-(now-started)/1500)**3:0
  const angle=-.355,ca=Math.cos(angle),sa=Math.sin(angle)
  g.clearRect(0,0,w,h)
  g.globalCompositeOperation=light?'source-over':'lighter'
  g.save()
  g.translate(cx,cy);g.rotate(angle);g.scale(1,tilt+.07)
  g.globalAlpha=light ? .12 : .37;dot(0,0,radius*1.36,2)
  g.globalAlpha=light ? .18 : .54;dot(0,0,radius*.59,1)
  g.globalAlpha=light ? .4 : .7;dot(0,0,radius*.24,0)
  g.restore()
  g.strokeStyle=palette[2];g.lineWidth=.85
  orbit(radius*1.12,radius*tilt*1.1,angle,.32)
  orbit(radius*1.01,radius*tilt*.86,angle-.08,.17)
  g.setLineDash([1,5])
  orbit(radius*1.17,radius*tilt*1.17,angle,.44)
  orbit(radius*.73,radius*tilt*.73,angle,.23)
  g.setLineDash([])
  for(const s of stars){
   if(s.beacon)continue
   const a=s.a+theta+spin*s.r
   const r=radius*s.r*(1+.35*spin)
   const u=r*Math.cos(a),depth=r*Math.sin(a)
   const v=depth*tilt+s.height*radius
   s.x=cx+u*ca-v*sa;s.y=cy+u*sa+v*ca
   const sz=s.size*Math.min(1.12,Math.max(.69,radius/309))*(1+.18*depth/radius)
   g.globalAlpha=(light ? .71 : .8)+.16*Math.sin(theta*25+s.phase)
   dot(s.x,s.y,sz*(light?3.25:4.3)*(.71+.29*Math.min(1,s.r*4)),s.color)
   if(sz>1.22){
    g.fillStyle=light?palette[s.color]:'#eaf6ff'
    g.fillRect(s.x-.75,s.y-.75,1.5,1.5)
   }
  }
  // Label positions stay stable while the surrounding spiral turns.
  for(const {x,y,a,star,color} of selected){
   const px=cx+(x-.5)*sky.clientWidth,py=y*h
   const dx=(px-cx)*.68,dy=(py-cy)*.62
   star.x=cx+dx;star.y=cy+dy
   g.globalAlpha=.77;g.strokeStyle=palette[color];g.lineWidth=1
   g.beginPath();g.moveTo(px,py);g.lineTo(px,star.y);g.lineTo(star.x,star.y);g.stroke()
   g.globalAlpha=1
   dot(star.x,star.y,17,color)
   g.beginPath();g.arc(star.x,star.y,6.8,0,tau);g.stroke()
   g.globalAlpha=.38;g.beginPath();g.arc(star.x,star.y,11+Math.sin(theta*37+color)*2,0,tau);g.stroke()
  }
  if(hover){
   g.globalAlpha=1;g.lineWidth=1.4;g.strokeStyle=light?'#112953':'#fff'
   g.beginPath();g.arc(hover.x,hover.y,6,0,tau);g.stroke()
   hint.style.left=Math.max(66,Math.min(sky.clientWidth-66,hover.x-(w-sky.clientWidth)/2))+'px'
   hint.style.top=Math.max(25,hover.y-28)+'px'
  }
  g.globalAlpha=1
  if(moving)request()
 }
 function request(){if(!frame)frame=requestAnimationFrame(draw)}
 function nearest(e){
  const r=canvas.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top
  let closest=null,best=144
  for(const s of stars){
   const dist=(s.x-x)**2+(s.y-y)**2
   if(dist<best){best=dist;closest=s}
  }
  return closest
 }
 function show(star){
  hover=star
  hint.hidden=!star
  if(star)hint.textContent=star.paper[1]+' · '+star.paper[3]+' '+star.paper[2]+' ↗'
  canvas.style.cursor=star?'pointer':''
  request()
 }
 canvas.onpointerdown=e=>{
  if(e.button!==0)return
  show(null);canvas.setPointerCapture(e.pointerId)
  drag={x:e.clientX,y:e.clientY,theta,tilt}
 }
 canvas.onpointermove=e=>{
  if(drag){
   const dx=e.clientX-drag.x,dy=e.clientY-drag.y
   if(Math.hypot(dx,dy)>5)drag.moved=true
   theta=drag.theta+dx*.007
   tilt=Math.max(.2,Math.min(.78,drag.tilt+dy*.003))
   request()
  }else if(e.pointerType!=='touch')show(nearest(e))
 }
 canvas.onpointerleave=()=>show(null)
 canvas.onpointercancel=()=>{drag=null;request()}
 canvas.onpointerup=e=>{
  if(!drag)return
  const star=!drag.moved&&nearest(e)
  drag=null;request()
  if(star)location.href=url(star.paper)
 }
 function sync(){
  $('motion').textContent=paused?'▶':'Ⅱ'
  $('motion').title=paused?'Resume rotation':'Pause rotation'
  $('motion').setAttribute('aria-label',$('motion').title)
  document.body.classList.toggle('paused',paused)
  request()
 }
 $('motion').onclick=()=>{paused=!paused;sync()}
 reduced.onchange=()=>{paused=reduced.matches;sync()}
 new MutationObserver(theme).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']})
 new ResizeObserver(resize).observe(sky)
 new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;request()}).observe(sky)
 document.addEventListener('visibilitychange',request)
 theme();resize();sync()

 // Original line illustrations for the four views.
 function line(path,width=1,alpha=1,cls=''){
  return '<path d="'+path+'" class="'+cls+'" stroke="currentColor" stroke-width="'+width+'" opacity="'+alpha+'"/>'
 }
 function node(x,y,r=2){
  return '<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="currentColor"/><circle cx="'+x+'" cy="'+y+'" r="'+r*2.1+'" fill="currentColor" opacity=".18" class="glint"/>'
 }
 function mapArt(){
  const hubs=[[76,58],[132,93],[159,41],[220,77],[257,42]]
  let out=''
  for(const [i,[x,y]] of hubs.entries()){
   for(const [u,v] of hubs.slice(i+1))if(Math.hypot(u-x,v-y)<120)out+=line('M'+x+' '+y+'L'+u+' '+v,1.3,.72)
   for(let j=0;j<14;j++){
    const a=j*2.4,r=12+random()*25,px=x+Math.cos(a)*r,py=y+Math.sin(a)*r
    out+=line('M'+x+' '+y+'L'+px+' '+py,.8,.47)+node(px,py,1.1+random())
   }
   out+=node(x,y,4)
  }
  return out
 }
 function rankArt(){
  let out=line('M77 51L160 15L243 51Z M90 46L160 21L230 46 M78 56H242 M84 61H236 M84 110H236 M78 116H242 M71 122H249',1.6)
  for(let i=0;i<6;i++){
   let x=91+i*25.5
   out+=line('M'+x+' 65h11l-2 4v34l2 3h-11l2-3V69Z M'+(x+5.5)+' 69v34',1.1,.9)
  }
  return out+node(160,36,3.7)+line('M77 51L160 15L243 51',3,1,'pulse')
 }
 function historyArt(){
  let out='',bars=scope.annual.slice(-15),peak=Math.max(...bars)
  bars.forEach((count,i)=>{
   const x=48+16*i,h=count/peak*62
   out+=line('M'+x+' 115v-'+h,7,.55)+node(x,115-h,1.6)
   if(i%2===0&&i<12){
    const end=14-i/2,dx=48+16*end,d='M'+x+' '+(115-h)+'Q'+((x+dx)/2)+' '+(-38+i*13)+' '+dx+' '+(115-bars[end]/peak*62)
    out+=line(d,1.1,.65)+line(d,2.1,1,'pulse')
   }
  })
  return out
 }
 function worldArt(){
  const xy=(x,y,z)=>[160+(x-y)*.92,85+(x+y)*.34-z].join(' ')
  let out=''
  for(let i=-50;i<=50;i+=10)out+=line('M'+xy(i,-50,0)+'L'+xy(i,50,0)+'M'+xy(-50,i,0)+'L'+xy(50,i,0),.8,.44)
  function box(x,y,w,d,h){
   const pts=[[x,y],[x+w,y],[x+w,y+d],[x,y+d]]
   const face=(a,alpha)=>'<path fill="currentColor" fill-opacity="'+alpha+'" stroke="currentColor" d="M'+a.join('L')+'Z"/>'
   const top=pts.map(([a,b])=>xy(a,b,h)),bt=pts.map(([a,b])=>xy(a,b,0))
   return face(top,.23)+face([bt[1],bt[2],top[2],top[1]],.08)+face([bt[2],bt[3],top[3],top[2]],.15)
  }
  for(const p of [[-40,-40,19,20,23],[-8,-38,21,24,47],[25,-32,20,28,20],[-34,0,18,22,37],[1,6,31,24,16],[14,36,16,10,8]])out+=box(...p)
  out+=line('M'+xy(3,-26,48)+'v-14',1.5)+node(187,15,2)
  for(const r of [8,14,20])out+='<ellipse cx="187" cy="15" rx="'+r+'" ry="'+r*.42+'" stroke="currentColor" opacity=".65" class="glint"/>'
  return out
 }
 document.querySelectorAll('.art').forEach((el,i)=>{
  el.innerHTML='<svg viewBox="0 0 320 138" fill="none" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">'+[mapArt,rankArt,historyArt,worldArt][i]()+'</svg>'
 })
})()
