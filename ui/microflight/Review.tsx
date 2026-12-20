import {useEffect,useRef,useState} from 'react'
import {explainExperiment,type Experiment} from '../../coach/experiment'
import {Gull} from '../gull/Gull'
import './cinema.css'

export function Review({data}:{data:Experiment}){
  const dialog=useRef<HTMLDialogElement>(null)
  const [snapshot,setSnapshot]=useState<Experiment>()
  return <>
    <button className="review-open" onClick={()=>{setSnapshot(data);dialog.current?.showModal()}}>小鸥复盘本次实验 ↗</button>
    <dialog ref={dialog} className="science-review" aria-label="小鸥实验复盘" onClose={()=>setSnapshot(undefined)}>
      {snapshot&&<Report data={snapshot} close={()=>dialog.current?.close()}/>}
    </dialog>
  </>
}

function Report({data,close}:{data:Experiment;close:()=>void}){
  const {facts,hint}=explainExperiment(data)
  const [online,setOnline]=useState(false)
  const [question,setQuestion]=useState('为什么会得到这个结果？下一次我可以怎样验证？')
  const [history,setHistory]=useState<{question:string;text:string}[]>([])
  const [busy,setBusy]=useState(false)
  const [failed,setFailed]=useState(false)
  const controller=useRef<AbortController|null>(null)
  useEffect(()=>{
    const abort=new AbortController()
    controller.current=abort
    if(location.protocol!=='file:'&&!location.hostname.endsWith('.github.io'))
      fetch('/api/mentor',{signal:abort.signal}).then(r=>r.json()).then(v=>setOnline(!!v.enabled)).catch(()=>{})
    return ()=>abort.abort()
  },[])
  async function send(){
    if(!question.trim()||busy)return
    setBusy(true)
    setFailed(false)
    try{
      const r=await fetch('/api/mentor',{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({experiment:data,question,history}),signal:AbortSignal.any([controller.current!.signal,AbortSignal.timeout(18000)])})
      const result=await r.json()
      if(!r.ok||!result.text?.trim())throw Error()
      setHistory([...history,{question,text:result.text}].slice(-4))
      setQuestion('')
    }catch{setFailed(true)}finally{setBusy(false)}
  }
  return <div className="dialog-body">
    <div className="heading"><Gull pose="teach"/><h2>小鸥 · 实验复盘</h2><button aria-label="关闭复盘" className="close" onClick={close}>×</button></div>
    <strong>本次记录</strong><p className="science-facts">{facts}</p>
    <strong>本地分析</strong><p>{hint}</p>
    {history.map((h,i)=><div key={i}><b>{h.question}</b><p>在线小鸥 · {h.text}</p></div>)}
    {failed&&<p role="alert">模型暂时不可用，本地分析仍可查看。可以重试。</p>}
    {online?<form onSubmit={e=>{e.preventDefault();void send()}}>
      <small>发送时会将本次实验数据、问题和最近四轮追问交给已配置的模型。</small>
      <input aria-label="实验追问" maxLength={400} disabled={busy} placeholder="继续追问本次实验…" value={question} onChange={e=>setQuestion(e.target.value)}/>
      <button className="primary" disabled={busy||!question.trim()}>{busy?'小鸥思考中…':'发送给在线小鸥'}</button>
    </form>:<small>本地模式 · 由实验数据直接计算</small>}
  </div>
}
