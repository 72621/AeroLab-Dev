import {TowerFlight} from './gesture/TowerFlight'
import {boardTime} from '../scene/towerTraffic'
import { useEffect, useMemo, useRef, useState } from 'react'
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
  mic: 'M9 5a3 3 0 0 1 6 0v7a3 3 0 0 1-6 0ZM5 11v1a7 7 0 0 0 14 0v-1M12 19v3M8 22h8',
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
  function toggle(id: string) {
    if (enabled) stop()
    else play(id)
    setEnabled(!enabled)
  }
  return {play, stop, toggle, enabled, failed}
}

export function TowerModule({onAsk, ...scene}: SceneProps & {onAsk: () => void}) {
  const wind = scene.mission.headwind
  const rounds = useMemo(() => towerLesson(wind), [wind])
  const [radio, setRadio] = useState(startRadio)
  const [closeUp, setCloseUp] = useState(false)
  const [started, setStarted] = useState(0)
  const [reset, setReset] = useState(0)
  const log = useRef<HTMLDialogElement>(null)
  const playback = useRadioPlayback()
  const {step, sent, choice, error, corrections} = radio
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
  const message = answered ? round.readback : round.call
  const moving = !!started
  const status = cleared?(boarding?'进入跑道':'等待接管'):moving ? ['','滑行中','A 等待点','起飞中','离场中'][stage]
    : ['3 号机位','A 等待点','A 等待点','已离地','已移交'][stage]

  const occupied = stage < 2 || (stage === 2 && moving)
  const runway = cleared?'已放行':occupied ? (stage===2 ? '车辆撤离中' : '车辆作业') : stage===3 && moving ? '橙机占用' : '空闲'

  useEffect(() => {
    if (!started) return
    const timer = window.setTimeout(() => setStarted(0), movementTime[stage])
    return () => window.clearTimeout(timer)
  }, [started, stage])

  function act(action: Parameters<typeof advanceRadio>[1]) {
    const next = advanceRadio(radio, action, rounds, wind)
    if (action.type !== 'pick') {
      playback.stop()
      if (playback.enabled && !next.error) {
        if (action.type==='send') playback.play(clipId(step,'tower',wind), clipId(step,'reply',wind))
        else playback.play(clipId(next.step,'call',wind))
      }
    }
    if (action.type === 'reset') {
      setBranch('choose');board(0)
      setCloseUp(false)
      setReset(n => n + 1)
    }
    if (next.sent.length > stage && next.sent.length!==3) setStarted(performance.now())
    else if (action.type !== 'pick') setStarted(0)
    setRadio(next)
  }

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
        <World {...scene} resetView={reset} tower={{stage:cleared?2:stage, started, closeUp,boarding}}/>
        <div className="hud"><Icon name="radio"/>塔台<em/>118.70 MHz</div>
        <button className="atc-view" aria-pressed={closeUp} onClick={() => setCloseUp(v => !v)}>
          <Icon name="view"/>{closeUp ? '返回席位' : '跑道特写'}
        </button>
        {boarding>0&&<div className="atc-transfer" role="status">晴空 217　·　正在进入驾驶舱</div>}
        <span className="gesture">拖动环视 · 滚轮缩放</span>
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
        <div className="atc-strip">
          <div><small>飞机状态</small><strong>{status}</strong></div>
          <div><small>跑道 02</small><strong className={runway === '空闲' ? 'good' : 'warn'}>{runway}</strong></div>
          <div>{step === 3 ? <><small>离场频率</small><strong>124.30</strong></> :
            <><small>地面风</small><strong>{wind ? '逆风 '+wind+' m/s' : '静风'}</strong></>}</div>
        </div>
        {error ? <div className="atc-call atc-error" role="alert">
          <div><Gull pose="think"/><b>指令未发送</b><span>请重新选择</span></div>
          <p>{error}</p>
        </div> : <div className="atc-call" aria-live="polite">
          <div><Pilot/><b>晴空 217</b><span>{answered ? '飞行员复诵' : '飞行员呼叫'}</span>
            <button aria-label="通话语音" aria-pressed={playback.enabled} title="开启后自动播放双方通话"
              onClick={() => playback.toggle(clipId(step, answered ? 'reply' : 'call', wind))}>
              <Icon name={playback.enabled ? 'speak' : 'mute'}/>语音{playback.enabled?'开':'关'}
            </button>
          </div>
          <p>{message}</p>
          {playback.failed && <small>音频播放失败，请查看文字或重新开启语音。</small>}
        </div>}
        {!answered ? <>
          <fieldset className="atc-choices">
            <legend>{round.task}</legend>
            {round.choices.map((item, i) => <label key={item.text}>
              <input type="radio" name="instruction" checked={choice === i} onChange={() => act({type:'pick', index:i})}/>
              {item.text}
            </label>)}
          </fieldset>
        </> : <div className="atc-answer" role="status">
          <h2><Icon name="check"/>{complete ? '移交完成' : '复诵正确'}</h2>
          <b>你的指令</b><p>{sent[step]}</p>
          <p>{complete ? `完成 4 轮通话，${corrections ? '修正了 '+corrections+' 次指令' : '全部一次答对'}。` : cleared?'选择亲自驾驶或观察自动起飞。':round.result}</p>
        </div>}
        {cleared&&<button className="primary atc-board" onClick={()=>{
          setCloseUp(false)
          if(window.matchMedia('(prefers-reduced-motion: reduce)').matches)setBranch('deck')
          else board(performance.now())
        }}>进入驾驶舱 · 亲自起飞 <Icon name="next"/></button>}
        <div className="buttons">
          <button className="secondary" onClick={() => {playback.stop(); log.current?.showModal()}}><Icon name="log"/>通话记录</button>
          {complete ? <button className="primary" onClick={() => scene.onNavigate('flight')}>进入试飞<Icon name="next"/></button>
            : cleared ? <button className="primary" onClick={()=>{setBranch('auto');setStarted(performance.now())}}>观察自动起飞</button>
            : answered ? <button className="primary" onClick={() => act({type:'next'})}>下一步 · {rounds[step+1].title}<Icon name="next"/></button>
            : <button className="primary" disabled={choice === null} onClick={() => act({type:'send'})}><Icon name="mic"/>发送指令</button>}
        </div>
      </section>
    </div>
    <section className="mentor" inert={!!boarding}>
      <Gull pose={complete ? 'cheer' : error ? 'think' : 'tower'}/>
      <div className="message"><h2>小鸥 · 塔台教练</h2>
        <p>{complete ? '试试把这次的起飞许可和实际试飞做个对照。拿到许可后，飞机还要有足够的升力才能离地。' : round.tip}</p>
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
        </section>)}
      </div>
    </dialog>
  </div>
}
