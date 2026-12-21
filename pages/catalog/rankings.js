// Signals are overlapping sets. Each selected paper enters the author pool once,
// but contributes a full count to every signal listed on its record.
// Count every byline position, even when the author has no ORCID or eligible role.
function authorShare(paper){return 1/paper.authors.length}

const catalogVersion=new URL(document.currentScript.src).searchParams.get('v')||''
let authorPapers
function papersFor(oid){
 if(!authorPapers){
  authorPapers=new Map()
  for(const p of papers){
   for(const id of new Set(p.authors.map(a=>a[1]).filter(Boolean))){
    if(!authorPapers.has(id))authorPapers.set(id,[])
    authorPapers.get(id).push(p)
   }
  }
 }
 return authorPapers.get(oid)||[]
}

// A tab can outlive its release. Offer an explicit refresh that preserves the
// search and filters. Offline copies continue to work without a manifest.
if(/^https?:$/.test(location.protocol)){
 let lastCheck=0
 async function checkCatalog(){
  if(document.hidden||Date.now()-lastCheck<60000)return
  lastCheck=Date.now()
  try{
   const response=await fetch('pages/catalog/release.json?t='+Math.floor(lastCheck/60000),{cache:'no-store'})
   if(!response.ok)return
   const {version}=await response.json()
   if(!/^[0-9a-f]{16}$/.test(version)||version===catalogVersion||document.getElementById('catalogRefresh'))return
   const notice=document.createElement('div')
   notice.id='catalogRefresh'
   notice.setAttribute('role','status')
   notice.textContent='A new collection is available. '
   const refresh=document.createElement('button')
   refresh.textContent='Refresh papers and rankings'
   refresh.onclick=()=>{
    const url=new URL(location.href)
    url.searchParams.set('v',version)
    location.replace(url)
   }
   notice.append(refresh)
   document.body.prepend(notice)
  }catch{}
 }
 window.addEventListener('pageshow',checkCatalog)
 document.addEventListener('visibilitychange',checkCatalog)
}

const ubi='UbiComp / IMWUT'
const venueKey=v=>v==='UbiComp'||v==='IMWUT'?ubi:v
// An omitted filter follows the preset. An empty value explicitly selects none.
function rankVenueKeys(value=null){
 if(value==='all')return null
 const names=value===null?SensingRankingVenues:value.split(',').filter(Boolean)
 return new Set(names.map(venueKey))
}
function countInto(map,arr){for(const k of arr)map.set(k,(map.get(k)||0)+1)}

// The table, faculty roster and linked paper list use the same publication
// predicates. A regional filter limits people, never their publications.
function rankPapers(rows,q,facets){
 const from=Number(q.get('from')),to=Number(q.get('to')),mode=q.get('mode')
 const values=k=>(q.get(k)||'').split(',').filter(Boolean)
 const selected=q.has('signals')?values('signals'):modalityFilters
 const signals=new Set(selected),tags=values('tags')
 const venues=rankVenueKeys(q.get('venues'))
 const all=q.get('match')==='all'
 return rows.filter(p=>{
  if(p.year<from||p.year>to||(mode&&p.viewMode!==mode))return false
  const venue=venueKey(p.venue),v=!venues||venues.has(venue)
  if(facets&&v)countInto(facets.signals,p.families.filter(k=>tagKeys.includes(k)))
  if(!tags.every(k=>p.families.includes(k)))return false
  const s=all?selected.length>0&&selected.every(k=>p.modalities.includes(k)):p.modalities.some(k=>signals.has(k))
  if(facets&&v)countInto(facets.signals,p.modalities)
  if(facets&&s)countInto(facets.venues,[venue])
  return v&&s
 })
}

function paperCount(n){return number(n)+(n===1?' paper':' papers')}
function libraryURL(oid,query){
 const q=new URLSearchParams(query)
 q.set('orcid',oid)
 if(query)q.set('view','ranked')
 if(catalogVersion)q.set('v',catalogVersion)
 return 'Sensing-Universe.html?'+q
}

function showRankedPapers(oid){
 const full=papersFor(oid)
 current=rankPapers(full,params)
 const author=getRanks(current).find(a=>a.oid===oid)
 const name=author?.name||full[0]?.authors.find(a=>a[1]===oid)?.[0]||oid
 const back=new URLSearchParams(params)
 back.delete('orcid')
 back.set('view','ranking')
 back.set('q',oid)
 const period=params.get('from')===params.get('to')?params.get('from'):params.get('from')+'–'+params.get('to')
 const describe=(key,joiner)=>params.get(key)?.split(',').map(k=>labels[k]||k).join(joiner)
 const selected=rankVenueKeys(params.get('venues'))
 const venueScope=!params.has('venues')?'CSRankings venues':!selected?'All venues':[...selected].join(' or ')||'No venues'
 const filters=[period,venueScope,
  describe('signals',params.get('match')==='all'?' + ':' or ')||'All modalities',
  describe('tags',' + '),modes[params.get('mode')]].filter(Boolean)
 document.title=name+' · Ranked papers · Sensing Universe'
 $('app').innerHTML=Catalog.header('ranking')+
  '<section class="results rankedPapers"><div class="intro"><a href="Sensing-Universe.html?'+esc(back)+'">← Back to rankings</a>'+
  '<h1>'+esc(name)+'</h1><p><strong>'+paperCount(current.length)+' in ranking</strong> · '+esc(filters.join(' · '))+'</p>'+
  '<div class="bar"><a class="fullLink" href="'+esc(libraryURL(oid))+'">Full library · '+paperCount(full.length)+' · unfiltered →</a>'+
  '<button class="primary" id="export">'+Catalog.icon('export')+'Export CSV</button></div></div>'+
  '<div class="page"><span id="result" aria-live="polite"></span><div class="row"><button id="prev">Previous</button><button id="next">Next</button></div></div>'+
  '<div id="list"></div><div class="page"><span id="tail"></span><div class="row"><button id="back">Previous</button><button id="more">Next</button><button id="up">Back to top ↑</button></div></div></section>'
 document.querySelector('[data-tab="ranking"]').href='Sensing-Universe.html?'+back
 render()
}

