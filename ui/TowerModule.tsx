import {TowerFlight} from './gesture/TowerFlight'
import {boardTime} from '../scene/towerTraffic'
import { useEffect, useMemo, useRef, useState } from 'react'
import { TowerDiagram } from './TowerDiagram'
import { World } from '../scene/World'
import type { SceneProps } from '../shared/types'
import { Gull } from './gull/Gull'
import { advanceRadio, clipId, startRadio, towerLesson } from './towerLesson'
import { movementTime } from '../scene/towerTraffic'
import './tower.css'

const icons = {
  reset: 'M3 4v6h6M3 10a9 9 0 1 1 1 8',
  radio: 'M12 15a3 3 0 1 0 0-6 3 3 0 1 0 0 6ZM7 7q-4 5 0 10M17 7q4 5 0 10M4 4q-7 8 0 16M20 4q7 8 0 16',
  mute: 'M4 9h4l5-5v16l-5-5H4ZM16 9l6 6m0-6-6 6',
  speak: 'M4 9h4l5-5v16l-5-5H4ZM16 8q4 4 0 8M19 5q7 7 0 14',
  replay: 'M5 8a8 8 0 1 1-1 7M5 3v6h6M10 9l5 3-5 3z',
  log: 'M5 3h14v18H5zM9 8h6m-6 4h6m-6 4h4',
  next: 'M4 12h16m-6-6 6 6-6 6',
  check: 'm4 12 5 5 11-11',
  view: 'M8 4H4v4m12-4h4v4M4 16v4h4m12-4v4h-4M9 12a3 3 0 1 0 6 0 3 3 0 1 0-6 0'
}
function Icon({name}: {name: keyof typeof icons}) {
  return <svg aria-hidden="true" className="icon" viewBox="0 0 24 24"><path d={icons[name]}/></svg>
}

function Pilot() {
  return <svg aria-hidden="true" className="atc-pilot" viewBox="0 0 28 28" shapeRendering="crispEdges">
    <path fill="#173550" d="M6 4h3V2h10v2h3v6h2v9h-4v3h3v2h2v4H3v-4h2v-2h3v-3H4v-9h2z"/>
    <path fill="#387599" d="M7 5h3V3h8v2h3v3H7z"/>
    <path fill="#ffcc55" d="M10 5h8v1h-3v1h-2V6h-3zM5 12h2v5H5zm16 0h2v5h-2z"/>
    <path fill="#ffc58b" d="M8 11h12v6h-2v3h-8v-3H8z"/>
    <path fill="#173550" d="M10 12h2v3h-2zm6 0h2v3h-2zm-2 5h7v1h-7v1h-2v-2z"/>
    <path fill="#fff8dd" d="M10 22h8l-4 5z"/>
    <path fill="#ff823c" d="M6 23h4l3 5H5v-3h1zm12 0h4v2h1v3h-8z"/>
  </svg>
}

// 与小鸥导览一样内联到单文件。只在用户启用语音或点播记录时发声。
const clips = import.meta.glob<string>('./radio/*.mp3', {query:'?inline', import:'default', eager:true})

function useRadioPlayback() {
  const current = useRef<HTMLAudioElement | null>(null)
  const [enabled, setEnabled] = useState(false)
  const [failed, setFailed] = useState(false)
  function stop() {
    const track = current.current
    if (!track) return
    track.onended = null
    track.pause()
    current.current = null
  }
  useEffect(() => stop, [])
  function play(...ids: string[]) {
    stop()
    setFailed(false)
    const track = new Audio()
    current.current = track
    function playNext() {
      const id = ids.shift()
      if (!id) return stop()
      track.src = clips['./radio/'+id+'.mp3']
      track.playbackRate = 1.12
      track.play().catch(() => {
        if (current.current !== track) return
        stop()
        setFailed(true)
        setEnabled(false)
      })
    }
    track.onended = playNext
    playNext()
  }
  function toggle(...ids: string[]) {
    if (enabled) stop()
    else play(...ids)
    setEnabled(!enabled)
  }
  return {play, stop, toggle, enabled, failed}
}

