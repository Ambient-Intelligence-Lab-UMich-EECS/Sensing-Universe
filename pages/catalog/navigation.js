// Common site navigation. The map and World keep their own theme renderers.
const SensingNav=(()=>{
 const base=new URL('../../',document.currentScript.src)
 const root=document.documentElement
 const current=new URL(location.href)
 if(current.searchParams.has('lang')){
  current.searchParams.delete('lang')
  history.replaceState(history.state,'',current.href)
 }
 let initial=new URLSearchParams(location.search).get('theme')
 try{
  // New visits to the homepage start at night. A manual choice follows this tab.
  if(root.hasAttribute('data-home'))initial||=sessionStorage.getItem('sensing-theme')||'dark'
  else initial||=sessionStorage.getItem('sensing-theme')||localStorage.getItem('sensing-universe.theme.v1')||localStorage.getItem('senseweaver-theme')
 }catch{}
 root.dataset.theme=initial==='light'?'light':'dark'
 const remember=()=>{
  try{sessionStorage.setItem('sensing-theme',root.dataset.theme)}catch{}
 }
 remember()
 new MutationObserver(()=>{
  remember()
  try{
   localStorage.setItem('sensing-universe.theme.v1',root.dataset.theme)
   localStorage.setItem('senseweaver-theme',root.dataset.theme)
  }catch{}
 }).observe(root,{attributes:true,attributeFilter:['data-theme']})
 const pages=[
  ['map','Universe','pages/universe/index.html'],
  ['ranking','Rankings','Sensing-Universe.html?view=ranking'],
  ['history','History','pages/history/index.html'],
  ['world','World','pages/world/index.html'],
  ['statistics','Overview','Sensing-Statistics.html']
 ]
 function header(active){
  const prefix=active==='map'||active==='world'?'../../':''
  const links=pages.map(([id,name,path])=>'<a data-tab="'+id+'" '+(active===id?'aria-current="page" ':'')+'href="'+prefix+path+'"><span><span class="sitePrefix">Sensing </span><span>'+name+'</span></span></a>').join('')
  const svg=(cls,d)=>'<svg class="'+cls+'" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+d+'"/></svg>'
  const icons=svg('sun','M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0')+svg('moon','M20.8 14A9 9 0 0 1 10 3.2 9 9 0 1 0 20.8 14Z')
  const home='<a class="siteHome" href="'+prefix+'index.html" aria-label="Home" title="Sensing Universe home" '+(active==='home'?'aria-current="page"':'')+'><img src="'+prefix+'favicon.svg" width="26" height="26" alt=""><span>Home</span></a>'
  return '<div id="site"><nav aria-label="Main">'+home+links+'</nav><div class="siteActions">'+
   (active==='home'?'':'<button type="button" id="spBtn" aria-haspopup="dialog" '+(active==='map'?'aria-controls="spWrap"':'data-suggest')+'>Suggest and Correct!</button>')+
   '<button type="button" id="'+(active==='world'?'theme':'themeBtn')+'" aria-label="Toggle light and dark themes" title="Toggle light and dark themes" data-now="'+root.dataset.theme+'">'+icons+'</button></div></div>'
 }
 // Reuse the map's suggestion form on demand, preserving the current filters and scroll position.
 document.addEventListener('click',e=>{
  if(!e.target.closest('[data-suggest]'))return
  const dialog=document.createElement('dialog')
  dialog.className='siteSuggest'
  dialog.setAttribute('aria-label','Suggest and Correct!')
  const frame=document.createElement('iframe')
  frame.title='Suggest and Correct!'
  frame.dataset.suggestion='true'
  frame.src=new URL('pages/universe/index.html?theme='+root.dataset.theme+'#suggest',base)
  dialog.append(frame)
  dialog.addEventListener('close',()=>dialog.remove(),{once:true})
  document.body.append(dialog)
  dialog.showModal()
 })
 return {header}
})()