function showRankings(){
 const signalNames=modalityFilters.slice()
 const selectedTags=new Set([...(params.get('tags')||'').split(','),...(params.get('signals')||'').split(',')].filter(k=>tagKeys.includes(k)))
 const venueList=[...new Set(venues.map(venueKey))]
 const preset=rankVenueKeys()
 const defaultVenues=venueList.filter(v=>preset.has(v))
 const groups=[
  ['Human–computer interaction',['CHI','UIST',ubi,'MobileHCI']],
  ['Mobile Computing',['MobiCom','MobiSys','SenSys','IPSN','ISWC']],
  ['Networks & systems',['NSDI','SIGCOMM','INFOCOM','ICDCS','CoNEXT','RTSS']],
  ['Security & privacy',['CCS','USENIX Security','NDSS','S&P']],
  ['Vision & graphics',['CVPR','ICCV','ECCV','SIGGRAPH']],
  ['Robotics',['ICRA','IROS','CoRL','Science Robotics']]
 ]
 const more=venueList.filter(v=>!groups.some(g=>g[1].includes(v)))
 if(more.length)groups.push(['Other venues',more])
 const buckets=groups.map(([en,items])=>[en,items.filter(v=>venueList.includes(v))]).filter(g=>g[1].length)
 const families=p=>p.modalities
 const dims={signals:signalNames,venues:venueList}
 const keys=(p,d)=>d==='signals'?families(p):[venueKey(p.venue)]
 const label=k=>labels[k]||k
 const display=d=>d==='signals'?'Modalities':'Venues'
 const metrics={adjusted:'Adjusted',n:'Papers'}
 let university=params.get('group')!=='authors',covered=0,loading=false,loadError=false
 // Both tabs use affiliation countries. Filter before assigning regional ranks.
 const regions=[
  ['north-america','North America','US CA MX CR CU DO PA JM GT HN NI SV TT'],
  ['south-america','South America','AR BO BR CL CO EC GY PE PY SR UY VE'],
  ['europe','Europe','AL AT BA BE BG BY CH CY CZ DE DK EE ES FI FR GB GR HR HU IE IS IT LI LT LU LV MD ME MK MT NL NO PL PT RO RS RU SE SI SK UA'],
  ['asia','Asia','AE AM AZ BD BH BN BT CN GE HK ID IL IN IQ IR JO JP KH KR KW KZ LB LK MM MN MO MY NP OM PH PK PS QA SA SG TH TR TW UZ VN'],
  ['africa','Africa','DZ EG ET GH KE MA NG RW SN TN UG ZA ZW'],
  ['oceania','Oceania','AU FJ NZ PG']
 ]
 const areas=new Map(regions.map(([id,,codes])=>[id,new Set(codes.split(' '))]))
 areas.set('us-ca',new Set(['US','CA']))
 let region=params.get('region')||'',countries
 function regionOptions(){
  const common=[['','Worldwide'],['US','United States'],['us-ca','US & Canada']]
  return options(common,region)+'<optgroup label="Regions">'+options(regions,region)+'</optgroup>'+
   '<optgroup label="Countries and territories">'+options(countries||[],region)+'</optgroup>'
 }
 function initRegions(){
  if(countries)return
  const codes=new Set()
  if(university){
   const directory={...window.facultyIndex.schools,...window.universityIndex.schools}
   for(const job of Object.values(window.facultyIndex.records))codes.add(directory[job.id][1])
  }else{
   for(const site of Object.values(window.authorSites))for(const code of site.countries||[])codes.add(code)
  }
  codes.delete(null)
  // A country can have ranked authors but no ranked universities. Preserve
  // that selection across tabs rather than silently showing worldwide ranks.
  if([...areas.values()].some(area=>area.has(region)))codes.add(region)
  const names=Intl.DisplayNames && new Intl.DisplayNames('en',{type:'region'})
  countries=[...codes].filter(c=>c!=='US').map(c=>[c,names?.of(c)||c]).sort((a,b)=>a[1].localeCompare(b[1],'en'))
  if(!areas.has(region)&&!codes.has(region))region=''
  $('region').innerHTML=regionOptions()
 }
 const entity=()=>university?'Current university':'Author'
 const entityCountLabel=()=>university?(rows.length===1?'university':'universities'):(rows.length===1?'author':'authors')
 const fmt=(v,k)=>k==='adjusted'?v.toFixed(2):number(v)
 const firstYear=years.at(-1),lastYear=years[0]
 const yearValues=Array.from({length:lastYear-firstYear+1},(_,i)=>String(lastYear-i))
 const [defaultFrom,defaultTo]=SensingYears.range(firstYear,lastYear).map(String)
 const valid=(k,values,fallback)=>values.includes(params.get(k))?params.get(k):fallback
 const requestedVenues=rankVenueKeys(params.get('venues'))
 const requestedSignals=params.has('signals')?params.get('signals').split(','):signalNames
 const active={
  venues:new Set(venueList.filter(v=>!requestedVenues||requestedVenues.has(v))),
  signals:new Set(signalNames.filter(s=>requestedSignals.includes(s)))
 }
 const usingPreset=()=>active.venues.size===defaultVenues.length&&defaultVenues.every(v=>active.venues.has(v))
 if(!active.signals.size&&selectedTags.size&&params.get('signals')!=='')active.signals=new Set(signalNames)
 let dim=valid('by',Object.keys(dims),'signals'),to=valid('to',yearValues,defaultTo)
 let from=valid('from',yearValues,+to<+defaultFrom?yearValues.at(-1):defaultFrom)
 if(+from>+to)[from,to]=[to,from]
 let match=valid('match',['any','all'],'any')
 state.mode=valid('mode',Object.keys(modes),'')
 state.rankfilter=valid('sort',Object.keys(metrics),'adjusted')
 const expanded=new Set(),openGroups=new Set([0,1])
 let scope=[],ranked=[],rows=[],index=0
 const facetCounts={signals:new Map(),venues:new Map()}
 const palette=['#72aaff','#32c5a0','#f3a757','#ac8dfa','#ef7da9','#53bed6','#b2c670','#ef816c','#98a7c2']
 function color(k,d){
  if(d==='signals')return 'data-signal="'+esc(k)+'"'
  return 'style="--hue:'+palette[venueList.indexOf(k)%palette.length]+'"'
 }
 function dot(k,d){return '<i class="dot" '+color(k,d)+'></i>'}
 function breakdown(r,d){
  const m=new Map()
  for(const p of r.papers)countInto(m,keys(p,d))
  return [...m].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]))
 }
 function rankQuery(){
  const q=new URLSearchParams({view:'ranking',from,to})
  const theme=params.get('theme')
  if(!university)q.set('group','authors')
  if(region)q.set('region',region)
  if(theme)q.set('theme',theme)
  if(dim==='venues')q.set('by',dim)
  if(!usingPreset())q.set('venues',active.venues.size===venueList.length?'all':[...active.venues].join(','))
  if(active.signals.size!==signalNames.length)q.set('signals',[...active.signals].join(','))
  if(selectedTags.size)q.set('tags',[...selectedTags].join(','))
  if(match==='all')q.set('match',match)
  if(state.mode)q.set('mode',state.mode)
  if(state.rankfilter!=='adjusted')q.set('sort',state.rankfilter)
  return q
 }
 function save(){
  const path=new URL(location.href),q=rankQuery()
  if(from===defaultFrom)q.delete('from')
  if(to===defaultTo)q.delete('to')
  if(state.q)q.set('q',state.q)
  path.search=q
  path.hash=''
  try{history.replaceState(null,'',path)}catch{}
 }
 function load(name){
  return new Promise(resolve=>{
   const script=document.createElement('script')
   script.src='pages/catalog/'+name+'.js?v='+catalogVersion
   script.onload=script.onerror=resolve
   document.head.append(script)
  })
 }
 // Worldwide author ranks remain available even if the affiliation index fails.
 let siteLoad,siteError=false
 function loadSites(){
  if(window.authorSites||siteLoad)return
  siteLoad=load('author-sites').then(()=>{
   siteError=!window.authorSites
   if(!university){
    if(region)calculate()
    else if(!siteError){initRegions();renderRows()}
   }
  })
 }
 function loadSchools(){
  if(loading||loadError)return
  loading=true
  Promise.all([!window.universityIndex&&load('universities'),!window.facultyIndex&&load('faculty')]).then(()=>{
   loading=false
   loadError=!window.universityIndex||!window.facultyIndex
   if(university)calculate()
  })
 }
 function inRegion(code){
  const area=areas.get(region)
  return area?area.has(code):code===region
 }
 function authorRanks(){
  if(window.authorSites)initRegions()
  else loadSites()
  if(!region)return getRanks(scope)
  covered=0
  if(!window.authorSites)return []
  const local=getRanks(scope).filter(a=>authorSite(a).countries?.some(inRegion))
  covered=new Set(local.flatMap(a=>a.papers)).size
  return orderRanks(local)
 }
 function universityRanks(){
  covered=0
  if(!window.universityIndex||!window.facultyIndex){loadSchools();return []}
  initRegions()
  const groups=new Map(),matched=new Set()
  // Aggregate each author's full filtered history under a single current role.
  // Publication affiliations are consulted only in the paper drill-down.
  const {records,schools}=window.facultyIndex
  for(const author of getRanks(scope)){
   const job=records[author.oid]
   if(!job)continue
   const oid=job.id
   if(!groups.has(oid)){
    const [name,country,abbreviations,aliases]=window.universityIndex.schools[oid]||schools[oid]
    if(region&&!inRegion(country))continue
    groups.set(oid,{oid,name,country,search:norm([name,country,...abbreviations,...aliases].join(' ')),
     faculty:[],credits:new Map(),earliest:author.earliest,latest:author.latest})
   }
   const r=groups.get(oid)
   r.faculty.push({...author,job})
   r.earliest=Math.min(author.earliest,r.earliest);r.latest=Math.max(author.latest,r.latest)
   for(const p of author.papers){
    matched.add(p)
    r.credits.set(p,(r.credits.get(p)||0)+authorShare(p))
   }
  }
  covered=matched.size
  for(const r of groups.values()){
   r.papers=[...r.credits.keys()].sort((a,b)=>b.year-a.year||a.title.localeCompare(b.title))
   r.n=r.papers.length
   r.adjusted=[...r.credits.values()].reduce((a,b)=>a+b,0)
  }
  return orderRanks([...groups.values()])
 }
 function calculate(){
  for(const d of Object.keys(dims))facetCounts[d].clear()
  scope=rankPapers(papers,rankQuery(),facetCounts)
  ranked=university?universityRanks():authorRanks()
  filterNames()
  facets()
 }
 function filterNames(){
  const oid=oidOf(state.q),terms=norm(state.q).split(/\s+/).filter(Boolean)
  if(oid&&university){
   rows=ranked.filter(r=>r.faculty.some(a=>a.oid===oid))
  }else rows=oid?ranked.filter(r=>r.oid===oid):terms.length?ranked.filter(r=>terms.every(t=>r.search.includes(t))||university&&r.faculty.some(a=>terms.every(t=>a.search.includes(t)))):ranked
  expanded.clear();index=0;renderRows();save()
 }
 function choices(arr,sel){return options(arr.map(k=>[k,k]),sel)}
 function mount(){
  countries=undefined
  document.title='Sensing Rankings · Sensing Universe'
    const prompt=university?'University, faculty or ORCID':'Find an author by name or ORCID'
  const pager='<div class="row"><button id="prev">'+'Previous'+'</button><button id="next">'+'Next'+'</button></div>'
  $('app').innerHTML=Catalog.header('ranking')+
   '<div class="sr"><div class="bar intro"><div><h1>Sensing <span>Rankings</span></h1></div>'+
   '<div class="sr-tabs entities" role="group" aria-label="'+'Rank by affiliation or author'+'">'+
   '<button data-entity="authors" aria-pressed="'+!university+'">'+'Authors'+'</button>'+
   '<button data-entity="universities" aria-pressed="'+university+'">'+'Universities'+'</button></div>'+
   '<div class="row period">'+
   '<label>Region<select id="region">'+regionOptions()+'</select></label>'+
   '<label>'+'From'+'<select id="from">'+choices([...yearValues].reverse(),from)+'</select></label>'+
   '<label>'+'To'+'<select id="to">'+choices(yearValues,to)+'</select></label>'+
   '<label>'+'Signal use'+select('mode','Signal use',[['','All uses'],...labelsFor(modes)])+'</label></div></div>'+
   '<div class="board"><aside class="panel"><div class="sr-tabs">'+Object.keys(dims).map(d=>'<button data-dim="'+d+'"></button>').join('')+'</div>'+
   '<div id="picker"></div><button id="done" class="primary"></button></aside>'+
   '<section class="ranking"><div class="tools"><label class="search">'+Catalog.icon('search')+'<input type="search" id="q" value="'+esc(state.q)+'" placeholder="'+prompt+'" aria-label="'+prompt+'"></label>'+
   '<button id="showFilters" aria-controls="picker" aria-expanded="false">'+Catalog.icon('filter')+'Filters'+'</button>'+
   select('rankfilter','Rank by',labelsFor(metrics))+
   '<button class="primary" id="export">'+Catalog.icon('export')+'Export CSV'+'</button></div>'+
   '<div class="bar summary"><div id="totals" aria-live="polite"></div><div class="row">'+(university?'<button class="plain" id="facultyExport">Faculty CSV</button>':'')+'<button class="plain" id="fullLibrary" title="Include every year, venue and signal">Full library</button><button class="plain" id="reset">Reset</button></div></div>'+
   '<div class="rankMeta"><div class="row" id="scopeChips"></div>'+
   '<details class="method"><summary>'+'How rankings work'+'</summary><p>'+
   'By default, we count sensing papers from <a href="https://csrankings.org/" target="_blank" rel="noopener noreferrer">CSRankings venues</a> in our library over a rolling 10-year span ('+defaultFrom+'–'+defaultTo+', both endpoints included). '+
   'Choose <strong>Venues → All</strong> to keep your dates and include every venue. <strong>Full library</strong> includes all years, venues and signals. <strong>Reset</strong> restores the defaults.</p><p>'+
   'Sensing Universe calculates these rankings independently. Adjusted follows the <a href="https://csrankings.org/faq.html" target="_blank" rel="noopener noreferrer">CSRankings counting rule</a>. Each of the N listed authors receives 1/N credit, including authors without an ORCID.</p><p>'+
   (university?
    'Region uses the current university’s location. Ranks and faculty coverage are recalculated within the selected region. The year range filters publication dates. Each faculty member’s papers follow them to their current university, including work published elsewhere. Expand a name for modality and venue distributions.'+
    '</p><p>'+'We use reviewed university profiles first, then the most recently started faculty appointment on ORCID with no past end date. Emeritus faculty are included. We exclude visiting and adjunct roles, unresolved ties and authors without a linked ORCID. Public records can be incomplete or outdated.'+
    '</p><p>'+'A university sums only its ranked faculty members’ shares. Each university counts a paper once, even with several faculty coauthors. Matched papers have at least one ranked faculty author.':
   'All authors with an ORCID are eligible, regardless of faculty status. We use reviewed faculty profiles and open ORCID appointments. When neither is available, we show the latest affiliation listed on a paper in the collection (*). This may have changed.</p><p>Region uses the displayed affiliation. An author with several locations qualifies in each matching region and counts once per ranking. Authors without a known location appear only under Worldwide. Publication filters change paper counts, not affiliations. Expand a name for the source and profile links.')+
   '</p><p>Open an author to see the exact papers counted under your filters. The full library link includes every year, venue and signal for the same ORCID.</p><p>Each paper counts once per modality and once in the combined total. Data tags describe the observations. Paper details link to evidence for supplemental modality labels. Ties share a rank. Search preserves ranks within your filters.</p></details>'+
   (university?'':'<span class="affiliationKey">* Latest paper affiliation</span>')+
   '</div><div id="list"></div><div class="page"><span id="result"></span>'+pager+'</div></section></div></div>'
 }
 function facets(){
  const items=dims[dim],set=active[dim]
  $('scopeChips').innerHTML=Object.keys(dims).map(d=>{
   const chosen=[...active[d]]
   if(d==='venues'&&usingPreset())return '<button data-clear="venues" title="Include all venues" aria-label="Clear CSRankings venues and include all venues">CSRankings venues ×</button>'
   if(chosen.length===dims[d].length&&(d==='venues'||match==='any'))return ''
   const requireAll=d==='signals'&&match==='all'
   const caption=chosen.length&&chosen.length<=3?chosen.map(label).join(requireAll?' + ':' / '):
    (requireAll?'All required':display(d))+' · '+chosen.length
   return '<button data-clear="'+d+'">'+esc(caption)+' ×</button>'
  }).join('')
  if(selectedTags.size)$('scopeChips').insertAdjacentHTML('beforeend','<button data-clear-tags>'+esc([...selectedTags].map(label).join(' + '))+' ×</button>')
  for(const b of document.querySelectorAll('[data-dim]')){
   const d=b.dataset.dim
   b.setAttribute('aria-pressed',d===dim)
   const counted=d==='signals'?dims[d].filter(isModality):dims[d]
   b.innerHTML=display(d)+' <small>'+counted.filter(k=>active[d].has(k)).length+'/'+counted.length+'</small>'
  }
  const item=k=>'<div class="choice"><label><input type="checkbox" data-item="'+esc(k)+'" '+(set.has(k)?'checked':'')+'>'+dot(k,dim)+esc(label(k))+'</label>'+
   '<button class="plain only" data-only="'+esc(k)+'" aria-label="'+esc('Only '+label(k))+'">'+'Only'+'</button><small>'+number(facetCounts[dim].get(k)||0)+'</small></div>'
  const group=([en,ks],i)=>'<div class="cluster"><div class="row"><input type="checkbox" data-group="'+i+'" aria-label="'+en+'">'+
   '<button class="plain" data-open="'+i+'" aria-expanded="'+openGroups.has(i)+'">'+en+'</button><small>'+ks.filter(k=>set.has(k)).length+'/'+ks.length+'</small></div>'+
   (openGroups.has(i)?ks.map(item).join(''):'')+'</div>'
  const tagsOpen=$('tagFilters')?.open||selectedTags.size
  const extra='<details id="tagFilters" class="dataTags"'+(tagsOpen?' open':'')+'><summary>'+'Data tags'+'</summary><p>'+'Require all selected tags'+'</p>'+
   tagKeys.map(k=>'<div class="choice"><label><input type="checkbox" data-tag="'+esc(k)+'" '+(selectedTags.has(k)?'checked':'')+'>'+esc(label(k))+'</label><small>'+number(facetCounts.signals.get(k)||0)+'</small></div>').join('')+'</details>'
  const focus=document.activeElement,keep=focus.closest('#picker')?['tag','item','group','open','only','bulk'].find(k=>k in focus.dataset):null
  const y=$('picker').scrollTop
  const venueButtons=[['csrankings','CSRankings',usingPreset()],['all','All',set.size===items.length],['none','None',!set.size]]
  $('picker').innerHTML=dim==='signals'?
   '<div class="bar bulk"><div class="row"><button class="plain" data-bulk="all">All</button><button class="plain" data-bulk="none">None</button></div>'+
   '<select id="match" aria-label="Modality matching">'+options([['any','Any selected'],['all','All selected']],match)+'</select></div>'+items.map(item).join('')+extra:
   '<div class="bar bulk"><div class="venuePresets" role="group" aria-label="Venue presets">'+
   venueButtons.map(([key,text,on])=>'<button data-bulk="'+key+'" aria-pressed="'+on+'">'+text+'</button>').join('')+
   '</div><small>Papers</small></div>'+buckets.map(group).join('')
  for(const box of document.querySelectorAll('[data-group]')){
   const ks=buckets[box.dataset.group][1]
   box.checked=ks.every(k=>set.has(k));box.indeterminate=!box.checked&&ks.some(k=>set.has(k))
  }
  $('picker').scrollTop=y
  if(focus.id==='match')$('match')?.focus({preventScroll:true})
  if(keep)document.querySelector('[data-'+keep+'="'+CSS.escape(focus.dataset[keep])+'"]')?.focus({preventScroll:true})
 }
 function mix(r){
  const entries=breakdown(r,dim),sum=entries.reduce((a,e)=>a+e[1],0)
  const text=entries.map(([k,v])=>label(k)+' '+v).join(' · ')
  return '<span class="mix" title="'+esc(text)+'"><span class="stack" aria-label="'+esc(text)+'">'+
   entries.map(([k,v])=>'<b style="width:'+100*v/sum+'%"><i '+color(k,dim)+'></i></b>').join('')+
   '</span></span>'
 }
 const shortLabels={
  RF:'RF',Mechanical:'Mech.',Digital:'Digital',Physiological:'Physiol.',
  'Motion tracking':'Motion',Unclassified:'Unclass.',[ubi]:'Ubi/IMWUT',
  'USENIX Security':'USENIX Sec.','Science Robotics':'Sci. Robot.'
 }
 function distributions(a){
  const data=['signals','venues'].map(d=>[d,breakdown(a,d)])
  // Use one scale within the pair, including when a paper has multiple inputs.
  const peak=Math.max(1,...data.map(([,entries])=>entries[0]?.[1]||0))
  const panel=([d,entries])=>{
   const title=display(d)
   const nav=(dir,icon,name)=>'<button class="plain" data-scroll="'+dir+'" aria-label="'+title+' · '+name+'">'+icon+'</button>'
   return '<section class="distPanel" data-distribution="'+d+'" aria-label="'+title+'"><header><strong>'+title+'</strong>'+
    '<span class="distUnit">'+'Papers'+'</span><span class="distNav">'+
    nav(-1,'‹','Previous bars')+nav(1,'›','Next bars')+'</span></header>'+
    '<div class="distPlot">'+entries.map(([key,count])=>{
     const name=label(key),short=shortLabels[key]||name
     const hint=name+' · '+count+' / '+a.n+' ('+Number((count*100/a.n).toFixed(1))+'%)'
     return '<button type="button" class="distItem" aria-label="'+esc(hint)+'" data-count="'+count+'" '+color(key,d)+'>'+
      '<span class="distTick">'+esc(short)+'</span><i class="distBar" aria-hidden="true" style="height:'+100*count/peak+'%"></i><span class="distValue">'+count+'</span></button>'
    }).join('')+'</div></section>'
  }
  const overlap=a.papers.some(p=>families(p).length>1)
  const note=overlap?'Multimodal papers count once per modality.':''
  return '<div class="distCharts">'+data.map(panel).join('')+
   '<div class="distReadout"><span>'+note+'</span><output></output></div></div>'
 }
 function libraryLink(a){
  const period=from===to?from:from+'–'+to
  const total=papersFor(a.oid).length
  return '<div class="paperLinks"><a class="rankedLink" href="'+esc(libraryURL(a.oid,rankQuery()))+'">'+
   'View '+paperCount(a.n)+' in ranking · '+period+' →</a>'+
   '<a class="fullLink" href="'+esc(libraryURL(a.oid))+'">'+(total===1?'Full library · 1 paper':'View all '+paperCount(total))+' · unfiltered →</a></div>'
 }
 function byline(p,oid){
  const ids=window.universityIndex.papers[p.key]?.[p.authors.findIndex(([,id])=>id===oid)]
  return (ids||[]).map(id=>window.universityIndex.schools[id]?.[0]).filter(Boolean).join(' / ')
 }
 function evidenceURL(a){
  return a.job.url||'https://pub.orcid.org/v3.0/'+a.oid+'/employment/'+a.job.code
 }
 function facultyCSV(){
  const head=[entity(),'Institution ID','Name','ORCID','Role',
   'Evidence','Source','Start','End','Adjusted','Papers','Checked','Homepage','Homepage source','ORCID profile','DBLP']
  const output=[head]
  for(const school of rows){
   const {faculty}=school
   for(const a of faculty){
    const job=a.job
    output.push([school.name,school.oid,a.name,a.oid,job.title,
     job.url?'University page':'ORCID · open',
     evidenceURL(a),job.start||'',job.end||'',a.adjusted.toFixed(6),a.n,job.checked||window.facultyIndex.snapshot,
     job.home||'',homeSource(job),'https://orcid.org/'+a.oid,job.dblp||''])
   }
  }
  saveCSV(output,'faculty-evidence')
 }
 function paperLink(p){
  return '<a href="Sensing-Universe.html?view=paper&amp;key='+encodeURIComponent(p.key)+'">'+esc(p.title)+'</a>'
 }
 function homeSource(job){
  return ({reviewed:'Reviewed link',university:'University'})[job.homeSource]||job.homeSource||''
 }
 function authorSite(a){
  return a.job||window.authorSites?.[a.oid]||{}
 }
 function affiliation(a,full=false){
  const {affiliation:place,countries:codes}=authorSite(a)
  if(!place)return full?'<p class="affiliationSource">No affiliation on file</p>':''
  const [name,source,date]=place
  const byline=source==='Paper'
  const evidence=byline?'Latest paper affiliation · '+date:source+' · checked '+date
  const label=esc([name,codes?.join(' / '),evidence].filter(Boolean).join(' · '))
  if(full)return '<p class="affiliationSource">'+label+'</p>'
  return '<small class="affiliation" title="'+label+'">'+(byline?'<span aria-label="Latest paper affiliation">* </span>':'')+esc(name)+'</small>'
 }
 function siteLink(a,full=false){
  const site=authorSite(a)
  const school=a.job&&(window.universityIndex.schools[site.id]||window.facultyIndex.schools[site.id])[0]
  const label=site.home?'Homepage':'Find homepage'
  const hint=site.home?label+' · '+homeSource(site):'Search the web for this author’s homepage'
  const institution=school||site.affiliation?.[0]
  const query='"'+a.name+'" '+(institution?institution+' ':'')+'research homepage'
  const url=site.home||'https://www.google.com/search?q='+encodeURIComponent(query)
  const cls=full?'siteText':a.job?'facultySite':'authorSite'
  const profileName=site.dblp?'DBLP':'ORCID'
  const fallback=!full&&!a.job&&!site.home?'<a class="authorProfile" href="'+esc(site.dblp||'https://orcid.org/'+a.oid)+'" target="_blank" rel="noopener noreferrer" aria-label="'+esc(profileName+' · '+a.name)+'">'+profileName+' ↗</a>':''
  return fallback+'<a class="'+cls+'" href="'+esc(url)+'" target="_blank" rel="noopener noreferrer" aria-label="'+esc(label+' · '+a.name)+'" title="'+esc(hint)+'">'+
   (full?label+' ↗':Catalog.icon(site.home?'globe':'search'))+'</a>'
 }
 function profileLinks(a){
  const {dblp}=authorSite(a)
  return profile(a.oid)+(dblp?'<a target="_blank" rel="noopener noreferrer" href="'+esc(dblp)+'">DBLP ↗</a>':'')
 }
 function member(a){
  const job=a.job
  const period=!job.url?esc(job.org)+' · '+(job.start||job.end?esc(job.start||'…')+'–'+esc(job.end||'…'):'Dates unspecified'):''
  const source='<a class="jobSource" href="'+esc(evidenceURL(a))+'" target="_blank" rel="noopener noreferrer">'+
   (job.url?'University ↗':'ORCID role ↗')+'</a>'
  return '<details class="member"'+(a.oid&&oidOf(state.q)===a.oid?' open':'')+'><summary><span class="memberName">'+esc(a.name)+siteLink(a)+'</span>'+
   '<span class="memberRole">'+esc(job.title)+'</span>'+
   '<span>'+a.adjusted.toFixed(2)+'</span><span>'+a.n+'</span></summary>'+
   '<div class="memberBody">'+distributions(a)+'<div class="row memberLinks">'+profileLinks(a)+source+
   (period?'<span>'+period+'</span>':'')+libraryLink(a)+'</div></div></details>'
 }
 function schoolDetails(r,tab='faculty'){
  const tabs=[['faculty','Faculty',r.faculty.length],['papers','Papers',r.n]]
   .map(([k,t,n])=>'<button data-pane="'+k+'" aria-pressed="'+(k===tab)+'">'+t+' <b>'+n+'</b></button>').join('')
  const body=tab==='papers'?details(r):'<p class="rosterNote">'+'Current affiliation as of '+window.facultyIndex.snapshot+
   ' · '+Catalog.icon('globe')+' '+'Homepage'+' · '+Catalog.icon('search')+' '+'Find homepage'+'</p>'+
   '<div class="memberHead"><span>'+'Name'+'</span><span>'+'Role'+
   '</span><span>'+metrics.adjusted+'</span><span>'+'Papers'+'</span></div>'+r.faculty.map(member).join('')
  return '<section class="roster" data-school="'+r.oid+'">'+distributions(r)+'<div class="rosterNav">'+tabs+'</div>'+body+'</section>'
 }
 function details(r){
  if(!university)return '<div class="authorDetail">'+affiliation(r,true)+distributions(r)+'<div class="row memberLinks">'+siteLink(r,true)+profileLinks(r)+libraryLink(r)+'</div></div>'
  const headline='<strong>'+esc(r.name)+'</strong><span>'+r.adjusted.toFixed(2)+' '+'adjusted papers'+'</span>'
  return '<div class="authorDetail"><div class="row">'+headline+'</div>'+
   '<ol>'+r.papers.map(p=>{
    const names=r.faculty.filter(a=>a.papers.includes(p)).map(a=>{
     const origin=byline(p,a.oid)
     return origin?'<span title="'+'University on paper · '+esc(origin)+'">'+esc(a.name)+'</span>':esc(a.name)
    })
    const authors='<small>'+names.join(', ')+' · '+'Credit '+names.length+'/'+p.authors.length+' = '+r.credits.get(p).toFixed(3)+'</small>'
    return '<li><span>'+p.year+' · '+esc(p.venue)+'</span><div>'+paperLink(p)+authors+'</div></li>'
   }).join('')+'</ol></div>'
 }
 function renderRows(){
  const pages=Math.ceil(rows.length/pageSize)
  const keys=Object.keys(metrics)
  $('totals').innerHTML=metric(entityCountLabel(),rows.length)+
    '<span><strong id="scopeCount" data-count="'+scope.length+'">'+number(scope.length)+'</strong> of '+number(papers.length)+' papers in scope</span>'+
    (university||region?metric('with ranked '+(university?'faculty':'authors'),covered):'')
  $('done').textContent=('Show '+number(rows.length)+' '+entityCountLabel())
  $('prev').disabled=index===0;$('next').disabled=index+1>=pages;$('export').disabled=!rows.length
  $('result').textContent=pages?('Page '+(index+1)+' of '+pages):''
  if($('facultyExport'))$('facultyExport').disabled=!rows.length
  if(!university&&region&&!window.authorSites){
   $('totals').textContent=''
   $('list').innerHTML='<p class="empty">'+(siteError?'Author affiliations unavailable. <button id="retrySites">Retry</button>':'Loading author affiliations…')+'</p>'
   return
  }
  if(university&&(!window.universityIndex||!window.facultyIndex)){
   $('totals').textContent=''
   $('list').innerHTML='<p class="empty">'+(loadError?'University index unavailable.'+' <button id="retry">'+'Retry'+'</button>':'Loading university affiliations…')+'</p>'
   return
  }
  $('list').innerHTML=!rows.length?'<p class="empty">'+'No matches. Check the search and filters.'+'</p>':
   '<table><thead><tr><th>#</th><th>'+entity()+'</th><th>'+display(dim)+'</th>'+
   (university?'<th title="'+'Current faculty with selected papers'+'">'+'Faculty'+'</th>':'')+
   keys.map(k=>'<th '+(k===state.rankfilter?'aria-sort="descending"':'')+'><button class="plain" data-sort="'+k+'">'+metrics[k]+(k===state.rankfilter?' ↓':'')+'</button></th>').join('')+'</tr></thead><tbody>'+
   rows.slice(index*pageSize,(index+1)*pageSize).map(r=>{
    const open=expanded.has(r.oid)
    const name='<button class="plain personName" data-person="'+r.oid+'" aria-expanded="'+open+'">'+esc(r.name)+'</button>'
    const identity=university?name+'<small>'+esc(r.country)+'</small>':'<div class="authorIdentity"><span>'+name+siteLink(r)+'</span>'+affiliation(r)+'</div>'
    return '<tr class="person"><td>'+number(r.rank)+'</td><td>'+identity+'</td>'+
     '<td>'+mix(r)+'</td>'+(university?'<td class="facultyCount" data-label="'+'Faculty'+'">'+(r.faculty.length)+'</td>':'')+keys.map(k=>'<td data-label="'+metrics[k]+'" class="'+(k===state.rankfilter?'score':'')+'">'+fmt(r[k],k)+'</td>').join('')+'</tr>'+
     (open?'<tr><td colspan="'+(university?6:5)+'" class="detailCell">'+(university?schoolDetails(r):details(r))+'</td></tr>':'')
   }).join('')+'</tbody></table>'
 }
 function downloadRanks(){
  const keys=Object.keys(metrics)
  const cols=dims[dim]
  const header=['Rank',entity(),...(university?['Institution ID','Country code','Matched faculty']:['ORCID']),...keys.map(k=>metrics[k]),'Earliest','Latest',...cols.map(label)]
  if(!university)header.push('Homepage','Homepage source','DBLP','ORCID profile','Latest affiliation','Affiliation source','Source date','Country codes')
  saveCSV([header,...rows.map(r=>{
   const m=new Map(breakdown(r,dim))
   const site=authorSite(r)
   return [r.rank,r.name,r.oid,...(university?[r.country,r.faculty.length]:[]),...keys.map(k=>k==='adjusted'?r[k].toFixed(6):r[k]),r.earliest,r.latest,...cols.map(k=>m.get(k)||0),
    ...(university?[]:[site.home||'',homeSource(site),site.dblp||'','https://orcid.org/'+r.oid,...(site.affiliation||['','','']),(site.countries||[]).join(' / ')])]
  })],'rankings-'+(university?'universities-':'authors-')+dim)
 }
 const app=$('app')
 // Narrow charts scroll independently. Only visible panels need navigation.
 function chartNav(plot){
  const panel=plot.parentElement,extra=plot.scrollWidth-plot.clientWidth
  panel.classList.toggle('scrollable',extra>1)
  const [left,right]=panel.querySelectorAll('.distNav button')
  left.disabled=plot.scrollLeft<1
  right.disabled=plot.scrollLeft>=extra-1
  // An angled tick can otherwise extend into the plot before its bar is visible.
  const bounds=plot.getBoundingClientRect()
  for(const bar of plot.children){
   const rect=bar.getBoundingClientRect()
   const middle=rect.left+rect.width/2
   bar.firstElementChild.style.visibility=middle<bounds.left||middle>bounds.right?'hidden':''
  }
 }
 function refreshCharts(){
  for(const plot of app.querySelectorAll('.distPlot')){
   if(!plot.clientWidth)continue
   const style=getComputedStyle(plot)
   const available=plot.clientWidth-parseFloat(style.paddingLeft)-parseFloat(style.paddingRight)
   const slots=Math.max(1,Math.floor(available/22))
   plot.style.setProperty('--slot',Math.floor(available/slots*100)/100+'px')
   chartNav(plot)
  }
 }
 new ResizeObserver(refreshCharts).observe(app)
 app.addEventListener('scroll',e=>{
  if(e.target.matches('.distPlot'))chartNav(e.target)
 },true)
 function readBar(bar){
  const charts=bar.closest('.distCharts')
  charts.querySelector('output').textContent=bar.getAttribute('aria-label')
  charts.style.setProperty('--selected',getComputedStyle(bar).getPropertyValue('--hue'))
 }
 for(const type of ['pointerover','focusin'])app.addEventListener(type,e=>{
  const bar=e.target.closest('.distItem')
  if(bar)readBar(bar)
 })
 for(const type of ['pointerout','focusout'])app.addEventListener(type,e=>{
  const charts=e.target.closest('.distCharts')
  if(!charts||charts.contains(e.relatedTarget))return
  const active=charts.querySelector('.distItem:focus')
  if(active&&type==='pointerout')readBar(active)
  else if(e.pointerType!=='touch')charts.querySelector('output').textContent=''
 })
 app.addEventListener('keydown',e=>{
  const bar=e.target.closest('.distItem')
  if(!bar||!['ArrowLeft','ArrowRight'].includes(e.key))return
  e.preventDefault()
  const next=e.key==='ArrowLeft'?bar.previousElementSibling:bar.nextElementSibling
  next?.focus()
 })
 app.addEventListener('input',e=>{if(e.target.id==='q'){state.q=e.target.value;filterNames()}})
 app.addEventListener('change',e=>{
  const el=e.target,d=el.dataset
  if('tag'in d){
   el.checked?selectedTags.add(d.tag):selectedTags.delete(d.tag)
  }else if('item'in d||'group'in d){
   const list='item'in d?[d.item]:buckets[d.group][1]
   for(const k of list)el.checked?active[dim].add(k):active[dim].delete(k)
  }else if(el.id==='from'){from=el.value;if(+from>+to)$('to').value=to=from}
  else if(el.id==='to'){to=el.value;if(+to<+from)$('from').value=from=to}
  else if(el.id==='region')region=el.value
  else if(el.id==='match')match=el.value
  else if(['mode','rankfilter'].includes(el.id))state[el.id]=el.value
  else return
  calculate()
 })
 app.addEventListener('click',e=>{
  const b=e.target.closest('button')
  if(!b)return
  const d=b.dataset,id=b.id
  if(b.matches('.distItem')){readBar(b);return}
  if(d.scroll){
   const plot=b.closest('.distPanel').querySelector('.distPlot')
   const step=plot.firstElementChild.getBoundingClientRect().width
   plot.scrollBy({left:Number(d.scroll)*step*Math.max(1,Math.floor((plot.clientWidth-20)/step))})
   return
  }
  if(id==='retrySites'){siteError=false;siteLoad=null;calculate();return}
  if(id==='retry'){loadError=false;calculate();return}
  if(d.entity){
   if(university===(d.entity==='universities'))return
   const open=$('showFilters').getAttribute('aria-expanded')==='true'
   university=!university;state.q=''
   mount();calculate()
   if(open)$('showFilters').click()
   document.querySelector('[data-entity="'+d.entity+'"]').focus({preventScroll:true})
   return
  }
  if(id==='showFilters'||id==='done'){
   $('showFilters').setAttribute('aria-expanded',document.querySelector('.board').classList.toggle('expanded'))
   if(id==='done')$('totals').scrollIntoView({block:'center'})
   return
  }
  if(d.pane){
   const section=b.closest('.roster'),r=rows.find(row=>row.oid===section.dataset.school)
   section.outerHTML=schoolDetails(r,d.pane)
   document.querySelector('[data-school="'+r.oid+'"] [data-pane="'+d.pane+'"]').focus({preventScroll:true})
   return
  }
  if(id==='facultyExport')return facultyCSV()
  if(id==='export'){if(!university&&siteLoad&&!window.authorSites)siteLoad.then(downloadRanks);else downloadRanks();return}
  if(d.dim){
   dim=d.dim;facets();$('picker').scrollTop=0;renderRows();save()
   return
  }
  if('open'in d){const i=+d.open;openGroups.has(i)?openGroups.delete(i):openGroups.add(i);facets();return}
  if(d.person){
   expanded.has(d.person)?expanded.delete(d.person):expanded.add(d.person)
   renderRows();document.querySelector('[data-person="'+d.person+'"]').focus({preventScroll:true});return
  }
  if(id==='prev'||id==='next'){index+=id==='next'?1:-1;renderRows();$('totals').scrollIntoView();return}
  if('clearTags'in d){selectedTags.clear()}
  else if(d.clear){active[d.clear]=new Set(dims[d.clear]);if(d.clear==='signals')match='any'}
  else if(d.bulk==='csrankings')active.venues=new Set(defaultVenues)
  else if(d.bulk){active[dim]=new Set(d.bulk==='all'?dims[dim]:[]);if(dim==='signals')match='any'}
  else if(d.only)active[dim]=new Set([d.only])
  else if(d.sort)$('rankfilter').value=state.rankfilter=d.sort
  else if(id==='reset'||id==='fullLibrary'){
   const full=id==='fullLibrary'
   active.venues=new Set(full?venueList:defaultVenues)
   active.signals=new Set(signalNames)
   selectedTags.clear();match='any';state.mode=''
   from=full?String(firstYear):defaultFrom
   to=full?String(lastYear):defaultTo
   if(!full){region='';state.q='';state.rankfilter='adjusted'}
   mount()
  }else return
  calculate()
 })
 
 mount();calculate()
}
