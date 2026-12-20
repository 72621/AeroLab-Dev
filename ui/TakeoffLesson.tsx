import {FilmButton} from './microflight/FlightLesson'
import {PowerExperiment} from './PowerExperiment'
import { useState } from 'react'
import type { Design, Mission } from '../shared/types'
import { ranges, thrustAt, criticalAngle, simulate } from '../physics/flight'
import { Coast } from '../scene/Coast'
import { evaluate } from './takeoffModel'
import { Gull } from './gull/Gull'

type Props = {
  design: Design
  mission: Mission
  windSpeed: number
  onTrial: (plane: Design) => void
  player:React.ReactNode
  film:()=>void
  earned:boolean
  award:()=>void
  next: () => void
}
const explanations = {
  lift: '机翼使气流向下偏转，空气也向上推机翼。升力 L = ½ρv²SCₗ，固定迎角和面积时，空速翻倍，升力变为四倍。',
  weight:
    '重力等于总质量乘以重力加速度。机身和货物越重，离地需要的升力越大。这个模型中每增加 1 m² 机翼，质量也会增加 11 kg。',
  drag: '空气阻力妨碍飞机加速。加大机翼能增加升力，也会增加阻力。滑跑时还要克服轮胎的滚动阻力。',
  thrust:
    '发动机让飞机向前加速。推力越大，飞机通常能在更短距离内达到离地空速。固定空速时，单独提高功率不会改变机翼升力。',
  alpha:
    '迎角是翼弦与来流的夹角。本机型在 ' +
    criticalAngle +
    '° 时升力系数最高，再抬高机头会使上翼面气流大范围分离，升力反而下降。',
}
export function Takeoff({ design, mission, windSpeed, onTrial, next,earned,award,film,player }: Props) {
  const [plane, set] = useState(design)
  const [speed, setSpeed] = useState(windSpeed)
  const [focus, select] = useState<keyof typeof explanations>('lift')
  const { flight, weight, lift, drag, needed, ratio, reason } = evaluate(plane, mission, speed)
  const original = simulate(design, mission).liftoff
  const forces = [
    ['lift', '↑ 升力', lift],
    ['weight', '↓ 重力', weight],
    ['drag', '← 阻力', drag],
    ['thrust', '推力 →', thrustAt(plane.power, speed)],
  ] as const
  const factors = [
    ['area', 'lift'],
    ['alpha', 'alpha'],
    ['power', 'thrust'],
    ['mass', 'weight'],
  ] as const
  if(player)return player
  return (
    <div className="classroom takeoff">
      <section className="bench">
        <div className="why-intro">
          <h2>飞机为什么能起飞？</h2>
          <p>
            发动机推着飞机向前加速，空气流过机翼，产生升力。滑跑时，升力逐渐接过机轮承担的重量。当升力超过重力，飞机就开始离地。
          </p>
          <FilmButton open={film}/>
        </div>
        <div className="forces">
          <Coast design={plane} wind={speed} />
          {forces.map(([id, name, n]) => (
            <button key={id} className={'force ' + id} aria-pressed={focus === id} onClick={() => select(id)}>
              {name}
              <small>{Math.round(n)} N</small>
            </button>
          ))}
        </div>
        <div className="speed-lab">
          <section className="lift-meter" aria-label="升力与重力对比">
            <i style={{width:Math.min(100,ratio*50)+'%'}}/><b/>
          </section>
          <label className="slider">
            <span>
              假设空速 · 观察四个力<output>{speed} m/s</output>
            </span>
            <input
              type="range"
              min={10}
              max={60}
              aria-label="假设空速"
              value={speed}
              onChange={(e) => {
                setSpeed(+e.target.value)
                select('lift')
              }}
            />
          </label>
          <div>
            黄线为重力 · 升力达到重力的 <b>{(ratio * 100).toFixed(0)}%</b>　·　平衡所需空速 <b>{needed.toFixed(1)} m/s</b>
          </div>
        </div>
        <PowerExperiment {...{plane,speed,limit:mission.powerCap,earned,award}}/>
        <section className="mentor">
          <Gull pose="teach"/>
          <div className="message">
            <h2>
              为什么会这样？<small>点图中的力查看解释</small>
            </h2>
            <p>{explanations[focus]}</p>
          </div>
        </section>
      </section>
      <article className="notebook">
        <div className="heading">
          <b>
            任务 0{mission.id} · {mission.name}
          </b>
          <button
            className="reset"
            onClick={() => {
              set(design)
              setSpeed(windSpeed)
              select('lift')
            }}
          >
            ↺ 恢复原设计
          </button>
        </div>
        <h2>200 米跑道够用吗？</h2>
        <p>试飞从静止开始，空速由模型计算。先只改一个参数，看看离地距离怎么变。</p>
        <div className="controls">
          {factors.map(([key, topic]) => {
            const r = ranges[key]
            return (
              <label className="slider" key={key}>
                <span>
                  {r.label}
                  <output>
                    {plane[key]} {r.unit}
                  </output>
                </span>
                <input
                  type="range"
                  aria-label={r.label}
                  min={r.min}
                  max={key === 'power' ? mission.powerCap : r.max}
                  step={r.step}
                  value={plane[key]}
                  onChange={(e) => {
                    set({ ...plane, [key]: +e.target.value })
                    select(topic)
                  }}
                />
              </label>
            )
          })}
        </div>
        <div className="distance" aria-live="polite">
          <small>
            原设计 {original === null ? '未离地' : original.toFixed(1) + ' m 离地'}　·　载荷 {mission.payload}{' '}
            kg
          </small>
          <p className={flight.passed ? 'good' : 'warn'}>{reason}</p>
        </div>
        <div className="buttons">
          <button className="secondary" onClick={next}>
            学习迎角
          </button>
          <button className="primary" onClick={() => onTrial(plane)}>
            用这架飞机试飞 →
          </button>
        </div>
      </article>
    </div>
  )
}
