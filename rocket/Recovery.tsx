import { missions } from '../physics/flight'
import { useEffect, useRef, useState } from 'react'
import { Ocean } from './Ocean'
import { initial, step, pilot, grade, manual, type State } from './landing'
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
    if (location.protocol !== 'file:')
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
const tip = (s: State, done: boolean, auto: boolean) => {
  if (done) {
    if (Math.abs(s.x) > 8) return '落点超出安全区。反推时短按 A 或 D 修正横向漂移，接近中心时提前回正。'
    if (s.fuel === 0) return '燃料提前耗尽。过早减速会延长悬空时间，让火箭消耗更多燃料。'
    if (-s.vy > 3) return '触地时仍然太快。反推需要时间抵消向下的速度，下次提前一点开始减速。'
    if (Math.abs(s.angle) > 8 || Math.abs(s.vx) > 2)
      return '着陆时横移过快或倾角太大。倾斜会把部分推力分给水平方向，落地前要回正。'
    return '速度和姿态都在安全范围内。再试一次，看看能否用更少的燃料落在中心。'
  }
  if (auto) return '控制器持续比较实际速度与目标速度。越接近甲板，目标下降速度越低，同时向中心修正偏移。'
  if (s.fuel <= 0) return '燃料已耗尽，本轮将自由下降。'
  if (s.y > 24) return '先让火箭下降。高度降到 24 m 附近时按住 W 或空格，低速辅助会自动收小推力。'
  return '按住反推减速。A、D 控制倾斜，S 切换微推。观察下降速度，争取低于 3 m/s。'
}
export function Recovery({ back }: { back: () => void }) {
  const [state, draw] = useState(initial)
  const [mode, setMode] = useState<Mode>('manual')
  const [phase, setPhase] = useState<'ready' | 'running' | 'paused' | 'done'>('ready')
  const [scores, save] = useState<Partial<Record<Mode, State>>>({})
  const keys = useRef(new Set<string>())
  const current = useRef(state)
  const sky = useRef<HTMLDivElement>(null)
  const [zoom, setZoom] = useState(1)
  const done = phase === 'done',
    running = phase === 'running',
    paused = phase === 'paused',
    auto = mode === 'auto'
  const result = grade(state)
  function start(next: Mode) {
    keys.current.clear()
    current.current = initial()
    draw(current.current)
    setMode(next)
    setPhase('running')
    sky.current?.scrollIntoView({ block: 'nearest' })
  }
  useEffect(() => {
    const el = sky.current!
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
      while (debt >= 1 / 120 && s.y > 0) {
        const cmd = auto ? pilot(s) : manual(s, held)
        s = step(s, cmd.power, cmd.turn, 1 / 120)
        debt -= 1 / 120
      }
      current.current = s
      draw(s)
      if (s.y <= 0) {
        setPhase('done')
        save((old) => ({ ...old, [mode]: s }))
        return
      }
      id = requestAnimationFrame(frame)
    }
    id = requestAnimationFrame(frame)
    return () => {
      cancelAnimationFrame(id)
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
          <Ocean state={state} zoom={zoom} />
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
        <div className="pad-keys">
          {controls.map(([k, name]) => (
            <button
              key={k}
              disabled={!running || auto}
              className={keys.current.has(k) || (k === 'KeyW' && keys.current.has('Space')) ? 'active' : ''}
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId)
                keys.current.add(k)
              }}
              onPointerUp={() => keys.current.delete(k)}
              onPointerCancel={() => keys.current.delete(k)}
              onLostPointerCapture={() => keys.current.delete(k)}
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
          最后 86 米 · 对准甲板，控制下降速度。偏移 ≤ 8 m、下降 ≤ 3 m/s、横速 ≤ 2 m/s、倾角 ≤ 8° 可完美着陆。
        </p>
        <div className="fuel-line">
          <span>回收燃料　{Math.round(state.fuel)}%</span>
          <progress max={100} value={state.fuel} />
        </div>
        <div className="landing-advice">
          <b>{done ? '着陆复盘' : auto ? '反馈控制' : '什么时候反推？'}</b>
          <p>{tip(state, done, auto)}</p>
        </div>
        <table className="landing-scores">
          <thead>
            <tr>
              <th>同场对照</th>
              <th>耗油</th>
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
                  <td>{v ? Math.round(100 - v.fuel) + '%' : '—'}</td>
                  <td>{v ? Math.abs(v.x).toFixed(1) + ' m' : '—'}</td>
                  <td>{v ? grade(v).score : '—'}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
        {done && scores.manual && scores.auto ? (
          <Debrief human={scores.manual} controller={scores.auto} />
        ) : (
          <small>独立末段训练 · 两种模式使用相同初始条件和独立回收燃料。高度显示按比例压缩。</small>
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
