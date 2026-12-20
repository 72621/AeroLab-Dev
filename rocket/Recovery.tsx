import gull from '../ui/gull.svg'
import { retry, signed, type Launch, type Scores } from './mission'
import { goal } from './sim'
import {record} from '../ui/microflight/journal'
import {Review} from '../ui/microflight/Review'
import type {Ignition} from '../coach/experiment'
import {compareHeight} from '../ui/microflight/records'
import { trial } from './brakeLab'
import { missions } from '../physics/flight'
import { useEffect, useRef, useState } from 'react'
import { Ocean } from './Ocean'
import { initial, step, pilot, grade, landingMetrics, manual, type State } from './landing'
import './recovery.css'
type Mode = 'manual' | 'auto'
const controls = [
  ['KeyA', 'A 左倾'],
  ['KeyW', 'W 反推'],
  ['KeyS', 'S 微推'],
  ['KeyD', 'D 右倾'],
]
const modes: Mode[] = ['manual', 'auto']
function Debrief({ human, controller }: { human: State; controller: State }) {
  const [available, setAvailable] = useState(false)
  const [reply, setReply] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    if (location.protocol !== 'file:' && !location.hostname.endsWith('.github.io'))
      fetch('/api/mentor')
        .then((r) => r.json())
        .then((x) => setAvailable(!!x.enabled))
        .catch(() => {})
  }, [])
  const difference = Math.round(human.fuel) - Math.round(controller.fuel)
  const delta = Math.abs(human.x) - Math.abs(controller.x)
  async function review() {
    setBusy(true)
    const details = (s: State) =>
      [
        grade(s).label,
        '耗油' + Math.round(100 - s.fuel) + '%',
        '偏移' + Math.abs(s.x).toFixed(1) + 'm',
        '触地下降速度' + (-s.vy).toFixed(1) + 'm/s',
        '倾角' + s.angle.toFixed(1) + '°',
      ].join('，')
    const question =
      '科普讲解。虚拟海上回收小游戏，相同初始条件，手动模式' +
      details(human) +
      '。自动模式' +
      details(controller) +
      '。根据这些数据解释差距，给玩家一个下一轮可验证的建议。不要假设未测量的操作，不要提供现实操作指导。限90字。'
    try {
      const r = await fetch('/api/mentor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question, mission: missions[0].id, design: missions[0].initial }),
        signal: AbortSignal.timeout(17000),
      })
      const data = await r.json()
      setReply(r.ok && data.text ? data.text : '在线导师暂时不可用，请参考本地对照。')
    } catch {
      setReply('在线导师暂时不可用，请参考本地对照。')
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="return-summary">
      与自动模式相比，手动
      {difference === 0
        ? '耗油相同'
        : (difference > 0 ? '少耗油' : '多耗油') + Math.abs(difference) + ' 个百分点'}
      ，
      {Math.abs(delta) < 0.05
        ? '落点偏移相近'
        : (delta > 0 ? '偏离中心多 ' : '偏离中心少 ') + Math.abs(delta).toFixed(1) + ' m'}
      。
      {available && (
        <button className="return-link" disabled={busy} onClick={review}>
          {busy ? '正在分析…' : '发送两次成绩给在线导师复盘'}
        </button>
      )}
      {reply && <p>{reply}</p>}
    </div>
  )
}
const experiments = [60, 24, 10].map(trial)
function BrakeLab() {
  const [pick, choose] = useState<number>()
  const [tested, setTested] = useState(false)
  const run = tested && experiments.find((v) => v.height === pick)
  return (
    <div className="landing-advice brake-lab">
      <b>反推越早，落地就越轻吗？</b>
      <p>从同一高度下落，只改变开始按住反推的时机。猜一猜，哪个方案落地最慢？</p>
      <div>
        {experiments.map((e) => (
          <button key={e.height} aria-pressed={pick === e.height} onClick={() => { choose(e.height); setTested(false) }}>
            {e.height} m
          </button>
        ))}
      </div>
      <button disabled={!pick} onClick={() => { if (pick) { compareHeight(pick); setTested(true) } }}>验证预测</button>
      {run ? (
        <>
          <p>触地速度 · {experiments.map(e => e.height + ' m → ' + e.impact.toFixed(1) + ' m/s').join(' ｜ ')}</p>
        <>
          <strong>
            {run.label} · 触地 {run.impact.toFixed(1)} m/s · 耗油 {Math.round(run.spent)}%
          </strong>
          <p>
            {run.emptyAt > 0
              ? '太早减速，火箭要用更长时间对抗重力。离甲板还有 ' +
                run.emptyAt.toFixed(1) +
                ' m 就耗尽了燃料，随后又加速下落。'
              : run.impact > 3
                ? '开始反推时还在以 ' +
                  run.entry.toFixed(1) +
                  ' m/s 下落。推力能改变加速度，速度却需要时间才能降下来。剩下的高度太短了。'
                : '反推让合力朝上，火箭仍在下落，但下降速度从 ' +
                  run.entry.toFixed(1) +
                  ' 降到 ' +
                  run.impact.toFixed(1) +
                  ' m/s。低速辅助随后减小推力，避免反向升空。'}
          </p>
          <Review data={{kind:'brake',height:run.height}}/>
        </>
        </>
      ) : (
        <p>选择高度查看模拟结果。三次试验都不左右转向。</p>
      )}
    </div>
  )
}
const tip = (s: State, done: boolean, auto: boolean, first: number | null) => {
  if (done) {
    if (first === null)
      return (
        '本次没有反推。重力让火箭加速下落，触地时速度达到 ' +
        (-s.vy).toFixed(1) +
        ' m/s。试试在 24 m 按住空格，比较触地速度。'
      )
    if (Math.abs(s.x) > 8) return '落点超出安全区。反推时短按 A 或 D 修正横向漂移，接近中心时提前回正。'
    if (s.fuel <= 1e-6 && -s.vy > 3) return '燃料提前耗尽。过早减速会延长悬空时间，让火箭消耗更多燃料。下轮稍晚开始反推。'
    if (-s.vy > 3) return '触地时仍然太快。反推需要时间抵消向下的速度，下次提前一点开始减速。'
    if (Math.abs(s.angle) > 8 || Math.abs(s.vx) > 2)
      return '着陆时横移过快或倾角太大。倾斜会把部分推力分给水平方向，落地前要回正。'
    return (
      '从 ' +
      first.toFixed(1) +
      ' m 开始反推，触地下降速度为 ' +
      (-s.vy).toFixed(1) +
      ' m/s。低速时减小推力，让向上的力与重力接近平衡，就能保持缓降。'
    )
  }
  if (auto) return '控制器持续比较实际速度与目标速度。越接近甲板，目标下降速度越低，同时向中心修正偏移。'
  if (s.fuel <= 0) return '燃料已耗尽，本轮将自由下降。'
  if (Math.abs(s.angle) > 5 && s.power > 0)
    return '倾斜让推力的一部分转向水平方向。它能修正偏移，也会削弱竖直方向的减速效果。'
  if (Math.abs(s.power - 0.28) < 0.001) return '微推抵消部分重力。比较推力、阻尼和重力的合力，判断下降速度会怎样变化。'
  if (s.power > 0)
    return -s.vy > 2
      ? '反推使合力向上，火箭仍向下运动，下降速度正在减小。重力一直存在，松开反推后速度会再次增大。'
      : '低速辅助正在减小反推，使合力接近零。加速度接近零时，火箭会保持当前速度缓慢下降。'
  if (s.y > 24) return '先让火箭下降。高度降到 24 m 附近时按住 W 或空格，低速辅助会自动收小推力。'
  return '按住反推减速。A、D 控制倾斜，S 切换微推。观察下降速度，争取低于 3 m/s。'
}
export function Recovery({ back, launch, scores, save, journey }: {
  back: () => void
  journey?: {
    entry: State
    auto: boolean
    record: (s: State, manual: boolean, trace: State[]) => void
    recap: React.ReactNode
    review: () => void
  }
  launch?: Launch
  scores: Scores
  save: React.Dispatch<React.SetStateAction<Scores>>
}) {
  const [state, draw] = useState(() => journey?.entry ?? initial())
  const [mode, setMode] = useState<Mode>(journey?.auto ? 'auto' : 'manual')
  const [phase, setPhase] = useState<'ready' | 'running' | 'paused' | 'done'>(journey ? 'running' : 'ready')
  const touches = useRef(new Map<number, string>())
  function release(e: React.PointerEvent) {
    touches.current.delete(e.pointerId)
  }
  const keys = useRef(new Set<string>())
  const current = useRef(state)
  const first = useRef<Ignition | null>(null)
  const trace=useRef([state])
  const sky = useRef<HTMLDivElement>(null)
  const [zoom, setZoom] = useState(1)
  const done = phase === 'done',
    running = phase === 'running',
    paused = phase === 'paused',
    auto = mode === 'auto'
  const result = grade(state)
  function start(next: Mode) {
    save(old => retry(old, next))
    touches.current.clear()
    keys.current.clear()
    first.current = null
    current.current = journey?.entry ?? initial()
    trace.current=[current.current]
    draw(current.current)
    setMode(next)
    setPhase('running')
    sky.current?.parentElement?.scrollIntoView({ block: 'nearest' })
  }
  useEffect(() => {
    const el = sky.current!
    if (journey) el.parentElement?.scrollIntoView({ block: 'start' })
    const wheel = (e: WheelEvent) => {
      e.preventDefault()
      setZoom((v) => Math.max(0.8, Math.min(1.16, v * Math.exp(-e.deltaY * 0.001))))
    }
    el.addEventListener('wheel', wheel, { passive: false })
    return () => el.removeEventListener('wheel', wheel)
  }, [])
  useEffect(() => {
    if (!running) return
    const held = keys.current
    const down = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        setPhase('paused')
        return
      }
      if (auto || e.ctrlKey || e.metaKey || e.altKey || document.querySelector('dialog[open]')) return
      if (e.code === 'Space' || controls.some(([key]) => key === e.code)) {
        e.preventDefault()
        held.add(e.code)
      }
    }
    const up = (e: KeyboardEvent) => held.delete(e.code)
    const stop = () => setPhase('paused')
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    window.addEventListener('blur', stop)
    let id = 0,
      last = performance.now(),
      debt = 0
    function frame(now: number) {
      if (document.querySelector('dialog[open]')) {
        stop()
        return
      }
      debt += Math.min(0.1, (now - last) / 1000)
      last = now
      let s = current.current
      const input = new Set([...held, ...touches.current.values()])
      while (debt >= 1 / 120 && s.y > 0) {
        const cmd = auto ? pilot(s) : manual(s, input)
        if(!first.current&&cmd.power>0&&s.fuel>1e-6)first.current={height:s.y,speed:-s.vy}
        s = step(s, cmd.power, cmd.turn, 1 / 120)
        if(journey)trace.current.push(s)
        debt -= 1 / 120
      }
      current.current = s
      draw(s)
      if (s.y <= 0) {
        if(!auto){
          const label=grade(s).label
          record('landing',label==='完美着陆'?2:label==='硬着陆'?1:0)
        }
        setPhase('done')
        journey?.record(s, !auto, trace.current)
        save((old) => ({ ...old, [mode]: s }))
        return
      }
      id = requestAnimationFrame(frame)
    }
    id = requestAnimationFrame(frame)
    return () => {
      cancelAnimationFrame(id)
      touches.current.clear()
      held.clear()
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      window.removeEventListener('blur', stop)
    }
  }, [running, mode, auto])
  return (
    <div className="layout return-game">
      <section className="viewer">
        <div className="return-sky" ref={sky}>
          <Ocean connected={!!journey} state={state} zoom={zoom} />
          <div className="return-hud">
            {[
              ['高度', state.y.toFixed(1) + ' m'],
              ['下降速度', (-state.vy).toFixed(1) + ' m/s'],
              ['水平偏移', state.x.toFixed(1) + ' m'],
              ['倾角', state.angle.toFixed(1) + '°'],
            ].map(([k, v]) => (
              <div key={k}>
                <small>{k}</small>
                <b>{v}</b>
              </div>
            ))}
          </div>
          {(done || paused) && (
            <div className="return-outcome" role="status">
              {done ? result.label + ' · ' + result.score + ' 分' : '已暂停'}
            </div>
          )}
          <div className="return-badge">
            {phase === 'ready'
              ? '海上平台 01'
              : (auto ? '自动回收' : '手动回收') + ' · ' + state.t.toFixed(1) + ' s'}
          </div>
          {running && !auto && state.y <= 24 && state.fuel > 0 && (
            <div className="return-cue">{state.power > 0 ? '正在反推' : '按住反推'}</div>
          )}
          {running && (
            <button className="return-stop" onClick={() => setPhase('paused')}>
              暂停
            </button>
          )}
          {paused && (
            <button className="return-stop" onClick={() => setPhase('running')}>
              继续
            </button>
          )}
        </div>
        {running && !auto && <div className="space-stick">
          <button aria-label="左右拖动控制倾角" onPointerDown={e=>{
            e.currentTarget.setPointerCapture(e.pointerId)
            touches.current.set(e.pointerId,'')
          }} onPointerMove={e=>{
            if(!e.currentTarget.hasPointerCapture(e.pointerId))return
            const box=e.currentTarget.getBoundingClientRect()
            const offset=(e.clientX-box.left)/box.width-0.5
            touches.current.set(e.pointerId,Math.abs(offset)<0.08?'':offset<0?'KeyA':'KeyD')
          }} onPointerCancel={release} onPointerUp={release} onLostPointerCapture={release}>
            ← 左倾　{state.angle.toFixed(0)}°　右倾 →
          </button>
        </div>}
        <div className="pad-keys">
          {controls.map(([k, name]) => (
            <button
              key={k}
              disabled={!running || auto}
              className={Array.from(touches.current.values()).includes(k) || keys.current.has(k) || (k === 'KeyW' && keys.current.has('Space')) ? 'active' : ''}
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId)
                touches.current.set(e.pointerId, k)
              }}
              onPointerUp={release}
              onPointerCancel={release}
              onLostPointerCapture={release}
              onContextMenu={(e) => e.preventDefault()}
            >
              {name}
            </button>
          ))}
        </div>
      </section>
      <section className="panel">
        <div className="heading">
          <h1>海上回收</h1>
          <button className="reset" onClick={back}>
            ← 火箭工坊
          </button>
        </div>
        <p className="target">
          {journey ? '一级接管 · 继承返回速度、偏移与余油' : '独立 86 米末段 · 独立燃料'} · 缩放重力与线性阻尼 · 对准甲板，控制下降速度。偏移 ≤ 8 m、下降 ≤ 3 m/s、横速 ≤ 2 m/s、倾角 ≤ 8° 可完美着陆。
        </p>
        <div className="fuel-line">
          <span>回收燃料　{Math.round(state.fuel)}%</span>
          <progress max={100} value={state.fuel} />
        </div>
        {phase === 'ready' ? (
          <BrakeLab />
        ) : (
          <>
            <div className="landing-advice">
              <img src={gull} width="30" alt="小鸥" style={{verticalAlign:'middle',marginRight:8}}/>
              <b>小鸥 · {done ? '着陆复盘' : auto ? '反馈控制' : '什么时候反推？'}</b>
              {done && <div className="limit-grid">
                {landingMetrics(state).map(([name, value, ideal, hard, unit]) => (
                  <div key={name} className={value > ideal ? 'rk-no' : 'rk-ok'}>
                    {name} {value.toFixed(2)} {unit} · {value > hard ? '超出硬着陆上限' : value > ideal ? '超出完美范围' : '达标'}（≤ {ideal} / {hard}）
                  </div>
                ))}
                <small>按绝对值判定，括号内依次为完美、硬着陆上限。最差一项与余油影响得分。</small>
              </div>}
              <p>{tip(state, done, auto, first.current?.height??null)}</p>
            {done&&<Review data={{kind:'landing',auto,state,first:first.current}}/>}
            {done&&!journey&&<button className="return-link" onClick={()=>{current.current=initial();draw(current.current);setMode('manual');setPhase('ready')}}>回看反推实验 →</button>}
            </div>
          </>
        )}
        <div className="mission-report">
            <strong>本轮任务报告</strong>
            {journey && done && journey.recap}
            <table className="landing-scores">
              <caption>{journey ? '一级末段 · 同一返回条件' : launch ? '发射 ' + Math.round(launch.peak) + ' m · ' + (launch.peak >= goal ? '达标' : '未达标') : '未进行发射'}</caption>
              <thead>
                <tr>
                  <th>同场对照</th>
                  <th>{journey?'末段耗油':'耗油'}</th>
                  <th>偏移</th>
                  <th>得分</th>
                </tr>
              </thead>
              <tbody>
                {modes.map((k) => {
                  const v = scores[k]
                  return (
                    <tr key={k}>
                      <th>{k === 'auto' ? '自动' : '手动'}</th>
                      <td>{v ? Math.round((journey?.entry.fuel ?? 100) - v.fuel) + '%' : '—'}</td>
                      <td>{v ? Math.abs(v.x).toFixed(1) + ' m' : '—'}</td>
                      <td>{v ? grade(v).score : '—'}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
            {scores.manual && scores.auto && <b>手动 − 自动 {signed(grade(scores.manual).score - grade(scores.auto).score)} 分</b>}
        </div>
        {done && journey && <button className="secondary" onClick={journey.review}>查看双轨回放</button>}
        {done && scores.manual && scores.auto ? (
          <Debrief human={scores.manual} controller={scores.auto} />
        ) : (
          <small>{journey ? '从 86 m 检查点重试。耗油按末段容量折算。' : '独立末段训练 · 两种模式使用相同初始条件和独立回收燃料。高度显示按比例压缩。'}</small>
        )}
        <div className="buttons">
          <button className="secondary" onClick={() => start('auto')}>
            自动演示
          </button>
          <button className="primary" onClick={() => start('manual')}>
            {phase === 'ready' ? '手动回收' : '重新挑战'}
          </button>
        </div>
      </section>
    </div>
  )
}
