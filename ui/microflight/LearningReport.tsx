import {useEffect,useRef,useState} from 'react'
import {analyze,limit,type Activity} from '../../coach/notebook'
import {Gull} from '../gull/Gull'
import {useJournal,saveComment,clearJournal} from './journal'
import {useRecords,medals} from './records'
import './report.css'

type Props={back:()=>void;practice:(key:Activity)=>void}
const goals={lift:'调节空速',guess:'预测抛箱方向',dock:'驾驶飞船',brake:'比较反推高度',landing:'挑战手动回收'}
const labels={lift:['升力不足','升力达标'],guess:['猜向左','猜不动','猜向右'],dock:['左侧越界','停靠成功','右侧越界'],brake:[],landing:['回收失败','硬着陆','完美着陆']}
function resultName(id:Activity,value:number){
  if(id==='lift')return value+' m/s'
  if(id==='brake')return value+' m'
  return labels[id][value+(id==='dock'?1:0)]
}
export function LearningReport({back,practice}:Props){
  const {log,comment,temporary}=useJournal()
  const {rows,next,total,insight}=analyze(log)
  const flags=medals(useRecords())
  const [online,setOnline]=useState(false)
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState(false)
  const [confirm,setConfirm]=useState(false)
  const request=useRef<AbortController|null>(null)
  useEffect(()=>{
    const check=new AbortController()
    if(location.protocol!=='file:'&&!location.hostname.endsWith('.github.io'))
      fetch('/api/mentor',{signal:check.signal}).then(r=>r.json()).then(v=>setOnline(!!v.enabled)).catch(()=>{})
    return ()=>{check.abort();request.current?.abort()}
  },[])
  async function generate(){
    if(!total||busy||!online)return
    const controller=new AbortController()
    request.current=controller
    setBusy(true)
    setError(false)
    try{
      const r=await fetch('/api/mentor',{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({notebook:log}),signal:AbortSignal.any([controller.signal,AbortSignal.timeout(18000)])})
      const data=await r.json()
      if(!r.ok||typeof data.text!=='string'||!data.text.trim()||data.proposal)throw Error()
      if(!controller.signal.aborted)saveComment(log,data.text.trim())
    }catch{if(!controller.signal.aborted)setError(true)}
    finally{setBusy(false)}
  }
  return <section className="cinema journal">
    <header><button onClick={back}>‹ 放映厅</button><h1>小鸥的学习报告</h1><b>徽章 {flags.filter(Boolean).length} / 3</b></header>
    <div className="jr-top">
      <section className="jr-letter">
        <Gull pose={busy?'think':comment?'cheer':'teach'} talking={busy}/>
        <div>
          <small>小鸥的科学观察笔记</small>
          <h2>{comment?'给你的 AI 点评':total?'已记录 '+rows.filter(r=>r.attempts).length+' 项活动，共 '+total+' 次尝试':'从一次小实验开始'}</h2>
          <p aria-live="polite">{comment||(total?insight:'完成一次调速、预测或停靠，就能在这里看到结果。以前获得的徽章照常保留，历史尝试次数从现在开始记录。')}</p>
          {error&&<p role="alert">在线点评暂时不可用，本地记录仍可查看。请稍后重试。</p>}
          {online&&!!total&&<button className="primary" disabled={busy} onClick={generate}>
            {busy?'小鸥正在整理…':comment?'重新生成 AI 点评':'生成 AI 专属学习报告'}</button>}
          <small>{online?'点击生成才会发送各项实验的数值记录。模型仅收到汇总，不含昵称和聊天。':'本地模式 · 在线点评需要连接已配置的导师后端。'}</small>
        </div>
      </section>
      <aside><small>下一次挑战</small><h2>{next.title}</h2><p>{next.tip}</p>
        <button onClick={()=>practice(next.id)}>{goals[next.id]} →</button></aside>
    </div>
    <div className="jr-list">
      {rows.map((row,i)=><article key={row.id}>
        <div className="jr-title"><small>0{i+1}</small><h2>{row.title}</h2></div>
        <div className="jr-stats">{row.attempts?<><strong>{row.id==='brake'?row.passed+' / 3':row.passed+' / '+row.attempts}</strong>
          <span>{row.unit}</span></>:<span>等待实验</span>}</div>
        <div className="jr-body">
          {row.fact&&<p>{row.fact}</p>}
          <p>{row.tip}</p>
          {!!row.attempts&&<details><summary>查看 {row.attempts} 次记录</summary>
            <ol>{log[row.id].map((n,j)=><li key={j}>{j+1} · {resultName(row.id,n)}</li>)}</ol>
          </details>}
        </div>
        <button onClick={()=>practice(row.id)}>{row.attempts?'再试一次':'去实验'} ↗</button>
      </article>)}
    </div>
    <div className="jr-info"><p>{temporary?'浏览器无法保存，刷新后可能丢失进度。':'仅保存在当前浏览器。'}每项保留最近 {limit} 次。预测只记每轮首选，停靠只记停稳或越界，手动回收不计自动演示。新记录会清除上次 AI 点评。</p>
      {!!total&&(confirm?<div><b>清空报告和点评？徽章与观看进度会保留。</b>
        <button onClick={()=>setConfirm(false)}>取消</button>
        <button disabled={busy} onClick={()=>{clearJournal();setConfirm(false);setError(false)}}>确认清空</button>
      </div>:<button disabled={busy} onClick={()=>setConfirm(true)}>清空学习记录</button>)}
    </div>
  </section>
}
