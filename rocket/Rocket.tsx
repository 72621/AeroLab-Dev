import { changes, labels, signed, type Launch, type Scores } from './mission'
import { Expedition } from './Expedition'
import { Recovery } from './Recovery'
import { useEffect, useMemo, useState } from 'react'
import './rocket.css'
import { LaunchView } from './LaunchView'
import { simulate, goal } from './sim'
import type { Design, Frame } from './sim'

type Phase = 'ready' | 'count' | 'play' | 'pause' | 'done'

const emptyFrame: Frame = { t: 0, h: 0, v: 0, fuel: 0, lit: false }

export function Rocket({ back, recovery = false, onSwitch }: { back: () => void; recovery?: boolean; onSwitch: (landing:boolean)=>void }) {
  const [practice, setPractice] = useState(false)
  const [fuel, setFuel] = useState(250)
  const [payload, setPayload] = useState(100)
  const [thrust, setThrust] = useState(17)
  const [phase, setPhase] = useState<Phase>('ready')
  const [idx, setIdx] = useState(0)
  const [count, setCount] = useState(3)

  const [last, setLast] = useState<Launch>()
  const [baseline, setBaseline] = useState<Launch>()
  const [scores, save] = useState<Scores>({})
  const [prediction, predict] = useState('')
  const design: Design = { fuel, payload, thrust }
  const result = useMemo(() => simulate(design), [fuel, payload, thrust])
  const frames = result.frames
  const frame: Frame = frames[Math.min(idx, frames.length - 1)] ?? emptyFrame
  const peak = result.peak
  const success = peak >= goal
  const liftOff = result.twr > 1

  const changed = baseline ? changes(baseline, design) : []
  useEffect(() => {
    if (phase === 'done') setLast({ fuel, payload, thrust, peak, twr: result.twr, burn: result.burn })
  }, [phase, result, fuel, payload, thrust, peak])

  const reset = () => {
    setCount(3)
    setIdx(0)
    setPhase('ready')
  }

  const change = (setter: (n: number) => void) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setBaseline(last)
    predict('')
    setter(Number(e.target.value))
    reset()
  }

  useEffect(() => {
    if (phase === 'count') {
      const timer = window.setTimeout(() => (count > 1 ? setCount(count - 1) : setPhase('play')), 1000)
      return () => clearTimeout(timer)
    }
    if (phase !== 'play') return
    let id = 0,
      last = performance.now(),
      elapsed = idx
    const draw = (now: number) => {
      elapsed += Math.min(now - last, 100) * 0.08
      last = now
      setIdx(Math.min(frames.length - 1, Math.floor(elapsed)))
      if (elapsed >= frames.length - 1) setPhase('done')
      else id = requestAnimationFrame(draw)
    }
    id = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(id)
  }, [phase, count, frames])

  function startCount() {
    setBaseline(last)
    save({})
    setCount(3)
    setIdx(0)
    setPhase(liftOff ? 'count' : 'done')
    document.querySelector('.rk-root .viewer')?.scrollIntoView({ block: 'nearest' })
  }
  function toggle() {
    if (phase === 'done') setIdx(0)
    setPhase(phase === 'play' ? 'pause' : 'play')
  }
  function onDrag(e: React.ChangeEvent<HTMLInputElement>) {
    setIdx(e.target.valueAsNumber)
    setPhase(e.target.valueAsNumber === frames.length - 1 ? 'done' : 'pause')
  }
  if (recovery) return <Recovery launch={last} scores={scores} save={save} back={() => onSwitch(false)} />
  if (!practice) return <Expedition back={back} practice={() => setPractice(true)} training={() => onSwitch(true)} />
  return (
    <div className="layout rk-root">
      <section className="viewer">
        <LaunchView frame={frame} design={design} phase={phase} />
        <div className="rk-hud">
          <span>
            {phase === 'ready'
              ? '待命'
              : phase === 'count'
                ? '倒计时'
                : phase === 'play'
                  ? frame.lit
                    ? '动力上升'
                    : '惯性上升'
                  : phase === 'pause'
                    ? '暂停'
                    : '结束'}
          </span>
          <span>8× 回放</span>
          <span>高度 {Math.round(frame.h)}m</span>
          <span>速度 {frame.v.toFixed(1)}m/s</span>
          <span>燃料 {Math.round(frame.fuel)}kg</span>
        </div>
        {phase === 'count' && <div className="rk-countdown">{count > 0 ? count : '点火'}</div>}
        {phase === 'ready' && !liftOff && (
          <div className="rk-warn">推重比 {result.twr.toFixed(2)} ≤ 1，火箭无法离架</div>
        )}
        <div className="rk-controls">
          <div className="rk-btns">
            <button className="rk-btn" onClick={toggle} disabled={phase === 'ready' || phase === 'count'}>
              {phase === 'play' ? '暂停' : phase === 'pause' ? '继续' : phase === 'done' ? '重播' : '待命'}
            </button>
          </div>
          <input
            className="rk-timeline"
            aria-label="发射时间轴"
            type="range"
            min={0}
            max={Math.max(0, frames.length - 1)}
            value={Math.min(idx, frames.length - 1)}
            onChange={onDrag}
            disabled={phase === 'ready' || phase === 'count'}
          />
          <span className="rk-time">
            {frames.length ? `${frame.t.toFixed(1)}s / ${frames[frames.length - 1].t.toFixed(1)}s` : '0s'}
          </span>
        </div>
      </section>

      <section className="panel">
        <div className="heading">
          <h1>探空实验</h1>
          <button className="reset" onClick={() => setPractice(false)}>完整任务</button>
          <button
            className="reset"
            onClick={() => {
              setLast(undefined)
              setBaseline(undefined)
              predict('')
              save({})
              reset()
              setFuel(250)
              setPayload(100)
              setThrust(17)
            }}
          >
            重置
          </button>
        </div>
        <div className="target">
          <div>挑战 · 把探测器送上 12 km 高空</div>
          <div>
            总质量 {500 + fuel + payload} kg · 推重比 {result.twr.toFixed(3)} {liftOff ? '（可离架）' : '（无法离架）'}
          </div>
        </div>

        <label className="slider">
          <span>
            燃料 <output>{fuel} kg</output>
          </span>
          <input
            aria-label="燃料"
            type="range"
            min={200}
            max={800}
            step={50}
            value={fuel}
            onChange={change(setFuel)}
          />
        </label>
        <label className="slider">
          <span>
            载荷 <output>{payload} kg</output>
          </span>
          <input
            aria-label="载荷"
            type="range"
            min={50}
            max={250}
            step={50}
            value={payload}
            onChange={change(setPayload)}
          />
        </label>
        <label className="slider">
          <span>
            推力 <output>{thrust} kN</output>
          </span>
          <input
            aria-label="推力"
            type="range"
            min={10}
            max={30}
            step={1}
            value={thrust}
            onChange={change(setThrust)}
          />
        </label>

        <div className="rk-result">
          {phase === 'ready' && (
            <div className="rk-predict">
              <strong>预测最高点</strong>
              {['无法离架', '低于目标', '达标'].map(answer => (
                <button key={answer} aria-pressed={prediction === answer} onClick={() => predict(answer)}>
                  {answer}
                </button>
              ))}
            </div>
          )}
          {phase === 'done' && (
            <strong className={success ? 'rk-ok' : 'rk-no'}>
              {prediction && '预测' + prediction + ' · '}
              实测 {Math.round(peak)} m · {!liftOff ? '无法离架' : success
                ? '达标，超出 ' + Math.round(peak - goal) + ' m'
                : '还差 ' + Math.round(goal - peak) + ' m'}
            </strong>
          )}
          {baseline && (
            <div className="rk-compare">
              {changed.length === 1
                ? '只改' + labels[changed[0]] + ' ' + baseline[changed[0]] + ' → ' + design[changed[0]] + (changed[0] === 'thrust' ? ' kN' : ' kg')
                : changed.length ? '多项变化，无法归因。请只改一项。' : '上次设计'}
              <div>推重比 {baseline.twr.toFixed(3)} → {result.twr.toFixed(3)}（{signed(result.twr - baseline.twr, 3)}）</div>
              <div>最高点 {Math.round(baseline.peak)} m {phase === 'done' && <>→ {Math.round(peak)} m（{signed(peak - baseline.peak)} m）</>}</div>
            </div>
          )}
          <p className="rk-why">
            {!liftOff
              ? '推力 ' + thrust + ' kN 未超过重力 ' + ((500 + fuel + payload) * 0.00981).toFixed(2) + ' kN。固定质量，只把推力调至 ' + Math.ceil((500 + fuel + payload) * 0.00981) + ' kN 再试。'
              : phase === 'ready'
                ? '推重比 = 推力 / 重力。加燃料会延长燃烧，也会增加初始质量、降低推重比。载荷全程保留，增加它会降低加速度。'
                : phase === 'done'
                  ? '动力段 ' + result.burn.toFixed(1) + ' s，燃尽速度 ' + frames.find(f => !f.lit)!.v.toFixed(0) + ' m/s 左右。惯性增高约为 v²/(2g)。' +
                    (success ? fuel > 200 ? '只减 50 kg 燃料，还能达标吗？' : '只降低推力，观察重力作用时间。'
                      : thrust < 30 ? '只加推力，缩短燃烧时间，减小重力损失。' : '只加 50 kg 燃料，观察燃尽速度。')
                  : frame.lit ? '燃料消耗使质量下降。推力不变时，加速度逐渐增大。'
                    : '燃尽后仍有向上的速度，重力使它逐渐降至零。'}
          </p>
          <p className="rk-note">教学模型 · 干重 500 kg，竖直飞行，忽略空气阻力和分级。</p>
        </div>

        <button
          className={phase === 'done' ? 'primary' : 'contrast'}
          onClick={() => {
            setPhase(phase === 'play' ? 'pause' : phase === 'count' ? 'ready' : phase)
            onSwitch(true)
            window.scrollTo(0, 0)
          }}
        >
          {phase === 'done' ? '进入回收训练' : '海上回收挑战'} →
        </button>
        <div className="buttons">
          <button className="secondary" onClick={back}>
            返回基地
          </button>
          <button
            className="primary"
            onClick={startCount}
            disabled={phase === 'count' || phase === 'play' || (phase === 'ready' && changed.length > 1)}
          >
            {phase === 'count'
              ? '倒计时'
              : phase === 'play'
                ? '飞行中'
                : phase === 'ready'
                  ? liftOff ? '点火发射' : '验证离架'
                  : '再次发射'}
          </button>
        </div>
      </section>
    </div>
  )
}
