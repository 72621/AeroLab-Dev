import { Assembly } from './Assembly'
import type { PartId } from '../scene/blocks'
import { MapDrawer } from './MapDrawer'
import { Rocket } from '../rocket/Rocket'
import React, { useEffect, useMemo, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { World } from '../scene/World'
import { atTime, constrain, criticalAngle, keys, missions, ranges, simulate, totalMass, tunnel } from '../physics/flight'
import { ask, changes, diagnose, historyLimit, suggest } from '../coach/mentor'
import type { Answer } from '../coach/mentor'
import type { Design, Flight, Mode, Sample } from '../shared/types'
import { Chart } from './Chart'
import ManualFlight from './ManualFlight'
import { Arrival } from './gull/Arrival'
import { MapGull } from './gull/MapGull'
import { Gull } from './gull/Gull'
import { Guide } from './gull/Guide'
import { rememberVisit, type Destination } from './gull/tour'
import './style.css'
import './island.css'
import { LearningWorkshop } from './LearningWorkshop'
import { readProgress } from './lessons'
import { TowerModule } from './TowerModule'
import GullChat from './GullChat'

const pages = { base:'晴空岛地图', workshop:'设计工坊', tunnel:'虚拟风洞', flight:'自动试飞', tower:'塔台', academy:'学习工坊', rocket:'火箭工坊' }
const symbols={
  base:'M3 8l9-5 9 5-9 5zM3 12l9 5 9-5M3 16l9 5 9-5',
  workshop:'M4 17l-1 4 4-1L20 7l-3-3zM14 7l3 3M4 4l5 5m6 6 5 5m-2-8 4 4-6 6-4-4M6 12l-4-4 6-6 4 4',
  tunnel:'M3 8h13a3 3 0 1 0-3-3M2 12h17a2.5 2.5 0 1 0-2.5-2.5M5 16h9a3 3 0 1 1-3 3',
  flight:'M2 15l8-5V4a2 2 0 0 1 4 0v6l8 5v2l-8-2v4l3 2v1l-5-1-5 1v-1l3-2v-4l-8 2z',
  academy:'M12 4 2 9l10 5 10-5zM6 12v5c0 2 12 2 12 0v-5M22 9v6',
  tower:'M4 21h16M7 21V8h10v13M9 8V5h6v3M12 5V2M9 12h6M9 16h6',

  recovery:'M12 2v12m-4-4 4 4 4-4M3 17h18M2 21q2-2 5 0t5 0 5 0 5 0',
  rocket:'M8 16l-3-3 6-7Q15 2 22 2q0 7-4 11l-7 6zM6 16l-4 6 6-4M14 8l2 2M10 7H5l-3 5 4 1M17 14v5l-5 3-1-4',
  archive:'M3 4h18v5H3zM5 9v11h14V9M10 13h4',
  arrow:'M4 12h16m-6-6 6 6-6 6',
  reset:'M3 4v6h6M3 10a9 9 0 1 1 1 8',
  compare:'M3 7h17l-4-4m4 4-4 4M21 17H4l4-4m-4 4 4 4'
}
function Icon({k}:{k:keyof typeof symbols}){
  return <svg className="icon" aria-hidden="true" viewBox="0 0 24 24"><path d={symbols[k]}/></svg>
}
function Logo(){
  return <div className="logo">
    <svg viewBox="0 0 48 40" aria-hidden="true" shapeRendering="crispEdges">
      <path fill="#ff853c" d="M20 0h15v4h6v5h4v13h-6v6H18V8h2z"/>
      <path fill="#184768" d="M0 13h7v3h6v3h10v-3h6v-3h6v-3h12v6h-4v3h-6v4h-8v5h-4v5h-4v6h-7V28H8v-4H4v-6H0z"/>
      <path fill="#fcf5d6" d="M13 19h12v3H13zm21-6h5v3h-5z"/><path fill="#51aecb" d="M3 29h8v3H3zm-3 6h10v3H0z"/>
    </svg>
    <div>云端造物局<small>AEROLAB</small></div>
  </div>
}
function Range({label,value,min,max,unit,step=1,change}:{
  label:string;value:number;min:number;max:number;unit:string;step?:number;change:(value:number)=>void
}){
  return <label className="slider"><span>{label}<output>{value} <small>{unit}</small></output></span>
    <input aria-label={label} type="range" min={min} max={max} value={value} step={step} onChange={e=>change(e.target.valueAsNumber)}/>
  </label>
}
type RecordItem={task:number; at:string; a:Design; b?:Design}
const storageKey='aerolab-flights-v1'
function history():RecordItem[]{
  try{
    const parsed=JSON.parse(localStorage.getItem(storageKey)||'[]')
    const valid=(d:Design)=>d&&keys.every(k=>Number.isFinite(d[k]))
    return Array.isArray(parsed)?parsed.filter(v=>v&&missions.some(m=>m.id===v.task)&&typeof v.at==='string'&&valid(v.a)&&(!v.b||valid(v.b))).slice(0,20):[]
  }catch{return []}
}
function canStore(){
  try{
    const probe='__aerolab_probe__'
    localStorage.setItem(probe,'1');localStorage.removeItem(probe)
    return true
  }catch{return false}
}
function Readout({label,value}:{label:string;value:string}){return <div className="readout"><span>{label}</span><strong>{value}</strong></div>}
function MetricTable({a,b}:{a:Flight;b?:Flight}){
  const columns = [a,...(b?[b]:[])]
  return <table>
    <thead><tr><th>终点数据</th><th><i className="dot"/>橙机·原始</th>{b&&<th><i className="dot blue"/>蓝机·对照</th>}</tr></thead>
    <tbody>
      <tr><th>离地距离</th>{columns.map((f,i)=><td key={i}>{f.liftoff===null?'未离地':f.liftoff.toFixed(1)+' m'}</td>)}</tr>
      <tr><th>越障高度</th>{columns.map((f,i)=><td key={i}>{f.end.height.toFixed(1)} m</td>)}</tr>
      <tr><th>能耗</th>{columns.map((f,i)=><td key={i}>{f.end.energy.toFixed(0)} kJ</td>)}</tr>
      <tr><th>评分</th>{columns.map((f,i)=><td key={i} className={f.passed?'good':'warn'}>{f.passed?f.score+' 分':'未通过'}</td>)}</tr>
    </tbody>
  </table>
}
function ReplayReadout({a,b,time}:{a:Flight;b?:Flight;time:number}){
  const rows:[string,(s:Sample)=>string][] = [
    ['位置', s=>s.x.toFixed(1)+' m'],
    ['高度', s=>s.height.toFixed(1)+' m'],
    ['升力', s=>Math.round(s.lift)+' N'],
    ['地速', s=>s.speed.toFixed(1)+' m/s'],
    ['能耗', s=>Math.round(s.energy)+' kJ']
  ]
  const samples = [a,...(b?[b]:[])].map(f=>atTime(f,time))
  return <div className={'replay-readout '+(b?'compare':'single')} role="group" aria-label="回放即时读数">
    <div className="readout-title"><strong>回放即时读数</strong><span>t = {time.toFixed(1)} s</span></div>
    <div className="readout-head"><span>当前时刻</span><span><i className="dot"/>橙机·原始</span>{b&&<span><i className="dot blue"/>蓝机·对照</span>}</div>
    {rows.map(([label,format])=><div className="readout-row" key={label}><span>{label}</span>{samples.map((s,i)=><strong key={i}>{format(s)}</strong>)}</div>)}
  </div>
}
function App(){
  const [mode,setMode]=useState<Mode>(()=>{
    const id=new URLSearchParams(location.search).get('module')
    if(id==='gesture')return 'tower'
    if(id==='manual')return 'flight'
    return id && (id==='recovery'||Object.prototype.hasOwnProperty.call(pages,id)) ? id as Mode : 'base'
  })
  const [manual,setManual]=useState(()=>new URLSearchParams(location.search).get('module')==='manual')
  const [practice,setPractice]=useState(()=>new URLSearchParams(location.search).get('module')==='gesture')
  const gesture=mode==='tower'&&practice
  const moduleId=gesture?'gesture':manual?'manual':mode
  const [arrival,setArrival]=useState(()=>mode==='base'&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const finishArrival=React.useCallback(()=>setArrival(false),[])
  useEffect(()=>{
    if(mode!=='base'){setArrival(false);setTour(false)}
  },[mode])
  const [installed,setInstalled]=useState<PartId[]>([])
  const [assembling,setAssembling]=useState(true)
  function showKit(value:boolean){
    setAssembling(value)
    setTips(false)
    window.scrollTo(0,0)
  }
  const [tour,setTour]=useState(false)
  const [labels,setLabels]=useState(true)
  const [openLesson,setOpenLesson]=useState(false)
  function finishGuide(page?:Destination, film=false){
    rememberVisit()
    setTour(false)
    if(!page)return
    navigate(page)
    setOpenLesson(film)
  }
  const [copied,setCopied]=useState(false)
  useEffect(()=>{
    if(location.protocol==='file:')return
    const url=new URL(location.href)
    if(mode!=='academy')url.searchParams.delete('lesson')
    if(mode==='base')url.searchParams.delete('module')
    else url.searchParams.set('module',moduleId)
    window.history.replaceState(null,'',url)
    setCopied(false)
  },[mode,moduleId])
  async function shareModule(){
    const lesson=new URLSearchParams(location.search).get('lesson')
    const url=location.origin+location.pathname+(mode==='base'?'':'?module='+moduleId)+(mode==='academy'&&(lesson==='lift'||lesson==='orbit'||lesson==='descent'||lesson==='cinema'||lesson==='brake'||lesson==='report')?'&lesson='+lesson:'')
    try{await navigator.clipboard.writeText(url);setCopied(true)}
    catch{window.prompt('复制模块链接',url)}
  }
  const [progress,setProgress]=useState(readProgress)
  const [tips,setTips]=useState(false)
  useEffect(()=>{
    window.scrollTo(0,0)
    setTips(false)
  },[mode])
  useEffect(()=>{
    if(!tips)return
    function dismiss(e:PointerEvent){
      if(!(e.target as Element).closest('.companion'))setTips(false)
    }
    function escape(e:KeyboardEvent){if(e.key==='Escape')setTips(false)}
    document.addEventListener('pointerdown',dismiss)
    document.addEventListener('keydown',escape)
    return ()=>{
      document.removeEventListener('pointerdown',dismiss)
      document.removeEventListener('keydown',escape)
    }
  },[tips])
  const [task,setTask]=useState(1)
  const mission=missions[task-1]
  const [design,setDesign]=useState<Design>(mission.initial)
  const [compare,setCompare]=useState<Design>()
  const [wind,setWind]=useState(30)
  const [time,setTime]=useState(0)
  const [play,setPlay]=useState(false)
  const [home,setHome]=useState(0)
  const [archive,setArchive]=useState(history)
  const [stored,setStored]=useState(canStore)
  const [enabled,setEnabled]=useState(false)
  const [dialog,setDialog]=useState<'archive'|'mentor'|null>(null)
  const [gullChat,setGullChat]=useState(false)
  const [turns,setTurns]=useState<(Answer & {question:string})[]>([])
  const answer=turns.at(-1)
  const transcript=useRef<HTMLDivElement>(null)
  const latest=useRef<HTMLDivElement>(null)
  const [question,setQuestion]=useState('')
  const [pending,setPending]=useState('')
  const busy=!!pending
  const modal=useRef<HTMLDialogElement>(null)
  const request=useRef(0)
  const primary=useMemo(()=>simulate(design,mission),[design,mission])
  const comparison=useMemo(()=>compare?simulate(compare,mission):undefined,[compare,mission])
  const plan=useMemo(()=>suggest(primary,mission),[primary,mission])
  const duration=Math.max(primary.end.t,comparison?.end.t||0)
  const current=atTime(primary,time)
  const currentB=comparison?atTime(comparison,time):undefined
  const calibrated=tunnel(design,wind)
  const final=time>=duration
  const inFlight=mode==='flight'&&!manual
  const modeName=gesture?'手势驾驶':manual?'手动试飞':mode==='recovery'?'海上回收':pages[mode]
  const heading=manual?'手动试飞':(mode==='workshop'?'定制你的飞机':mode==='tunnel'?'气流与迎角':comparison?'双机对照':'试飞记录')
  const failure=diagnose(primary,mission)
  useEffect(()=>{
    if(location.protocol!=='file:'&&!location.hostname.endsWith('.github.io'))fetch('/api/mentor').then(r=>r.json()).then(v=>setEnabled(!!v.enabled)).catch(()=>{})
  },[])
  useEffect(()=>{
    if(dialog && !modal.current?.open)modal.current?.showModal()
    if(!dialog && modal.current?.open)modal.current?.close()
  },[dialog])
  useEffect(()=>{
    if(dialog==='mentor' && transcript.current && latest.current)
      transcript.current.scrollTop=latest.current.offsetTop
  },[dialog,turns,pending])
  useEffect(()=>{
    if(!play||dialog)return
    let last=performance.now(),id=0
    function frame(now:number){
      const delta=Math.min(.075,(now-last)/1000)
      last=now
      setTime(t=>Math.min(duration,t+delta*2))
      id=requestAnimationFrame(frame)
    }
    id=requestAnimationFrame(frame)
    return ()=>cancelAnimationFrame(id)
  },[play,duration,dialog])
  useEffect(()=>{if(final)setPlay(false)},[final])
  function resetAnswer(){
    request.current++
    setPending('');setTurns([]);setQuestion('')
  }
  function clearTrial(){
    setCompare(undefined);setTime(0);setPlay(false);setHome(v=>v+1)
  }
  function launch(other?:Design,original=design) {
    setManual(false)

    const b=other?constrain(other,mission):undefined
    setCompare(b);setPlay(true);setTime(0);setMode('flight');setDialog(null);setHome(h=>h+1)
    saveArchive([{task,at:new Date().toLocaleString('zh-CN',{hour12:false}),a:original,b},...archive].slice(0,20))
  }
  function saveArchive(next:RecordItem[]){
    setArchive(next)
    try{localStorage.setItem(storageKey,JSON.stringify(next));setStored(true)}catch{setStored(false)}
  }
  function enterGesture(){
    if(mode!=='tower')navigate('tower')
    setPractice(true)
  }
  function navigate(page:Mode) {
    setPractice(false)
    setManual(false)
    if(page==='workshop')setAssembling(mode!=='flight')
    setOpenLesson(false)

    if(page==='flight'){launch();return}
    clearTrial(); setMode(page); setDialog(null)
  }

  function select(id:number){
    if(task===id)return
    resetAnswer();setTask(id);setDesign(missions[id-1].initial);clearTrial();setWind(30)
    if(inFlight){setAssembling(false);setMode('workshop')}
  }
  function change(k:keyof Design,value:number){
    resetAnswer()
    setDesign(prev=>constrain({...prev,[k]:value},mission))
  }
  function recall(item:RecordItem){
    setManual(false)
    resetAnswer();setDialog(null);setMode('flight');setTask(item.task)
    setDesign(constrain(item.a,missions[item.task-1]))
    setCompare(item.b?constrain(item.b,missions[item.task-1]):undefined)
    setHome(h=>h+1);setTime(0);setPlay(true)
  }
  async function send(q:string){
    if(busy||!q.trim())return
    const token=++request.current
    setQuestion('');setPending(q)
    const result=await ask(q,primary,mission,enabled,turns)
    if(token===request.current){
      setTurns([...turns,{question:q,...result}].slice(-historyLimit))
      setPending('')
    }
  }
  function range(k:keyof Design){
    const r=ranges[k]
    return <Range key={k} {...r} value={design[k]} max={k==='power'?mission.powerCap:r.max} change={v=>change(k,v)}/>
  }
  const coachBase=[
    '从蓝顶机库开始，给橙色飞机换一副机翼。跑道只有 200 米，看看它能不能飞起来。',
    '这架飞机推力充足，升力却很小。进风洞试试把迎角从 21° 慢慢调低。',
    '这次多了 500 kg 货物。先算算翼载荷，再想想如何给爬升留出距离。',
    '货舱塞了 600 kg，总质量上来了。升力不够时先看翼载荷：换大机翼能增升，但每平方米还要再背 11 kg。',
    '8 m/s 逆风把空速抬高了，但失速看的是迎角——先降到 14° 以下，别被地速骗了。',
    '6 米障碍加 185 kW 功率上限，单改一个参数大概率不够，试着同时调面积、迎角和功率。'
  ]
  const coachText=manual?"用 W 和 S 调整迎角，按 R 重置试飞。":mode==='workshop'&&assembling&&installed.length===6?'你的飞机已经装好了！试试调整翼面积，看看它对起飞距离有什么影响。':mode==='workshop'&&assembling?'先点一个零件看作用，再双击安装。转动蓝图，从不同角度看看每个零件装在哪里。':mode==='tower'?'你是塔台管制员。先看窗外，再点选你想让飞机做的事。打开语音，还能听到飞行员的回答。':mode==='academy'?'先预测结果，再拖动滑杆验证。只改一个参数，就能看清它对升力的影响。':
    mode==='rocket'?'火箭把燃气向后喷出，就会受到向前的推力。真空中也能加速！':
    mode==='recovery'?'回收时发动机向下喷气，向上的推力能减小下降速度。试着让火箭轻轻落在平台上。':
    mode==='base'?(coachBase[task-1]??'先读挑战目标，风洞和试飞都能验证你的设计。'):mode==='tunnel'?(calibrated.stalled?'气流开始分离。注意迎角增大时，升力系数反而下降了。':'保持机翼面积和迎角不变，把风速加倍。观察升力会变成原来的几倍。'):
    inFlight&&comparison?'蓝机改动为'+changes(design,comparison.design)+'。两架飞机使用相同载荷和风速。':failure
  return <>
    {mode!=='base'&&<header><div className="wrap top">
      <Logo/>
        <button className="map-back" onClick={()=>navigate('base')}>← 返回地图</button>
      <MapDrawer mode={mode} go={navigate} gesture={gesture} onGesture={enterGesture}/>
      <span className="location">{modeName}</span>
      <button className="archive" onClick={()=>setDialog('archive')}><Icon k="archive"/>飞行档案{archive.length>0&&<b>{archive.length}</b>}</button>
      <div className="companion">
        <button className="pet" aria-label="小鸥 · 自由对话" aria-expanded={gullChat} onClick={()=>setGullChat(v=>!v)}>
          <Gull pose={mode==='academy'?'teach':mode==='rocket'||mode==='recovery'?'space':mode==='tower'?'tower':mode==='workshop'?'plan':mode==='tunnel'?'point':
            inFlight?(final?(primary.passed?'cheer':'think'):'fly'):'wave'}/>
          <span>自由对话</span>
        </button>
      </div>
    </div></header>}
    <main className={mode==='base'?'ocean':'wrap'}>
      {mode==='rocket'||mode==='recovery'?<Rocket onSwitch={landing=>setMode(landing?'recovery':'rocket')} recovery={mode==='recovery'} back={()=>navigate('base')}/>:mode==='academy'?<LearningWorkshop key={home} openLesson={openLesson} {...{mode,mission,design,windSpeed:wind,primary,time,resetView:home,onNavigate:navigate,progress}}
        onTrial={plane=>{resetAnswer();setDesign(plane);launch(undefined,plane);window.scrollTo(0,0)}} onProgress={setProgress} onAsk={prompt=>{if(prompt)setQuestion(prompt);setDialog('mentor')}} onApply={(plane,speed)=>{
          resetAnswer()
          setDesign(constrain(plane,mission))
          setWind(speed)
          navigate('tunnel')
          window.scrollTo(0,0)
        }}/>:mode==='tower'?<TowerModule key={home} practice={gesture} onPractice={setPractice} {...{mode,mission,design,windSpeed:wind,primary,time,resetView:home,onNavigate:navigate}}
          onAsk={()=>setDialog('mentor')}/>:mode==='base'?<section className={arrival?'island-map arriving':labels?'island-map':'island-map hide-names'} aria-label="晴空岛地图">
          {arrival&&<Arrival finish={finishArrival}/>}
          <World arriving={arrival} {...{mode,mission,design,windSpeed:wind,primary,time,resetView:home,onNavigate:navigate}}/>
          {!tour&&!arrival&&<MapDrawer mode={mode} go={navigate} onGesture={enterGesture}/>}
          {!tour&&!arrival&&<MapGull count={archive.length} hint={coachText} labels={labels} toggleLabels={()=>setLabels(v=>!v)}
            archive={()=>setDialog('archive')} mentor={()=>setDialog('mentor')} chat={()=>setGullChat(true)}
            reset={()=>{setHome(v=>v+1);setLabels(true)}}
            tour={()=>{setHome(v=>v+1);setLabels(true);setTour(true)}}/>}
        </section>:mode==='workshop'&&assembling?
          <Assembly design={design} installed={installed} change={setInstalled} tune={()=>showKit(false)} launch={()=>launch()}/>:<>
      <div className="layout">
        <section className="viewer" aria-label="三维航空实验区">
          {manual?<ManualFlight mission={mission} design={design} wind={wind} key={task}/>:
            <World {...{mode,mission,design,windSpeed:wind,primary,comparison,time,resetView:home,onNavigate:navigate}}/>}
          <div className="hud"><i/>{manual?'手动试飞':modeName}<em/>{
            manual?'W/↑ 拉杆 · S/↓ 推杆 · R 重置':inFlight?(currentB?'地速 橙机 '+current.speed.toFixed(1)+' · 蓝机 '+currentB.speed.toFixed(1)+' m/s':'地速 '+current.speed.toFixed(1)+' m/s'):mode==='tunnel'?'风速 '+wind+' m/s':
            mode==='workshop'?'机翼 '+design.area+' m²':mission.headwind?'逆风 '+mission.headwind+' m/s':'无风'
          }</div>
          {inFlight&&<div className="hud legend"><span><i className="dot"/>橙机·原始</span>{comparison&&<span><i className="dot blue"/>蓝机·对照</span>}</div>}
          {!manual&&<span className="gesture">{mode==='tunnel'?'气流为教学示意':inFlight?'同一时钟 · 2 倍速':'拖动旋转 · 滚轮缩放'}</span>}
          {inFlight&&<div className="timeline">
            <button onClick={()=>{if(final)setTime(0);setPlay(!play)}}>{final?'重播':play?'暂停':'继续'}</button>
            <input type="range" aria-label="试飞时间" min="0" max={duration} step=".01" value={time}
              onChange={e=>{setPlay(false);setTime(+e.target.value)}}/>
            <output>{time.toFixed(1)} / {duration.toFixed(1)} s</output>
          </div>}
        </section>
        <section className="panel">
          <p className="challenge-title"><b>{mission.name}</b>切换挑战将重置设计参数</p>
          <div className="missions" role="group" aria-label="切换挑战">{missions.map(m=>
            <button key={m.id} onClick={()=>select(m.id)} aria-pressed={m.id===task} title={m.name}>挑战 {m.id}</button>
          )}</div>
          <div className="heading"><h1>{heading}</h1>
            {mode==='workshop'&&<button className="rebuild" onClick={()=>showKit(true)}>组装台</button>}
            {(mode==='workshop'||mode==='tunnel')&&<button className="reset" onClick={()=>{resetAnswer();setDesign(mission.initial);setWind(30)}}><Icon k="reset"/>重置</button>}
          </div>
          <p className="target">{mode==='tunnel'?'观察迎角改变时的升力与气流分离。':mission.target}</p>

          {mode==='workshop'&&<>
            <div className="controls">{keys.map(range)}</div>
            <div className="strip">总质量 {totalMass(design,mission)} kg <em/> 翼载荷 {(totalMass(design,mission)/design.area).toFixed(1)} kg/m²</div>
            <div className="buttons"><button className="secondary" onClick={()=>navigate('tunnel')}>进风洞</button>

            <button className="primary" onClick={()=>launch()}>自动试飞<Icon k="flight"/></button></div>
          </>}
          {mode==='tunnel'&&<>
            <div className="controls">
              {range('alpha')}<Range label="试验风速" unit="m/s" min={10} max={60} value={wind} change={setWind}/>
            </div>
            <div className="grid">
              <Readout label="升力" value={Math.round(calibrated.lift)+' N'}/><Readout label="阻力" value={Math.round(calibrated.drag)+' N'}/>
              <Readout label="升力系数" value={calibrated.cl.toFixed(3)}/><Readout label="升阻比" value={(calibrated.lift/calibrated.drag).toFixed(2)}/>
            </div>
            <p className={calibrated.stalled?'warn tip':'good tip'}>{calibrated.stalled?'失速区':'附着流区'} · 本机型临界迎角 {criticalAngle}°</p>
            <button className="primary" onClick={()=>launch()}>用当前迎角试飞<Icon k="flight"/></button>
          </>}

          {manual&&<>
            <div className="grid">
              <Readout label="飞机总质量" value={totalMass(design,mission)+' kg'}/>
              <Readout label="翼载荷" value={(totalMass(design,mission)/design.area).toFixed(1)+' kg/m²'}/>
              <Readout label="当前设计" value={design.area+' m² · '+design.power+' kW · α '+design.alpha+'°'}/>
              <Readout label="载荷 / 逆风" value={mission.payload+' kg / '+(mission.headwind||'无')+' m/s'}/>
            </div>
            <p className="tip">按住「拉杆」增大迎角、「推杆」减小；失速看迎角，超过 {criticalAngle}° 升力骤降。键盘 W/↑、S/↓、R 重置。</p>
            <div className="buttons">
              <button className="secondary" onClick={()=>navigate('workshop')}>改设计</button>
              <button className="primary" onClick={()=>navigate('flight')}>自动试飞对照<Icon k="flight"/></button>
            </div>
          </>}
          {inFlight&&<>
            <button className="secondary" onClick={()=>{resetAnswer();setManual(true);setPlay(false);setTime(0)}}>手动试飞</button>
            <MetricTable a={primary} b={comparison}/>
            <ReplayReadout a={primary} b={comparison} time={time}/>
            <div className="results" aria-live="polite">
              <span className={primary.passed?'good':'warn'}>橙机·原始 · {primary.reason}</span>
              {comparison&&<span className={comparison.passed?'good':'warn'}>蓝机·对照 · {comparison.reason}</span>}
            </div>
            <div className="buttons">
              <button className="secondary" onClick={()=>navigate('workshop')}>再设计</button>
              {comparison?<button className="primary" onClick={()=>{
                resetAnswer();setDesign(comparison.design);navigate('workshop')
              }}>采用蓝机方案</button>:<button className="primary" onClick={()=>launch(plan.design)}>双机对照<Icon k="compare"/></button>}
            </div>
          </>}
        </section>
      </div>

      </>}
      {inFlight&&<Chart a={primary} b={comparison} time={time}/>}
      {mode!=='base'&&<footer><span>AEROLAB　/　云端造物局</span>{location.protocol!=='file:'&&<button className="share-module" onClick={shareModule}>{copied?'✓ 链接已复制':'复制当前模块链接'}</button>}<span>教学仿真 · 示例机型与模拟数据</span></footer>}
    </main>
    {gullChat&&<GullChat modeName={modeName} hint={coachText} onClose={()=>setGullChat(false)} onMentor={()=>{setGullChat(false);setDialog('mentor')}}/>}
    {tour&&!arrival&&mode==='base'&&<Guide close={finishGuide}/>}
    <dialog ref={modal} onCancel={()=>setDialog(null)} onClick={e=>{if(e.target===modal.current)setDialog(null)}}>
      <div className="dialog-body">
        <div className="heading"><h2 className="gull-chat">{dialog==='archive'?'飞行档案':<><Gull pose={busy?'think':answer?.proposal?'plan':answer?'teach':'wave'}/>小鸥 · 工程导师</>}</h2><button aria-label="关闭" className="close" onClick={()=>setDialog(null)}>×</button></div>
        {dialog==='archive'?<>
          <p className="target">{stored?'此浏览器保留最近 20 次试飞。':'浏览器不允许本地存储，本次记录只在当前页面保留，刷新后会丢失。'}</p>
          {!archive.length&&<p>完成一次试飞后，就可以在这里载入方案。</p>}
          {archive.map((r,i)=><div className="record-row" key={`${r.at}-${i}`}><button className="history" onClick={()=>recall(r)}>
            <span>{missions[r.task-1].name} · {r.b?'双机':'单机'}<small>{r.at}　{r.b?(changes(r.a,r.b)?'改动：'+changes(r.a,r.b):'两架参数相同'):`机翼面积 ${r.a.area} m² · 迎角 ${r.a.alpha}° · 功率 ${r.a.power} kW`}</small></span>载入
          </button><button className="remove-record" onClick={()=>{
            if(window.confirm('删除 '+r.at+' 的试飞记录？'))saveArchive(archive.filter((_,j)=>j!==i))
          }}>删除</button></div>)}
        </>:<>
          {mode==='academy'&&<p className="target">课堂调参只作预览。要让导师复盘这一组数值，请先点「应用到风洞」。</p>}
          <p className="target">{enabled
            ? '提问时会向模型发送问题和最近 '+historyLimit+' 轮对话。复盘和改装时还会发送试飞参数。'
            : '本地模式支持起飞、升力与失速问答，也能复盘和试算。'}</p>
          <div className="prompts">{['飞机为什么能飞？','分析这次试飞','为什么会失速？','把机翼面积改成 25 平方米','帮我优化设计'].map(q=>
            <button key={q} disabled={busy} onClick={()=>send(q)}>{q}</button>
          )}</div>
          <div className="conversation" ref={transcript} role="log" aria-label="导师对话">
            {!answer&&!busy&&<p>想了解飞行原理，还是一起看看这次试飞？</p>}
            {turns.map((turn,i)=><div key={i} ref={!busy&&i===turns.length-1?latest:null}>
              <p className="asked">{turn.question}</p>
              <p className={i===turns.length-1?'answer':'earlier'}>{turn.source} · {turn.text}</p>
            </div>)}
            {busy&&<div ref={latest}><p className="asked">{pending}</p><p>小鸥正在思考…</p></div>}
          </div>
          {answer&&<button className="clear-chat" onClick={resetAnswer}>清空对话</button>}
          {answer?.proposal&&!busy&&<button className="contrast" onClick={()=>launch(answer.proposal)}>与当前方案同屏试飞</button>}
          <form onSubmit={e=>{e.preventDefault();send(question)}}>
            <input aria-label="问题" maxLength={400} value={question} onChange={e=>setQuestion(e.target.value)} placeholder={answer?"继续追问…":"例如，飞机是怎么起飞的？"}/>
            <button className="primary" disabled={busy||!question.trim()}>发送</button>
          </form>
        </>}
      </div>
    </dialog>
  </>
}
createRoot(document.getElementById('app')!).render(<App/>)
