import { sample, type Lesson } from './lessons'
import { describeChange } from './describeChange'
import { criticalAngle } from '../physics/flight'
import type { Design, Mission } from '../shared/types'

export function compareReading(
  lesson: Lesson,
  design: Design,
  wind: number,
  mission: Mission,
  value: number
): string {
  const config = {
    alpha: [criticalAngle, '°', 'lift', '升力', 'N', 0],
    stall: [criticalAngle, '°', 'lift', '升力', 'N', 0],
    lift: [15, ' m/s', 'lift', '升力', 'N', 0],
    drag: [6, '°', 'efficiency', '升阻比', '', 2],
    formula: [12, ' m²', 'loading', '质量翼载荷', 'kg/m²', 1],
  } as const

  const [ref, unit, field, label, outUnit, precision] = config[lesson.id]
  const a = sample(lesson, design, wind, mission, ref)[field]
  const b = sample(lesson, design, wind, mission, value)[field]

  if (value === ref) {
    return `对照基准 · ${ref}${unit} · ${label} ${a.toFixed(precision)} ${outUnit}`.trim()
  }
  return `比 ${ref}${unit} · ${label} ${describeChange(a, b, outUnit)}`
}
