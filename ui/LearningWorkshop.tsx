import {LearningReport} from './microflight/LearningReport'
import {gate} from './microflight/lesson'
import {dockAt,guessAt} from './microflight/orbit'
import {stops} from './microflight/descent'
import {Cinema} from './microflight/Cinema'
import type {Film} from './microflight/records'
import { FilmButton, FlightLesson } from './microflight/FlightLesson'
import {Passport} from './Passport'
import {LearningIsland} from '../scene/LearningIsland'
import {Takeoff} from './TakeoffLesson'
import { useEffect, useState } from 'react'
import { criticalAngle } from '../physics/flight'
import { Coast } from '../scene/Coast'
import { World } from '../scene/World'
import type { ExhibitId } from '../scene/academyKit'
import type { Design, SceneProps } from '../shared/types'
import { explain, initialValue, lessons, metrics, sample, saveProgress, variables } from './lessons'
import { Gull } from './gull/Gull'
import type { Lesson } from './lessons'
import { compareReading } from './comparison'
import './learning.css'

type Props=SceneProps & {
  openLesson:boolean
  onTrial:(plane:Design)=>void
  onApply:(plane:Design,wind:number)=>void
  onAsk:(prompt?:string)=>void
  progress:ExhibitId[]
  onProgress:(list:ExhibitId[])=>void
}

function Book(){
  return <svg width="38" height="34" viewBox="0 0 19 17" shapeRendering="crispEdges" aria-hidden="true">
    <path fill="#183752" d="M0 3h2V1h6v1h3V1h6v2h2v12h-8v1H8v-1H0z"/>
    <path fill="#37b0cf" d="M1 5h17v9h-7v1H8v-1H1z"/>
    <path fill="#fffdf2" d="M3 2h4v1h2v10H7v-1H3zm13 0h-4v1h-2v10h2v-1h4z"/>
    <path fill="#5f8b99" d="M4 5h4v1H4zm0 3h4v1H4zm7 0h4v1h-4z"/>
    <path fill="#ff8034" d="M12 2h3v5h-1V6h-1v1h-1z"/>
  </svg>
}

function Curve({lesson,value,design,windSpeed,mission,setValue}:Props & {
  lesson:Lesson; value:number; setValue:(v:number)=>void
}){
  const {min,max,unit}=variables[lesson.variable]
  const metric=metrics[lesson.metric]
  const ys=Array.from({length:max-min+1},(_,i)=>sample(lesson,design,windSpeed,mission,i+min).y)
  const peak=Math.max(...ys)
  const x=(n:number)=>12+(n-min)/(max-min)*356
  const y=(v:number)=>105-88*v/peak
  const points=ys.map((v,i)=>x(i+min)+','+y(v)).join(' ')
  const cx=x(value),cy=y(ys[value-min])
  const angle=lesson.variable==='alpha'
  const cutoff=(criticalAngle-min)/(max-min)
  const ticks=angle?[0,6,criticalAngle,20,24]:lesson.variable==='wind'?[10,20,30,40,50,60]:[10,15,20,25,30]
  const tint=angle&&value>criticalAngle?'#dc602b':'#087998'
  return <div className="lesson-curve">
    <div><b>{metric.label}</b><strong style={{color:tint}}>{ys[value-min].toFixed(metric.precision)} {metric.unit}</strong></div>
    <svg viewBox="0 0 380 134" role="img" aria-label={metric.label+'随'+variables[lesson.variable].label+'变化，当前值 '+ys[value-min].toFixed(metric.precision)+metric.unit}
      onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId)}}
      onPointerMove={e=>{if(e.currentTarget.hasPointerCapture(e.pointerId))select(e.clientX,e.currentTarget)}}
      onPointerUp={e=>select(e.clientX,e.currentTarget)}>
      <defs>
        <linearGradient id="trace">
          <stop offset={angle?cutoff:1} stopColor="#1385a8"/>
          {angle&&<stop offset={cutoff} stopColor="#eb6c36"/>}
        </linearGradient>
      </defs>
      {angle&&<>
        <rect x={x(criticalAngle)} y="4" width={368-x(criticalAngle)} height="101" fill="#fff0df"/>
        <text x="357" y="20" textAnchor="end" fill="#a9461d">失速区</text>
        <path d={'M'+x(criticalAngle)+' 5V106'} stroke="#cf805a" strokeDasharray="4 4"/>
      </>}
      {[17,46,75,105].map(t=><path key={t} d={'M12 '+t+'H368'} stroke="#7495a4" opacity={t===105?.8:.25}/>)}
      {ticks.map(v=><text key={v} x={x(v)} y="125" textAnchor="middle" fill="#496879">{v}{angle?unit:''}</text>)}
      <polygon points={'12,105 '+points+' 368,105'} fill="url(#trace)" opacity=".12"/>
      <polyline points={points} fill="none" strokeWidth="3.5" strokeLinejoin="round" stroke="url(#trace)"/>
      <path d={'M'+cx+' '+cy+'V105'} stroke={tint} strokeDasharray="3 3" strokeWidth="1.5"/>
      <circle cx={cx} cy={cy} r="6" fill="#fff" strokeWidth="3.5" stroke={tint}/>
    </svg>
    <small className="comparison-note">{compareReading(lesson,design,windSpeed,mission,value)}</small>
  </div>

  function select(clientX:number,chart:SVGSVGElement){
    const x=chart.createSVGPoint()
    x.x=clientX
    const ratio=(x.matrixTransform(chart.getScreenCTM()!.inverse()).x-12)/356
    setValue(Math.round(min+Math.min(1,Math.max(0,ratio))*(max-min)))
  }
}

