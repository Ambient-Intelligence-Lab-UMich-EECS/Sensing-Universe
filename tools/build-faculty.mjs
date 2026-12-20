// Usage: node tools/build-faculty.mjs /path/to/employments.jsonl [--fetch]
// Use a new empty cache for a fresh snapshot. --fetch resumes an interrupted run.
// Keep the .urls and .dblp sidecars beside the private employment cache.
// --sites-only refreshes author links and affiliation labels without changing faculty rankings.
import fs from 'node:fs'
import {fileURLToPath} from 'node:url'
import {setTimeout as sleep} from 'node:timers/promises'

const file=name=>fileURLToPath(new URL('../'+name,import.meta.url))
const read=name=>fs.readFileSync(file(name),'utf8')
const cache=process.argv[2]
if(!cache||cache.startsWith('-'))throw Error('Specify a private employment cache path')
const papers=JSON.parse(read('Sensing-Universe.html').split('id="papers-data">')[1].split('</script>')[0])
const index=JSON.parse(read('pages/catalog/universities.js').split('window.universityIndex=')[1].trim().slice(0,-1))
const authors=new Map()
for(const paper of papers){
 paper.authors.forEach(([name,oid])=>{
  if(!oid)return
  if(!authors.has(oid))authors.set(oid,name)
 })
}
const jobs=new Map(fs.existsSync(cache)?fs.readFileSync(cache,'utf8').split('\n').filter(Boolean).map(s=>JSON.parse(s)):[])
if(process.argv.includes('--fetch')){
 const date=d=>[d?.year,d?.month,d?.day].filter(x=>x?.value).map(x=>x.value).join('-')
 const active=new Set()
 let resume=0
 async function check(oid){
  if(!/^\d{4}-\d{4}-\d{4}-\d{3}[0-9X]$/.test(oid))throw Error('Invalid ORCID')
  const response=await fetch('https://pub.orcid.org/v3.0/'+oid+'/employments',{
   headers:{Accept:'application/json','User-Agent':'SensingRankings/1.0 (public academic affiliations)'},
   signal:AbortSignal.timeout(18000)
  })
  if(response.status===409&&(await response.json())['error-code']===9044){
   fs.appendFileSync(cache,JSON.stringify([oid,null])+'\n',{mode:0o600})
   jobs.set(oid,null)
   return
  }
  if(!response.ok){
   if([429,503].includes(response.status))resume=Date.now()+1000*(Number(response.headers.get('retry-after'))||15)
   throw Error(String(response.status))
  }
  const data=await response.json()
  const rows=data['affiliation-group'].flatMap(g=>g.summaries.map(s=>s['employment-summary'])).filter(Boolean)
   .map(j=>[j.organization.name,j['role-title'],date(j['start-date']),date(j['end-date']),j['put-code'],j.organization.address?.country])
  fs.appendFileSync(cache,JSON.stringify([oid,rows])+'\n',{mode:0o600})
  jobs.set(oid,rows)
 }
 for(const oid of authors.keys()){
  if(jobs.has(oid))continue
  while(active.size>=16||resume>Date.now())await sleep(100)
  const request=check(oid).catch(e=>console.warn(oid,e.message)).finally(()=>active.delete(request))
  active.add(request)
  await sleep(100)
 }
 await Promise.all(active)
}

