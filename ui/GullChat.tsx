import { useEffect, useRef, useState } from 'react'
import { Gull } from './gull/Gull'

type Msg = { role: 'user'|'assistant'; content: string }
const SUGGEST = ['为什么会失速？','这关飞机飞不起来怎么办？','帮我讲讲升力是怎么产生的','给我讲个小笑话']

export default function GullChat({modeName,hint,onClose,onMentor}:{
  modeName:string;hint:string;onClose:()=>void;onMentor:()=>void
}){
  const [messages,setMessages]=useState<Msg[]>([
    {role:'assistant',content:'啾～我是小鸥！航空知识、关卡玩法、闲聊都可以聊，说吧！'}
  ])
  const [input,setInput]=useState('')
  const [busy,setBusy]=useState(false)
  const [offline,setOffline]=useState(false)
  const [showHint,setShowHint]=useState(false)
  const listRef=useRef<HTMLDivElement>(null)
  useEffect(()=>{const el=listRef.current;if(el)el.scrollTop=el.scrollHeight},[messages,busy,showHint])
  async function send(text:string){
    const q=text.trim()
    if(!q||busy)return
    const next:Msg[]=[...messages,{role:'user',content:q}]
    setMessages(next)
    setInput('')
    setBusy(true)
    setOffline(false)
    try{
      const r=await fetch('/api/gull/chat',{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({messages:next.slice(-14),mode:modeName}),signal:AbortSignal.timeout(22000)})
      if(!r.ok)throw new Error('offline')
      const data=await r.json()
      if(typeof data.reply!=='string'||!data.reply.trim())throw new Error('empty')
      setMessages([...next,{role:'assistant',content:data.reply}])
    }catch{
      setMessages([...next,{role:'assistant',content:'啾…我这边暂时连不上模型（可能密钥没配置或网络波动），再试一次？'}])
      setOffline(true)
    }finally{setBusy(false)}
  }
  return (
    <aside className="gull-chatbox" role="dialog" aria-label="小鸥 · 自由对话">
      <header>
        <Gull pose={busy?'think':'wave'} talking={busy}/>
        <div><strong>小鸥 · 自由对话</strong><span>{modeName}{busy?' · 思考中…':' · 在线'}</span></div>
        <button className="ghost" onClick={onClose} aria-label="关闭对话">×</button>
      </header>
      <div className="gull-chatbox-body">
        <div className="gull-chatbox-list" ref={listRef}>
          {messages.map((m,i)=>(
            <div key={i} className={'bubble '+(m.role==='user'?'me':'gull')}>{m.content}</div>
          ))}
        </div>
        <div className="gull-chatbox-chips">
          {SUGGEST.map(s=><button key={s} disabled={busy} onClick={()=>send(s)}>{s}</button>)}
          <button disabled={busy} onClick={()=>setShowHint(v=>!v)}>{showHint?'收起提示':'场景提示'}</button>
          <button disabled={busy} onClick={onMentor}>问导师 →</button>
        </div>
        {showHint&&<p className="gull-chatbox-hint">{hint}</p>}
      </div>
      <form className="gull-chatbox-input" onSubmit={e=>{e.preventDefault();send(input)}}>
        <input value={input} onChange={e=>setInput(e.target.value)} maxLength={2000}
          placeholder={offline?'模型连接失败，可重试':'和小鸥说点什么…'}/>
        <button disabled={busy||!input.trim()}>{busy?'…':'发送'}</button>
      </form>
    </aside>
  )
}
