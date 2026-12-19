import { useState } from 'react'
import { criticalAngle, missions, totalMass, tunnel, ranges } from '../physics/flight'

// 只在失速前的整数迎角中比较，按实际阻力排序。
const mission = missions[0]
const plane = { ...mission.initial, area: 19 }
const speed = 30
const weight = totalMass(plane, mission) * 9.81
const trials = Array.from({ length: ranges.alpha.max + 1 }, (_, alpha) => ({
  alpha,
  ...tunnel({ ...plane, alpha }, speed),
}))
const best = trials.filter((t) => !t.stalled && t.lift >= weight).sort((a, b) => a.drag - b.drag)[0]

export function SecretLab() {
  const [angle, change] = useState(plane.alpha)
  const [checked, check] = useState(false)
  const t = trials[angle]
  return (
    <section className="secret-lab">
      <h3>隐藏实验室 · 最小阻力挑战</h3>
      <p>
        空速固定为 {speed} m/s，翼面积 {plane.area} m²。在不超过 {criticalAngle}°
        的整数迎角中，找出升力足以托住飞机且阻力最小的一个。
      </p>
      <label className="slider">
        <span>
          迎角 <output>{angle}°</output>
        </span>
        <input
          aria-label="挑战迎角"
          type="range"
          min="0"
          max={ranges.alpha.max}
          value={angle}
          onChange={(e) => {
            change(e.target.valueAsNumber)
            check(false)
          }}
        />
      </label>
      <p>
        升力 {Math.round(t.lift)} N · 重力 {Math.round(weight)} N · 阻力 {Math.round(t.drag)} N
      </p>
      <button className="primary" onClick={() => check(true)}>
        验证设计
      </button>
      {checked && (
        <p role="status">
          {t.stalled
            ? '已进入失速区，先减小迎角。'
            : t.lift < weight
              ? '升力还差 ' + Math.ceil(weight - t.lift) + ' N，试着增加迎角。'
              : angle === best.alpha
                ? '★ 挑战成功！再减 1° 就撑不起重量，继续增大迎角只会增加阻力。'
                : '能托住飞机了！阻力还可以减少 ' + Math.round(t.drag - best.drag) + ' N，尝试更小的迎角。'}
        </p>
      )}
    </section>
  )
}