// Directory checks default to 2026-12-16. Later additions include a check date.
// The ORCID identity is taken from the existing byline, not a name-only lookup.
const directory=`
I27837315|0000-0002-4447-7818|Assistant Professor|https://cse.engin.umich.edu/people/faculty/tenure-track-faculty/|2026-12-17
I66946132|0000-0001-5261-7780|Associate Professor|https://www.cs.umd.edu/~nirupam/
I177725633|0000-0003-1772-7751|Professor|https://www.ie.cuhk.edu.hk/faculty/XING-Guoliang/
I161318765|0000-0003-2472-6968|Assistant Professor|https://samueli.ucla.edu/people/yang-zhang/
I889458895|0000-0002-9700-4627|Assistant Professor|https://hub.hku.hk/cris/rp/rp02858
I37802460|0000-0002-1180-6806|Professor|https://cs.nwu.edu.cn/info/1082/1397.htm
I37802460|0000-0002-5816-6922|Professor|https://cs.nwu.edu.cn/info/1082/1384.htm
I12912129|0000-0002-3408-587X|Professor|https://coe.northeastern.edu/people/abowd-gregory/
I18014758|0000-0002-6732-6748|Associate Professor|https://www.sfu.ca/fas/computing/people/faculty/faculty-members/xingdong_yang.html
I59553526|0000-0002-9716-7709|Professor|https://www3.cs.stonybrook.edu/~xiaojun/pdf/Full_CV_Xiaojun_Bi.pdf
I4405261251|0000-0003-2216-0737|Professor|https://www.hkust-gz.edu.cn/people/wu-kaishun/
I9927081|0000-0002-2498-7837|Professor|https://www.aalto.fi/fi/ihmiset/antti-oulasvirta
I921990950|0000-0003-1880-5096|Assistant Professor|https://cse.ucdenver.edu/~lizheng/
I219193219|0000-0001-7223-543X|Associate Professor|https://engineering.purdue.edu/ECE/Academics/Undergraduates/UGO/About/Research/People/Faculty/ptProfile?group_id=2571&resource_id=246660
I31746571|0000-0002-4076-1811|Professor|https://www.unsw.edu.au/research/centre-for-critical-digital-infrastructure/about-us
I4387152675|0000-0003-0320-6656|Professor|https://ei.cs.rptu.de/team
I51556381|0000-0003-4971-8075|Assistant Professor|https://engineering.virginia.edu/faculty/kun-qian
I200332995|0000-0001-5462-8782|Professor|https://www.tu-dortmund.de/universitaet/neuberufene-professorinnen/prof-sven-mayer
I87445476|0000-0002-5274-7988|Professor|https://gr.xjtu.edu.cn/dinghan/
I203951103|0000-0003-3735-4809|Professor|https://k-ris.keio.ac.jp/html/100011754_en.html
I162714631|0000-0002-0793-002X|Associate Professor|https://cec.gmu.edu/about/meet-our-faculty/cec-graduate-faculty?page=9
I97018004|0000-0002-7998-3657|Professor|https://profiles.stanford.edu/hae-young-noh
I78577930|0000-0002-2852-9024|Associate Professor|https://www.cs.columbia.edu/~xia/
I74973139|0000-0001-5312-3619|Professor|https://www.hcii.cmu.edu/people/chris-harrison
I74973139|0000-0001-9304-6080|Associate Professor|https://www.cmu.edu/scs/s3d/reuse/people/faculty%20bios/agarwal-yuvraj.html
I74973139|0000-0003-1237-7545|Associate Professor|https://cos.s3d.cmu.edu/people/faculty/goel-mayank.html
I20231570|0000-0002-6608-1267|Chair Professor|https://www.ai.pku.edu.cn/en/info/1458/2028.htm
I20231570|0000-0001-9171-2596|Associate Professor|https://cs.pku.edu.cn/info/1231/2038.htm
I20231570|0000-0002-1180-8078|Professor|https://cs.pku.edu.cn/info/1234/2111.htm
I20231570|0000-0002-7627-8485|Assistant Professor|https://www.ai.pku.edu.cn/en/info/1458/2027.htm
I99065089|0000-0001-8041-7962|Associate Professor|https://www.insc.tsinghua.edu.cn/info/1157/2453.htm
I99065089|0000-0001-8052-9200|Chair Professor|https://people.gix.tsinghua.edu.cn/yunhao/en.html
I99065089|0000-0003-4048-2684|Associate Professor|https://tns.thss.tsinghua.edu.cn/~yangzheng/
I99065089|0000-0003-2591-7993|Associate Professor|https://pi.cs.tsinghua.edu.cn/people/
I99065089|0000-0003-1464-3245|Associate Professor|https://www.thss.tsinghua.edu.cn/en/faculty/jiliangwang.htm
I99065089|0000-0002-4249-8893|Associate Professor|https://www.cs.tsinghua.edu.cn/csen/info/1307/4339.htm
I99065089|0000-0003-2273-6927|Distinguished Professor|https://pi.cs.tsinghua.edu.cn/people/
I24603500|0000-0002-5396-4554|Adjunct Associate Professor|https://www.cics.umass.edu/about/directory/jie-xiong
I24603500|0000-0003-2762-9194|Professor|https://www.cics.umass.edu/about/directory/deepak-ganesan
I130701444|0000-0002-1243-7563|Professor|https://www.ic.gatech.edu/people/thomas-ploetz
I130701444|0000-0001-8442-7842|Professor|https://www.cc.gatech.edu/people/thad-starner
I107672454|0000-0001-7411-2783|Professor|https://faculty-directory.dartmouth.edu/david-kotz
I107672454|0000-0001-7394-7682|Professor|https://faculty-directory.dartmouth.edu/andrew-thomas-campbell
I102322142|0000-0001-9307-8736|Associate Professor|https://www.cs.rutgers.edu/people/professors/details/desheng-zhang
I172675005|0000-0002-5396-4554|Associate Professor|https://www.ntu.edu.sg/computing/our-faculty/faculty-at-ccds
I172675005|0000-0002-7036-5158|Professor|https://www.ntu.edu.sg/cncl/faculty-directory
I201448701|0000-0002-9863-3054|Professor|https://www.cs.washington.edu/people/faculty/shyam-gollakota/
I63966007|0000-0002-0719-7104|Professor|https://www.media.mit.edu/people/joep/overview/
I63966007|0000-0002-2231-7995|Professor|https://www.eecs.mit.edu/role/faculty/
I183067930|0000-0002-0207-9643|Associate Professor|https://www.cs.sjtu.edu.cn/~jdyu/
I76130692|0000-0001-5064-1955|Professor|https://mypage.zju.edu.cn/en/hanjinsong
I27837315|0000-0003-0086-8777|Professor Emeritus|https://eecs.engin.umich.edu/people/shin-kang-g/
I27837315|0000-0001-5428-9530|Professor|https://ece.engin.umich.edu/people/directory/faculty/tenure-track-faculty/
I27837315|0000-0002-3444-5978|Assistant Professor|https://ece.engin.umich.edu/people/directory/faculty/tenure-track-faculty/
I27837315|0000-0002-9844-2055|Adjunct Professor|https://eecs.engin.umich.edu/people/mao-zhuoqing-morley/
I99065089|0000-0001-7701-234X|Professor|https://www.au.tsinghua.edu.cn/en/info/1110/3217.htm
I51556381|0000-0001-7307-9395|Professor Emeritus|https://engineering.virginia.edu/faculty/john-stankovic
I51556381|0000-0001-8224-5164|Professor|https://engineering.virginia.edu/faculty/laura-barnes
I126520041|0000-0002-6070-6625|Chair Professor|https://fusep.ustc.edu.cn/2025/01/15/xiangyang-li/
I881766915|0000-0002-2994-6743|Professor|https://cs.nju.edu.cn/lxie/
I139759216|0000-0002-8785-3350|Teaching faculty|https://future.bupt.edu.cn/sztd1/jxtd.htm
I99065089|0000-0003-4971-6707|Associate Professor|https://www.au.tsinghua.edu.cn/info/1078/3262.htm
I881766915|0000-0002-9882-2090|Professor|https://cs.nju.edu.cn/cs_en/94/9e/c55069a627870/page.htm
I139759216|0000-0002-7199-5047|Professor|https://math.bupt.edu.cn/info/1054/1616.htm
I201448701|0009-0008-5127-0496|Assistant Professor|https://people.ece.uw.edu/luo_yiyue/index.html
I200769079|0000-0002-3344-9694|Chair Professor|https://cse.hkust.edu.hk/admin/people/faculty/profile/huamin
I76130692|0000-0003-3155-3145|Professor|https://mypage.zju.edu.cn/en/jmchen
I76130692|0000-0002-1505-6766|Professor|https://mypage.zju.edu.cn/en/shibohe
I76130692|0000-0002-9542-7095|Professor|https://person.zju.edu.cn/ycshu
I76130692|0000-0002-7904-1504|Assistant Professor|https://person.zju.edu.cn/en/guanyun
I183067930|0000-0003-0782-4953|Assistant Professor|https://cs.sjtu.edu.cn/cse/PeopleDetail.aspx?id=410
I183067930|0000-0002-6934-1685|Distinguished Professor|https://www.cs.sjtu.edu.cn/en/jiaoshiml/chenguihai.html
I183067930|0000-0002-0357-8356|Distinguished Professor|https://www.cs.sjtu.edu.cn/~wang-xb/index.html
I183067930|0000-0003-0965-9058|Distinguished Professor|https://cs.sjtu.edu.cn/en/jiaoshiml/wufan.html
I881766915|0000-0003-1467-4519|Professor|https://cs.nju.edu.cn/58/1e/c2639a153630/pagem.htm
`.trim().split('\n').map(row=>row.split('|'))

