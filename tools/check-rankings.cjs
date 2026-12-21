// Run --stamp after building the library and affiliations. Without it, never write.
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')
const {createHash} = require('node:crypto')
const root = path.join(__dirname,'..')
const read = f => fs.readFileSync(path.join(root,f),'utf8')
const page = 'Sensing-Universe.html', manifest = 'pages/catalog/release.json'
const html = read(page)
const asset = /((?:src|href)=")(pages\/catalog\/[\w-]+\.(?:js|css))(?:\?v=[\da-f]+)?"/g
const files = [...html.matchAll(asset)].map(m=>m[2])
assert(files.includes('pages/catalog/rankings.js'))
for(const lib of ['years','ranking-venues']) assert(files.includes('pages/catalog/'+lib+'.js'))
for(const name of ['author-sites','faculty','universities']) files.push('pages/catalog/'+name+'.js')
const hash = createHash('sha256').update(html.replace(asset,'$1$2"'))
for(const file of files)hash.update(file).update(read(file))
const version = hash.digest('hex').slice(0,16)
const stamped = html.replace(asset,'$1$2?v='+version+'"')
const marker = JSON.stringify({version})+'\n'
if(process.argv.includes('--stamp')){
 if(html!==stamped)fs.writeFileSync(path.join(root,page),stamped)
 fs.writeFileSync(path.join(root,manifest),marker)
}else{
 assert.ok(html===stamped && read(manifest)===marker,'Stale ranking assets. Run node tools/check-rankings.cjs --stamp')
}

// The graph, History and Overview also depend on the current publication scope.
// Stamp each dependency separately so a change in a chart does not invalidate
// unrelated assets. History uses a base URL at the site root.
const shared = /((?:src|href)=")((?:pages\/|\.\.\/)(?:catalog\/(?:years|ranking-venues|scope)\.js|history\/(?:history\.(?:js|css)|(?:metrics|phrases|venues)\.js)))(?:\?v=[\da-f]+)?"/g
for(const view of ['pages/universe/index.html','pages/history/index.html','Sensing-Statistics.html']){
 const source=read(view)
 const seen=new Set()
 const output=source.replace(shared,(_,attr,src)=>{
  const file=src.replace(/^\.\.\//,'pages/')
  seen.add(file)
  const digest=createHash('sha256').update(read(file)).digest('hex').slice(0,16)
  return attr+src+'?v='+digest+'"'
 })
 for(const lib of ['years','ranking-venues']) assert(seen.has('pages/catalog/'+lib+'.js'),view+' missing '+lib)
 if(output!==source){
  assert(process.argv.includes('--stamp'),view+' has stale assets. Run node tools/check-rankings.cjs --stamp')
  fs.writeFileSync(path.join(root,view),output)
 }
}

// Execute the real library and ranking functions with the published data,
// then independently aggregate the KB by ORCID. No browser or network needed.
const kb=JSON.parse(read('kb.json')).papers
const payload=html.split('id="papers-data">')[1].split('</script>')[0]
const code=html.split('<script>').at(-1).split('</script>')[0].split('if(ranking)showRankings()')[0]
const href='file:///Sensing-Universe.html?view=ranking'
const env=vm.createContext({
 URL,URLSearchParams,Intl,location:new URL(href),
 document:{currentScript:{src:href+'&v='+version},getElementById(id){
  assert.equal(id,'papers-data')
  return {textContent:payload}
 }}
})
for(const script of ['years','modality-review','modalities','orcid-aliases','ranking-venues','rankings']){
 vm.runInContext(read('pages/catalog/'+script+'.js'),env,{filename:script+'.js'})
}
const api=vm.runInContext(code+'\n;({papers,papersFor,getRanks,rankPapers,libraryURL,years,SensingYears,oidOf,orcidAliases})',env)
assert.equal(api.papers.length,kb.length)
assert(api.papers.every((p,i,rows)=>!i||rows[i-1].year>=p.year),'Recent papers must appear first')
const low=api.years.at(-1), high=api.years[0]
const [start,end]=api.SensingYears.range(low,high)
const keys=rows=>Array.from(rows,p=>p.key).sort()
const expected=(from,to,test)=>{
 const map=new Map()
 for(const p of kb){
  if(p.venue.year<from||p.venue.year>to||!test(p))continue
  for(const oid of new Set(p.authors.map(a=>a.orcid).filter(Boolean))){
   if(!map.has(oid))map.set(oid,{papers:[],share:0})
   const row=map.get(oid)
   row.papers.push(p)
   row.share+=1/p.authors.length
  }
 }
 return map
}
function check(from,to,extra={},test=()=>true){
 const query=new URLSearchParams({from,to,...extra})
 const want=expected(from,to,test)
 const all=api.getRanks(api.rankPapers(api.papers,query))
 assert.equal(all.length,want.size,String(query))
 for(const a of all){
  const target=want.get(a.oid)
  assert(target,a.oid)
  assert.equal(a.n,target.papers.length,a.oid)
  assert(Math.abs(a.adjusted-target.share)<1e-10,a.oid)
  const ranked=new URL(api.libraryURL(a.oid,query),href).searchParams
  assert.equal(ranked.get('orcid'),a.oid)
  assert.equal(ranked.get('view'),'ranked')
  assert.equal(ranked.get('v'),version)
  const list=api.rankPapers(api.papersFor(ranked.get('orcid')),ranked)
  assert.deepEqual(keys(list),keys(target.papers),a.oid)
  assert.deepEqual(keys(a.papers),keys(target.papers),a.oid)
 }
 return want
}
const preset = new Set(vm.runInContext('SensingRankingVenues',env))
const represented = new Set(kb.map(p=>p.venue.short))
assert(!represented.has('Pervasive'),'Standalone Pervasive proceedings are excluded')
for(const v of preset)assert(represented.has(v),'Missing default venue '+v)
for(const v of ['CHI','UbiComp','IMWUT','MobiCom','MobiSys','SenSys'])assert(preset.has(v),v)
for(const v of ['Pervasive','ISWC','IPSN','MobileHCI'])assert(!preset.has(v),v)
const included = p=>preset.has(p.venue.short)
const full=check(low,high,{venues:'all'}), recent=check(start,end,{},included)
check(low,high,{},included)
check(start,end,{venues:'all'})
for(const [old,canonical] of api.orcidAliases){
 assert(!full.has(old),'Retired ORCID still ranked '+old)
 assert.equal(api.oidOf('https://orcid.org/'+old),canonical)
 assert.equal(api.oidOf(canonical),canonical)
}
for(const [oid,target] of full){
 const q=new URL(api.libraryURL(oid),href).searchParams
 assert.equal(q.get('orcid'),oid)
 assert.deepEqual([...q.keys()].sort(),['orcid','v'])
 assert.deepEqual(keys(api.papersFor(oid)),keys(target.papers),oid)
}
check(start,end,{venues:'ISWC'},p=>p.venue.short==='ISWC')
check(low,high,{venues:'UbiComp / IMWUT'},p=>['IMWUT','UbiComp'].includes(p.venue.short))
const example={year:high,venue:'CHI',families:['RF','Optical','Spatial'],modalities:['RF','Optical'],viewMode:'multi'}
const matches=options=>api.rankPapers([example], new URLSearchParams({from:high,to:high,...options})).length
assert.equal(matches({signals:'RF,Optical',tags:'Spatial',mode:'multi',match:'all'}),1)
assert.equal(matches({signals:'RF,Acoustic',match:'all'}),0)
assert.equal(matches({signals:'RF,Acoustic',match:'any'}),1)
for(const invalid of [{tags:'Behavioral'},{mode:'single'},{signals:''},{venues:''}])assert.equal(matches(invalid),0)
const different=[...recent].filter(([id,r])=>full.get(id).papers.length!==r.papers.length).length
console.log('Rankings',version,full.size,'ORCIDs,',recent.size,'in',start+'–'+end+' at CSRankings venues,',different,'with papers outside these filters. Paper sets and shares agree.')
