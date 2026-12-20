import { useEffect, useMemo, useRef, useState } from 'react'
import gull from '../ui/gull.svg'
import { missions } from '../physics/flight'
import { Recovery } from './Recovery'
import { SpaceScene, PartDetail, facts, parts } from './SpaceScene'
import { clamp, dt, fly, landingAt, landingTrace, liftoff, standard, type Plan, type Point } from './voyage'
import { grade, type State } from './landing'
import type { Scores } from './mission'
import './space.css'

const modes = ['教学', '探索', '演示']
const cameras = ['跟随', '远景', '箭载', '轨迹']
const controls = [
  ['load', '卫星载荷', 5, 13, 1],
  ['power', '一级推力', 86, 100, 2],
  ['reserve', '回收预留', 14, 26, 2],
] as const
const archiveKey = 'aerolab.rocket.log.1'
type RecordEntry = {
  plan: Plan
  peak: number
  orbit: boolean
  landing?: string
  score?: number
  manual?: boolean
}
function readLog(): RecordEntry[] {
  try {
    const saved = JSON.parse(localStorage.getItem(archiveKey) || '[]')
    return Array.isArray(saved) ? saved.filter((v) => v?.plan && Number.isFinite(v.peak)) : []
  } catch {
    return []
  }
}
function sample(path: Point[], elapsed: number) {
  const last = path[path.length - 1]
  if (elapsed + path[0].t >= last.t - 1e-6) return last
  return path[Math.max(0, Math.floor(elapsed / dt + 1e-7))]
}
function Charts({ path }: { path: Point[] }) {
  const rows = [
    ['高度', path.map((v) => v.h)],
    ['速率', path.map((v) => Math.hypot(v.up, v.across))],
    ['余量', path.map((v) => v.fuel)],
  ] as const
  return (
    <div className="space-charts">
      {rows.map(([label, values]) => {
        const max = Math.max(1, ...values)
        const points = values
          .map((n, i) => [(i * 200) / Math.max(1, values.length - 1), 32 - (30 * n) / max].join(','))
          .join(' ')
        return (
          <div key={label}>
            {label}
            <svg viewBox="0 0 200 34" role="img" aria-label={label + '变化曲线'}>
              <polyline points={points} fill="none" stroke="currentColor" strokeWidth="2" />
            </svg>
            {values[values.length - 1].toFixed(1)}
          </div>
        )
      })}
    </div>
  )
}

function Tutor({ hint, context }: { hint: string; context: string }) {
  const [question, setQuestion] = useState('')
  const [answer, setAnswer] = useState('')
  const [busy, setBusy] = useState(false)
  async function ask() {
    const local = /失重|轨道|入轨/.test(question)
      ? '卫星和舱内物体一起自由下落。横向速度足够时，地表也在脚下弯去，轨迹就能绕过地面。'
      : /再入|热/.test(question)
        ? '高速返回时，前方气体受到强烈压缩而升温。减速可以缓和热负荷。'
        : /反推|回收/.test(question)
          ? facts[0]
          : /分离|分级/.test(question)
            ? facts[1]
            : /真空|发动机/.test(question)
              ? facts[2]
              : hint
    setAnswer('本地讲解 · ' + local)
    if (location.protocol === 'file:' || location.hostname.endsWith('.github.io')) return
    setBusy(true)
    try {
      const signal = AbortSignal.timeout(12000)
      if (!(await (await fetch('/api/mentor', { signal })).json()).enabled) return
      const res = await fetch('/api/mentor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal,
        body: JSON.stringify({
          mission: missions[0].id,
          design: missions[0].initial,
          question:
            '请解释航天科普原理。虚构课堂模拟，使用游戏单位。' +
            context +
            '。' +
            question +
            '。仅解释概念，不提供现实操作参数。',
        }),
      })
      const data = await res.json()
      if (res.ok && data.text) setAnswer(data.text)
    } catch {
      /* 保留本地解释 */
    } finally {
      setBusy(false)
    }
  }
  return (
    <details className="space-ask">
      <summary>问小鸥</summary>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          void ask()
        }}
      >
        <input
          aria-label="航天问题"
          placeholder="太空中为什么会失重？"
          value={question}
          maxLength={160}
          onChange={(e) => setQuestion(e.target.value)}
        />
        <button disabled={busy || !question.trim()}>{busy ? '思考中' : '提问'}</button>
      </form>
      <small>在线导师可用时会发送问题和本次模拟读数。离线可问入轨、真空、分级、回收和再入。</small>
      <p aria-live="polite">{answer}</p>
    </details>
  )
}