const normalize=s=>s.toLowerCase().normalize('NFKD').replace(/\p{Mark}/gu,'')
 .replace(/&/g,' and ').replace(/[^\p{Letter}\p{Number}]+/gu,' ').trim().replace(/^the /,'')
const aliases=new Map()
for(const [id,[name,,short,other]] of Object.entries(index.schools)){
 for(const value of [name,...short,...other]){
  const key=normalize(value)
  if(key.length<3)continue
  if(!aliases.has(key))aliases.set(key,new Set())
  aliases.get(key).add(id)
 }
}
// Map known local names, departments, and campus spelling variants.
for(const row of `
Carl von Ossietzky University of Oldenburg|Carl von Ossietzky Universität Oldenburg
Columbia University Columbia College|Columbia University
Cornell Tech|Cornell University
Danmarks Tekniske Universitet|Technical University of Denmark
Dartmouth|Dartmouth College
Ecole Polytechnique de Montréal|Polytechnique Montréal
HKUST|Hong Kong University of Science and Technology
Harvard Medical School|Harvard University
Kungliga Tekniska Högskolan Skolan för datavetenskap och kommunikation|KTH Royal Institute of Technology
MBZUAI|Mohamed bin Zayed University of Artificial Intelligence
Monash University - Peninsula Campus|Monash University
New York University School of Medicine|New York University
NYU School of Medicine|New York University
Nottingham Trent University - Clifton Campus|Nottingham Trent University
Simon Fraser University - Surrey|Simon Fraser University
Stockholm Universitet|Stockholm University
TU Berlin|Technische Universität Berlin
TU Graz|Graz University of Technology
TUD Dresden University of Technology|Technische Universität Dresden
Technische Universität Carolo Wilhelmina zu Braunschweig|Technische Universität Braunschweig
Thayer School of Engineering, Dartmouth College|Dartmouth College
Universidade de Lisboa Faculdade de Ciências|University of Lisbon
Universiteit Hasselt|Hasselt University
Universiteit van Amsterdam|University of Amsterdam
University Bremen|University of Bremen
University at Buffalo - Downtown Campus|University at Buffalo, State University of New York
University at Buffalo - North Campus|University at Buffalo, State University of New York
University of Connecticut Health Center|University of Connecticut
University of Delware|University of Delaware
University of Electronic Sciecne and Technology of China|University of Electronic Science and Technology of China
University of Illinois Urbana-Champaign Department of Computer Science|University of Illinois Urbana-Champaign
University of Illinois at Chicago|University of Illinois Chicago
University of Leuven|KU Leuven
University of Massachusetts Amherst School of Public Health and Health Sciences|University of Massachusetts Amherst
University of Padova|University of Padua
University of Tennessee, Knoxville|University of Tennessee at Knoxville
University of Texas at San Anton|The University of Texas at San Antonio
University of Warwick Business School|University of Warwick
University of Washington School of Medicine|University of Washington
Washington University School of Medicine|Washington University in St. Louis
Washington University in St. Louis School of Medicine|Washington University in St. Louis
Purdue University|Purdue University West Lafayette
University of Maryland|University of Maryland, College Park
University of Illinois at Urbana-Champaign|University of Illinois Urbana-Champaign
Cornell|Cornell University
Texas A&M University College Station|Texas A&M University
The University of Texas at Austin College of Natural Sciences|The University of Texas at Austin
The University of Texas at San Antonio Department of Computer Science|The University of Texas at San Antonio
University at Buffalo - The State University of New York|University at Buffalo, State University of New York
University of Pittsburgh School of Medicine|University of Pittsburgh
University of Virginia School of Medicine|University of Virginia
Dartmouth College Tuck School of Business|Dartmouth College
Northwestern University Feinberg School of Medicine|Northwestern University
Washington University in Saint Louis|Washington University in St. Louis
Washington University School of Medicine in St. Louis|Washington University in St. Louis
Università degli Studi di Napoli Federico II|University of Naples Federico II
Universiteit Gent|Ghent University
University of Madeira|Universidade da Madeira
Universität Bayreuth|University of Bayreuth
The University of Qeensland|The University of Queensland
University of Quebec at Chicoutimi|Université du Québec à Chicoutimi
Universidade de Lisboa Instituto Superior Técnico|Instituto Superior Técnico
Université de Tours Laboratoire d'Informatique Fondamentale et Appliquée de Tours|Université de Tours
The University of British Columbia Okanagan|University of British Columbia, Okanagan Campus
Amrita School of Biotechnology, Amrita Vishwa Vidyapeetham|Amrita Vishwa Vidyapeetham
KOREATECH|Korea University of Technology and Education
Dalian University of Technoplogy|Dalian University of Technology
Macquaire University|Macquarie University
The Chinese University of Hong Kong Faculty of Medicine|Chinese University of Hong Kong
The Hong Kong Polytechnic University School of Design|Hong Kong Polytechnic University
The Hong Kong University of Science and Technology - Guangzhou Campus|The Hong Kong University of Science and Technology (Guangzhou)
Tongji Medical College, Huazhong University of Science and Technology|Huazhong University of Science and Technology
`.trim().split('\n')){
 const [name,target]=row.split('|')
 const ids=aliases.get(normalize(target))
 if(ids?.size===1)aliases.set(normalize(name),ids)
}
function faculty(title){
 if(!title||/\b(?:guest|student|intern|candidate|assistant to|supervision|supervised|postdoc|postdoctoral)\b|\u52a9\u7406\u7814\u7a76\u5458|\u535a\u58eb\u540e/i.test(title))return false
 return /\b(?:professor|professorship|professeur|professeure|profesor|professora|professorin|prof|lecturer|reader|professore)\b|\u6559\u6388|\u8bb2\u5e08|\u8b1b\u5e2b|^(?:(?:tenure.track|teaching|research) )?faculty(?: member)?(?: emeritus| emerita)?$/i.test(title)
}
const snapshot=fs.statSync(cache).mtime.toISOString().slice(0,10)
// Current appointments may be at schools absent from the historical bylines.
// Only explicit higher-education organizations can create a new school.
const schools={}
function resolve(org,country,register=true){
 const name=org.replace(/[（(][A-Z]{3,}[）)]/g,' ').trim()
 const key=normalize(name)
 const known=aliases.get(key)
 if(known){
  if(known.size===1)return [...known][0]
  const local=[...known].filter(id=>index.schools[id][1]===country)
  return local.length===1?local[0]:null
 }
 if(!register)return null
 if(!country||/^(University of (California|Colorado|Massachusetts|North Carolina)|Indian Institute of Technology)$|\b(System|Foundation|Hospital)\b/i.test(name))return null
 if(!/universi|univerzit|college|hochschule|hogeschool|högskolan|institute of (?:technology|management|medical sciences|science and technology)|école (?:centrale|polytechnique|de technologie)|karolinska institutet|hec montréal/i.test(name))return null
 const id='org-'+country+'-'+Buffer.from(key).toString('base64url')
 schools[id]??=[name,country,[],[]]
 return id
}
const secondary=title=>/adjunct|visiting|honora?ry|retired|part[ -]?time|partime|courtesy|affiliate[d]? prof|\u517c\u804c|\u5ba2\u5ea7|\u8363\u8a89|\u540d\u8a89/i.test(title)
const records={},missing=[],inactive=[],audit=[]
for(const [oid,name] of authors){
 if(!jobs.has(oid)){missing.push(oid);continue}
 if(!jobs.get(oid)){inactive.push(oid);continue}
 const candidates=[]
 for(const [org,title,start,end,code,country] of jobs.get(oid)){
  if(!faculty(title))continue
  const status=start>snapshot?'future':end&&end<snapshot.slice(0,end.length)?'ended':secondary(title)?'secondary':'open'
  const id=status==='open'?resolve(org,country):null
  audit.push([oid,name,org,title,start,end,code,id,status])
  if(status==='open')candidates.push({id,org,title:title.trim(),start,end,code})
 }
 // Choose one latest appointment. Ties across schools need manual review.
 candidates.sort((a,b)=>b.start.localeCompare(a.start))
 const top=candidates[0]
 if(!top?.id||candidates.some(c=>c.start===top.start&&c.id!==top.id))continue
 records[oid]=top
}
const reviewed=new Set()
for(const [id,oid,title,url,checked='2026-12-16'] of directory){
 if(secondary(title))continue
 if(!authors.has(oid)||!index.schools[id]||reviewed.has(oid))throw Error('Review directory entry '+oid+' '+id)
 reviewed.add(oid)
 records[oid]={id,title,url,checked}
}
// Academic websites. Keep the appointment source separate from the homepage.
// Cached public metadata is keyed by ORCID. Never join on the display name.
const readRows=path=>new Map(fs.existsSync(path)?fs.readFileSync(path,'utf8').split('\n').filter(Boolean).map(s=>JSON.parse(s)):[])
const websites=readRows(cache+'.urls'),profiles=readRows(cache+'.dblp')
const storeRows=(map,suffix,id,rows)=>{
 fs.appendFileSync(cache+suffix,JSON.stringify([id,rows])+'\n',{mode:0o600})
 map.set(id,rows)
}
if(process.argv.includes('--fetch')){
 const unavailable=new Set([...inactive,...missing])
 const ids=[...authors.keys()].filter(oid=>!unavailable.has(oid))
 for(const oid of ids){
  if(websites.has(oid))continue
  const res=await fetch('https://pub.orcid.org/v3.0/'+oid+'/researcher-urls',{
   headers:{Accept:'application/json','User-Agent':'SensingRankings/1.0 (public academic websites)'},signal:AbortSignal.timeout(20000)})
  if(!res.ok)throw Error('Public websites '+res.status)
  storeRows(websites,'.urls',oid,(await res.json())['researcher-url'].map(u=>[u['url-name'],u.url.value]))
  await sleep(110)
 }
 const todo=ids.filter(id=>!profiles.has(id))
 for(let i=0;i<todo.length;i+=60){
  const batch=todo.slice(i,i+60)
  const query='PREFIX dblp: <https://dblp.org/rdf/schema#> SELECT ?o ?p ?n ?h WHERE { VALUES ?o { '+batch.map(id=>'<https://orcid.org/'+id+'>').join(' ')+' } ?p dblp:orcid ?o; dblp:primaryCreatorName ?n. OPTIONAL { ?p dblp:primaryHomepage ?h } }'
  const res=await fetch('https://sparql.dblp.org/sparql?'+new URLSearchParams({query}),{
   headers:{Accept:'application/sparql-results+json','User-Agent':'SensingRankings/1.0 (public academic websites)'},signal:AbortSignal.timeout(20000)})
  if(!res.ok)throw Error('DBLP '+res.status)
  const data=(await res.json()).results.bindings
  for(const id of batch)storeRows(profiles,'.dblp',id,data.filter(r=>r.o.value==='https://orcid.org/'+id).map(r=>[r.p.value,r.n.value,r.h?.value]))
  await sleep(1100)
 }
}
const homepageOverrides=new Map(`
0000-0002-3629-2514|https://lab.rekimoto.org/members/rekimoto/
0000-0002-2529-8021|https://people.ucas.edu.cn/~zhangfusang?language=en
0000-0001-5261-7780|https://www.cs.umd.edu/~nirupam/
0009-0003-6856-2544|https://www.gierad.com/
0000-0003-4342-7875|https://shahzad.wordpress.ncsu.edu/
0000-0002-7373-9477|https://daehwakim.com/
0000-0002-7631-6445|https://raduvatavu.usv.ro/
0000-0003-3826-0978|https://deepakv.web.illinois.edu/
0000-0002-2059-3558|https://hbenko.com/
0000-0002-1601-148X|https://bowers.cornell.edu/people/rajalakshmi-nandakumar
0000-0003-4884-9612|https://www.rd.ntt/e/organization/researcher/special/s_074.html
0000-0001-8218-6301|https://web.cs.ucla.edu/~omid/
0000-0002-4718-9280|https://www.teco.kit.edu/people/roddiger
0000-0002-8976-5960|https://www.dfki.de/en/web/about-us/employee/person/bozh01
0000-0001-8484-0362|https://binbin-xie.github.io/
0000-0003-0086-8777|https://web.eecs.umich.edu/~kgshin/
0000-0001-6135-9496|https://www.lse.ac.uk/people/george-gaskell
0000-0001-5091-6349|https://csde.washington.edu/affiliates/paula-s-nurius/
0000-0003-2588-9881|https://bime.uw.edu/faculty/janice-a-sabin/
0000-0001-5069-3915|https://www.ifp.uni-stuttgart.de/institut/team/Fritsch/
0000-0001-8083-4299|https://about.uq.edu.au/experts/289
0000-0002-4219-1699|https://apps.ualberta.ca/directory/person/pierreb
0000-0002-7561-6112|https://www.cylab.cmu.edu/directory/bios/tague-patrick.html
0000-0002-0607-4946|https://wangxiaofeng7.github.io/
0000-0002-3518-4722|https://dineshb.ucsd.edu/cv/
0000-0002-1617-3593|https://faculty.sjtu.edu.cn/xueguangtao
0000-0003-4258-6655|https://www.buffalo.edu/cii/about-us/members.host.html/content/shared/engineering/computer-science-engineering/profiles/faculty/ladder/xie-yaxiong.detail.research.html
0000-0002-5079-5927|https://czhang.org/
0000-0002-4076-1811|https://www.unsw.edu.au/staff/wen-hu
0000-0002-3020-3736|https://www2.scut.edu.cn/ft_en/2025/1021/c45325a606178/page.htm
0000-0003-4306-8825|https://www.cs.ubc.ca/people/robert-xiao
0000-0002-0092-0793|https://yong-wang.org/
0000-0003-2233-2121|https://www.au.dk/en/show/person/hwg%40cs.au.dk
0000-0002-9700-4627|https://cswu.me/
0000-0002-0948-3251|https://hcii.cmu.edu/people/scott-hudson
0000-0002-5398-5347|https://swarunkumar.com/
0000-0002-1471-6187|https://engineering.cmu.edu/directory/bios/chan-justin.html
0000-0002-0809-9696|https://www.hcii.cmu.edu/people/david-lindlbauer
0000-0002-9389-4060|https://www.ri.cmu.edu/directory/kmkitani
0000-0001-5933-1363|https://alexandraion.com/
0000-0002-1327-9077|https://scholars.cmu.edu/2712-khaled-harras/about
0000-0002-4231-4142|https://csd.cs.cmu.edu/people/faculty/james-mccann
0000-0002-2072-0625|https://www.lti.cmu.edu/people/faculty/bigham-jeffrey.html
0000-0002-9856-9654|https://www.cs.cmu.edu/~jasonh/
0000-0001-6932-4642|https://www.ri.cmu.edu/directory/ioannis-gkioulekas
0000-0002-7425-4818|https://www.cos.cs.cmu.edu/people/faculty/begel-andrew1.html
0000-0003-3723-8883|https://www.cos.cs.cmu.edu/people/affiliated-faculty/cen-sarah.html
0000-0003-0906-4046|https://www.ece.cmu.edu/directory/bios/sankaranarayanan-aswin.html
0000-0002-0740-9349|https://www.ri.cmu.edu/directory/matthew-otoole
0000-0002-0207-9491|https://www.hcii.cmu.edu/index.php/people/vivian-shen
0000-0002-7057-2966|https://scholars.cmu.edu/3807-osman-yagan/about
0000-0001-5299-8157|https://hcii.cmu.edu/people/john-zimmerman
0000-0002-1824-0243|https://www.hcii.cmu.edu/people/nikolas-martelaro
0000-0001-7079-8212|https://ece.cmu.edu/directory/bios/steenkiste-peter.html
0000-0002-8678-8585|https://www.cmu.edu/dietrich/psychology/directory/core-training-faculty/dutcher-janine.html
0000-0002-2187-2049|https://engineering.cmu.edu/directory/bios/satyanarayanan-mahadev.html
0000-0001-9253-3709|https://www.materials.cmu.edu/directory/bios/islam-mohammad.html
0000-0003-0171-020X|https://www.andrew.cmu.edu/user/pspillai/
0000-0001-5452-8976|https://csd.cs.cmu.edu/people/faculty/vyas-sekar
0000-0001-6304-8552|https://www.cmu.edu/bme/People/Faculty/profile/ehalilaj.html
0000-0002-7225-0629|https://scholars.cmu.edu/2444-john-shen/about
0000-0001-8923-0803|https://hcii.cmu.edu/people/patrick-carrington
0000-0002-3444-5978|https://alineeid.engin.umich.edu/
0000-0001-6176-968X|https://eecs.engin.umich.edu/people/jain-dhruv/
0000-0003-3328-0312|https://dadler.co/
0000-0003-1039-7155|https://www.si.umich.edu/people/florian-schaub
0000-0003-4336-6777|https://www.si.umich.edu/people/jiayu-zhou
0000-0002-1350-6639|https://taogu.site/
0000-0002-6300-4389|https://www.cs.washington.edu/people/faculty/shwetak-patel/
0000-0003-2591-7993|https://www.cs.tsinghua.edu.cn/info/1117/3539.htm
0000-0002-6676-4009|https://www.thss.tsinghua.edu.cn/en/faculty/yuanhe.htm
0000-0002-5720-4026|https://web.ee.tsinghua.edu.cn/xufengli/en/index.htm
0000-0003-0560-4228|https://thfl.tsinghua.edu.cn/en/yjdw/jzg/Central_Organization/Resercher/haipengmi.htm
0000-0003-2587-8517|https://www.insc.tsinghua.edu.cn/info/1157/2467.htm
0000-0002-9107-013X|https://air.tsinghua.edu.cn/en/info/1046/1941.htm
0000-0002-5113-838X|https://www.cs.tsinghua.edu.cn/csen/info/1309/4699.htm
0000-0002-7384-0735|https://air.tsinghua.edu.cn/weiyingma.html
0000-0001-6927-0111|https://thfl.tsinghua.edu.cn/en/yjdw/jzg/Central_Organization/Human_Computer_Interaction__and_User_Experience/Resercher/Xinyi_Fu.htm
0000-0003-3542-0593|https://web.ee.tsinghua.edu.cn/wangxueqian/zh_CN/index.htm
0000-0001-7270-4240|https://web.ee.tsinghua.edu.cn/zhisun/en/index.htm
0000-0001-5931-3894|https://www.insc.tsinghua.edu.cn/inscen/info/1255/1109.htm
0000-0001-6356-2738|https://www.insc.tsinghua.edu.cn/inscen/info/1255/1088.htm
0000-0003-3818-045X|https://se.tsinghua.edu.cn/en/info/1238/1231.htm
0000-0003-2593-2069|https://tlo.mit.edu/industry-entrepreneurs/researchers/fadel-adib
0000-0002-5043-9148|https://person.zju.edu.cn/en/wyxu
0000-0001-6444-9411|https://engineering.buffalo.edu/bme/faculty/affiliated_faculty_directory.host.html/content/shared/engineering/bme/profiles/affiliated/xu-wenyao.detail.latest-news.html?par_list_start=14
0000-0001-8441-9973|https://personal.ntu.edu.sg/tanrui/
0000-0002-1153-7087|https://www.sci.pitt.edu/people/longfei-shangguan
0009-0005-1251-1603|https://autonomy.illinois.edu/people/Romit-Roy-Choudhury
0000-0001-9563-1398|https://samsonsjarkal.github.io/KeSun/
0000-0002-9716-7709|https://www3.cs.stonybrook.edu/~xiaojun/
0000-0003-2273-6927|https://www.cs.tsinghua.edu.cn/csen/info/1306/4332.htm
0000-0001-6595-6650|https://personal.ntu.edu.sg/tianwei.zhang/
0000-0002-3994-766X|https://ece.rutgers.edu/yingying-chen
`.trim().split('\n').map(s=>s.split('|')))
// Later reviews are kept one per line. Names are for reviewers only.
// Match by ORCID so a change to the displayed byline cannot reassign a URL.
const homepageSources=new Map()
for(const directory of ['faculty-homepages','author-homepages']){
 for(const row of read('tools/'+directory+'.tsv').trimEnd().split(/\r?\n/).slice(1)){
  const [id,name,url,source='reviewed']=row.split('\t')
  if(!/^\d{4}-\d{4}-\d{4}-\d{3}[\dX]$/.test(id)||!name||!usable(url,true)||homepageOverrides.has(id)||
     !['reviewed','ORCID','CSRankings'].includes(source)){
   throw Error('Check '+directory+' entry for '+id)
  }
  homepageOverrides.set(id,url)
  homepageSources.set(id,source)
 }
}
function usable(raw,reviewed=false){
 if(!raw||!/^https?:\/\//i.test(raw)||/[<>"]/.test(raw))return false
 try{
  const {hostname,pathname,username,password,port}=new URL(raw)
  if(username||password||port||!hostname.includes('.')||/^[\d.]+$|\.(local|invalid|example)$/.test(hostname))return false
  // A reviewed profile may sit under /group/people/ or on a GitLab Pages domain.
  if(!reviewed&&/\/group\//i.test(pathname))return false
  if(!reviewed&&(pathname==='/'||pathname==='/portfolio/')&&/(^lab[.]|lab[.]|lab-)/i.test(hostname))return false
  return !/lens\.org|hci\.social|osf\.io|oslo\.town|sinc-lab|cbsst\.org|healthlink\.sdsu|hcil\.kaist|create\.uw\.edu|human-ist\.unifr|hci\.uni-hannover|scholar\.google|linkedin|twitter|facebook|researchgate|scopus|dblp\.|semanticscholar|orcid\.|openreview|academia\.edu|youtube|publons|webofscience|github\.com|figshare|wikipedia|instagram|google\.com$|mastodon|bsky\.app|doi\.org|^x\.com$|bit\.ly|tinyurl|loop\.frontiersin/i.test(hostname.replace(/^sites\.google\.com$/,'sites'))&&!/\.pdf$|\/evenementen\/|\/publications\/?$/i.test(pathname)
 }catch{return false}
}
const notPersonal=/tenure-track-faculty|\/people\/$|faculty-directory$|faculty-at-ccds|\/role\/faculty|\/team$|\/about-us$|\/jxtd.htm|graduate-faculty|\.pdf/i
// During a partial refresh retain previously sourced links for the same school.
const previous=fs.existsSync(file('pages/catalog/faculty.js'))?
 JSON.parse(read('pages/catalog/faculty.js').split('window.facultyIndex=')[1].trim().slice(0,-1)).records:{}
// Every ranked ORCID is eligible for a website, independently of appointment status.
const sitesFile='pages/catalog/author-sites.js'
const oldSites=fs.existsSync(file(sitesFile))?
 JSON.parse(read(sitesFile).split('window.authorSites=')[1].trim().slice(0,-1)):{}
// Build labels across the entire collection. A publication is evidence of an
// affiliation at publication time only, and never establishes faculty status.
const bibliography=JSON.parse(read('kb.json'))
const lastByline=new Map()
for(const p of bibliography.papers){
 const date=p.published||String(p.venue.year)
 for(const a of p.authors){
  if(!authors.has(a.orcid))continue
  const institutions=a.inst.map(i=>bibliography.institutions[i]).filter(Boolean)
  const names=institutions.map(i=>i.name).filter(Boolean)
  if(!names.length)names.push(...a.affiliations.filter(Boolean))
  if(!names.length)continue
  const previous=lastByline.get(a.orcid)
  if(previous&&date<previous.date)continue
  const entry=previous?.date===date?previous:{date,names:new Set(),countries:new Set()}
  for(const name of names)entry.names.add(name)
  for(const inst of institutions)if(inst.country)entry.countries.add(inst.country)
  lastByline.set(a.orcid,entry)
 }
}
// Attach only the countries supported by the same records as the displayed
// affiliation. A missing location never borrows an older job or a coauthor's.
function place(name,source,date,codes){
 const countries=[...new Set(codes)].filter(c=>/^[A-Z]{2}$/.test(c)).sort()
 return {affiliation:[name,source,date],countries}
}
function affiliation(oid){
 const job=records[oid]
 if(job){
  const [name,country]=index.schools[job.id]||schools[job.id]
  return place(name,job.url?'University profile':'ORCID',job.checked||snapshot,[country])
 }
 // Include non-faculty and industry appointments. Keep ties, including
 // concurrent open roles whose starting dates were both left blank.
 const open=(jobs.get(oid)||[]).filter(([org,title,start,end])=>
  org?.trim()&&start<=snapshot&&(!end||end>=snapshot.slice(0,end.length))&&!secondary(title||''))
  .sort((a,b)=>b[2].localeCompare(a[2]))
 if(open.length){
  const names=new Set(),countries=new Set()
  for(const [org,,start,,,country] of open){
   if(start!==open[0][2])break
   const school=index.schools[resolve(org,country,false)]
   names.add(school?.[0]||org.trim())
   countries.add(country||school?.[1])
  }
  return place([...names].join(' / '),'ORCID',snapshot,countries)
 }
 const paper=lastByline.get(oid)
 if(paper)return place([...paper.names].join(' / '),'Paper',paper.date,paper.countries)
}
const sites={},totals={}
for(const oid of authors.keys()){
 const r=records[oid]||{}
 const options=[]
 const prior=previous[oid]||oldSites[oid]
 if(prior&&prior.id===r.id){
  if(!websites.has(oid)&&prior.homeSource==='ORCID')offer(prior.home,'ORCID',5)
  if(!profiles.has(oid)){
   if(prior.homeSource==='DBLP')offer(prior.home,'DBLP',6)
   if(prior.dblp)r.dblp=prior.dblp
  }
 }
 function offer(raw,source,weight,reviewed=false){
  if(usable(raw,reviewed))options.push({home:new URL(raw).href,homeSource:source,weight})
 }
 offer(homepageOverrides.get(oid),homepageSources.get(oid)||'reviewed',10,true)
 if(r.url&&!notPersonal.test(r.url))offer(r.url,'university',9)
 for(const [label,raw] of websites.get(oid)||[]){
  if(/\blab(?:oratory)?\b|research group|department|project|publication|blog|company|institute website|^group|\u5b9e\u9a8c\u5ba4/i.test(label))continue
  offer(raw,'ORCID',/homepage|personal|webpage|home page|\u4e2a\u4eba/i.test(label)?8:5)
 }
 const matching=profiles.get(oid)||[]
 if(matching.length===1){
  const [profile,,home]=matching[0]
  if(profile.startsWith('https://dblp.org/pid/'))r.dblp=profile
  // Some DBLP homepages point to a group or department shared by many authors.
  if(!/^https?:\/\/(apollo\.smu\.edu\.sg|krc\.coe\.neu\.edu|www\.comtec\.eecs\.uni-kassel\.de|datamining\.rutgers\.edu|physiologicalcomputing\.org)\/?$/i.test(home))offer(home,'DBLP',6)
 }
 const best=options.sort((a,b)=>b.weight-a.weight)[0]
 if(best){
  r.home=best.home
  r.homeSource=best.homeSource
 }
 const location=affiliation(oid)
 if(r.home||r.dblp||location)sites[oid]={home:r.home,homeSource:r.homeSource,dblp:r.dblp,...location}
 const kind=r.homeSource||'profile only'
 totals[kind]=(totals[kind]||0)+1
}
console.log('All authors',totals)

const checked=authors.size-missing.length-inactive.length
const result={snapshot,checked,inactive,missing,schools,records}
console.log({checked,inactive:inactive.length,missing:missing.length,faculty:Object.keys(records).length,
 universityPages:reviewed.size,schools:new Set(Object.values(records).map(r=>r.id)).size})
if(process.argv.includes('--review'))fs.writeFileSync(cache+'.audit',JSON.stringify(audit))
if(missing.length)throw Error('Incomplete ORCID checks. Resume with --fetch')
if(!process.argv.includes('--sites-only'))fs.writeFileSync(file('pages/catalog/faculty.js'),'// Generated by tools/build-faculty.mjs\nwindow.facultyIndex='+JSON.stringify(result)+';\n')
fs.writeFileSync(file(sitesFile),'// Generated by tools/build-faculty.mjs from public author profiles and bylines\nwindow.authorSites='+JSON.stringify(sites)+';\n')
