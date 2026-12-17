// History adds field evidence to the shared Universe ranking. No paper IDs or citation counts enter scoring.
function historyRelevance(papers, modalities) {
 const normalize=text=>String(text).normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase()
  .replace(/\bmoire (?:patterns?|effect)\b/g,'moire')
  .replace(/wi[- ‐‑–]?fi/g,'wifi').replace(/millimet(?:er|re)[- ]?wave/g,'mmwave')
  .replace(/[^\p{L}\p{N}]+/gu,' ').trim()
 const aliases=new Map()
 for(const group of [
  'breathing breath breaths respiration respiratory','ultrasound ultrasonic ultrasonics ultrasonography',
  'acoustic acoustics audio sound sounds','localization localisation positioning',
  'smartphone smartphones phone phones','gestures gesture','falls fall falling',
  'wearable wearables','earbuds earbud earphones earphone','tracking track tracks',
  'sleep sleeping','signals signal','vital vitals','signs sign','gas gases',
  'heartbeat heartbeats','hands hand','fingers finger','speech speaking'
 ]) {
  const forms=group.split(' ')
  for(const form of forms) aliases.set(form,forms[0])
 }
 const common=new Set(('a an for in on using with from by and or via of that to how what can the is are into based '+
  'sensing sense sensors sensor monitoring monitor measure measuring detection detect detecting recognition recognize').split(' '))
 const tokens=text=>new Set(normalize(text).split(' ').filter(w=>w && !common.has(w)).map(w=>aliases.get(w)||w))
 const strengths={Title:1,Name:1,Keyword:1,Task:1,Modality:1,Phenomenon:1,Sensor:.95,Method:.85,Signal:.8,Device:.8,Observable:.7,Application:.55}
 const methods=new Set(['wifi','ultrasound','mmwave','rfid','bluetooth','lidar','acoustic','radar','uwb','eeg','ecg','ppg'])
 const frequency=new Map(), index=new Map()
 for(const p of papers) {
  const weights=new Map(), exact=[], inputs=new Set(), headline=new Set()
  for(const [field,value] of p.terms) {
   const text=normalize(value)
   if(['Title','Name','Task','Keyword','Sensor','Phenomenon'].includes(field)) exact.push([field,text])
   // The combined tag alone does not establish that a radar uses millimeter waves.
   for(const w of tokens(text)) {
    if(text==='radar or mmwave' && w==='mmwave') continue
    if(['Modality','Sensor','Signal'].includes(field)) inputs.add(w)
    if(['Title','Name','Keyword'].includes(field)) headline.add(w)
    weights.set(w, Math.max(weights.get(w)||0,strengths[field]))
   }
  }
  for(const w of weights.keys()) frequency.set(w,(frequency.get(w)||0)+1)
  index.set(p.key,{weights,exact,inputs,headline,p})
 }
 const idf=w=>Math.log((papers.length+1)/(1+(frequency.get(w)||0)))+1
 return function rank(query, keys, result, hits=new Map()) {
  const phrase=normalize(query)
  const subject=phrase.replace(/ sensing$/,'')
  const modality=modalities.find(m=>normalize(m)===subject)
  const negative=/\bwithout (?:a |any )?(?:wearable|wearables)\b/.test(phrase)
  const concepts=[...tokens(phrase.replace(/\bwithout (?:a |any )?wearables?\b/g,''))]
  const specific=concepts.filter(w=>methods.has(w))
  const combined=concepts.length>1 && !phrase.includes(' or ')
  const total=concepts.reduce((sum,w)=>sum+idf(w),0)||1
  const results=[]
  for(const [position,i] of result.order.entries()) {
   const key=keys[i], {p,exact,weights,inputs,headline}=index.get(key)
   const card=result.card[i], abstract=result.abstract[i]
   const similarity=Math.max(card,abstract)
   const secondary=Math.max(0,Math.min(card,abstract))
   const matched=concepts.filter(w=>weights.has(w))
   const coverage=matched.reduce((sum,w)=>sum+idf(w)*weights.get(w),0)/total
   const sameName=normalize(p.name)===phrase
   let direct=''
   if(hits.has(key)) direct=hits.get(key).join(' + ')+' match'
   else if(modality && p.inputs.includes(modality)) direct=modality+' input'
   else if(sameName) direct='Name match'
   else {
    const hit=exact.find(([field,value])=>(field==='Sensor' || field==='Phenomenon')?value===subject:(' '+value+' ').includes(' '+phrase+' '))
    if(hit) direct=hit[0]+' match'
   }
   // A whole-query match is stronger than a single term of a compound query.
   // Requiring the named technique avoids retrieving a different sensor for the same task.
   if(!direct && combined && specific.some(w=>w==='acoustic'
     ? !p.inputs.includes('Acoustic') && !inputs.has('acoustic')
     : !weights.has(w))) continue
   if(!direct && combined && specific.length && concepts.some(w=>!methods.has(w)) &&
      !matched.some(w=>!methods.has(w)) && secondary<.54) continue
   if(!hits.has(key) && negative && /\b(wearables?|wristband|earbuds|in ear|earphones?|headset|ring|watch)\b/.test(
     normalize([p.title,...p.device,...p.terms.filter(([f])=>f==='Sensor').map(([,v])=>v)].join(' ')))) continue
   // A task mentioned only as a logged signal is weaker evidence than the paper's stated goal.
   const primary=matched.some(w=>headline.has(w))
   if(!direct && matched.length===concepts.length && coverage>=.8 && (primary || !negative)) {
    if(combined && matched.length>=2 && similarity>=.42) direct='Combined field match'
    else if(primary && concepts.length===1 && / monitoring$/.test(phrase) && similarity>=.50)
     direct='Monitoring topic match'
    else if(!modality && phrase===subject+' sensing' && concepts.length===1 && weights.get(concepts[0])>=.95)
     direct='Sensing term match'
   }
   // A high score from only one text can reflect a passing mention. Seek support
   // from the other embedding or a specific query term for borderline candidates.
   const supported=coverage>=.25 || secondary>=.48 || similarity>=.67
   if(!direct && !supported) continue
   const score=.36*similarity+.14*secondary+.24*coverage+.14*Number(!!direct)+.12*20/(20+position)+Number(sameName)
   results.push({key,card,abstract,similarity,direct,score,matched})
  }
  return {results:results.sort((a,b)=>b.score-a.score), minimum:autoMinimum(result.card,result.abstract)}
 }
}

