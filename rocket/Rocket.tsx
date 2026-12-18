import { Recovery } from './Recovery'
import { useEffect, useMemo, useState } from 'react'
import './rocket.css'
import { LaunchView } from './LaunchView'
import { simulate, goal } from './sim'
import type { Design, Frame } from './sim'

type Phase = 'ready' | 'count' | 'play' | 'pause' | 'done'

const emptyFrame: Frame = { t: 0, h: 0, v: 0, fuel: 0, lit: false }

export function Rocket({ back, recovery = false }: { back: () => void; recovery?: boolean }) {
  const [landing, setLanding] = useState(recovery)
  const [fuel, setFuel] = useState(250)
  const [payload, setPayload] = useState(100)
  const [thrust, setThrust] = useState(17)
  const [phase, setPhase] = useState<Phase>('ready')
  const [idx, setIdx] = useState(0)
  const [count, setCount] = useState(3)

  const design: Design = { fuel, payload, thrust }
  const result = useMemo(() => simulate(design), [fuel, payload, thrust])
  const frames = result.frames
  const frame: Frame = frames[Math.min(idx, frames.length - 1)] ?? emptyFrame
  const peak = result.peak
  const success = peak >= goal
  const liftOff = result.twr > 1

  const reset = () => {
    setCount(3)
    setIdx(0)
    setPhase('ready')
  }

  const change = (setter: (n: number) => void) => (e: React.ChangeEvent<HTMLInputElement>) => {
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
    reset()
    setPhase('count')
  }
  function toggle() {
    if (phase === 'done') setIdx(0)
    setPhase(phase === 'play' ? 'pause' : 'play')
  }
  function onDrag(e: React.ChangeEvent<HTMLInputElement>) {
    setIdx(e.target.valueAsNumber)
    setPhase(e.target.valueAsNumber === frames.length - 1 ? 'done' : 'pause')
  }
  if (landing) return <Recovery back={() => setLanding(false)} />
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
          <h1>火箭工坊</h1>
          <button
            className="reset"
            onClick={() => {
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
            起飞推重比　{result.twr.toFixed(2)} {liftOff ? '（可离架）' : '（无法离架）'}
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
          {phase === 'done' ? (
            <>
              <div>
                最高点　<b>{Math.round(peak)} m</b>
              </div>
              <strong className={success ? 'rk-ok' : 'rk-no'}>
                {success
                  ? '挑战成功！还能用更少燃料达标吗？'
                  : '还差 ' + Math.round(goal - peak) + ' m，试着只改变一个参数。'}
              </strong>
            </>
          ) : (
            <strong>
              {!liftOff
                ? '为什么无法离架？'
                : phase === 'ready'
                  ? '燃料越多，飞得越高吗？'
                  : frame.lit
                    ? '质量在减小，速度如何变化？'
                    : '燃料用完，为什么还在上升？'}
            </strong>
          )}
          <p className="rk-why">
            {!liftOff
              ? '推力没有超过重力。请减轻载荷、减少燃料或增大推力。'
              : phase === 'ready'
                ? '燃料提供动力，也会增加起飞重量。试试固定推力和载荷，只把燃料从 250 kg 调到 300 kg。'
                : frame.lit
                  ? '燃料消耗使质量下降。推力不变时，加速度逐渐增大。'
                  : '第 ' +
                    result.burn.toFixed(1) +
                    ' 秒燃尽。此后火箭仍有向上的速度，在重力作用下减速到零。'}
          </p>
          <p className="rk-note">教学模型 · 干重 500 kg，竖直飞行，忽略空气阻力和分级。</p>
        </div>

        <button
          className={phase === 'done' ? 'primary' : 'contrast'}
          onClick={() => {
            setPhase(phase === 'play' ? 'pause' : phase === 'count' ? 'ready' : phase)
            setLanding(true)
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
            disabled={phase === 'count' || phase === 'play' || !liftOff}
          >
            {phase === 'count'
              ? '倒计时'
              : phase === 'play'
                ? '飞行中'
                : phase === 'ready'
                  ? '点火发射'
                  : '再次发射'}
          </button>
        </div>
      </section>
    </div>
  )
}
