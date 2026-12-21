// This tokenizer is shared by the offline indexer and browser. Keep the words in order.
const HistoryPhrases=(()=>{
 const fold=text=>String(text).normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase()
  .replace(/\bwi[- ‐‑–]?fi\b/g,'wifi').replace(/[^\p{L}\p{N}]+/gu,' ').trim()
 const encode=new TextEncoder()
 let pending
 async function open(){
  const response=await fetch('pages/history/phrases.bin',{cache:'no-cache'})
  if(!response.ok) throw Error('Phrase index unavailable')
  const buffer=await response.arrayBuffer()
  const size=new DataView(buffer).getUint32(0,true)
  const meta=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,4,size)))
  const rows=new Uint32Array(buffer,4+size)
  if(meta.end!==rows.length) throw Error('Incomplete phrase index')
  return {meta,rows}
 }
 // Each field contains sorted pairs of 32-bit words. The low bit flags repeated phrases.
 function lookup(rows,start,end,[high,low]){
  while(start<end) {
   const mid=start+2*Math.floor((end-start)/4)
   const diff=rows[mid]-high || (rows[mid+1]>>>1)-low
   if(!diff) return 1+(rows[mid+1]&1)
   if(diff<0) start=mid+2
   else end=mid
  }
  return 0
 }
 function contains(rows,start,end,hashes){
  // Prefix and suffix hits imply a longer match if their overlap occurs only
  // once. For repeated overlaps we store the full phrase to disambiguate.
  let prev,inner
  for(let n=0;n<hashes.length;n++){
   const found=[]
   for(let i=0;i<hashes[n].length;i++){
    const count=n>=2 && inner[i+1]===1 ? 1 : lookup(rows,start,end,hashes[n][i])
    if(!count) return false
    found.push(count)
   }
   inner=prev
   prev=found
  }
  return true
 }
 async function search(papers,query) {
  const text=fold(query)
  const hits=new Map()
  if(!text) return {hits}
  for(const p of papers){
   const fields=new Set()
   for(const [field,value] of p.terms) {
    if((field==='Title'||field==='Keyword') && (' '+fold(value)+' ').includes(' '+text+' ')) fields.add(field)
   }
   if(fields.size) hits.set(p.key,[...fields])
  }
  try {
   pending ||= open()
   const {meta,rows}=await pending
   const words=text.split(' '), hashes=[]
   for(let n=1;n<=Math.min(meta.longest+2,words.length);n++){
    hashes.push(await Promise.all(words.slice(n-1).map(async(_,i)=>{
     const bytes=encode.encode(words.slice(i,i+n).join(' '))
     const hash=new DataView(await crypto.subtle.digest('SHA-256',bytes))
     return [hash.getUint32(0),hash.getUint32(4)>>>1]
    })))
   }
   let incomplete=false
   for(const p of papers) {
    const bounds=meta.offsets[p.key]
    if(!bounds) {incomplete=true;continue}
    const [start,middle,end]=bounds,fields=hits.get(p.key)||[]
    if(contains(rows,start,middle,hashes)) fields.push('Abstract')
    if(!fields.includes('Keyword') && contains(rows,middle,end,hashes)) fields.push('Keyword')
    if(fields.length) hits.set(p.key,fields)
   }
   return {hits,incomplete}
  } catch {
   pending=null
   return {hits,incomplete:true}
  }
 }
 return {fold,search}
})()
if(typeof module!=='undefined') module.exports=HistoryPhrases