export function Expedition({
  back,
  practice,
  training,
}: {
  back: () => void
  practice: () => void
  training: () => void
}) {
  const [plan, design] = useState(standard)
  const flight = useMemo(() => fly(plan), [plan])
  const [mode, setMode] = useState(0)
  const [part, select] = useState(0)
  const [expanded, expand] = useState(false)
  function inspectPart(i: number) {
    select(i)
    expand(true)
    mute(false)
  }
  const [target, setTarget] = useState('全程')
  const [auto, setAuto] = useState(true)
  const [prediction, predict] = useState('')
  const [scene, setScene] = useState<'shop' | 'flight' | 'landing' | 'result'>('shop')
  const [camera, view] = useState('跟随')
  const [time, seek] = useState(-5)
  const [playing, play] = useState(false)
  const [rate, speed] = useState(1)
  const [track, follow] = useState('导播')
  const [scores, save] = useState<Scores>({})
  const [log, setLog] = useState(readLog)
  const [quiet, mute] = useState(false)
  const [replay, setReplay] = useState(false)
  const screen = useRef<HTMLDivElement>(null)
  const shop = scene === 'shop'
  const demo = mode === 2
  const split = flight.split.t
  const upperEnd = flight.upperEnd
  const [resetView, resetCamera] = useState(0)
  const [manualTrace, setManualTrace] = useState<State[]>()
  const automatic = useMemo(() => landingTrace(flight.entry), [flight])
  const trace = manualTrace ?? automatic
  const finish = trace[trace.length - 1]
  const cinematic = target === '全程' && (demo || auto || replay || scene === 'result')
  const end = target === '入轨' ? upperEnd : flight.duration + (cinematic ? finish.t + 2 : 0)
  const port = cinematic && time >= flight.duration ? landingAt(trace, time - flight.duration) : undefined
  const touchdown = port?.y === 0
  const after = time >= split
  const lower =
    after &&
    target === '全程' &&
    (!!port || track === '一级' || (track === '导播' && time >= Math.min(upperEnd, flight.duration - 5)))
  const path = !after ? flight.ascent : lower ? flight.lower : flight.upper
  const frame = sample(path, after ? time - split : time)
  const deployed = flight.insertion !== undefined && time >= flight.insertion
  const stage = port
    ? touchdown
      ? grade(port).label
      : port.power > 0
        ? '着陆反推'
        : '接近甲板'
    : shop
      ? '总装厂房'
      : time < 0
        ? '点火准备'
        : !after
          ? time < flight.maxQ.t
            ? '动力上升'
            : '俯仰转弯'
          : lower
            ? frame.lit
              ? '再入减速'
              : frame.up > 0
                ? '一级滑行'
                : '一级返回'
            : time < split + 1.2
              ? '级间分离'
              : deployed
                ? '卫星入轨'
                : frame.lit
                  ? '二级加速'
                  : frame.h <= 0
                    ? '返回地表'
                    : '二级滑行'
  const hint = port
    ? touchdown
      ? '触地下降速度 ' +
        Math.abs(port.vy).toFixed(2) +
        ' m/s，水平偏移 ' +
        Math.abs(port.x).toFixed(2) +
        ' m。' +
        (grade(port).label === '完美着陆' ? '一级已安全停稳。' : '检查下降速度、倾角和落点，比较反推时机。')
      : '盯住甲板中心。向上的合力会先减小下降速度，着陆腿将在接近甲板时展开。'
    : shop
      ? facts[part]
      : time < 0
        ? '检查推进剂余量。只有推力超过重力，火箭才能离开发射台。'
        : !after
          ? '动压取决于空气密度和速率的平方。上升时空气变稀，速度却在增加，观察动压何时见顶。'
          : lower
            ? frame.h < 50
              ? '一级保留的推进剂用于再入和着陆。靠近海面时，注意下降速度和水平漂移。'
              : '分离后一级仍有向上的速度。观察竖速如何过零，再比较两级的横向速度。'
            : time < split + 4
              ? facts[1]
              : deployed
                ? '卫星释放！它正沿着弯曲的轨道自由下落，太阳能板开始展开。'
                : frame.lit
                  ? facts[2]
                  : facts[4]
  const medals = [
    [log.length, '首次飞行'],
    [log.some((v) => v.peak >= 100), '太空旅人'],
    [log.some((v) => v.orbit), '轨道大师'],
    [log.some((v) => v.landing === '完美着陆'), '海上奇迹'],
    [log.some((v) => v.manual && v.landing === '完美着陆'), '王牌驾驶员'],
    [log.some((v) => v.orbit && v.landing === '完美着陆'), '全程圆满'],
  ] as const
  function record(s?: State, manual = false, history?: State[]) {
    if (history) setManualTrace(history)
    const entry = {
      plan,
      peak: flight.peak,
      orbit: flight.orbit,
      score: s && grade(s).score,
      landing: s && grade(s).label,
      manual,
    }
    const next = [entry, ...log]
    setLog(next)
    try {
      localStorage.setItem(archiveKey, JSON.stringify(next))
    } catch {
      /* 本次会话仍可查看 */
    }
  }
  function start() {
    setManualTrace(undefined)
    setReplay(false)
    save({})
    seek(-5)
    follow('导播')
    view('跟随')
    setScene('flight')
    play(true)
    screen.current?.scrollIntoView({ block: 'start' })
  }
  function reset() {
    setScene('shop')
    view('跟随')
    play(false)
    seek(-5)
    expand(false)
    predict('')
  }
  useEffect(() => {
    if (!playing || scene !== 'flight') return
    let id = 0
    let last = performance.now()
    const tick = (now: number) => {
      const delta = Math.min(0.2, (now - last) / 1000) * rate
      last = now
      if (!document.hidden) seek((v) => Math.min(end, v + delta))
      id = requestAnimationFrame(tick)
    }
    id = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(id)
  }, [playing, rate, scene, end])
  useEffect(() => {
    if (scene !== 'flight' || time < end || !playing) return
    play(false)
    if (replay) setScene('result')
    else if (cinematic) {
      record(finish)
      save({ auto: finish })
      setScene('result')
    } else if (target === '全程') setScene('landing')
    else {
      record()
      setScene('result')
      view('轨迹')
    }
  }, [time, scene, end, playing])
  const outcome = flight.orbit ? '成功入轨' : '未能入轨'
  const recap = (
    <div className="space-summary">
      <b>
        二级 · {outcome} ｜ 检查前最高 {flight.peak.toFixed(1)}
      </b>
      <p>
        {prediction && '预测' + prediction + '。'}
        {flight.orbit
          ? '近拱点已高于模拟大气边界。'
          : '轨迹未形成安全闭合轨道。' +
            (plan.load > 5
              ? '试着只减载荷，观察横向速度。'
              : plan.power < 100
                ? '试着只加推力，观察分离速度。'
                : '试着少留回收燃料，比较两级表现。')}
      </p>
      <small>
        分离 T+{split.toFixed(1)} · 峰值动压 {flight.maxQ.q.toFixed(1)}{' '}
        {target === '全程' && ' · 回收初始油量 ' + flight.entry.fuel.toFixed(0) + '%'}
      </small>
      {log[1] && (
        <p>
          上次最高 {log[1].peak.toFixed(1)} · 本次差值 {(flight.peak - log[1].peak).toFixed(1)}{' '}
          {log[1].score !== undefined && ' · 上次回收 ' + log[1].score + ' 分'}
        </p>
      )}
      <details>
        <summary>查看二级飞行曲线与勋章</summary>
        <Charts path={flight.upper.filter((v) => v.t <= upperEnd)} />
        {medals
          .filter(([won]) => won)
          .map(([, name]) => (
            <span key={name}>★ {name} </span>
          ))}
      </details>
    </div>
  )
  if (scene === 'landing')
    return (
      <Recovery
        back={reset}
        scores={scores}
        save={save}
        journey={{
          entry: flight.entry,
          auto: demo || auto,
          record,
          recap,
          review: () => {
            setScene('result')
            follow('导播')
            view('跟随')
          },
        }}
      />
    )
  return (
    <div className="layout space-lab" ref={screen}>
      <section className={quiet ? 'viewer' : 'viewer guided'}>
        <SpaceScene
          flight={flight}
          frame={frame}
          time={time}
          shop={shop}
          expanded={expanded}
          part={part}
          select={inspectPart}
          camera={camera}
          resetView={resetView}
          port={port}
          lower={lower}
        />
        {shop && expanded && (
          <div className="part-list" role="group" aria-label="从顶部到底部的火箭部件">
            {[3, 4, 2, 1, 0].map((i) => (
              <button key={i} aria-pressed={i === part} onClick={() => inspectPart(i)}>
                {parts[i]}
              </button>
            ))}
          </div>
        )}
        {shop && expanded && <PartDetail index={part} />}
        <div className="space-hud">
          <b>{stage}</b>
          {shop ? (
            <span>{expanded ? '点选部件听小鸥讲解 · 拖动环视' : '360° 拖动环视 · 双指缩放平移'}</span>
          ) : port ? (
            <>
              <span>高度 {port.y.toFixed(1)} m</span>
              <span>下降 {-Number(port.vy.toFixed(1))} m/s</span>
              <span>余油 {port.fuel.toFixed(0)}%</span>
            </>
          ) : (
            <>
              <span>
                T{time < 0 ? '' : '+'}
                {time.toFixed(1)}
              </span>
              <span>高 {frame.h.toFixed(1)}</span>
              <span>竖速 {frame.up.toFixed(1)}</span>
              <span>横速 {frame.across.toFixed(1)}</span>
              <span>动压 {frame.q.toFixed(1)}</span>
              <span>余量 {frame.fuel.toFixed(0)}%</span>
            </>
          )}
        </div>
        {!shop && time < 0 && <div className="space-count">{Math.ceil(-time)}</div>}
        <div className="space-tools">
          {shop ? (
            <>
              <button onClick={() => resetCamera((v) => v + 1)}>复位视角</button>
              <button aria-pressed={expanded} onClick={() => (expanded ? expand(false) : inspectPart(part))}>
                {expanded ? '重新组装' : '拆解火箭'}
              </button>
            </>
          ) : port ? (
            <span>甲板跟随镜头</span>
          ) : (
            cameras.map((c) => (
              <button key={c} aria-pressed={camera === c} onClick={() => view(c)}>
                {c}
              </button>
            ))
          )}
          <button onClick={() => mute(!quiet)}>{quiet ? '呼叫小鸥' : '收起小鸥'}</button>
        </div>
        {!quiet && (
          <div className="space-guide">
            <img src={gull} alt="小鸥" />
            <div>
              {shop && expanded ? (
                <div className="part-info" role="status" aria-atomic="true">
                  <b>
                    {parts[part]} · {['起飞与回收', '连接与分离', '加速入轨', '保护载荷', '在轨工作'][part]}
                  </b>
                  <small>小鸥讲解</small>
                  <p>{hint}</p>
                </div>
              ) : (
                <>
                  <b>小鸥 · {shop ? '总装教员' : '飞行指挥'}</b>
                  <p>{hint}</p>
                </>
              )}
            </div>
          </div>
        )}
      </section>
      <section className="panel">
        <div className="heading">
          <h1>{shop ? '火箭工坊' : scene === 'result' ? '任务报告' : '飞行控制'}</h1>
          <button className="reset" onClick={shop ? back : reset}>
            {shop ? '返回基地' : '返回工坊'}
          </button>
        </div>
        {shop ? (
          <>
            <button
              className="primary"
              onClick={() => {
                setMode(2)
                setTarget('全程')
                mute(false)
                speed(1)
                start()
              }}
            >
              一键观看 · 发射到回收
            </button>
            <div className="space-row">
              {modes.map((m, i) => (
                <button
                  key={m}
                  aria-pressed={mode === i}
                  onClick={() => {
                    setMode(i)
                    mute(i === 1)
                    if (i === 2) setTarget('全程')
                  }}
                >
                  {m}
                </button>
              ))}
            </div>
            <div className="space-row">
              <button onClick={practice}>12 km 探空</button>
              {['入轨', '全程'].map((t) => (
                <button
                  key={t}
                  disabled={demo && t === '入轨'}
                  aria-pressed={target === t}
                  onClick={() => setTarget(t)}
                >
                  {t}
                </button>
              ))}
            </div>
            <label>
              查看部件{' '}
              <select aria-label="查看部件" value={part} onChange={(e) => inspectPart(+e.target.value)}>
                {parts.map((v, i) => (
                  <option key={v} value={i}>
                    {v}
                  </option>
                ))}
              </select>
            </label>
            {controls.map(([key, label, min, max, step]) => (
              <label className="slider" key={key}>
                <span>
                  {label}
                  <output>
                    {plan[key]}
                    {key === 'reserve' ? '%' : ''}
                  </output>
                </span>
                <input
                  type="range"
                  min={min}
                  max={max}
                  step={step}
                  value={plan[key]}
                  aria-label={label}
                  onChange={(e) => {
                    design({ ...plan, [key]: +e.target.value })
                    predict('')
                  }}
                />
              </label>
            ))}
            <div className="space-summary">
              <b>起飞推重比 {liftoff(plan).toFixed(2)}</b>
              <p>载荷越重，加速越慢。多留回收燃料会缩短一级动力段。</p>
              {mode === 0 && (
                <div className="space-row">
                  {['能入轨', '不能入轨'].map((v) => (
                    <button key={v} aria-pressed={prediction === v} onClick={() => predict(v)}>
                      预测{v}
                    </button>
                  ))}
                </div>
              )}
            </div>
            {target === '全程' && !demo && (
              <div className="space-row">
                <button aria-pressed={auto} onClick={() => setAuto(true)}>
                  自动回收
                </button>
                <button aria-pressed={!auto} onClick={() => setAuto(false)}>
                  手动接管
                </button>
              </div>
            )}
            <button className="primary" disabled={mode === 0 && !prediction} onClick={start}>
              {mode === 0 && !prediction ? '先预测入轨结果' : demo ? '播放全程演示' : '点火发射'}
            </button>
            <button className="reset" onClick={training}>
              单独练习海上回收 →
            </button>
            <details>
              <summary>航天档案 · {log.length} 次任务</summary>
              {medals.map(([won, name]) => (
                <span key={name}>
                  {won ? '★' : '☆'} {name}{' '}
                </span>
              ))}
              {log.slice(0, 5).map((v, i) => (
                <p key={i}>
                  载荷 {v.plan.load} · {v.orbit ? '入轨' : '未入轨'} · {v.landing || '仅发射'} {v.score}
                </p>
              ))}
            </details>
          </>
        ) : (
          <>
            {scene === 'result' && recap}
            {scene === 'result' &&
              Object.entries(scores).map(
                ([key, s]) =>
                  s && (
                    <b key={key}>
                      {key === 'manual' ? '手动' : '自动'} · {grade(s).label} {grade(s).score} 分
                    </b>
                  ),
              )}
            {scene === 'result' && target === '全程' && (
              <button
                className="secondary"
                onClick={() => {
                  setAuto(false)
                  setReplay(false)
                  setScene('landing')
                }}
              >
                手动重试末段
              </button>
            )}
            <strong>
              {port ? '一级着陆段' : after ? (lower ? '一级返回段' : '二级飞行段') : '组合体上升段'}
            </strong>
            {port ? (
              <div className="space-summary">
                甲板偏移 {port.x.toFixed(1)} m · 倾角 {port.angle.toFixed(1)}°
                <p>
                  反推功率 {Math.round(port.power * 100)}% · 横速 {port.vx.toFixed(1)} m/s
                </p>
              </div>
            ) : (
              <Charts path={path.slice(0, path.indexOf(frame) + 1)} />
            )}
            <input
              type="range"
              aria-label="任务时间轴"
              min={-5}
              max={end}
              step="any"
              value={time}
              onChange={(e) => {
                play(false)
                seek(+e.target.value)
              }}
            />
            <div className="space-row">
              <button onClick={() => seek(0)}>离架</button>
              <button onClick={() => seek(split)}>分离</button>
              <button onClick={() => seek(target === '全程' ? flight.duration - 2 : end - 3)}>
                {target === '全程' ? '接近海面' : '入轨检查'}
              </button>
            </div>
            {target === '全程' && !port && (
              <div className="space-row">
                {['导播', '一级', '二级'].map((v) => (
                  <button key={v} aria-pressed={track === v} onClick={() => follow(v)}>
                    {v}
                  </button>
                ))}
              </div>
            )}
            {scene === 'flight' ? (
              <div className="space-row">
                <button onClick={() => play(!playing)}>{playing ? '暂停' : '继续'}</button>
                {[1, 2, 4].map((n) => (
                  <button key={n} aria-pressed={rate === n} onClick={() => speed(n)}>
                    {n}×
                  </button>
                ))}
              </div>
            ) : (
              <div className="space-row">
                <button
                  onClick={() => {
                    view('跟随')
                    follow('导播')
                    setReplay(true)
                    seek(-5)
                    setScene('flight')
                    play(true)
                  }}
                >
                  全程回放
                </button>
                <button onClick={start}>重新发射</button>
              </div>
            )}
            {after && !port && (
              <p>
                一级高度 {sample(flight.lower, time - split).h.toFixed(1)} · 二级高度{' '}
                {sample(flight.upper, time - split).h.toFixed(1)}
              </p>
            )}
            <p>
              {port
                ? '末段回放使用实际着陆数据。可拖动时间轴查看反推与触地瞬间。'
                : camera === '轨迹'
                  ? '白色为上升轨迹，黄色为二级，青色为一级。拖动星球可以改变视角。'
                  : after
                    ? '分离后两级独立飞行。切换一级或二级，对比同一时刻的运动。'
                    : '比较竖直与横向运动。随着火箭转弯，推力逐渐用于积累横向速度。'}
            </p>
          </>
        )}
        <Tutor
          hint={hint}
          context={
            JSON.stringify(plan) +
            ' ' +
            stage +
            ' 高度' +
            frame.h.toFixed(1) +
            ' 横速' +
            frame.across.toFixed(1)
          }
        />
        <small>
          虚构行星 · 游戏单位，时间与空间压缩。中心引力、指数大气、简化阻力。近拱点 ≥ 100
          且轨道闭合算入轨。末段切换到 86 m 缩放训练模型。
        </small>
      </section>
    </div>
  )
}
