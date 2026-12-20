// Test the default interval and a new edition without changing the local dataset.
const fs = require('node:fs')
const path = require('node:path')
const os = require('node:os')
const assert = require('node:assert/strict')
const {execFileSync} = require('node:child_process')
const years = require('../pages/catalog/years.js')
assert.deepEqual(years.range(1995, 2026, 2026), [2016, 2026])
assert.deepEqual(years.range(1995, 2027, 2027), [2017, 2027])
assert.deepEqual(years.range(1995, 2026, 2027), [2017, 2026])
assert.deepEqual(years.range(2021, 2026, 2026), [2021, 2026])
const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'sensing-years-'))
try {
 const files = ['tools/build-history-metrics.cjs', 'pages/catalog/modalities.js', 'pages/catalog/modality-review.js']
 for (const dir of ['tools','pages/history','pages/home','pages/catalog']) fs.mkdirSync(path.join(temp,dir),{recursive:true})
 for (const f of files) fs.copyFileSync(path.resolve(__dirname,'..',f),path.join(temp,f))
 const make = (year,short,refs) => ({key:String(year),year,name:'Year check',venue:{short,year},refs,authors:[],sensing:{mode:'joint',modalities:['RF','Optical']}})
 const papers = [make(2005,'A',[]),make(2027,'B',['2005'])]
 fs.writeFileSync(path.join(temp,'kb.json'),JSON.stringify({papers,institutions:{}}))
 execFileSync(process.execPath,[path.join(temp,files[0])])
 const data = (file,name) => JSON.parse(fs.readFileSync(path.join(temp,'pages',file+'.js'),'utf8').split('window.'+name+'=')[1].trim().slice(0,-1))
 const scope = data('catalog/scope','SensingScope')
 const metrics = data('history/metrics','HistoryMetrics')
 assert.equal(scope.from,2005)
 assert.equal(scope.to,2027)
 assert.deepEqual(metrics.multi,['2005','2027'])
 assert.deepEqual(metrics.crossTargets['2027'],['2005'])
 console.log('Calendar defaults, older records and next-year metrics verified.')
} finally {
 fs.rmSync(temp,{recursive:true,force:true})
}
