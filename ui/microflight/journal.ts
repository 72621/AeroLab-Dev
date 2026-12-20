import {useSyncExternalStore} from 'react'
import {append,blank,validNotebook,type Activity,type Notebook} from '../../coach/notebook'

const key='aerolab-notebook-v1'
type Journal={log:Notebook;comment:string;temporary:boolean}
function read():Journal{
  try{
    const data=JSON.parse(localStorage.getItem(key)??'null')
    if(validNotebook(data?.log))return {log:data.log,comment:typeof data.comment==='string'?data.comment:'',temporary:false}
  }catch{/* 禁用存储时本次会话仍可记录 */}
  return {log:blank(),comment:'',temporary:false}
}
let current=read()
const listeners=new Set<()=>void>()
function save(log:Notebook,comment=''){
  current={log,comment,temporary:false}
  try{localStorage.setItem(key,JSON.stringify({log,comment}))}catch{current.temporary=true}
  listeners.forEach(fn=>fn())
}
function subscribe(fn:()=>void){
  listeners.add(fn)
  return ()=>{listeners.delete(fn)}
}
export function useJournal(){return useSyncExternalStore(subscribe,()=>current)}
export function record(activity:Activity,result:number){
  save(append(current.log,activity,result))
}
export function saveComment(log:Notebook,comment:string){
  if(log===current.log)save(log,comment)
}
export function clearJournal(){save(blank())}
