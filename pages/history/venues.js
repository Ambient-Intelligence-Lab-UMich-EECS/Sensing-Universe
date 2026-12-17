// Reuse both snapshots maintained by tools/update-reports.py. Read only their
// JSON blocks, without rendering a second report or executing its scripts.
let venueRequest,issueCounts=[]
function loadVenueDetails(){
 if(venueRequest)return venueRequest
 venueRequest=readVenueDetails().catch(()=>{
  venueRequest=null
  $('venueStatus').hidden=false
  $('venueStatus').innerHTML='Issue and source details are unavailable. <button id="retryDetails">Retry</button>'
 })
 return venueRequest
}
async function readVenueDetails(){
 const response=await fetch('Conference-Coverage.html')
 if(!response.ok)throw Error('Missing venue records')
 const html=await response.text()
 function payload(id){
  const marker='<script id="'+id+'" type="application/json">'
  const start=html.indexOf(marker)
  if(start===-1)throw Error('Missing snapshot')
  return JSON.parse(html.slice(start+marker.length,html.indexOf('</script>',start)))
 }
 const conferences=payload('data'),journal=payload('imwut-data')
 const matched=new Map()
 for(const [id,doi,,year,venue,issue,reason,translation,source,db] of conferences.records.concat(journal.records)){
  matched.set(id,{doi:clean(doi),year,venue,issue,reason,translation,source,db})
 }
 const linked=records.filter(r=>r.matched)
 if(matched.size!==linked.length||!linked.every(r=>{
  const detail=matched.get(r.id)
  return detail && detail.doi===r.doi && detail.venue===r.venue && +detail.year===r.year
 }))throw Error('Inconsistent snapshots')
 for(const r of linked){
  const d=matched.get(r.id)
  r.detail=d
  r.search+=' '+norm([d.reason,d.translation].join(' '))
 }
 issueCounts=journal.counts.map(([year,,issue,pub])=>({year,issue,pub}))
 const issues=[...new Set(issueCounts.map(r=>r.issue))].sort()
 $('issue').innerHTML=options([['','All issues'],...issues.map(i=>[i,'Issue '+i])],'')
 $('by-issue').disabled=false
 $('venueStatus').hidden=true
 $('query').placeholder='Search by title, DOI, paper key or inclusion reason'
 drawTable()
 list()
}
function calcIssue(y='',i=''){
 const pub=issueCounts.filter(r=>(!y||r.year==y)&&(!i||r.issue===i)).reduce((sum,r)=>sum+r.pub,0)
 const held=records.filter(r=>r.venue==='IMWUT'&&r.matched&&(!y||r.year==y)&&(!i||r.detail?.issue===i)).length
 return {v:'IMWUT',y,i,lib:held,held,pub,rate:pub?held/pub:null}
}
function exportIssues(){
 const rows=issueCounts.map(({year,issue})=>rowLabel(calcIssue(year,issue),true))
 csv('IMWUT-issues',[headerRow(true),...rows])
}
function sourceLinks(r){
 const link=(url,label)=>/^https?:\/\//i.test(url||'')?'<a target="_blank" rel="noopener noreferrer" href="'+esc(url)+'">'+label+' ↗</a>':''
 return link(r.detail?.source,'Abstract source')+link(r.detail?.db,'DBLP')
}
