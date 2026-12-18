export function describeChange(a:number,b:number,unit:string):string{
  if(!Number.isFinite(a)||!Number.isFinite(b))return"暂无数据"
  const d=b-a
  const r=Math.round(d*10)/10
  if(!Number.isFinite(d)||!Number.isFinite(r))return"暂无数据"
  if(r===0)return"基本不变"
  const sign=r>0?"+":""
  const amount=`${sign}${r.toFixed(1)} ${unit}`.trim()
  if(a===0)return amount
  const pct=(d/a)*100
  const p=Math.round(pct*10)/10
  if(!Number.isFinite(p))return"暂无数据"
  const ps=p>0?"+":""
  return `${amount}（${ps}${p.toFixed(1)}%）`
}
