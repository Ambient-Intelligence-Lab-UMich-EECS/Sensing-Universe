// Layout uses a column per represented year. Vertical positions only separate papers.
function citationTimeline(canvas, selectPaper) {
 const ctx = canvas.getContext('2d')
 const tip = document.getElementById('paperTip')
 const names=document.getElementById('annualNames')
 const plot=canvas.parentElement, viewport=plot.parentElement
 const reduced = matchMedia('(prefers-reduced-motion: reduce)')
 let groups = [], path = [], showStars, index = 0, selected, points, labels, columns
 let w, h, colors, frame, hover
 function layout() {
  w = canvas.clientWidth
  h = canvas.clientHeight
  if (!w || !h || !groups.length) return
  const ratio = Math.min(devicePixelRatio, 2)
  canvas.width = w*ratio
  canvas.height = h*ratio
  ctx.scale(ratio,ratio)
  const light = document.documentElement.dataset.theme==='light'
  colors = light
   ? {grid:'#b9cddd', edge:'#346da9', paper:'#3979c4', path:'#008370', glow:'#3dbfa9', ink:'#18324a', text:'#50647c', bg:'#f6faff', focus:'#b35e00'}
   : {grid:'#425675', edge:'#6eacff', paper:'#82b8ff', path:'#62f5ce', glow:'#00dba8', ink:'#edfff9', text:'#adc0d9', bg:'#101b2c', focus:'#ffce69'}
  points = new Map()
  const margin = Math.min(w*.2, 78)
  const pitch = (w-2*margin)/Math.max(1,groups.length-1)
  const height = h-196
  const largest = Math.max(...groups.map(g => g.papers.length))
  const spacing = Math.min(13,Math.sqrt(Math.min(100,pitch*.78)*height/largest)*.88)
  columns = groups.map(({year,papers,lead},i) => {
   const x = groups.length===1 ? w/2 : margin+i*pitch
   const mid = h/2-7
   const center = mid + height*(.18*Math.sin(1+i*1.16)+.07*Math.cos(i*.63))
   const cols = Math.min(Math.ceil(Math.sqrt(papers.length)/2), Math.max(1,Math.floor(pitch*.78/spacing)))
   const rows = Math.ceil(papers.length/cols)
   const step = Math.min(spacing, height/rows)
   const start = Math.max(mid-height/2,Math.min(mid+height/2-(rows-1)*step,center-(rows-1)*step/2))
   const slots = papers.map((_,j) => ({
    x:x+((j%cols)-(cols-1)/2)*spacing*.94 + .14*spacing*Math.sin(47*j),
    y:start+Math.floor(j/cols)*step+.14*step*Math.cos(19*j)
   })).sort((a,b) => Math.hypot(a.x-x,a.y-center)-Math.hypot(b.x-x,b.y-center))
   const items = [lead,...papers.filter(p=>p!==lead)].map((paper,j) => {
    const pt = {...slots[j], paper, i, r:Math.max(.8,Math.min(3.4,step*.27))}
    points.set(paper,pt)
    return pt
   })
   return {x, year, items, lead:items[0]}
  })
  // Alternate sides and stagger nearby labels. Each lane has its own collision boundary.
  ctx.font='500 12px "IBM Plex Sans", sans-serif'
  const ends=[[],[]]
  names.replaceChildren()
  labels=columns.map(({lead:pt},i)=>{
   const side=i%2, paper=pt.paper
   const label=document.createElement('button')
   label.textContent=paper.name || paper.title
   label.title=paper.year+' · '+paper.title
   label.setAttribute('aria-label',label.title)
   label.onclick=()=>selectPaper(paper)
   const width=Math.min(176,Math.ceil(ctx.measureText(label.textContent).width)+16)
   const x=Math.max(6,Math.min(w-width-6,pt.x-width/2))
   const lanes=ends[side]
   let lane=lanes.findIndex(end=>end+5<x)
   if(lane===-1) lane=lanes.length
   lanes[lane]=x+width
   const y=side?h-49-lane*34:21+lane*34
   Object.assign(label.style,{left:x+'px',width:width+'px',top:y+'px'})
   names.append(label)
   return {pt,label,y}
  })
  syncLabels()
  draw()
 }
 function syncLabels() {
  for(const {label,pt} of labels) {
   label.hidden=pt.i>index
   label.setAttribute('aria-pressed',pt.paper===selected)
  }
 }
 function reveal(pt,animate) {
  if(!pt || viewport.clientWidth>=w) return
  const center=pt.x-viewport.clientWidth/2
  if(pt.x<viewport.scrollLeft+95 || pt.x>viewport.scrollLeft+viewport.clientWidth-95)
   viewport.scrollTo({left:center,behavior:animate && !reduced.matches?'smooth':'instant'})
 }
 function dot(pt,r,color,alpha=1,stroke=false) {
  ctx.globalAlpha=alpha
  ctx.beginPath()
  ctx.arc(pt.x,pt.y,r,0,Math.PI*2)
  if(stroke){ctx.lineWidth=1.3;ctx.strokeStyle=color;ctx.stroke()}
  else {ctx.fillStyle=color;ctx.fill()}
 }
 function curve(a,b,color,alpha,width,t=1) {
  const bend = Math.min(42,(b.x-a.x)*.14)*(a.y+b.y<h?-1:1)
  const dx = (b.x-a.x)*.44
  ctx.beginPath()
  ctx.moveTo(a.x,a.y)
  // Split the cubic at t so the moving light and the revealed line end together.
  const u=1-t
  const x1=a.x+dx, y1=a.y+bend, x2=b.x-dx, y2=b.y+bend
  const x=u*a.x+t*x1, y=u*a.y+t*y1
  const xx=u*x+t*(u*x1+t*x2), yy=u*y+t*(u*y1+t*y2)
  const end={
   x:u*xx+t*(u*u*x1+2*u*t*x2+t*t*b.x),
   y:u*yy+t*(u*u*y1+2*u*t*y2+t*t*b.y)
  }
  ctx.bezierCurveTo(x,y,xx,yy,end.x,end.y)
  ctx.strokeStyle=color
  ctx.lineWidth=width
  ctx.globalAlpha=alpha
  ctx.stroke()
  if(t<1 && color===colors.path) {
   dot(end,11,color,.22)
   dot(end,4,colors.ink)
  }
 }
 function star(pt,size) {
  ctx.beginPath()
  for(let i=0;i<10;i++) {
   const angle=(i-2.5)*Math.PI/5
   const radius=i%2?size*.46:size
   ctx.lineTo(pt.x+radius*Math.cos(angle),pt.y+radius*Math.sin(angle))
  }
  ctx.closePath()
  ctx.globalAlpha=1
  ctx.lineWidth=2.5
  ctx.strokeStyle=colors.bg
  ctx.stroke()
  ctx.fillStyle=pt.paper.cited==null?colors.bg:colors.focus
  ctx.fill()
  if(pt.paper.cited==null){ctx.lineWidth=1;ctx.strokeStyle=colors.focus;ctx.stroke()}
 }
 function draw(t=1) {
  if (!w || !groups.length) return
  const c=colors
  const focus=hover || points.get(selected)
  ctx.clearRect(0,0,w,h)
  ctx.textAlign='center'
  ctx.font='11px "IBM Plex Mono",monospace'
  columns.forEach(({x,year},i)=>{
   ctx.globalAlpha=i===index ? .6 : .26
   ctx.fillStyle=i===index?c.path:c.grid
   ctx.fillRect(Math.floor(x),78,1,h-165)
   {
    ctx.globalAlpha=i<=index?1:.6
    ctx.fillStyle=i===index?c.path:c.text
    ctx.fillText(year,x,h-12)
   }
  })
  for(const col of columns.slice(index+1)) {
   for(const pt of col.items) dot(pt,pt.paper.onPath?3.8:pt.r,c.paper,.15)
  }
  const dense = points.size>800 || (w<500 && points.size>300)
  const high = []
  // The sample cap only affects background strokes. Always draw every focused edge.
  for(const col of columns.slice(0,index+1)) {
   for(const pt of col.items) {
    let j=0
    for(const ref of pt.paper.before) {
     const prev=points.get(ref)
     if (!prev) continue
     if (focus===pt || focus===prev) high.push([prev,pt])
     else if (j++<(dense?1:8)) curve(prev,pt,c.edge,dense ? .065 : .16,.85,pt.i===index?t:1)
    }
   }
  }
  for(const [a,b] of high) curve(a,b,c.focus,.75,1.45,b.i===index?t:1)
  for(let i=1;i<path.length;i++) {
   const a=points.get(path[i-1]), b=points.get(path[i])
   if(b.i>index) {
    if(points.size===path.length) curve(a,b,c.path,.17,1.5)
    continue
   }
   const progress=b.i===index?t:1
   curve(a,b,c.glow,.09,10,progress)
   curve(a,b,c.glow,.22,5,progress)
   curve(a,b,c.path,1,2,progress)
  }
  for(const {items} of columns.slice(0,index+1)) {
   for(const p of items) {
    const s=p.i===index?t:1
    if(!p.paper.onPath) dot(p,p.r*s,c.paper,.53+.34*(p.r/3.4))
   }
  }
  for(const [a,b] of high) dot(a===focus?b:a,3.4,c.focus,t)
  for(const paper of path) {
   const p=points.get(paper)
   if(p.i>index) break
   const s=p.i===index?t:1
   dot(p,12*s,c.glow,.14)
   dot(p,6.3*s,c.bg)
   dot(p,4.7*s,c.path)
  }
  if(showStars) for(const {lead} of columns.slice(0,index+1)) {
   star(lead,(w<550?6:8.5)*(lead.i===index?t:1))
  }
  for(const {pt,y} of labels) {
   if(pt.i>index) continue
   const dir=y<pt.y?1:-1
   ctx.globalAlpha=.5
   ctx.fillStyle=showStars?c.focus:c.path
   ctx.fillRect(Math.round(pt.x),y+dir*13,1,pt.y-y-dir*22)
  }
  if(focus) {
   dot(focus,11,c.focus,.93,true)
   if(!showStars || !focus.paper.highlight) {
    dot(focus,6.8,c.bg)
    dot(focus,4.8,c.focus)
   }
   if(t<1) dot(focus,12+t*24,c.focus,1-t,true)
  }
 }
 function render(i,paper,animate) {
  cancelAnimationFrame(frame)
  hover=null
  tip.hidden=true
  index=i
  selected=paper
  if(!w || !labels) return
  syncLabels()
  reveal(points.get(paper),animate && i!==0)
  if (!animate || reduced.matches) return draw()
  const start=performance.now()
  function tick(now) {
   const t=Math.min(1,Math.max(0,(now-start)/950))
   draw(t*t*(3-2*t))
   if(t<1) frame=requestAnimationFrame(tick)
  }
  frame=requestAnimationFrame(tick)
 }
 function hit(e) {
  const x=e.offsetX, y=e.offsetY
  let nearest, distance=e.pointerType==='touch'?20:10
  for(const p of points.values()) {
   if(p.i>index) continue
   const d=Math.hypot(p.x-x,p.y-y)
   if(d<distance) {nearest=p;distance=d}
  }
  return nearest
 }
 function preview(pt) {
  if(hover===pt) return
  hover=pt
  canvas.style.cursor=pt?'pointer':''
  tip.hidden=!pt
  if(pt) {
   const p=pt.paper
   tip.textContent=(p.highlight?'★ ':'')+p.year+' · '+p.venue+' — '+p.title+
    (p.cited==null?'':' · '+p.cited+' citations ('+p.source+')')
   const left=viewport.scrollLeft
   tip.style.left=Math.max(left+4,Math.min(left+viewport.clientWidth-tip.offsetWidth-4,pt.x-tip.offsetWidth/2))+'px'
   tip.style.top=(pt.y>tip.offsetHeight+16?pt.y-tip.offsetHeight-14:pt.y+14)+'px'
  }
  draw()
 }
 canvas.onpointermove=e=>{if(e.pointerType==='mouse')preview(hit(e))}
 canvas.onpointerleave=()=>preview(null)
 canvas.onclick=e=>{const pt=hit(e);if(pt) selectPaper(pt.paper)}
 new ResizeObserver(layout).observe(canvas)
 new MutationObserver(layout).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']})
 document.fonts.ready.then(layout)
 return {
  set(newGroups,newPath,stars) {
   showStars=stars
   groups=newGroups
   plot.style.minWidth=(156+49*(groups.length-1))+'px'
   path=newPath
   index=groups.length-1
   selected=null
   hover=null
   layout()
  },
  render
 }
}