export function TowerModule({onAsk, practice, onPractice, ...scene}: SceneProps & {
  onAsk: () => void; practice:boolean; onPractice:(active:boolean)=>void
}) {
  const wind = scene.mission.headwind
  const rounds = useMemo(() => towerLesson(wind), [wind])
  const [radio, setRadio] = useState(startRadio)
  const [closeUp, setCloseUp] = useState(false)
  const [started, setStarted] = useState(0)
  const [reset, setReset] = useState(0)
  const log = useRef<HTMLDialogElement>(null)
  const playback = useRadioPlayback()
  const {step, sent, error} = radio
  const [branch,setBranch]=useState<'choose'|'auto'|'deck'|'returned'>('choose')
  const [demo,setDemo]=useState(false)
  const [boarding,board]=useState(0)
  const cleared=sent.length===3&&step===2&&branch==='choose'
  useEffect(()=>{
    if(!boarding)return
    const timer=setTimeout(()=>{board(0);setBranch('deck')},boardTime)
    return ()=>clearTimeout(timer)
  },[boarding])
  const stage = sent.length
  const answered = stage > step
  const complete = stage === rounds.length
  const round = rounds[step]
  const [hint, setHint] = useState(false)
  const focus = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    if (!started) return
    const timer = window.setTimeout(() => setStarted(0), movementTime[stage])
    return () => window.clearTimeout(timer)
  }, [started, stage])

  const exchangeClips = [clipId(step,'tower',wind), clipId(step,'reply',wind)]
  function replay() {
    setStarted(performance.now())
    if (playback.enabled) playback.play(...exchangeClips)
  }

  function act(action: Parameters<typeof advanceRadio>[1]) {
    const next = advanceRadio(radio, action, rounds)
    if (action.type !== 'reset' && next === radio) return
    playback.stop()
    setHint(false)
    if (next.sent.length > stage) replay()
    else if (!next.error) {
      setStarted(0)
      if (playback.enabled) playback.play(clipId(next.step,'call',wind))
    }
    if (action.type === 'reset') {
      setBranch('choose');board(0)
      setCloseUp(false)
      setReset(n => n + 1)
    }
    setRadio(next)
    if (!next.error) requestAnimationFrame(()=>focus.current?.focus({preventScroll:true}))
  }

  if(practice)return <TowerFlight key="practice" practice wind={wind} area={scene.design.area} exit={()=>onPractice(false)}/>
  if(demo)return <TowerFlight demo wind={wind} area={scene.design.area} exit={()=>setDemo(false)}/>
  if(branch==='deck')return <TowerFlight wind={wind} area={scene.design.area} exit={airborne=>{
    window.scrollTo(0,0)
    if(airborne==='landed')act({type:'reset'})
    else if(airborne){setBranch('returned');act({type:'next'})}
    else setBranch('choose')
  }}/>
  return <div className={'atc'+(boarding?' boarding':'')}>
    <div className="layout">
      <section className="viewer" aria-label="晴空岛塔台控制室">
        <World {...scene} resetView={reset} tower={{stage:cleared?2:stage, started:cleared?0:started, closeUp,boarding}}/>
        <div className="hud"><Icon name="radio"/>塔台<em/>118.70 MHz</div>
        <button className="atc-view" aria-pressed={closeUp} onClick={() => setCloseUp(v => !v)}>
          <Icon name="view"/>{closeUp ? '返回席位' : '跑道特写'}
        </button>
        {boarding>0&&<div className="atc-transfer" role="status">晴空 217　·　正在进入驾驶舱</div>}
        <button className="atc-practice" disabled={!!boarding}
          onClick={()=>{playback.stop();onPractice(true)}}>手势驾驶 ↗</button>
      </section>
      <section className="panel" aria-label="塔台指挥演练" inert={!!boarding}>
        <div className="heading">
          <h1>塔台指挥</h1>
          <button className="reset" onClick={()=>{playback.stop();setDemo(true)}}>▶ 45 秒演示</button>
          <button className="reset" onClick={() => act({type:'reset'})}><Icon name="reset"/>重置</button>
        </div>
        <ol className="atc-progress" aria-label="放行流程">
          {rounds.map((item, i) => <li key={item.title} className={i < stage ? 'done' : ''}
            aria-current={step === i && !answered ? 'step' : undefined}>
            <b>{i < stage ? <Icon name="check"/> : i + 1}</b>{item.title}
          </li>)}
        </ol>
        <TowerDiagram step={step} stage={cleared?2:stage} wind={wind} started={cleared?0:started}/>
        <div className="atc-call" aria-live="polite">
          <div><Pilot/><b>晴空 217</b><span>{answered ? '通话回顾' : '飞行员呼叫'}</span>
            <button aria-label="通话语音" aria-pressed={playback.enabled} title="开启后自动播放双方通话"
              onClick={() => playback.toggle(...(answered ? exchangeClips : [clipId(step,'call',wind)]))}>
              <Icon name={playback.enabled ? 'speak' : 'mute'}/>语音{playback.enabled?'开':'关'}
            </button>
          </div>
          {answered ? <div className="atc-lines">
            <p><b>塔台</b>{sent[step]}</p>
            <p><b>飞行员</b>{round.readback}</p>
          </div> : <p>{round.call}</p>}
          {playback.failed && <small>音频播放失败，请看文字或重新开启语音。</small>}
        </div>
        {answered ? <div className="atc-answer">
          <h2 tabIndex={-1} ref={focus}><Icon name="check"/>{round.why}</h2>
          <p>{round.explanation}</p>
        </div> : <div className="atc-question">
          <h2 tabIndex={-1} ref={focus}>{round.task}</h2>
          <div className="atc-choices">
            {round.choices.map((item, i) =>
              <button key={item.label} className="secondary" disabled={!!error && error===item.error}
                onClick={() => act({type:'choose', index:i})}>{item.label}</button>)}
          </div>
          <div className={'atc-note'+(error && !hint?' atc-error':'')} aria-live="polite">
            {hint ? round.clue : error || '选一个动作，塔台会自动发出对应的指令。'}
          </div>
        </div>}
        {cleared&&<button className="primary atc-board" onClick={()=>{
          setCloseUp(false)
          if(window.matchMedia('(prefers-reduced-motion: reduce)').matches)setBranch('deck')
          else board(performance.now())
        }}>进入驾驶舱 · 亲自起飞 <Icon name="next"/></button>}
        <div className="buttons">
          <button className="atc-log" onClick={() => {playback.stop(); log.current?.showModal()}}><Icon name="log"/>通话记录</button>
          {answered ? <>
            <button className="atc-log" onClick={replay}><Icon name="replay"/>重播</button>
            {complete ? <button className="primary" onClick={() => scene.onNavigate('flight')}>去试飞<Icon name="next"/></button>
              : cleared ? <button className="primary" onClick={()=>{setBranch("auto");setStarted(performance.now())}}>观察自动起飞</button> : <button className="primary" onClick={() => act({type:'next'})}>下一步<Icon name="next"/></button>}
          </> : <button className="atc-help" aria-expanded={hint} onClick={() => setHint(!hint)}>
            <Gull pose={error?'think':'teach'}/>{hint?'收起提示':'小鸥提示'}
          </button>}
        </div>
      </section>
    </div>
    <section className="mentor" inert={!!boarding}>
      <Gull pose={complete ? 'cheer' : error ? 'think' : 'tower'}/>
      <div className="message"><h2>小鸥 · 塔台教练</h2>
        <p>{complete ? '四步全部完成！点开通话记录可以回顾每一步的原理。也可以去试飞，看看你的飞机能否在跑道尽头前飞起来。'
          : answered ? '点“重播”可以再看一次窗外的变化。打开语音后，还能听塔台发出指令、飞行员复诵。' : [
            '“晴空 217”是这架飞机的呼号，就像它在电台里的名字。哪怕很多飞机同时听着，也知道塔台在叫谁。',
            '检查车会寻找跑道上的碎石和掉落的零件。飞机高速滑跑时，小小的碎片也可能损伤轮胎或发动机。',
            '飞机迎着风起飞时，即使地面速度相同，流过机翼的空气也会更快。试试在风洞里改变风速。',
            '把无线电想成收音机。只有调到相同的频道，飞行员和管制员才能听见彼此。'
          ][step]}</p>
      </div>
      <div className="mentor-actions">
        <button className="secondary" onClick={() => {playback.stop(); onAsk()}}>问导师</button>
        <button className="contrast" onClick={() => scene.onNavigate('workshop')}>调整飞机<Icon name="next"/></button>
      </div>
    </section>
    <dialog ref={log} aria-label="通话记录" className="atc-history" onClose={playback.stop}
      onClick={e => {if (e.target === log.current) log.current.close()}}>
      <div className="dialog-body">
        <div className="heading"><h2>通话记录 · 118.70 MHz</h2><button className="close" aria-label="关闭通话记录" onClick={() => log.current?.close()}>×</button></div>
        {rounds.slice(0, step+1).map((item, i) => <section key={item.title}>
          <h3>{i+1} · {item.title}</h3>
          {(sent[i] ? [item.call, sent[i], item.readback] : [item.call]).map((text,j) =>
            <p key={j}><b>{j === 1 ? '塔台' : '飞行员'}</b>{text}
              <button aria-label={'收听'+item.title+['呼叫','指令','复诵'][j]}
                onClick={() => playback.play(clipId(i, (['call','tower','reply'] as const)[j], wind))}><Icon name="speak"/></button>
            </p>)}
          {sent[i] && <div className="atc-recap"><b>{item.why}</b>{item.explanation}</div>}
        </section>)}
        <small>晴空岛教学演练 · 频率和通话为模拟示例</small>
      </div>
    </dialog>
  </div>
}
