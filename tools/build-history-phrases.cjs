// node tools/build-history-phrases.cjs /path/to/private/kb.json
// Publish only unordered search fingerprints for the current public paper keys.
// Fingerprints support membership checks and are not encryption.
const fs=require('node:fs')
const path=require('node:path')
const crypto=require('node:crypto')
const assert=require('node:assert/strict')
const {fold}=require('../pages/history/phrases.js')
const root=path.resolve(__dirname,'..')
const library=JSON.parse(fs.readFileSync(path.join(root,'kb.json'),'utf8')).papers
const source=JSON.parse(fs.readFileSync(process.argv[2],'utf8')).papers
const byKey=new Map(source.map(p=>[p.key,p]))
const byDOI=new Map(source.filter(p=>p.doi).map(p=>[p.doi.toLowerCase(),p]))
const meta={offsets:{},longest:0,end:0},blocks=[]
function field(texts){
 const docs=texts.map(fold).filter(Boolean).map(t=>t.split(' '))
 const entries=[]
 let previous,inner
 // Every repeated phrase has a repeated interior. For n >= 3 we need
 // fingerprints only for windows with a repeated interior in this field.
 for(let n=1;;n++){
  const counts=new Map()
  for(const words of docs) for(let i=0;i<=words.length-n;i++){
   if(n>2 && !inner.has(words.slice(i+1,i+n-1).join(' '))) continue
   const text=words.slice(i,i+n).join(' ')
   counts.set(text,(counts.get(text)||0)+1)
  }
  if(!counts.size) break
  meta.longest=Math.max(meta.longest,n)
  inner=previous
  previous=new Set()
  for(const [text,count] of counts){
   const hash=crypto.createHash('sha256').update(text).digest()
   if(count>1) previous.add(text)
   entries.push([hash.readUInt32BE(0),2*(hash.readUInt32BE(4)>>>1)+Number(count>1)])
  }
 }
 entries.sort(([a,b],[c,d])=>a-c||b-d)
 const block=Buffer.alloc(entries.length*8)
 entries.forEach(([a,b],i)=>{
  if(i) assert.ok(entries[i-1][0]!==a || entries[i-1][1]>>>1!==b>>>1)
  block.writeUInt32LE(a,i*8)
  block.writeUInt32LE(b,i*8+4)
 })
 blocks.push(block)
 meta.end+=block.length/4
 return meta.end
}
for(const p of library){
 const ref=byKey.get(p.key)||byDOI.get(p.doi?.toLowerCase())
 assert.ok(ref?.abstract,p.key)
 assert.ok(['listed','additional'].includes(ref.status))
 if(p.doi) assert.equal(ref.doi.toLowerCase(),p.doi.toLowerCase())
 const abstract=ref.abstract.replace(/<[^>]*>/g,' ').replace(/&(?:nbsp|amp|lt|gt|quot);/gi,' ')
 const keywords=[...new Set([...(ref.authors_labels?.keywords||[]),...(ref.index_labels?.openalex_keywords||[])])]
 meta.offsets[p.key]=[meta.end,field([abstract]),field(keywords)]
}
const info=Buffer.from(JSON.stringify(meta))
const header=Buffer.alloc(4+4*Math.ceil(info.length/4),32)
header.writeUInt32LE(header.length-4)
info.copy(header,4)
const output=path.join(root,'pages/history/phrases.bin')
fs.writeFileSync(output+'.tmp',Buffer.concat([header,...blocks]))
fs.renameSync(output+'.tmp',output)
console.log(library.length,'papers,',meta.longest,'levels,',meta.end*4,'bytes')
