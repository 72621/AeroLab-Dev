import {record} from './journal'
import {duration as descent} from './descentCues'
import {useSyncExternalStore} from 'react'
import {duration as lift} from './cues'
import {duration as orbit} from './orbitCues'

export const lengths={lift,orbit,descent}
export type Film=keyof typeof lengths
export const heights=[60,24,10]
const key='aerolab-cinema-v1'
export function decode(raw:string|null){
  let data:Record<Film,{time:number;best:number;passed:boolean}>&{recovery:number[]}|null
  try{data=JSON.parse(raw??'null')}catch{data=null}
  function film(id:Film){
    const item=data?.[id]
    const valid=(v=0)=>Number.isFinite(v)&&v>=0&&v<=lengths[id]?v:0
    return {time:valid(item?.time),best:valid(item?.best),passed:item?.passed===true}
  }
  const recovery=heights.filter(h=>Array.isArray(data?.recovery)&&data.recovery.includes(h))
  return {lift:film('lift'),orbit:film('orbit'),descent:film('descent'),recovery}
}
function read(){
  try{return decode(localStorage.getItem(key))}catch{return decode(null)}
}
let records=read()
const listeners=new Set<()=>void>()
export let temporary=false
function save(next:typeof records){
  records=next
  try{localStorage.setItem(key,JSON.stringify(records))}catch{temporary=true}
  listeners.forEach(fn=>fn())
}
function subscribe(fn:()=>void){
  listeners.add(fn)
  return ()=>{listeners.delete(fn)}
}
export function useRecords(){return useSyncExternalStore(subscribe,()=>records)}
export function remember(id:Film,time:number,passed=false){
  const prev=records[id]
  save({...records,[id]:{time,best:Math.max(time,prev.best),passed:passed||prev.passed}})
}
export function compareHeight(height:number){
  if(!heights.includes(height))return
  record('brake',height)
  if(!records.recovery.includes(height))
    save({...records,recovery:[...records.recovery,height]})
}
export function medals(r:typeof records){
  return [r.lift.passed,r.orbit.passed,r.recovery.length===heights.length]
}
