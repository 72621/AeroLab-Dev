import {useEffect,useState} from 'react'
import type {Departure} from './flight'
import {gates,type Route} from './route'

export function cue(s:Departure,r:Route){
  if(s.phase==='stop'||r.leg==='retry')return '重试'
  if(r.leg==='complete')return '停稳'
  if(r.leg==='brake')return '接地'
  if(r.flare)return '拉平'
  if(s.phase==='climb')return '离地'
  return gates[r.index-1]?.name??''
}

export function Effects({event}:{event:string}){
  const [active,show]=useState('')
  useEffect(()=>{
    show(event)
    const id=setTimeout(()=>show(''),1450)
    return ()=>clearTimeout(id)
  },[event])
  const gate=gates.findIndex(g=>g.name===active)
  if(!active||active==='重试')return null
  return <div key={active} className="flyfx" aria-hidden="true">
    {gate>=0&&<div className="spark">{Array.from({length:12},(_,i)=>
      <i key={i} style={{transform:`rotate(${i*30}deg)`}}/>)}</div>}
    <strong>{gate>=0?`✓ ${active}  ${gate+1}/6`:active==='停稳'?'★ 环飞完成':active}</strong>
  </div>
}