export function LearningWorkshop(props:Props){
  const {design,windSpeed,mission,onApply,progress,onProgress}=props
  const [intro,setIntro]=useState(()=>{try{return localStorage.getItem('aerolab-takeoff-v1')==='1'}catch{return false}})
  const [observed,setObserved]=useState(false)
  const names=['起飞原理',...lessons.map(l=>l.name)]
  const done=[intro,...lessons.map(l=>progress.includes(l.id))]
  function award(){
    setIntro(true)
    try{localStorage.setItem('aerolab-takeoff-v1','1')}catch{/* 保留本次课程进度 */}
  }
  const [index,setIndex]=useState(-1)
  const linked=new URLSearchParams(location.search).get('lesson')
  const [sailing,setSailing]=useState(()=>!linked&&!props.openLesson&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [report,setReport]=useState(linked==='report')
  const [hall,setHall]=useState(linked==='cinema'||linked==='brake'||linked==='report')
  const [training,train]=useState(linked==='brake')
  const [resume,setResume]=useState(0)
  const [course,setCourse]=useState<Film>(linked==='orbit'||linked==='descent'?linked:'lift')
  const [film,setFilm]=useState<'link'|'island'|'lab'|null>(()=>
    props.openLesson || linked==='lift'||linked==='orbit'||linked==='descent'?'link':null)
  useEffect(()=>{
    if(location.protocol==='file:')return
    const url=new URL(location.href)
    if(film)url.searchParams.set('lesson',course)
    else if(report)url.searchParams.set('lesson','report')
    else if(hall)url.searchParams.set('lesson',training?'brake':'cinema')
    else url.searchParams.delete('lesson')
    window.history.replaceState(null,'',url)
  },[film,course,hall,training,report])
  function showFilm(from:'island'|'lab',id:Film='lift',time=0){
    setReport(false)
    setResume(time)
    setCourse(id)
    setFilm(from)
    window.scrollTo(0,0)
  }
  const [map,setMap]=useState(true)
  const [tour,setTour]=useState(false)
  const [answer,setAnswer]=useState<number>()
  const [value,setValue]=useState(()=>initialValue(lessons[0],design,windSpeed))
  const lesson=lessons[Math.max(0,index)]
  const {min,max,label,unit,symbol}=variables[lesson.variable]
  const data=sample(lesson,design,windSpeed,mission,value)
  const complete=progress.includes(lesson.id)
  const correct=answer===lesson.correct
  const last=index===lessons.length-1
  function choose(i:number){
    setMap(false)
    setTour(false)
    setIndex(i)
    setAnswer(undefined)
    setObserved(false)
    if(i>=0)setValue(initialValue(lessons[i],design,windSpeed))
    window.scrollTo(0,0)
  }
  function experiment(v:number){
    if(v===value)return
    setValue(v)
    setObserved(true)
    if(correct)earn()
  }
  function respond(i:number){
    setAnswer(i)
    if(lesson.angles)setValue(lesson.angles[i])
    if(i===lesson.correct&&observed)earn()
  }
  function earn(){
    if(complete)return
    const next=[...progress,lesson.id]
    onProgress(next)
    saveProgress(next)
  }
  const player=film&&<FlightLesson resume={resume} hall={()=>{setMap(true);setTour(false);setFilm(null);setHall(true);train(false);window.scrollTo(0,0)}} key={course} course={course} go={props.onNavigate}
    swap={id=>showFilm('island',id)} autoStart={film!=='link'} ask={props.onAsk}
    back={()=>{setFilm(null);setMap(true);setTour(false);setHall(false)}}
    lab={()=>{setHall(false);setFilm(null);if(film!=='lab')choose(-1)}}/>
  if(film&&film!=='lab')return player
  if(report)return <LearningReport back={()=>{setReport(false);window.scrollTo(0,0)}} practice={activity=>{
    if(activity==='landing'){props.onNavigate('recovery');window.scrollTo(0,0);return}
    if(activity==='lift')showFilm('island','lift',gate)
    else if(activity==='brake')showFilm('island','descent',stops[1])
    else showFilm('island','orbit',activity==='guess'?guessAt:dockAt)
  }}/>
  if(!film&&hall)return <Cinema report={()=>{setReport(true);train(false);window.scrollTo(0,0)}} back={()=>{setHall(false);train(false)}} training={training} train={train}
    recover={()=>props.onNavigate('recovery')} open={(id:Film,time)=>showFilm('island',id,time)}/>
  if(map&&!tour)return <section className="learning" aria-label="学习工坊">
    <div className="course-bar school-title" inert={sailing}>
      <h1><Book/>学习岛</h1>
      <div className="mf-route"><button className="hall-link" onClick={()=>setHall(true)}>★ 小鸥科学放映厅</button>
        <FilmButton open={()=>showFilm('island')}/>
        <button className="mf-practice" onClick={()=>showFilm('island','orbit')}>▶　没有空气，火箭靠什么飞？</button>
        <button className="mf-practice" onClick={()=>showFilm('island','descent')}>▶　火箭为什么能稳稳地降落？</button>
      </div>
      <Passport names={names} done={done} open={id=>choose(id-1)}/>
      <button className="tour-switch" onClick={()=>setTour(true)}>漫游展区</button>
      <button className="tour-switch" onClick={()=>props.onNavigate('base')}>返回基地</button>
    </div>
    <LearningIsland sailing={sailing} arrive={()=>setSailing(false)} names={names} done={done} questions={['飞机为什么能起飞？',...lessons.map(l=>l.title)]} open={id=>choose(id-1)}/>
  </section>
  return <section className="learning" aria-label="学习工坊">
    {!film&&<div className="course-bar">
      <h1><Book/>学习工坊</h1>
      <div className="course-list" role="group" aria-label="选择课程">
        <button aria-pressed={!tour&&index===-1} onClick={()=>choose(-1)}><span className={intro?'earned':''}>{intro?'✓':'导学'}</span>起飞原理</button>
        {lessons.map((item,i)=><button key={item.id} aria-pressed={!tour&&index===i} onClick={()=>choose(i)}>
          <span className={progress.includes(item.id)?'earned':''}>{progress.includes(item.id)?'✓':'0'+(i+1)}</span>{item.name}
        </button>)}
      </div>
      <button className="tour-switch" onClick={()=>{setTour(false);setMap(true)}}>
        <svg className="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M2 5l7-3 6 3 7-3v17l-7 3-6-3-7 3zM9 2v17M15 5v17"/></svg>
        返回学习岛
      </button>
    </div>}
    {tour?<div className="viewer tour">
      <World {...props} onLesson={id=>choose(lessons.findIndex(item=>item.id===id))}/>
    </div>:index<0?<Takeoff player={player} film={()=>showFilm('lab')} award={award} earned={intro} {...{design,mission,windSpeed,onTrial:props.onTrial}} next={()=>choose(0)}/>:<div className="classroom">
      <section className="bench" aria-label="飞行实验台">
        <h2 className="compact-question">{lesson.title}</h2>
        <Coast design={data.plane} wind={data.wind}/>
        <div className="instruments">
          {[
            ['迎角',data.plane.alpha,'°'],['升力',Math.round(data.lift),'N'],
            ...(lesson.id==='formula'?[['翼面积',data.plane.area,'m²'],['总质量',data.mass,'kg']]:
            [['阻力',Math.round(data.drag),'N'],['升阻比',data.efficiency.toFixed(2),'']])
          ].map(([name,n,u])=><div key={name}><span>{name}</span><b>{n} <small>{u}</small></b></div>)}
        </div>
        <div className="bench-controls">
          <label htmlFor="study-slider">{label} <i>{symbol}</i><output>{value} {unit}</output></label>
          <input id="study-slider" aria-label={label} type="range" min={min} max={max} value={value}
            style={{backgroundSize:(value-min)/(max-min)*100+'% 100%'}}
            onChange={e=>experiment(e.target.valueAsNumber)}/>
          <div className="presets"><span>快速对比</span>{lesson.examples.map(v=>
            <button key={v} onClick={()=>experiment(v)} aria-pressed={value===v}>{v}{unit}</button>)}
            <button className="reset" onClick={()=>setValue(initialValue(lesson,design,windSpeed))}>↺ 重置</button>
          </div>
        </div>
        <section className="mentor">
          <Gull pose={correct?'cheer':answer!==undefined?'think':'teach'}/>
          <div className="message"><h2>为什么会这样？<small>小鸥 · 实验解读</small></h2>
            <p>{explain(lesson,data)}</p></div>
          <button className="reset" onClick={()=>props.onAsk()}>问导师 ↗</button>
        </section>
      </section>
      <article className="notebook">
        <div className="lesson-meta">
          <strong>第 0{index+1} 课{complete?' · 已掌握':''}</strong>
          <span>{progress.length===lessons.length?'专题完成':'专题进度'}　{progress.length} / {lessons.length}</span>
          <div aria-hidden="true">{lessons.map(l=><i key={l.id} className={progress.includes(l.id)?'done':''}/>)}</div>
        </div>
        <h2>{lesson.title}</h2>
        <p>{lesson.hint}</p>
        <div className="quiz">
          <h3><span>先预测</span>{lesson.question}</h3>
          <div>{lesson.answers.map((a,i)=><button key={i} aria-pressed={answer===i}
            className={answer===i?correct?'right':'wrong':''} onClick={()=>respond(i)}>
            <b>{answer===i?correct?'✓':'×':'ABC'[i]}</b>{a}</button>)}</div>
          <p role="status" className={answer===undefined?'':correct?'good':'warn'}>{answer===undefined?
            '点击选项做预测，再拖动曲线或滑杆验证。':correct?(complete?'★ 已获章！'+lesson.explanation:'预测正确！再调一次滑杆或点快速对比，验证后领章。'):lesson.retry}</p>
        </div>
        <Curve {...props} lesson={lesson} value={value} setValue={experiment}/>
        <div className="buttons">
          <button className="secondary" onClick={()=>onApply(data.plane,data.wind)}>应用到风洞</button>
          <button className="primary" onClick={()=>{
            const next=last?lessons.findIndex(l=>!progress.includes(l.id)):index+1
            choose(next<0?0:next)
          }}>{last?progress.length===lessons.length?'从头复习':'复习未完成课程':'下一课'}<span aria-hidden="true">→</span></button>
        </div>
      </article>
    </div>}
  </section>
}
