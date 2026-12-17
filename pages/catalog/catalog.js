// Shared chrome for the paper library and the three reports.
const Catalog = (() => {
  const root = document.documentElement
  const paths = {
    sun:'M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0',
    moon:'M20.8 14A9 9 0 0 1 10 3.2 9 9 0 1 0 20.8 14Z',
    globe:'M22 12A10 10 0 1 1 2 12a10 10 0 1 1 20 0M2 12h20M12 2q-8 10 0 20 8-10 0-20Z',
    filter:'M3 7h4m4 0h10M3 17h10m4 0h4M11 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0M17 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
    search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6',
    export:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
    map:'M6 6l12 4-10 9Z M9 6a3 3 0 1 1-6 0 3 3 0 1 1 6 0 M21 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0 M11 19a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
    wave:'M2 12h4l3-9 5 18 3-9h5'
  }
  function icon(name) {
    return '<svg class="icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[name]+'"/></svg>'
  }
  const header=SensingNav.header
  function reports(active) {
    return '<nav class="reports">'+[['Sensing-Statistics','Overview'],['Conference-Coverage','Venue details']].map(([file,label],i)=>
      '<a '+(active===i?'aria-current="page" ':'')+'href="'+file+'.html'+(i===0?'#overview':'')+'">'+label+'</a>').join('')+'</nav>'
  }
  const sensingScope = `
    <p class="caption">Estimated share of papers on
      <button type="button" class="plain scopeLink" aria-haspopup="dialog" aria-controls="sensingScope">ubiquitous or wearable sensing<svg aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"><circle cx="8" cy="8" r="7"/><path d="M8 7.5v4M8 4.5v.2"/></svg></button>
    </p>
    <dialog id="sensingScope" aria-labelledby="scopeTitle">
      <form method="dialog">
        <h2 id="scopeTitle">What counts as sensing research?</h2>
        <button aria-label="Close definition" autofocus>×</button>
      </form>
      <p>We focus on research in <strong>ubiquitous sensing</strong> and <strong>wearable sensing</strong>. The key criterion for inclusion is whether a paper uses sensor data to detect, understand, or infer the states, behaviors, or properties of people, objects, or environments.</p>
      <dl>
        <dt>Ubiquitous sensing</dt>
        <dd>Researchers use signals from everyday devices or the surrounding environment. For example, changes in Wi-Fi signals can reveal whether a room is occupied.</dd>
        <dt>Wearable sensing</dt>
        <dd>Researchers use sensors worn on the body. For example, a wristband’s accelerometer can help distinguish walking from running.</dd>
      </dl>
      <h3>How we estimate the share</h3>
      <p>For each venue, we divide the number of sensing papers matched by DOI by the total number of papers in the same years and publication tracks, including papers outside sensing. Missing papers or unmatched DOIs can lower the estimate.</p>
    </dialog>`
  document.addEventListener('click',e=>{
    if (e.target.closest('.scopeLink')) {
      document.getElementById('sensingScope').showModal()
      return
    }
    if (e.target.id==='sensingScope') {
      const r=e.target.getBoundingClientRect()
      if (e.clientX<r.left || e.clientX>r.right || e.clientY<r.top || e.clientY>r.bottom) e.target.close()
      return
    }
    if (!e.target.closest('#themeBtn')) return
    const next=root.dataset.theme==='light'?'dark':'light'
    root.dataset.theme=next
    const url=new URL(location.href)
    if(url.searchParams.has('theme')){
      url.searchParams.set('theme',next)
      history.replaceState(null,'',url)
    }
  })
  // A static signal trace. Reuse the same paths when switching languages or views.
  const traces = Array.from({length:22},(_,i)=>{
    const y=i*3
    return '<path stroke="currentColor" stroke-width="'+(i%5===0?3:1.7)+'" stroke-dasharray=".1 6" d="M0 '+(27+y)+' C130 '+(108-y)+' 145 '+(130-1.8*y)+' 235 '+(52-.64*y)+' S360 '+(18+1.8*y)+' 455 '+(70-y*.7)+' S560 '+(26+y)+' 640 '+(52+y)+'"/>'
  }).join('')
  const wave='<svg class="trace" aria-hidden="true" viewBox="0 0 640 126" fill="none" stroke-linecap="round">'+traces+'</svg>'
  function decorateMetrics(metrics, series, total, fields, rate=total.held/total.pub) {
    // Mini charts use the same annual counts as the breakdown, oldest first.
    fields ||= series[0].lib === undefined ? ['pub','held'] : ['lib','held']
    fields.forEach((field,i)=>{
      const points=series.map(row=>row[field])
      const peak=Math.max(...points,1)
      const bars=points.map((v,j)=>'<rect x="'+j*7+'" y="'+(44-42*v/peak)+'" width="4.5" height="'+42*v/peak+'" rx="1"/>')
      metrics.children[i].insertAdjacentHTML('beforeend','<svg class="mini" aria-hidden="true" viewBox="0 0 '+points.length*7+' 44">'+bars.join('')+'</svg>')
    })
    metrics.lastElementChild.insertAdjacentHTML('beforeend','<i class="ring" aria-hidden="true" style="--rate:'+100*rate+'%"></i>')
  }
  return {header, reports, sensingScope, icon, wave, decorateMetrics}
})()
