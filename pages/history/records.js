// Project the current public snapshot off the UI thread. Keep the report payload independent.
importScripts('../catalog/modality-review.js', '../catalog/modalities.js')
async function readPapers() {
 const response = await fetch('../../kb.json', {cache:'no-cache'})
 if (!response.ok) throw new Error(response.status)
 const {papers} = await response.json()
 return papers.map(p => {
  const {key, name, title, venue, tags, sensing, ours, labels, refs, doi, url} = p
  const {values:inputs, extra} = SensingModalities.forPaper(key, sensing.modalities)
  const fields = {
   Title: title, Name: name, Task: ours.application, Method: ours.technique,
   Device: [ours.device, ...tags.device], Sensor: [ours.sensor, ...tags.sensor],
   Signal: sensing.signals.map(s => s.name), Phenomenon: [ours.phenomenon, ours.phenomenon_secondary],
   Observable: [ours.observable, ...tags.observable],
   Application: tags.application, Keyword: labels.keywords, Modality: inputs
  }
  // Keep individual values for explaining keyword hits, including non-input mentions.
  const terms = Object.entries(fields).flatMap(([field, values]) =>
   [...new Set([].concat(values).filter(Boolean))].map(value => [field, value]))
  const sources = [['semantic_scholar','Semantic Scholar'],['openalex','OpenAlex'],['crossref','Crossref']]
  const source = sources.find(([k])=>Number.isFinite(p.citations?.[k]))
  return {key, name, title, year:+venue.year, venue:venue.short, refs, doi,
   cited:source ? p.citations[source[0]] : null, source:source?.[1], fetched:p.citations?.fetched,
   review:extra?.note[0], url:doi ? 'https://doi.org/'+doi : url, inputs, terms, task:ours.application,
   method:ours.technique, application:tags.application, device:tags.device}
 }).sort((a,b) => a.year-b.year)
}
readPapers().then(post => self.postMessage(post)).catch(() => self.postMessage(null))
