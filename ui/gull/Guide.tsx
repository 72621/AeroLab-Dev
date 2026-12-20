import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Gull } from './Gull'
import { stops, type Destination } from './tour'
import './guide.css'

const clips=import.meta.glob<string>('./*.mp3',{query:'?inline',import:'default',eager:true})

export function Sky(){
  return <svg viewBox="0 0 160 52" preserveAspectRatio="xMidYMax slice" className="guide-sky" shapeRendering="crispEdges" aria-hidden="true">
    <path fill="#82d9f1" d="M0 0h160v52H0z"/>
    <path fill="#a7e7f1" d="M0 21h160v22H0z"/>
    <path fill="#cff3ee" d="M0 33h160v10H0z"/>
    <path fill="#ffcf50" d="M25 9h8v2h2v2h2v8h-2v2h-2v2h-8v-2h-2v-2h-2v-8h2v-2h2z"/>
    <path fill="#fff9e7" d="M0 21h8v-4h7v-3h9v4h6v3h6v3H0zM88 10h5V7h6V5h8v4h5v3H88zm39 10h5v-5h6v-4h13v4h9v8h-33z"/>
    <path fill="#74b9cb" d="M0 35h8v-3h6v-3h8v3h8v3h7v3h37v-4h14v-5h10v3h8v5h24v-3h11v-6h7v-3h6v4h6v13H0z"/>
    <path fill="#26a9c4" d="M0 39h160v13H0z"/>
    <path fill="#92efea" d="M0 39h160v1H0zm12 5h12v1H12zm25-2h5v1h-5zm56 1h14v1H93zm28 4h28v1h-28z"/>
    <path fill="#328465" d="M0 42h13v-3h16v3h13v5H0zm98 0h10v-4h6v-4h9v-5h6v4h7v6h10v3h14v5H98z"/>
    <path fill="#9bcc58" d="M0 42h16v-2h13v3h13v2H0zm107-2h11v-3h16v-3h5v6h13v4h-45z"/>
    <path fill="#183752" d="M17 39v-9h-2v-6h2v-2h6v2h2v6h-2v9z"/>
    <path fill="#fff9db" d="M18 30h4v9h-4z"/><path fill="#ff6944" d="M18 33h4v3h-4z"/>
    <path fill="#ffd95f" d="M17 25h6v3h-6z"/>
    <g transform="translate(0 -7)"><g className="guide-jet">
      <path fill="#fff" d="M79 22h17v1H79zm5 3h8v1h-8z"/>
      <path fill="#143245" d="M96 20h4v3h7v-5h4v3h4v2h4v3h-8v3h-6v-3h-9z"/>
      <path fill="#ff7632" d="M97 21h2v3h17v1h-19zm11-2h2v5h-2zm-1 6h3v3h-3z"/>
    </g></g>
    <path fill="#c0d863" d="M0 48h25v-3h16v-2h10v-2h16v2h10v3h27v2h56v4H0z"/>
    <path fill="#76b856" d="M0 50h38v-2h37v2h85v2H0z"/>
  </svg>
}

export function Guide({close}:{close:(page?:Destination,film?:boolean)=>void}){
  const [index,setIndex]=useState(0)
  const stop=stops[index]
  const first=index===0, last=index===stops.length-1
  const dialog=useRef<HTMLDialogElement>(null)
  const audio=useRef<HTMLAudioElement>(null)
  const [sound,setSound]=useState(false)
  const [talking,setTalking]=useState(false)
  const [rect,setRect]=useState<DOMRect>()
  useLayoutEffect(()=>{
    const d=dialog.current!
    window.scrollTo(0,0)
    d.showModal()
    d.querySelector<HTMLButtonElement>('.primary')?.focus({preventScroll:true})
    return ()=>d.close()
  },[])
  useLayoutEffect(()=>{
    const target=document.querySelector<HTMLElement>('[data-guide="'+stop.id+'"]')
    if(!target){setRect(undefined);return}
    let frame=0
    function update(){
      const next=target!.getBoundingClientRect()
      setRect(prev=>prev&&prev.x===next.x&&prev.y===next.y&&prev.width===next.width&&prev.height===next.height?prev:next)
      frame=requestAnimationFrame(update)
    }
    update()
    return ()=>cancelAnimationFrame(frame)
  },[stop])
  useEffect(()=>{
    const voice=audio.current!
    if(sound){
      voice.currentTime=0
      voice.play().catch(e=>{if(e.name!=='AbortError')setSound(false)})
    }
    return ()=>voice.pause()
  },[stop,sound])
  function visit(){
    if(stop.id!=='welcome')close(stop.id,last)
  }
  return <dialog ref={dialog} aria-labelledby="guide-title" aria-describedby="guide-note" className="gull-tour" onCancel={e=>{e.preventDefault();close()}}
    onKeyDown={e=>{
      if(e.key==='ArrowLeft'&&!first)setIndex(index-1)
      if(e.key==='ArrowRight'&&!last)setIndex(index+1)
    }}>
    <audio ref={audio} src={clips['./'+stop.id+'.mp3']} onPlaying={()=>setTalking(true)} onPause={()=>setTalking(false)} onEnded={()=>setTalking(false)}/>
    {rect?<button className="tour-focus" style={{left:rect.left,top:rect.top,width:rect.width,height:rect.height}}
      aria-label={'前往'+stop.name} onClick={()=>close(stop.id==='welcome'?undefined:stop.id)}/>:<div className="tour-shade"/>}
    <div className="tour-space" style={!rect?undefined:rect.top>window.innerHeight-rect.bottom?{paddingBottom:window.innerHeight-rect.top+20}:{paddingTop:rect.bottom+20}}>
      <section className={'tour-pass'+(first?' welcome':'')}>
        <div className="tour-art">
          <Sky/>
          <Gull key={stop.pose} pose={stop.pose} talking={talking}/>
          <button className="tour-voice" aria-pressed={sound} onClick={()=>setSound(!sound)}>
            <svg className="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9h4l6-5v16l-6-5H3z"/>
              <path d={sound?'M16 8q4 4 0 8m3-11q7 7 0 14':'M16 9l6 6m0-6l-6 6'}/></svg>
            {sound?'关闭讲解':'语音讲解'}
          </button>
        </div>
        <div className="tour-copy" aria-live="polite">
          <div className="tour-kicker"><b>小鸥 · 飞行向导</b><span>{first?'群岛导览':index+' / '+(stops.length-1)}</span></div>
          <h2 id="guide-title">{stop.name}</h2>
          <p id="guide-note">{stop.text}</p>
        </div>
        <div className="tour-actions">
          <button className="tour-skip" onClick={()=>close()}>{last?'自由探索':'跳过导览'}</button>
          {!first&&<button className="tour-prev" onClick={()=>setIndex(index-1)}>上一步</button>}
          {!first&&!last&&<button className="tour-enter" onClick={visit}>去体验</button>}
          <button className="primary" onClick={()=>last?visit():setIndex(index+1)}>{first?'跟小鸥出发':last?'看动画微课':'下一站'} →</button>
        </div>
      </section>
    </div>
  </dialog>
}
