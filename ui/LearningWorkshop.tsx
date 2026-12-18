import { useState } from 'react'
import { criticalAngle } from '../physics/flight'
import { Coast } from '../scene/Coast'
import { World } from '../scene/World'
import type { ExhibitId } from '../scene/academyKit'
import type { Design, SceneProps } from '../shared/types'
import { explain, initialValue, lessons, metrics, sample, saveProgress, variables } from './lessons'
import gull from './gull.svg'
import type { Lesson } from './lessons'
import { compareReading } from './comparison'
import './learning.css'

type Props=SceneProps & {
  onApply:(plane:Design,wind:number)=>void
  onAsk:()=>void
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
  const [index,setIndex]=useState(0)
  const [tour,setTour]=useState(false)
  const [answer,setAnswer]=useState<number>()
  const [value,setValue]=useState(()=>initialValue(lessons[0],design,windSpeed))
  const lesson=lessons[index]
  const {min,max,label,unit,symbol}=variables[lesson.variable]
  const data=sample(lesson,design,windSpeed,mission,value)
  const complete=progress.includes(lesson.id)
  const correct=answer===lesson.correct
  const last=index===lessons.length-1
  function choose(i:number){
    setTour(false)
    setIndex(i)
    setAnswer(undefined)
    setValue(initialValue(lessons[i],design,windSpeed))
    window.scrollTo(0,0)
  }
  function respond(i:number){
    setAnswer(i)
    if(lesson.angles)setValue(lesson.angles[i])
    if(i!==lesson.correct||complete)return
    const next=[...progress,lesson.id]
    onProgress(next)
    saveProgress(next)
  }
  return <section className="learning" aria-label="学习工坊">
    <div className="course-bar">
      <h1><Book/>学习工坊</h1>
      <div className="course-list" role="group" aria-label="选择课程">
        {lessons.map((item,i)=><button key={item.id} aria-pressed={!tour&&index===i} onClick={()=>choose(i)}>
          <span className={progress.includes(item.id)?'earned':''}>{progress.includes(item.id)?'✓':'0'+(i+1)}</span>{item.name}
        </button>)}
      </div>
      <button className="tour-switch" onClick={()=>setTour(!tour)}>
        <svg className="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M2 5l7-3 6 3 7-3v17l-7 3-6-3-7 3zM9 2v17M15 5v17"/></svg>
        {tour?'返回实验台':'漫游展区'}
      </button>
    </div>
    {tour?<div className="viewer tour">
      <World {...props} onLesson={id=>choose(lessons.findIndex(item=>item.id===id))}/>
    </div>:<div className="classroom">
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
            onChange={e=>setValue(e.target.valueAsNumber)}/>
          <div className="presets"><span>快速对比</span>{lesson.examples.map(v=>
            <button key={v} onClick={()=>setValue(v)} aria-pressed={value===v}>{v}{unit}</button>)}
            <button className="reset" onClick={()=>setValue(initialValue(lesson,design,windSpeed))}>↺ 重置</button>
          </div>
        </div>
        <section className="mentor">
          <img src={gull} alt=""/>
          <div className="message"><h2>为什么会这样？<small>小鸥 · 实验解读</small></h2>
            <p>{explain(lesson,data)}</p></div>
          <button className="reset" onClick={props.onAsk}>问导师 ↗</button>
        </section>
      </section>
      <article className="notebook">
        <div className="lesson-meta">
          <strong>第 0{index+1} 课{complete?' · 已掌握':''}</strong>
          <span>{progress.length===lessons.length?'全部完成':'学习进度'}　{progress.length} / {lessons.length}</span>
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
            '点击选项做预测，再拖动曲线或滑杆验证。':correct?'答对了！'+lesson.explanation:lesson.retry}</p>
        </div>
        <Curve {...props} lesson={lesson} value={value} setValue={setValue}/>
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
