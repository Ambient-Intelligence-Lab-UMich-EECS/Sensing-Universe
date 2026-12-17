// A view of labelled sensor inputs. The source tags and roles stay intact.
const SensingModalities = (() => {
 const modalities = ['RF','Optical','Acoustic','Mechanical','Electric','Magnetic','Thermal','Chemical','Digital','Gaze','Motion tracking','Physiological']
 const unknown = 'Unclassified'
 const isModality = key => modalities.includes(key)
 function forPaper(key, inputs) {
  const known = [...new Set((inputs || []).filter(isModality))]
  if (known.length) return {values:known}
  const extra = typeof SensingModalityReview === 'undefined' ? null : SensingModalityReview.get(key)
  if (extra) return {values:extra.modalities, extra}
  const reason = inputs?.length
   ? ['The data tags describe what was recorded. The sensor or input type is unclear.', '数据标签说明了记录内容，尚无法确定采集设备或输入模态。']
   : ['The available labels do not identify a confirmed input modality.', '现有标注不足以确认输入模态。']
  return {values:[unknown], reason}
 }
 return {modalities, unknown, isModality, forPaper, filters:[...modalities,unknown]}
})()
