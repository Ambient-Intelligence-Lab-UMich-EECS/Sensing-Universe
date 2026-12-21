;(() => {
 const root=$('explore')
 let worker, pause=()=>{}
 function load() {
  root.innerHTML='<p role="status">Loading paper histories…</p>'
  function error() {
   worker?.terminate()
   worker=null
   root.innerHTML='<p role="alert">Could not load the citation data. <button>Try again</button> or open the <a href="Sensing-Statistics.html">statistical overview</a>.</p>'
   root.querySelector('button').onclick=load
   window.S2S_ENTRANCE?.ready()
  }
  try {worker=new Worker('pages/history/records.js')} catch {return error()}
  worker.onerror=error
  worker.onmessage=({data:papers})=>{
   worker.terminate()
   if(!papers?.length) return error()
   try { mountExplorer(papers) } finally { window.S2S_ENTRANCE?.ready() }
  }
 }
 load()
 function mountExplorer(papers) {
  const presets=[
   ['Acoustic','Acoustic sensing','Acoustic input, including multimodal papers'],
   ['Ultrasound','Ultrasound','Mentions of ultrasound, ultrasonic or ultrasonography',/ultraso(?:und|nic|nograph)/],
   ['Wi-Fi','Wi-Fi sensing','Mentions of Wi-Fi, WiFi or 802.11',/wifi|802\.11/],
   ['mmWave','mmWave sensing','Mentions of mmWave or millimeter wave',/mmwave|millimet(?:er|re)wave/],
   ['All papers','All sensing research','']
  ]
  const examples=[
   'Cardiac monitoring with earbuds','Tracking body pose with wearables','Sensing through walls',
   'Recognizing silent speech','Moiré patterns'
  ]
  const moreTopics=[
   'Seeing around corners','Sensing with teeth','Tracking fingers with sound','Imaging hidden objects',
   'Detecting breathing with Wi-Fi','Underwater localization','Soil moisture sensing','Heartbeat authentication',
   'Acoustic sensing','Sleep monitoring','Fall detection','Gas sensing'
  ]
  const exampleButtons=queries=>queries.map(q=>`<button data-example="${esc(q)}">${esc(q)}</button>`).join('')
  const modalities=SensingModalities.modalities.filter(x=>x!=='Acoustic')
  const compact=s=>norm(s).normalize('NFKD').replace(/\p{M}/gu,'').replace(/[\s‐‑–—-]+/g,'')
  const count=(x,word='paper')=>n(x)+' '+word+(x===1?'':'s')
  for(const p of papers) p.terms=p.terms.map(([k,v])=>[k,v,compact(v)])
  root.innerHTML=`
   <div class="historyScope" role="group" aria-label="Publication years and venues">
    <div class="scopeYears">
     <label for="historyFrom">From</label><select id="historyFrom"></select>
     <label for="historyTo">To</label><select id="historyTo"></select>
    </div>
    <label class="scopeVenues">Venues <select id="historyVenues" aria-controls="customVenues"></select></label>
    <div class="scopeActions">
     <button id="scopeFull">Full library</button>
     <button id="scopeReset" class="plain">Reset scope</button>
    </div>
    <span id="scopeCount" role="status"></span>
    <div id="customVenues" hidden>
     <div class="bar">
      <strong id="venueSelection">Choose venues</strong>
      <div class="row"><button id="pickDefault">CSRankings</button><button id="pickAll">Select all</button><button id="pickNone">Clear</button></div>
     </div>
     <div id="venueChecks" role="group" aria-labelledby="venueSelection"></div>
     <div class="row"><button id="applyVenues" class="primary">Apply venues</button><button id="cancelVenues">Cancel</button></div>
    </div>
   </div>
   <div class="topicBar">
    <select id="modality" aria-label="Browse topics">
     <option value="" disabled>Browse topics</option>
     <optgroup label="Collection">${options(presets.map(([name],i)=>[i,name]),0)}</optgroup>
     <optgroup label="More input modalities">${options(modalities.map(m=>[m,m]),'')}</optgroup>
    </select>
    <form id="topicSearch" role="search">
     <select id="searchMode" aria-label="Search mode"><option value="semantic">Semantic</option><option value="phrase">Phrase</option></select>
     <input id="phrase" type="search" aria-label="Search papers in scope" maxlength="240">
     <button>${Catalog.icon('search')} Search</button>
    </form>
   </div>
   <div class="historyExamples" aria-label="Semantic search examples">
    <strong>Try semantic search</strong>
    ${exampleButtons(examples)}
    <button id="moreTopics" aria-controls="moreExamples" aria-expanded="false">More topics ↓</button>
    <div id="moreExamples" hidden>${exampleButtons(moreTopics)}</div>
   </div>
   <p id="searchStatus" role="status" hidden></p>
   <div id="historyFilters" class="row">
    <div id="scoreControl" hidden><label for="minSimilarity">Min. similarity</label>
     <button id="autoSimilarity" aria-pressed="true" title="Estimate the cutoff from the distribution of similarities">Auto</button>
     <input type="range" id="minSimilarity" min="0.30" max="0.85" step="0.01" value="0.57">
     <input id="scoreValue" type="number" aria-label="Minimum similarity value" min="0.30" max="0.85" step="0.01" inputmode="decimal" value="0.57">
    </div>
    <label id="directControl" hidden><input type="checkbox" id="directMatches" checked>Keep direct matches below cutoff</label>
    <select id="applications" aria-label="Filter by application"></select>
    <select id="devices" aria-label="Filter by device"></select>
    <button id="resetHistory" class="plain">Reset filters</button>
    <span class="matchSummary"><span id="matchInfo"></span><span id="matchCount" role="status"></span></span>
   </div>
   <div id="noResults" hidden></div>
   <div id="story">
    <section class="historyStage">
     <div class="stageHead bar">
      <div><h2 id="topicTitle"></h2><p id="topicCount"></p></div>
      <div class="key">
       <div id="highlightMode" title="External citation counts"><b>★</b> Most cited per year</div>
       <span><i></i>Paper</span><span><i></i>Citation</span><span id="pathKey"></span><span><i></i>Selected</span></div>
     </div>
     <div class="plotScroll"><div class="plot">
      <canvas id="citationMap" role="img" aria-label="Papers by year, connected by citations. Select a dot or choose a paper in the list below."></canvas>
      <div id="annualNames"></div>
      <div id="paperTip" hidden></div>
     </div></div>
     <div class="storyline">
      <div id="nowReading"></div>
      <button id="pathOnly" aria-pressed="false">Follow path</button>
     </div>
     <div class="transport">
      <button id="playHistory" class="primary"></button>
      <button id="earlier" aria-label="Previous year with papers">‹</button>
      <output id="playYear" for="scrub"></output>
      <button id="later" aria-label="Next year with papers">›</button>
      <input type="range" id="scrub" min="0" aria-label="Show papers through year">
      <select id="speed" aria-label="Playback speed"><option value=".5">0.5×</option><option value="1">1×</option><option value="2" selected>2×</option></select>
     </div>
    </section>
    <div class="bar footnote"><p>Only papers and citations within the current selection are shown. Years without matches are skipped.</p>
     <button class="plain" id="explain" aria-expanded="false" aria-controls="methodNote">How to read this history</button>
    </div>
    <div id="methodNote" hidden>
     <p>By default, History includes papers from <a href="https://csrankings.org/" target="_blank" rel="noopener noreferrer">CSRankings venues</a> over a rolling ten-year span, including both endpoints. All venues keeps your years. Full library includes every year and venue. Reset scope restores the default years and venues. Your topic and search stay active.</p>
     <p>Each dot represents one paper. Time runs left to right. Columns are equally spaced by publication year with matches. Vertical position separates dots. Select a dot or name to inspect its connections.</p>
     <p>Lines connect papers in this selection when the later paper cites the earlier one. The highlighted path is one of the longest such chains, with ties resolved by collection order. Background lines are sampled in dense views. Selecting a paper shows all its links through the displayed year. The lists also include later years and exclude same-year citations.</p>
     <p>Semantic search compares an English query to each paper’s title and abstract and to a second embedding of its metadata. The minimum applies to the higher similarity. A second strong embedding or matching terms support borderline hits. Queries that specify a technique and task also check the technique against the paper’s fields.</p>
     <p>Auto estimates the cutoff from the median, spread and strongest similarity for this query. It looks for a nearby gap in scores and keeps a minimum of 0.45 for weak queries. Drag the slider or enter a value from 0.30 to 0.85. Manual adjustments apply to the current results. Each search starts in Auto mode. There is no result quota.</p>
     <p>By default, a whole phrase in the title, abstract or a keyword always qualifies, even below the cutoff. We ignore case, accents and punctuation and check author and indexed keywords separately. Direct matches also include input labels, names, sensors, tasks and combinations of terms supported by the paper’s metadata. Turn off “Keep direct matches below cutoff” to enforce the minimum for all results.</p>
     <p>Ranking considers both similarities, matches in specific fields, how distinctive the terms are, and the Universe keyword and vector ranking. Similarities are estimates. Citations and publication dates do not affect relevance.</p>
     <p>Stars show one paper per year with the most recorded external citations among that year’s matches. Counts are cumulative. We use Semantic Scholar when available, then OpenAlex, then Crossref. Sources and collection dates vary. Ties use collection order. A hollow star marks a representative when no external count is available for the year.</p>
     <p>Coverage and annotations are incomplete. A citation alone does not establish influence or priority. Input filters include multimodal work and supplementary input labels from the library review. Play visits each annual highlight. Follow path plays only the highlighted chain. Phrase searches match text in individual titles, names, keywords, signals or sensing labels, ignoring case, spaces and hyphens. We also check whole phrases in abstracts and indexed keywords. A mention may describe a comparison or another use.</p>
    </div>
    <section class="paperFocus">
     <div id="selectedPaper"></div>
     <div class="connections">
      <div id="directions" class="row"></div>
      <div id="neighbors"></div>
     </div>
    </section>
    <section class="panel timelineList">
     <div class="bar"><h2>Explore the papers</h2><div class="row">
      <select id="paperSet" aria-label="Paper list"></select>
      <select id="historyYear" aria-label="Publication year"></select>
     </div></div>
     <div id="historyList"></div>
     <div class="bar"><p id="listCount"></p><div class="row"><button id="historyBack">Previous</button><button id="historyNext">Next</button></div></div>
    </section>
   </div>`

  // Keep the complete index for stable semantic scores. Apply the publication
  // scope before counting matches, ranking hits or building citation paths.
  const minYear=papers[0].year, maxYear=papers.at(-1).year
  const [defaultFrom,defaultTo]=SensingYears.range(minYear,maxYear)
  const venues=[...new Set(papers.map(p=>p.venue))].sort((a,b)=>a.localeCompare(b,'en'))
  const defaults=venues.filter(v=>SensingRankingVenues.includes(v))
  const years=Array.from({length:maxYear-minYear+1},(_,i)=>[maxYear-i,maxYear-i])
  let from,to,chosen,scopeMode,scopeSize,linkedPaper
  const inScope=p=>p.year>=from && p.year<=to && chosen.has(p.venue)
  const scopeParams=()=>{
   const customYears=from!==defaultFrom || to!==defaultTo
   return {from:customYears?from:null,to:customYears?to:null,
    venues:scopeMode==='csrankings'?null:scopeMode==='all'?'all':[...chosen].join(',')}
  }
  $('historyFrom').innerHTML=$('historyTo').innerHTML=options(years,'')
  $('venueChecks').innerHTML=venues.map(v=>`<label><input type="checkbox" value="${esc(v)}">${esc(v)}</label>`).join('')
  const checks=[...$('venueChecks').querySelectorAll('input')]
  const checked=()=>checks.filter(c=>c.checked).map(c=>c.value)
  function refreshChecks() {
   const size=checked().length
   $('venueSelection').textContent=n(size)+' of '+n(venues.length)+' venues selected'
   $('applyVenues').disabled=!size
  }
  function pickVenues(list) {
   for(const c of checks) c.checked=list.includes(c.value)
   refreshChecks()
  }
  function showScope() {
   const all=chosen.size===venues.length
   const preset=chosen.size===defaults.length && defaults.every(v=>chosen.has(v))
   scopeMode=preset?'csrankings':all?'all':chosen.size===1?[...chosen][0]:'selection'
   $('historyFrom').value=from
   $('historyTo').value=to
   const multi=scopeMode==='selection'
   const name=chosen.size===2?[...chosen].join(' + '):n(chosen.size)+' selected venues'
   $('historyVenues').innerHTML=options([
    ['csrankings','CSRankings venues'],['all','All venues'],
    ...(multi?[['selection',name]]:[]),['custom',multi?'Edit selection…':'Custom venues…']
   ],scopeMode)+'<optgroup label="Single venue">'+options(venues.map(v=>[v,v]),scopeMode)+'</optgroup>'
   $('historyVenues').title=[...chosen].join(', ')
   $('customVenues').hidden=true
   $('scopeReset').disabled=preset && from===defaultFrom && to===defaultTo
   $('scopeReset').title='Restore '+defaultFrom+'–'+defaultTo+' and CSRankings venues'
   $('scopeFull').disabled=all && from===minYear && to===maxYear
   $('scopeFull').title='Include all venues from '+minYear+' through '+maxYear
   scopeSize=papers.filter(inScope).length
   $('scopeCount').dataset.count=scopeSize
   $('scopeCount').textContent=n(scopeSize)+' of '+count(papers.length)+' in scope'
  }
  function restoreScope(params) {
   const year=(key,fallback)=>{
    const value=params.get(key)
    return /^\d{4}$/.test(value)?Math.max(minYear,Math.min(maxYear,+value)):fallback
   }
   from=year('from',defaultFrom)
   to=year('to',defaultTo)
   if(from>to) [from,to]=[to,from]
   const value=params.get('venues') || ''
   const requested=value.split(',').flatMap(v=>v==='UbiComp / IMWUT'?['UbiComp','IMWUT']:[v.trim()])
   const valid=venues.filter(v=>requested.includes(v))
   chosen=new Set(value==='all'?venues:valid.length?valid:defaults)
   // A direct paper link can point outside the rolling date window.
   if(linkedPaper && !inScope(linkedPaper)) {
    from=minYear
    to=maxYear
    chosen=new Set(venues)
   }
   showScope()
  }
  function changeScope(nextFrom,nextTo,list) {
   from=nextFrom
   to=nextTo
   chosen=new Set(list)
   linkedPaper=null
   showScope()
   // A search in flight will use the current scope when its results arrive.
   if($('historyFilters').hidden) return
   const app=$('applications').value, device=$('devices').value
   if(ranked) return applyCutoff(app,device)
   base=topicPapers.filter(inScope)
   selectFilters(app,device)
  }
  $('historyFrom').onchange=e=>changeScope(+e.target.value,Math.max(to,+e.target.value),chosen)
  $('historyTo').onchange=e=>changeScope(Math.min(from,+e.target.value),+e.target.value,chosen)
  $('historyVenues').onchange=e=>{
   const value=e.target.value
   if(value==='custom') {
    e.target.value=scopeMode
    $('customVenues').hidden=false
    pickVenues([...chosen])
    $('pickDefault').focus({preventScroll:true})
   } else if(value!=='selection') changeScope(from,to,value==='all'?venues:value==='csrankings'?defaults:[value])
  }
  $('pickDefault').onclick=()=>pickVenues(defaults)
  $('pickNone').onclick=()=>pickVenues([])
  $('pickAll').onclick=()=>pickVenues(venues)
  $('venueChecks').onchange=refreshChecks
  $('applyVenues').onclick=()=>{changeScope(from,to,checked());$('historyVenues').focus()}
  $('cancelVenues').onclick=()=>{$('customVenues').hidden=true;$('historyVenues').focus()}
  $('customVenues').onkeydown=e=>{if(e.key==='Escape') $('cancelVenues').click()}
  $('scopeFull').onclick=()=>changeScope(minYear,maxYear,venues)
  $('scopeReset').onclick=()=>changeScope(defaultFrom,defaultTo,defaults)

  let topicPapers, base, matches, groups, path, yearIndex, active, timer, page=0, annual
  let topic, phrase, description, inputTopic, topicCount
  const plot=citationTimeline($('citationMap'),selectPaper)
  // The shared client checks keys against the current library before exposing results.
  // Start the model only on demand. The worker's intermediate 'words' state is BM25 only.
  const engine=window.S2S_SEMANTIC
  let ready, request=0, ranked=null, cachedQuery='', cachedResults, semantic=false
  let rankPapers, automatic=true
  function prepareModel() {
   if(!engine || engine.error) return false
   if(!ready) ready=new Promise(resolve=>{
    engine.onstate=state=>{
     if(state.state==='ready' || state.error || state.state==='off') {
      engine.onstate=null
      resolve(state.state==='ready')
     }
    }
    engine.init({which:'universe',keys:papers.map(p=>p.key),idle:false})
   }).catch(()=>false)
   return ready
  }
  async function rankQuery(query, token, literal) {
   if(cachedQuery===query && !literal.incomplete) return cachedResults
   if(!(await prepareModel()) || token!==request) return null
   const result=await engine.search(query,{includeScores:true})
   if(token!==request || !result?.semantic || result.q!==query) return null
   if(result.card?.length!==papers.length || result.abstract?.length!==papers.length || result.order.length!==papers.length) return null
   rankPapers ||= historyRelevance(papers,SensingModalities.modalities)
   cachedResults=rankPapers(query,engine.keys,result,literal.hits)
   cachedQuery=literal.incomplete?'':query
   return cachedResults
  }
  function status(message) {
   $('searchStatus').hidden=!message
   $('searchStatus').textContent=message
  }
  async function setTopic(id, app='', device='') {
   const token=++request
   automatic=true
   pause()
   const query=$('phrase').value.trim()
   if(id!=='search') $('phrase').value=''
   if(id!=='input') $('modality').value=id==='search'?'':String(id)
   const input=id==='input'?$('modality').value:'Acoustic'
   const [label,title,info,pattern]=presets[id] || []
   topic=id==='input'?input:label
   phrase=id==='search'?query:''
   inputTopic=id==='input' || id===0
   description=info ?? (inputTopic?input+' input, including multimodal papers':'Phrase match across all inputs')
   $('topicTitle').textContent=title || (id==='input'?input+' sensing':query)
   semantic=id==='search' && $('searchMode').value==='semantic'
   ranked=null
   status('')
   $('scoreControl').hidden=$('directControl').hidden=true
   for(const button of root.querySelectorAll('[data-example]')) {
    button.setAttribute('aria-pressed',semantic && norm(button.dataset.example)===norm(query))
   }
   if(semantic && $('moreExamples').hidden && moreTopics.some(q=>norm(q)===norm(query))) $('moreTopics').click()
   let literal,warning=''
   if(id==='search') {
    $('story').hidden=$('noResults').hidden=$('historyFilters').hidden=true
    const english=!/[\u3400-\u9fff\uf900-\ufaff]/.test(query) && /[a-z0-9]/i.test(query)
    // Load the embedding model and the phrase index in parallel on first use.
    if(semantic && english) prepareModel()
    status('Checking titles, abstracts and keywords…')
    try { literal=await HistoryPhrases.search(papers,query) }
    catch { literal={hits:new Map(),incomplete:true} }
    if(token!==request) return
    if(literal.incomplete) warning='Some abstract and keyword matches are unavailable.'
    if(semantic && english) {
     status(engine?.state==='ready'?'Ranking papers…':'Loading the local search model and paper embeddings…')
     let results
     try { results=await rankQuery(query,token,literal) } catch { results=null }
     if(token!==request) return
     if(results) {
      $('historyFilters').hidden=$('scoreControl').hidden=false
      status(warning)
      return applyCutoff(app,device)
     }
     status('Semantic search is unavailable. Showing phrase matches only. '+warning)
    } else if(semantic) status('Semantic search needs an English query. Showing phrase matches only. '+warning)
    else status(warning)
   }
   $('historyFilters').hidden=false
   const term=compact(query)
   topicPapers=papers.filter(p=>{
    p.hit=null
    if(label==='All papers') return true
    if(!pattern && id!=='search') return p.inputs.includes(input)
    p.hit=p.terms.find(([, ,v])=>pattern?pattern.test(v):term && v.includes(term))
    if(!p.hit && literal?.hits.has(p.key)) p.hit=[literal.hits.get(p.key).join(' + '),query]
    return !!p.hit
   })
   base=topicPapers.filter(inScope)
   selectFilters(app,device)
  }
  function applyCutoff(app,device) {
   if(automatic) $('minSimilarity').value=cachedResults.minimum
   $('autoSimilarity').setAttribute('aria-pressed',automatic)
   const minimum=$('minSimilarity').valueAsNumber
   $('scoreValue').value=minimum.toFixed(2)
   $('autoSimilarity').title='Use the automatic cutoff for this query ('+cachedResults.minimum.toFixed(2)+')'
   ranked=new Map()
   const include=$('directMatches').checked
   let directCount=0
   const scoped=papers.filter(inScope)
   const keys=new Set(scoped.map(p=>p.key))
   for(const result of cachedResults.results) {
    const {key,similarity,direct}=result
    if(!keys.has(key)) continue
    if(direct) directCount++
    if(similarity>=minimum || (direct && include)) ranked.set(key,{rank:ranked.size+1,...result})
   }
   $('directControl').hidden=!directCount
   // Preserve chronological order for citation paths, independently of search rank.
   base=scoped.filter(p=>ranked.has(p.key))
   for(const p of base) p.hit=null
   const extra=base.length-directCount
   description=include && directCount
    ? n(directCount)+' direct'+(extra?' + '+n(extra)+' semantic':' matches')
    : count(base.length)+(base.length===1?' meets':' meet')+' the cutoff'
   selectFilters(app,device)
  }
  function selectFilters(app,device) {
   if(!base.some(p=>p.application.includes(app))) app=''
   if(!base.some(p=>(!app || p.application.includes(app)) && p.device.includes(device))) device=''
   filter(app,device)
  }
  let highlights
  function chooseHighlights() {
   highlights=[]
   for(const papers of annual.values()) {
    let lead=papers[0]
    for(const p of papers) {
     p.highlight=false
     if((p.cited ?? -1)>(lead.cited ?? -1)) lead=p
    }
    lead.highlight=true
    highlights.push(lead)
   }
  }
  function credit(p) {
   if(p.cited==null) return 'External count unavailable'
   return count(p.cited,'citation')+' · '+p.source+(p.fetched?' · '+p.fetched:'')
  }
  function paperKey() {
   try {return decodeURIComponent(location.hash.slice(1))} catch {return ''}
  }
  function syncURL(app,device) {
   if(linkedPaper && !matches.includes(linkedPaper)) linkedPaper=null
   const url=new URL(location.href)
   url.searchParams.delete('top')
   for(const [name,value] of Object.entries({...scopeParams(),topic:topic==='All papers'?'':topic,q:phrase,mode:semantic?'semantic':null,min:null,direct:ranked && !$('directMatches').checked?'0':null,app,device,cites:null,paper:null,key:null})) {
    if(value) url.searchParams.set(name,value)
    else url.searchParams.delete(name)
   }
   const key=paperKey()
   if(linkedPaper) url.hash=encodeURIComponent(linkedPaper.key)
   else if(key && papers.some(p=>p.key===key)) url.hash=''
   history.replaceState(null,'',url)
  }
  function filter(app='',device='') {
   pause()
   $('matchInfo').textContent=description
   const has=(p,key,value)=>!value || p[key].includes(value)
   function facet(id,field,all,selected,subset) {
    const counts=new Map()
    for(const p of subset) for(const x of p[field]) counts.set(x,(counts.get(x)||0)+1)
    $(id).innerHTML=options([['',all],...[...counts].sort((a,b)=>b[1]-a[1]).map(([v,c])=>[v,v+' ('+c+')'])],selected)
   }
   const byApp=base.filter(p=>has(p,'application',app))
   facet('applications','application','All applications',app,base.filter(p=>has(p,'device',device)))
   facet('devices','device','All devices',device,byApp)
   $('resetHistory').hidden=!app && !device
   matches=byApp.filter(p=>has(p,'device',device))
   syncURL(app,device)
   $('matchCount').dataset.count=matches.length
   $('matchCount').textContent=n(matches.length)+(matches.length===1?' match':' matches')
   $('story').hidden=!matches.length
   $('noResults').hidden=!!matches.length
   if(!matches.length) {
    for(const id of ['historyList','annualNames','topicCount','neighbors','selectedPaper','nowReading','listCount']) $(id).replaceChildren()
    const hint=!scopeSize?'Try other years or venues.':ranked?'Lower the minimum similarity or try another query.':'Try a shorter phrase or choose another topic.'
    const title=scopeSize?'No matches for “'+esc($('topicTitle').textContent)+'”':'No papers in this range'
    $('noResults').innerHTML='<h2>'+title+'</h2><p>'+hint+'</p>'
    if(!$('scopeFull').disabled) {
     const expand=document.createElement('button')
     expand.textContent='Search the full library'
     expand.onclick=()=>$('scopeFull').click()
     $('noResults').append(expand)
    }
    return
   }

   // In chronological order every predecessor already has an optimal prefix.
   const lookup=new Map(matches.map(p=>[p.key,p]))
   annual=new Map()
   let end, links=0
   for(const p of matches) {
    p.before=p.refs.map(k=>lookup.get(k)).filter(q=>q && q.year<p.year)
    p.after=[]
    p.depth=1
    p.previous=null
    p.onPath=false
    links+=p.before.length
    for(const q of p.before) {
     q.after.push(p)
     if(q.depth+1>p.depth) {p.depth=q.depth+1;p.previous=q}
    }
    if(!end || end.depth<p.depth) end=p
    if(!annual.has(p.year)) annual.set(p.year,[])
    annual.get(p.year).push(p)
   }
   path=[]
   if(links) for(let p=end;p;p=p.previous) {
    p.onPath=true
    path.unshift(p)
   }
   const first=matches[0].year, last=matches.at(-1).year
   topicCount=(first===last?last:first+'–'+last)+'  ·  '+count(matches.length)+'  ·  '+count(links,'cross-year citation')
   const supplemental=matches.filter(p=>p.review).length
   if(inputTopic && supplemental) $('matchInfo').textContent+=' · '+supplemental+' from supplementary labels'
   $('pathKey').hidden=$('pathOnly').hidden=!path.length
   $('pathKey').innerHTML='<i></i>'+path.length+'-paper path'
   chooseHighlights()
   configurePlot(false)
   $('historyYear').innerHTML=options([['','All years'],...groups.map(g=>[g.year,g.year+' ('+g.papers.length+')'])],'')
   $('paperSet').innerHTML=options([...(ranked?[['rank','By relevance']]:[]),['all','By year'],['stars','Yearly highlights'],...(links?[['path','Citation path']]:[])],ranked?'rank':'all')
   page=0
   listPapers()
  }
  function configurePlot(only) {
   pause()
   $('topicCount').textContent=only?count(path.length)+' on this path · '+count(matches.length)+' in this selection':topicCount
   $('pathOnly').setAttribute('aria-pressed',only)
   $('pathOnly').textContent=only?'Show all years':'Follow path'
   $('highlightMode').hidden=only
   groups=(only?path:highlights).map(lead=>({
    year:lead.year, papers:only?[lead]:annual.get(lead.year), lead
   }))
   $('scrub').max=groups.length-1
   for(const id of ['scrub','speed','playHistory']) $(id).disabled=groups.length<2
   plot.set(groups,path,!only)
   seek(only?0:groups.length-1,only?undefined:linkedPaper || undefined)
  }
  $('pathOnly').onclick=()=>{
   const only=$('pathOnly').getAttribute('aria-pressed')!=='true'
   configurePlot(only)
   if(only) step(0)
  }
  function syncPlay() {
   $('playHistory').innerHTML=timer?'<span>Ⅱ</span> Pause':'<span>▶</span> Play'
  }
  pause=()=>{
   clearTimeout(timer)
   timer=null
   syncPlay()
  }
  function seek(i,paper=groups[i].lead,animate=false) {
   if(linkedPaper && linkedPaper!==paper) {
    linkedPaper=null
    const url=new URL(location.href)
    url.hash=''
    history.replaceState(null,'',url)
   }
   yearIndex=i
   $('earlier').disabled=!i
   $('later').disabled=i===groups.length-1
   $('playYear').textContent=groups[i].year
   $('scrub').value=i
   $('scrub').setAttribute('aria-valuetext',groups[i].year)
   $('scrub').style.setProperty('--progress',100*i/Math.max(1,groups.length-1)+'%')
   active=paper
   const summary=paper.task || paper.title
   const previous=paper.onPath && paper.previous
   const citation=previous && $('pathOnly').getAttribute('aria-pressed')==='true'
    ? '<span class="cites">Cites '+esc(previous.name)+' ('+previous.year+')</span>':'' 
   const star=paper.highlight?(paper.cited==null?'☆ ':'★ '):''
   $('nowReading').innerHTML=`<strong>${star}${paper.year} · ${esc(paper.name)}</strong> <span>${esc(summary)}</span>
    <small>${esc(credit(paper))}</small>`+
    '<p>'+esc(paper.method)+citation+'</p>'
   plot.render(i,paper,animate)
   detail()
  }
  function step(i) {
   seek(i,groups[i].lead,true)
   if(i===groups.length-1) return pause()
   timer=setTimeout(()=>step(i+1),3200/Number($('speed').value))
   syncPlay()
  }
  $('playHistory').onclick=()=>{
   if(timer) return pause()
   step(yearIndex===groups.length-1?0:yearIndex+1)
  }
  $('earlier').onclick=()=>{pause();seek(yearIndex-1)}
  $('later').onclick=()=>{pause();seek(yearIndex+1)}
  $('scrub').oninput=e=>{pause();seek(+e.target.value)}
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
  function selectPaper(p,scroll=false) {
   pause()
   if(!p.onPath && $('pathOnly').getAttribute('aria-pressed')==='true') configurePlot(false)
   linkedPaper=p
   seek(Math.max(yearIndex,groups.findIndex(g=>g.year===p.year)),p)
   const url=new URL(location.href)
   url.hash=encodeURIComponent(p.key)
   history.replaceState(null,'',url)
   if(scroll) $('selectedPaper').scrollIntoView({block:'nearest'})
  }
  function searchInfo(p,full=false) {
   const {direct,similarity,card,abstract,matched}=ranked.get(p.key)
   const reason=direct || 'Semantic match'
   if(!full) return reason+' · Similarity '+similarity.toFixed(3)
   const fmt=x=>Number.isFinite(x)?x.toFixed(3):'unavailable'
   return reason+' · Abstract '+fmt(abstract)+' · Metadata '+fmt(card)+(matched.length?' · Matched terms '+matched.join(', '):'')
  }
  function detail() {
   const p=active
   const params=new URLSearchParams()
   for(const [name,value] of Object.entries(scopeParams())) if(value) params.set(name,value)
   const universe='pages/universe/index.html'+(params.size?'?'+params:'')+'#'+encodeURIComponent(p.key)
   const link=/^https?:\/\//i.test(p.url)?`<a href="${esc(p.url)}" target="_blank" rel="noopener noreferrer">Read paper ↗</a>`:''
   const row=(label,value)=>value?`<dt>${esc(label)}</dt><dd>${esc(value)}</dd>`:''
   $('selectedPaper').innerHTML=`
    <div class="row paperKicker">${p.year} · ${esc(p.venue)} ${p.onPath?'<span>Path '+(path.indexOf(p)+1)+' / '+path.length+'</span>':''}</div>
    <h2>${esc(p.title)}</h2>
    <dl>${row('Citations',(p.highlight?'★ Yearly highlight · ':'')+credit(p))}${ranked?row('Search','Relevance rank #'+ranked.get(p.key).rank+' · '+searchInfo(p,true)):''}${row('Task',p.task || p.application.join(', '))}${row('Method',p.method)}
     ${row('Inputs',p.inputs.join(', '))}${row('Review',p.review)}
     ${p.hit && !['Title','Method','Task','Modality'].includes(p.hit[0])?row('Match',p.hit[0]+' · '+p.hit[1]):''}
    </dl>
    <div class="row paperLinks">${link}<a href="${esc(universe)}">View in Universe ↗</a></div>`
   connections(p.before.length?'before':'after')
   for(const b of $('historyList').querySelectorAll('button')) b.setAttribute('aria-pressed',b.dataset.key===p.key)
  }
  const paperButton=(p,full=false)=>`<button data-key="${esc(p.key)}" aria-pressed="${p===active}">
   <span>${p.highlight?'<i class="annualStar" title="Yearly highlight">★</i> ':''}${ranked && full?'<b>#'+ranked.get(p.key).rank+'</b> ':''}${p.year} · ${esc(p.venue)}</span><div>${esc(p.title)}${full?'<p>'+(ranked?'<em>'+esc(searchInfo(p))+'</em> ':'')+esc(p.task)+'</p>':''}</div></button>`
  function connections(dir) {
   $('directions').innerHTML=['before','after'].map(d=>
    `<button aria-pressed="${d===dir}" data-dir="${d}">${d==='before'?'References':'Cited by'} · ${active[d].length}</button>`).join('')
   const adjacent=active[dir].slice().sort((a,b)=>dir==='before'?b.year-a.year:a.year-b.year)
   $('neighbors').innerHTML=adjacent.map(p=>paperButton(p)).join('') || '<p>No '+(dir==='before'?'earlier references':'later citations')+' in this selection.</p>'
   $('neighbors').scrollTop=0
  }
  function listPapers() {
   const year=$('historyYear').value
   const set=$('paperSet').value
   const rows=(set==='path'?path:set==='stars'?highlights:matches).filter(p=>!year||p.year==year)
   if(set==='rank') rows.sort((a,b)=>ranked.get(a.key).rank-ranked.get(b.key).rank)
   const start=page*12
   $('historyList').innerHTML=rows.slice(start,start+12).map(p=>paperButton(p,true)).join('') || '<p>No path papers this year.</p>'
   $('listCount').textContent=rows.length?(start+1)+'–'+Math.min(start+12,rows.length)+' of '+count(rows.length):'0 papers'
   $('historyBack').disabled=!page
   $('historyNext').disabled=start+12>=rows.length
  }
  // User-submitted searches start playback. Restoring a link or refining the
  // results keeps the full timeline visible. Ignore superseded async searches.
  async function runSearch() {
   $('directMatches').checked=true
   const pending=setTopic('search')
   const token=request
   await pending
   if(token!==request || document.hidden || root.hidden || !matches.length || groups.length<2) return
   step(0)
   const stage=root.querySelector('.historyStage')
   if(stage.getBoundingClientRect().bottom>innerHeight) stage.scrollIntoView({block:'nearest'})
  }
  root.addEventListener('click',e=>{
   const b=e.target.closest('button')
   if(!b) return
   const {dir,key}=b.dataset
   if(b.dataset.example) {
    $('searchMode').value='semantic'
    searchHint()
    $('phrase').value=b.dataset.example
    runSearch()
   }
   if(dir) {pause();connections(dir)}
   if(key) selectPaper(matches.find(p=>p.key===key),!!b.closest('#historyList'))
  })
  $('moreTopics').onclick=()=>{
   const show=$('moreExamples').hidden
   $('moreExamples').hidden=!show
   $('moreTopics').setAttribute('aria-expanded',show)
   $('moreTopics').textContent=show?'Fewer topics ↑':'More topics ↓'
  }
  $('topicSearch').onsubmit=e=>{
   e.preventDefault()
   $('phrase').blur()
   if($('phrase').value.trim()) runSearch()
   else setTopic(4)
  }
  function searchHint() {
   $('phrase').placeholder=$('searchMode').value==='semantic'?'Try sleep tracking':'Try Doppler'
  }
  $('searchMode').onchange=()=>{
   searchHint()
   if($('phrase').value.trim()) runSearch()
  }
  const refreshCutoff=()=>applyCutoff($('applications').value,$('devices').value)
  $('directMatches').onchange=refreshCutoff
  $('minSimilarity').oninput=()=>{automatic=false;refreshCutoff()}
  $('scoreValue').onchange=e=>{
   const field=e.target
   if(!Number.isFinite(field.valueAsNumber)) {
    field.value=$('minSimilarity').valueAsNumber.toFixed(2)
    return
   }
   $('minSimilarity').value=field.value
   automatic=false
   refreshCutoff()
  }
  $('scoreValue').onkeydown=e=>{if(e.key==='Enter') e.target.blur()}
  $('autoSimilarity').onclick=()=>{automatic=true;refreshCutoff()}
  $('modality').onchange=e=>{
   const value=e.target.value
   if(value) setTopic(modalities.includes(value)?'input':+value)
  }
  $('resetHistory').onclick=()=>filter()
  $('applications').onchange=$('devices').onchange=()=>filter($('applications').value,$('devices').value)
  $('historyYear').onchange=$('paperSet').onchange=()=>{page=0;listPapers()}
  for(const id of ['historyBack','historyNext']) $(id).onclick=()=>{
   page+=id==='historyBack'?-1:1
   listPapers()
   root.querySelector('.timelineList').scrollIntoView()
  }
  $('explain').onclick=()=>{
   $('methodNote').hidden=!$('methodNote').hidden
   $('explain').setAttribute('aria-expanded',!$('methodNote').hidden)
  }
  function restore() {
   const params=new URLSearchParams(location.search)
   const key=params.get('paper') || params.get('key') || paperKey()
   linkedPaper=key?papers.find(p=>p.key===key):null
   restoreScope(params)
   const name=compact(params.get('topic') || 'All papers')
   const input=modalities.find(m=>compact(m)===name)
   const id=presets.findIndex(([label])=>compact(label)===name)
   $('phrase').value=(params.get('q')||'').trim().slice(0,240)
   // Links created before semantic search used q for literal phrases.
   const literal=$('phrase').value && params.get('mode')!=='semantic'
   $('searchMode').value=literal?'phrase':'semantic'
   searchHint()
   $('directMatches').checked=params.get('direct')!=='0'
   $('modality').value=input || ''
   setTopic($('phrase').value?'search':input?'input':id<0?4:id,params.get('app'),params.get('device'))
  }
  window.addEventListener('popstate',restore)
  restore()
 }
})()
