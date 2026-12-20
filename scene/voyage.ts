import { blocks } from './blocks'

export const crossingSeconds = 3.3
export function berth(cols: number) {
  return { x: cols === 3 ? -10 : -6, z: 48 / cols + 6 }
}

export function voyage(cols: number, elapsed: number) {
  const end = berth(cols)
  const t = Math.max(0, Math.min(1, elapsed / (crossingSeconds - 0.2)))
  const remaining = (1 - t) ** 2
  const reveal = t * t * (3 - 2 * t)
  return {
    x: end.x + (32 - end.x) * remaining,
    z: end.z + 4 * remaining,
    reveal,
    stroke: Math.sin(t * 8 * Math.PI),
    speed: Math.min(1, 2 * (1 - t)),
    arrived: elapsed >= crossingSeconds,
  }
}

export function skiff() {
  return blocks((b) => {
    const navy = '#163e59',
      orange = '#ff7022',
      white = '#fffae4'
    for (let i = -4; i <= 4; i++) {
      const w = i === -4 ? 1.1 : i === -3 ? 2.2 : i === 4 ? 2.6 : 3
      b(i * 0.8, 0, 0, 0.8, 0.32, w - 0.15, navy)
      b(i * 0.8, 0.32, 0, 0.8, 0.55, w, orange)
      b(i * 0.8, 0.87, 0, 0.8, 0.19, w + 0.06, white)
      b(i * 0.8, 1.06, 0, 0.8, 0.06, w - 0.42, '#b67541')
    }
    for (const x of [-2, 0, 2]) b(x, 1.12, 0, 0.58, 0.16, 2.63, '#ffcf7c')
    b(2.7, 1.1, -0.75, 0.09, 2.4, 0.09, navy)
    b(3.24, 2.82, -0.75, 1.1, 0.61, 0.09, '#ff4d34')
    b(3.86, 3.05, -0.75, 0.22, 0.34, 0.09, '#ff4d34')
    b(-2.5, 1.1, 0, 0.6, 0.38, 0.7, navy)
    b(-2.5, 1.48, 0, 0.46, 0.36, 0.46, '#ffe575')
    for (const side of [-1, 1]) {
      b(2.05, 0.45, 1.5 * side, 0.76, 0.75, 0.14, white)
      b(2.05, 0.62, 1.58 * side, 0.43, 0.41, 0.1, orange)
    }
  })
}
export function foam() {
  return blocks((b) => {
    for (const side of [-1, 1])
      for (let i = 0; i < 24; i++) {
        b(
          1 + i * 0.44,
          0,
          side * (1.45 + i * 0.098 + Math.sin(i * 4) * 0.28),
          0.24 + (i % 4) * 0.21,
          0.07,
          0.23,
          i % 3 ? '#fffde6' : '#8cffff',
        )
      }
  })
}
