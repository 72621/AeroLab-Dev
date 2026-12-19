import { useState } from 'react'
import { thrustAt, tunnel, ranges } from '../physics/flight'
import type { Design } from '../shared/types'

export function PowerExperiment({
  plane,
  speed,
  limit,
  earned,
  award,
}: {
  plane: Design
  speed: number
  limit: number
  earned: boolean
  award: () => void
}) {
  const [prediction, predict] = useState<number>()
  const [tested, test] = useState(false)
  const low = ranges.power.min
  const lift = tunnel(plane, speed).lift
  const a = thrustAt(low, speed),
    b = thrustAt(limit, speed)
  const right = prediction === 1
  return (
    <div className="quiz power-lab">
      <h3>
        <span>小鸥的挑战</span>保持 {speed} m/s 空速，功率从 {low} 增至 {limit} kW，升力会怎样？
      </h3>
      <div>
        {['增大', '不变', '减小'].map((name, i) => (
          <button
            key={name}
            aria-pressed={prediction === i}
            className={prediction === i ? (tested ? (right ? 'right' : 'wrong') : 'picked') : ''}
            onClick={() => {
              predict(i)
              if (tested && i === 1) award()
            }}
          >
            {name}
          </button>
        ))}
      </div>
      {tested ? (
        <section className="proof" aria-live="polite">
          <small>橙色 {low} kW　蓝色 {limit} kW · 每行独立比较</small>
          {(
            [
              ['推力', a, b],
              ['升力', lift, lift],
            ] as const
          ).map(([label, from, to]) => (
            <div key={label}>
              <b>{label}</b>
              <div>
                <i style={{ width: (from / to) * 100 + '%' }} />
                <i />
              </div>
              <span>
                {Math.round(from)} → {Math.round(to)} N
              </span>
            </div>
          ))}
          <p>
            {right ? '★ 获得「起飞先锋」！' : '看看两根升力条，再选一次。'}
            提高功率会增大推力。升力公式里的空速、面积和升力系数都没变，所以升力相同。滑跑时，更大的推力能让飞机更快达到离地空速。
          </p>
          <button
            className="reset"
            onClick={() => {
              test(false)
              predict(undefined)
            }}
          >
            重新预测
          </button>
        </section>
      ) : (
        <button
          className="verify"
          disabled={prediction === undefined}
          onClick={() => {
            test(true)
            if (right) award()
          }}
        >
          {prediction === undefined ? '先选一个预测' : '对照两档功率 →'}
          {earned ? ' · 已获章' : ''}
        </button>
      )}
    </div>
  )
}
