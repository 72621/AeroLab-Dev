import {record} from './journal'
import {DescentScene,DescentTask,useReplay} from './DescentScene'
import {descentChapters,descentQuestions,stops} from './descent'
import * as landing from './descentCues'
import landingTrack from './descent.mp3?inline'
import {remember,type Film} from './records'
import {outcome} from './orbit'
import {Review} from './Review'
import { useEffect, useRef, useState } from 'react'
import { Airfoil } from './Airfoil'
import { Runway } from './Runway'
import { chapters as liftChapters, clock, ease, gate, liftAt, playback, weight } from './lesson'
import { OrbitScene } from './OrbitScene'
import { DockTask, GuessTask, useDock } from './OrbitTask'
import { orbitChapters, orbitQuestions, guessAt, dockAt } from './orbit'
import spaceTrack from './orbit.mp3?inline'
import * as space from './orbitCues'
import * as lift from './cues'
import track from './flight.mp3?inline'
import { Gull } from '../gull/Gull'
import './microflight.css'

type Props={resume:number;hall:()=>void;back:()=>void;lab:()=>void;ask:(prompt:string)=>void;autoStart:boolean;course:Film;swap:(id:Film)=>void;go:(to:"rocket"|"recovery")=>void}
const liftQuestions=[
  '一吨重的飞机为什么能飞起来？','飞机起飞时，推力和升力有什么区别？',
  '气流向下偏转，为什么机翼会获得升力？','机翼上下表面的压力差和升力有什么关系？',
  '为什么空速翻倍，升力会变成四倍？','为什么迎角不能一直增大？',
]
const rates=[1,1.25,1.5,.75]
const playIcon=<svg width="18" height="18" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path d="M4 2L18 10 4 18Z"/></svg>
export function FilmButton({open}:{open:()=>void}){
  return <button className="mf-open" onClick={open}>{playIcon}动画微课 · 飞机为什么能飞？</button>
}