// Estimate the background from ALL papers, before lexical filtering. The median and
// MAD keep a cluster of strong matches from setting the scale for the whole library.
function autoMinimum(card,abstract) {
 const sorted=Array.from(card,(v,i)=>Math.max(v,abstract[i])).filter(Number.isFinite).sort((a,b)=>b-a)
 if(!sorted.length) return .57
 const middle=Math.floor(sorted.length/2)
 const median=sorted[middle]
 const spread=sorted.map(v=>Math.abs(v-median)).sort((a,b)=>a-b)[middle]*1.4826
 const head=sorted[0]-median
 // Keep the boundary near the strong end, without letting broad topics drive it past the peak.
 const target=median+Math.max(.74*head,Math.min(3*spread,.8*head))
 let cutoff=target, gap=.02
 for(let i=1;i<sorted.length && sorted[i-1]>=target-.04;i++) {
  const midpoint=(sorted[i-1]+sorted[i])/2
  if(Math.abs(midpoint-target)<=.025 && sorted[i-1]-sorted[i]>gap) {
   gap=sorted[i-1]-sorted[i]
   cutoff=midpoint
  }
 }
 // Do not promote unrelated results for weak queries, even if they have a clear top hit.
 return Math.min(.85,Math.max(.45,Math.round(cutoff*100)/100))
}
