import { useState } from 'react'
import type { Flight, Mission, Sample } from '../shared/types'

type TowerModuleProps = {
  mission: Mission
  flight: Flight
  current: Sample
  onNavigate: (mode: 'workshop' | 'flight') => void
}
type DialogueLine = { role: 'tower' | 'pilot'; text: string }
type Phase = { title: string; short: string; lines: DialogueLine[] }

const phases: Phase[] = [
  { title: '滑行', short: '地面协调', lines: [
    { role: 'pilot', text: 'AeroLab 地面，橙机，停机位请求滑行，目的地 02 号跑道。' },
    { role: 'tower', text: '橙机，沿 A 滑行道至 02 号跑道，等待线外等待。' },
    { role: 'pilot', text: '沿 A 滑行道至 02 号跑道，等待线外等待，橙机。' }
  ] },
  { title: '起飞', short: '跑道放行', lines: [
    { role: 'pilot', text: 'AeroLab 塔台，橙机，02 号跑道等待，准备起飞。' },
    { role: 'tower', text: '橙机，02 号跑道，风向与风速以现场通报为准，准许起飞。' },
    { role: 'pilot', text: '准许起飞，02 号跑道，橙机。' }
  ] },
  { title: '离场', short: '移交管制', lines: [
    { role: 'tower', text: '橙机，离地后保持跑道航向，爬升至 300 米，联系离场管制。' },
    { role: 'pilot', text: '保持跑道航向，爬升 300 米，联系离场管制，橙机。' },
    { role: 'tower', text: '橙机，复诵正确，保持监听，祝飞行顺利。' }
  ] }
]

export function TowerModule({ mission, flight, current, onNavigate }: TowerModuleProps) {
  const [phase, setPhase] = useState(0)
  const [lineIndex, setLineIndex] = useState(0)
  const step = phases[phase]
  const complete = lineIndex >= step.lines.length
  const status = flight.liftoff === null ? '待放行' : current.height > .1 ? '空中监视' : '滑跑中'
  function selectPhase(index: number) { setPhase(index); setLineIndex(0) }
  function advanceDialogue() { if (!complete) setLineIndex(value => Math.min(value + 1, step.lines.length)) }
  return <div className="tower-module">
    <div className="tower-panel-head">
      <div><span className="tower-kicker">AEROLAB TOWER</span><h2>塔台席位</h2><p>空地通信控制室 · 118.70 MHz</p></div>
      <span className="tower-online"><i/>在线</span>
    </div>
    <div className="tower-kpis">
      <div><small>当前呼号</small><strong>橙机</strong></div>
      <div><small>跑道</small><strong>02</strong></div>
      <div><small>高度</small><strong>{current.height.toFixed(1)} m</strong></div>
      <div><small>状态</small><strong>{status}</strong></div>
    </div>
    <div className="tower-airspace"><span>当前空域</span><b>空域清空</b><small>{mission.headwind ? `逆风 ${mission.headwind} m/s` : '静风 · 能见度良好'}</small></div>
    <div className="tower-section-title"><h3>标准通话流程</h3><span>按阶段演练</span></div>
    <div className="tower-steps" aria-label="空地通信流程">
      {['呼叫识别','许可限制','复诵确认','持续监视'].map((label,index)=><div key={label} className={index<3?'active':''}><b>{index+1}</b><span>{label}</span></div>)}
    </div>
    <section className="radio-card">
      <div className="radio-card-head"><div><span>无线电记录</span><strong>{step.title} · {step.short}</strong></div><em>{complete?'已完成':lineIndex?'通话中':'待发送'}</em></div>
      <div className="radio-transcript">
        {!lineIndex&&<p className="radio-empty">点击下方按钮，逐句播放塔台与飞行员的双向通话。</p>}
        {step.lines.slice(0,lineIndex).map((line,index)=><p className={'radio-line '+line.role} key={index}><b>{line.role==='tower'?'塔台':'飞行员'}</b><span>{line.text}</span></p>)}
      </div>
      <button className="radio-next" onClick={complete?()=>setLineIndex(0):advanceDialogue}>{complete?'重播本阶段':'播放下一句'}</button>
    </section>
    <div className="tower-phase-buttons">{phases.map((item,index)=><button key={item.title} className={index===phase?'selected':''} onClick={()=>selectPhase(index)}><b>{item.title}</b><small>{item.short}</small></button>)}</div>
    <div className="tower-briefing"><span>飞行简报</span><strong>跑道 200 m · 障碍 {mission.obstacle} m · 功率上限 {mission.powerCap} kW</strong><small>塔台负责间隔与许可，飞行员负责操纵和报告。关键指令必须完整复诵。</small></div>
    <div className="buttons"><button className="secondary" onClick={()=>onNavigate('workshop')}>调整飞机</button><button className="primary" onClick={()=>onNavigate('flight')}>进入试飞<svg className="icon" aria-hidden="true" viewBox="0 0 24 24"><path d="M2 15l8-5V4a2 2 0 0 1 4 0v6l8 5v2l-8-2v4l3 2v1l-5-1-5 1v-1l3-2v-4l-8 2z"/></svg></button></div>
  </div>
}