export function FlightLesson({resume,hall,back,lab,ask,autoStart,course,swap,go}:Props){
  const descent=course==='descent'
  const orbit=course==='orbit'
  const replay=useReplay()
  const {cues,duration}=descent?landing:orbit?space:lift
  const chapters=descent?descentChapters:orbit?orbitChapters:liftChapters
  const questions=descent?descentQuestions:orbit?orbitQuestions:liftQuestions
  const gates=descent?stops:orbit?[guessAt,dockAt]:[gate]
  const [answer,choose]=useState(-1)
  const dock=useDock()
  const audio=useRef<HTMLAudioElement>(null)
  const panel=useRef<HTMLDivElement>(null)
  const [playing,setPlaying]=useState(false)
  const [silent,setSilent]=useState(false)
  const [broken,setBroken]=useState(false)
  const [rate,setRate]=useState(1)
  const [t,setT]=useState(0)
  const [speed,setSpeed]=useState(30)
  const dragging=useRef(false)
  function adjust(value:number){
    setSpeed(value)
    if(!dragging.current)record('lift',value)
  }
  const [challenge,setChallenge]=useState(false)
  const now=useRef(0)
  const done=t>=duration
  const active=chapters.filter(c=>t>=cues[c.cue].at).length-1
  const subtitle=cues.filter(c=>t>=c.at).at(-1)!
  const enough=liftAt(speed)>weight
  const id=course
  const awarded=!descent&&challenge&&(orbit?t===dockAt&&!dock.step&&outcome(dock.ship)==='docked':enough)
  useEffect(()=>{
    if(awarded)remember(id,now.current,true)
  },[awarded,id])
  const wind=challenge||t>=gate?speed:15+15*ease(t,50,54)
  const cut=challenge?1:ease(t,21.7,23.4)*(1-ease(t,gate,gate+.8))

  function pause(){
    audio.current?.pause()
    setPlaying(false)
  }
  function position(time:number){
    now.current=time
    remember(id,time)
    setT(time)
    if(audio.current && !broken)audio.current.currentTime=time
  }
  function play(){
    if(descent)replay.start()
    if(now.current>=duration){position(0);setSpeed(30);choose(-1)}
    if(challenge && orbit)dock.reset()
    setChallenge(false)
    setPlaying(true)
    if(!broken && audio.current){
      audio.current.playbackRate=rate
      audio.current.play().catch(error=>{
        if(error.name==='NotAllowedError') setPlaying(false)
        else if(error.name!=='AbortError')setBroken(true)
      })
    }
  }
  function jump(time:number){
    if(descent)replay.start()
    pause()
    dock.reset()
    choose(-1)
    setChallenge(gates.includes(time))
    if(time<=gate)setSpeed(30)
    position(time)
  }
  useEffect(()=>{
    const sound=audio.current!
    if(resume)jump(resume)
    if(autoStart&&!gates.includes(resume))play()
    const save=()=>remember(id,now.current)
    window.addEventListener('pagehide',save)
    function hide(){if(document.hidden)pause()}
    document.addEventListener('visibilitychange',hide)
    return ()=>{save();window.removeEventListener("pagehide",save);sound.pause();document.removeEventListener('visibilitychange',hide)}
  },[])
  useEffect(()=>{
    if(!playing)return
    let id=0, last=performance.now()
    const sound=audio.current!
    function frame(ms:number){
      const next=broken ? now.current+(ms-last)*rate/1000 : sound.ended?duration:sound.currentTime
      if(ms-last>=1000/30 || next>=duration){
        last=ms
        const {time,stop}=playback(now.current,Math.max(now.current,next),gates,duration)
        if(stop){
          pause()
          position(time)
          setChallenge(gates.includes(time))
          return
        }
        if(Math.floor(time)!==Math.floor(now.current))remember(course,time)
        now.current=time
        setT(time)
      }
      id=requestAnimationFrame(frame)
    }
    id=requestAnimationFrame(frame)
    return ()=>cancelAnimationFrame(id)
  },[playing,broken,rate])
  const current=challenge&&course==='lift'?4:active
  const guessing=challenge&&orbit&&t===guessAt
  const docking=challenge&&orbit&&t===dockAt
  return <section className="mf" aria-label="小鸥互动微课">
    <div className="mf-heading">
      <button onClick={back}>‹　学习岛</button>
      <h1>{descent?'火箭为什么能稳稳地降落？':orbit?'没有空气，火箭靠什么飞？':'飞机为什么能飞？'}</h1>
       {descent?<button onClick={()=>go('recovery')}>海上回收 →</button>:orbit?<button onClick={()=>go('rocket')}>火箭工坊 →</button>:<button onClick={lab}>起飞实验台　→</button>}
    </div>
    <div className="mf-layout" ref={panel}>
      <div className="mf-film">
        <audio ref={audio} muted={silent} src={descent?landingTrack:orbit?spaceTrack:track} preload="auto" onError={()=>setBroken(true)}/>
        <div className="mf-scene">
          {descent?<DescentScene t={t} replay={replay} task={challenge}/>:orbit?<OrbitScene t={t} manual={docking?dock.ship:undefined} a={dock.step?.a??0}/>:<>
          {cut<1&&<Runway t={t}/>}
          {cut>0&&<div style={{opacity:cut}}><Airfoil t={t} speed={wind} experiment={challenge}/></div>}
          </>}
          {t===0&&!playing&&<button className="mf-start" onClick={play}>{playIcon} 开始播放</button>}
          {done&&<div className="mf-end">
            {descent?<><strong>接管最后 86 米！</strong>
              <button className="primary" onClick={()=>go('recovery')}>挑战海上回收 →</button>
              <button className="primary" onClick={hall}>查看我的徽章 →</button></>:orbit?<><strong>下一站 · 海上平台</strong>
              <button className="primary" onClick={()=>swap('descent')}>下一课 · 平稳着陆 →</button>
              <div className="mf-presets">
                <button className="primary" onClick={()=>go('rocket')}>挑战发射 →</button>
                <button className="primary" onClick={()=>go('recovery')}>训练回收 →</button>
              </div></>:<>
            <strong>迎角越大，升力就越大吗？</strong>
            <button className="primary" onClick={lab}>去实验台验证 →</button>
            <button className="primary" onClick={()=>swap('orbit')}>下一课 · 真空推进 →</button></>}
            <button onClick={play}>再看一次</button>
          </div>}
        </div>
        <div className="mf-caption">
          <Gull talking={playing} pose={done?'cheer':descent?(challenge?(replay.done&&replay.height===24?'cheer':'think'):'point'):orbit?'space':challenge?(enough?'cheer':'think'):
            (['wave','point','teach','teach','plan','fly'] as const)[current]} className={playing?'mf-talk':''}/>
          <p>{descent&&challenge?(replay.done?(replay.height===60?'燃料提前耗尽，火箭再次加速。试试晚一点反推。':replay.height===10?'剩余距离太短，来不及减速。试试提前反推。':'平稳着陆！这个高度适合本次模拟。再对比另外两种方案吧。'):'选择反推高度，观察橙色火箭和绿色参考火箭的速度与余油。'):guessing?'箱子向左，小鸥会向哪边飘？':docking?'让黄色指针停在绿线处。滑行时速度不变，记得提前反向喷气减速！':challenge?(enough?'升力已经超过重力！准备好了吗？我们回跑道试飞。':'保持机翼和迎角不变，提高空速，让绿色箭头比橙色箭头更长。'):subtitle.text}</p>
        </div>
        <div className="mf-tools">
          <button aria-label={playing?'暂停':done?'重播':'播放'} onClick={playing?pause:play}>{playing?'Ⅱ':done?'↻':playIcon}</button>
          <time>{clock(t)} / {clock(duration)}</time>
          <input type="range" aria-label="微课进度" min="0" max={duration} step=".01" value={t} onChange={e=>jump(e.currentTarget.valueAsNumber)}/>
          <button onClick={()=>{const r=rates[(rates.indexOf(rate)+1)%rates.length];setRate(r);audio.current!.playbackRate=r}} aria-label="播放速度">{rate}×</button>
          <button aria-label={silent?'开启声音':'静音'} disabled={broken} onClick={()=>setSilent(!silent)}>
            <svg className="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9h4l6-5v16l-6-5H3z"/><path d={silent||broken?'M16 9l6 6m0-6l-6 6':'M16 8q4 4 0 8m3-11q7 7 0 14'}/></svg>
          </button>
          {document.fullscreenEnabled&&<button aria-label="切换全屏" onClick={()=>document.fullscreenElement?document.exitFullscreen():panel.current?.requestFullscreen()}>
            <svg className="icon" viewBox="0 0 24 24"><path d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6"/></svg>
          </button>}
        </div>
      </div>
      <aside>
        <div className="mf-label"><span>小鸥飞行课</span><b>{descent?'03 / 回收':orbit?'02 / 推进':'01 / 升力'}</b></div>
        {challenge&&descent?<DescentTask replay={replay} play={play}/>:guessing?<GuessTask answer={answer} choose={value=>{if(answer<0)record('guess',value);choose(value)}} play={play}/>:docking?<DockTask dock={dock} play={play}/>:challenge?<div className="mf-task">
          <h2>你能托起橙机吗？</h2>
          <p>示例机翼 13 m² · 迎角 12°</p>
          <label>空速 <output>{speed} m/s</output>
            <input aria-label="实验空速" type="range" min="15" max="45" value={speed}
              onPointerDown={e=>{dragging.current=true;e.currentTarget.setPointerCapture(e.pointerId)}}
              onLostPointerCapture={e=>{if(dragging.current)record('lift',e.currentTarget.valueAsNumber);dragging.current=false}}
              onChange={e=>adjust(e.target.valueAsNumber)}/>
          </label>
          <div className="mf-presets">{[15,30,40].map(v=><button key={v} aria-pressed={v===speed} onClick={()=>adjust(v)}>{v} m/s</button>)}</div>
          <p role="status">升力达到重力的 <b>{(100*liftAt(speed)/weight).toFixed(1)}%</b></p>
          <button className="primary" onClick={play}>{enough?'看橙机起飞 →':'跳过实验，继续播放'}</button>
          <button onClick={()=>jump(cues[9].at)}>↶ 回看空速对比</button>
        </div>:<>
          <h2>飞行路线</h2>
          <div className="mf-chapters">{chapters.map(({name,cue},i)=>
            <button key={cue} aria-current={current===i?'step':undefined} onClick={()=>{jump(cues[cue].at);play()}}>
              <span>{current===i&&playing?'▶':'0'+(i+1)}</span>{name}<time>{clock(cues[cue].at)}</time>
            </button>)}</div>
          {descent?<button className="mf-practice" onClick={()=>jump(stops[1])}>反推对照实验 ↗</button>:orbit?<div className="mf-presets">
            <button onClick={()=>jump(guessAt)}>猜抛箱方向</button>
            <button onClick={()=>jump(dockAt)}>驾驶飞船</button>
          </div>:<button className="mf-practice" onClick={()=>jump(gate)}>动手调空速 <span>↗</span></button>}
          {orbit?<div className="mf-presets">
            <button onClick={()=>swap('lift')}>‹ 飞机升力</button><button onClick={()=>swap('descent')}>火箭回收 ›</button>
          </div>:<button className="mf-next" onClick={()=>swap('orbit')}>{descent?'‹ 上一课 · 真空推进':'下一课 · 真空推进 →'}</button>}
        </>}
        {awarded&&<b className="cine-earned" role="status">★ 已获得{orbit?'星际领航员':'升力观察员'}徽章</b>}
        {challenge&&course==='lift'&&<Review data={{kind:'lift',speed}}/>}
        {guessing&&answer>=0&&<Review data={{kind:'guess',choice:answer}}/>}
        {docking&&!dock.step&&<Review data={{kind:'dock',ship:dock.ship,last:dock.last,power:dock.power,seconds:dock.seconds}}/>}
        <button className="cine-back" onClick={hall}>★ 科学放映厅 · 我的徽章</button>
        <button className="mf-ask"  onClick={()=>{pause();replay.run(false);if(document.fullscreenElement)void document.exitFullscreen();ask(questions[current])}}>有疑问？问小鸥 ↗</button>
      </aside>
    </div>
  </section>
}
