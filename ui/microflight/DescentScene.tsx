import {useEffect,useState} from 'react'
import {compareHeight,useRecords} from './records'
import {runs,sample,sequence,settings,type Height} from './descent'
import {cues} from './descentCues'
import {Review} from './Review'
import type {State} from '../../rocket/landing'

export function useReplay(){
  const [height,pick]=useState<Height>()
  const [seconds,seek]=useState(0)
  const [playing,run]=useState(false)
  const length=height?Math.max(runs[height].seconds,runs[24].seconds):0
  const done=!!height&&seconds>=length
  function start(h?:Height){pick(h);seek(0);run(!!h)}
  useEffect(()=>{
    if(!height||!playing)return
    let id=0,prev=performance.now(),time=seconds
    function frame(now:number){
      if(document.hidden){run(false);return}
      time=Math.min(length,time+Math.min(100,now-prev)*.003)
      prev=now
      seek(time)
      if(time>=length)run(false)
      else id=requestAnimationFrame(frame)
    }
    id=requestAnimationFrame(frame)
    return ()=>cancelAnimationFrame(id)
  },[height,playing,length])
  useEffect(()=>{if(done&&height)compareHeight(height)},[done,height])
  return {height,seconds,start,playing,run,done}
}
type Replay=ReturnType<typeof useReplay>
export function DescentTask({replay,play}:{replay:Replay;play:()=>void}){
  const {height,start,playing,run,done}=replay
  const {recovery}=useRecords()
  return <div className="mf-task descent-task">
    <h2>从多高开始反推？</h2>
    <p>选好高度后自动持续反推。两枚火箭从 86 米同时出发，低速辅助会自动收小推力。</p>
    <div className="mf-presets">{settings.map(h=><button key={h} disabled={playing} aria-pressed={h===height}
      onClick={()=>start(h)}>{h} m{recovery.includes(h)?' ✓':''}</button>)}</div>
    {height&&!done&&<button className="mf-next" onClick={()=>run(!playing)}>{playing?'暂停对照':'继续对照'}</button>}
    {height&&done&&<>
      <p role="status">{runs[height].label} · 触地 {runs[height].impact.toFixed(2)} m/s · 耗油 {Math.round(runs[height].spent)}%</p>
      <Review data={{kind:'brake',height}}/>
    </>}
    <strong>{recovery.length===3?'★ 已获得回收实验员徽章':'对比三种高度领章 · '+recovery.length+' / 3'}</strong>
    <button className="primary" disabled={playing} onClick={play}>{done?'继续讲解 →':'跳过实验 →'}</button>
  </div>
}
const ink='#132e48',gold='#ffcf54',mint='#6df1bb'
function Booster({x,s,green=false}:{x:number;s:State;green?:boolean}){
  const y=412-s.y*3.02
  const flame=Math.min(20+s.power*29+Math.sin(s.t*39)*6,s.y*3.02)
  return <g transform={'translate('+x+' '+y+')'} shapeRendering="crispEdges">
    {s.power>0&&s.y>0&&<g transform={'scale(1 '+flame/48+')'}>
      <path fill="#f6612e" d="M-10 -5h20v24H6v17H3v12h-6V36h-4V18h-3z"/>
      <path fill="#fff4a3" d="M-5 -5H5v18H2v14h-4V13h-3z"/>
    </g>}
    <path d="M-13 -16L-27 -1h-8m48-15L27 -1h8" stroke={ink} strokeWidth="6" fill="none"/>
    <path d="M-10 -3h20v-14h-20z" fill="#68899e" stroke={ink} strokeWidth="4"/>
    <path d="M-15 -14v-57h6v-12H9v12h6v57z" fill={green?'#abffde':'#fff9dd'} stroke={ink} strokeWidth="5"/>
    <path fill={green?'#108675':'#ff762c'} d="M-12 -68h24v12h-24zM-12 -30h24v10h-24z"/>
    <path fill={ink} d="M-6 -50H6v12H-6z"/>
    {s.y===0&&-s.vy>3&&<path fill="#ffcf58" stroke="#bb4926" strokeWidth="3" d="M-51 0l-31-43 38 20-6-36 26 39 16 12 31-9 25-40-4 34 35-17L52 0z"/>}
  </g>
}
function Gauge({s,x,title,color}:{s:State;x:number;title:string;color:string}){
  const landed=s.y===0
  return <g transform={'translate('+x+' 83)'} fontSize="28" fontWeight="800">
    <rect width="279" height="307" rx="12" fill={ink} stroke={color} strokeWidth="4"/>
    <text x="139" y="43" textAnchor="middle" fill={color}>{title}</text>
    {['高度','下降','余油'].map((label,i)=><g key={label} transform={'translate(18 '+(91+i*52)+')'}>
      <text fill="#c6e8fc">{label}</text>
      <text x="243" fill="white" textAnchor="end">{[s.y.toFixed(1)+' m',(-s.vy).toFixed(2)+' m/s',Math.round(s.fuel)+'%'][i]}</text>
    </g>)}
    <path d="M18 224h243" stroke="#40627a" strokeWidth="15"/>
    <path d={'M18 224h'+s.fuel*2.43} stroke={s.fuel<20?'#ff8063':mint} strokeWidth="15"/>
    <text x="139" y="281" textAnchor="middle" fill={landed&&-s.vy>3?'#ffa183':color}>
      {landed?(-s.vy>3?'触地太快':'平稳着陆'):s.fuel<.00001?'燃料耗尽':s.power>0?'反推中':'自由下降'}
    </text>
  </g>
}
export function DescentScene({t,replay,task}:{t:number;replay:Replay;task:boolean}){
  const scene=sequence(t)
  const seconds=task?replay.seconds:scene.seconds
  const height=task?replay.height??24:scene.height
  const s=sample(height,seconds)
  const intro=!task&&t<cues[1].at
  const forces=!task&&t>=cues[5].at&&t<cues[8].at
  const ref=sample(24,seconds)
  const clock=task?seconds:t
  const y=412-s.y*3.02
  return <svg viewBox="0 0 1000 500" fontSize="31" fontWeight="800" fill={ink}>
    <defs><linearGradient id="dusk" x2="0" y2="1">
      <stop stopColor="#5588c3"/><stop offset=".63" stopColor="#ffb176"/><stop offset="1" stopColor="#ffdd94"/>
    </linearGradient></defs>
    <rect width="1000" height="500" fill="url(#dusk)"/>
    <g shapeRendering="crispEdges">
      <circle cx="180" cy="294" r="92" fill="#ffecac"/>
      <path stroke="#ffbb80" strokeWidth="8" d="M90 325h180M90 343h180M90 361h180"/>
      {[0,1,2,3,4].map(i=><path key={i} transform={'translate('+((clock*6+i*317)%1270-170)+' '+(123+i%3*74)+')'} fill="#fff4dc" opacity=".73" d="M0 0h38v-15h39v-19h57v18h31v16h31v14H0z"/>)}
      <path fill="#826487" d="M0 366l50-12 66 20 49-11 81 21 62-17 54 15 83-14 86 13 115-22 55 8 48-25 111 23 140-38v90H0z"/>
      <path fill="#176598" d="M0 382h1000v118H0z"/>
      <path stroke="#90def0" strokeWidth="7" d="M0 385h1000"/>
      {Array.from({length:31},(_,i)=><path key={i} stroke={i%3?'#56b4d6':'#ffcc89'} strokeWidth="5" d={'M'+((i*157+clock*14)%1100-100)+' '+(402+i%7*15)+'h'+(i%4*20+24)}/>)}
      <path fill={ink} d="M228 412h456l-29 48H257z"/>
      <path stroke={gold} strokeDasharray="26 10" strokeWidth="10" d="M230 417h450"/>
      <path stroke="#457d99" strokeWidth="9" strokeDasharray="15 14" d="M279 440h350"/>
    </g>
    {!intro&&<>
      <rect width="1000" height="57" fill={ink}/>
      <text x="500" y="40" textAnchor="middle" fill="#fff9dc">{task?(replay.height?'同步对照 · 模拟时间 '+seconds.toFixed(1)+' 秒':'选一个反推高度，和参考火箭比一比'):scene.label}</text>
      {!task&&settings.map(h=><g key={h} transform={'translate(0 '+(412-h*3.02)+')'}>
        <path d="M130 0H630" stroke={ink} strokeWidth="3" strokeDasharray="9 8" opacity=".55"/>
        <text x="116" y="10" textAnchor="end">{h} m</text>
      </g>)}
      <Gauge s={s} x={697} title={task?'你 · '+(replay.height?height+' m':'待选择'):'模拟读数'} color={gold}/>
    </>}
    {task&&<>
      <Gauge x={20} s={ref} title={replay.height||t>=cues[16].at?'参考 · 24 m':'参考 · ? m'} color={mint}/>
      <path d="M379 156V412M600 156V412" stroke={ink} strokeWidth="3" opacity=".4" strokeDasharray="7 9"/>
      <Booster x={379} s={ref} green/>
    </>}
    {intro?<g>
      <text x="500" y="105" fontSize="51" textAnchor="middle" fill="#fff9dc" stroke={ink} strokeWidth="9" paintOrder="stroke">火箭为什么能稳稳地降落？</text>
      <g transform={'translate(480 '+(350+5*t)+') scale(2) translate(0 -409)'}><Booster x={0} s={{...s,y:1,power:0}}/></g>
    </g>:<Booster x={task?600:415} s={s}/>}
    {forces&&<g transform={'translate(415 '+(y-42)+')'}>
      <path fill="#084d49" d="M-81 45h14v-95h17l-24-31-24 31h17z"/>
      <text x="-102" y="-29" textAnchor="end">推力</text>
      <path fill="#992e26" d="M66-54h14v71h17L73 48 49 17h17z"/>
      <text x="102" y="5">重力</text>
    </g>}
    {!intro&&<text x="500" y="489" fontSize="25" textAnchor="middle" fill="white" stroke={ink} strokeWidth="6" paintOrder="stroke">
      {task?'绿色参考　｜　橙色为你的方案 · 3 倍速':forces?'主要受力示意 · 另有阻力':'海上平台 01　·　教学模拟'}</text>}
  </svg>
}
