import type { Design } from './sim'
import type { State } from './landing'

export type Launch = Design & { peak: number; twr: number; burn: number }
export type Scores = Partial<Record<'manual' | 'auto', State>>

export function retry(scores: Scores, mode: keyof Scores): Scores {
  return { ...scores, [mode]: undefined }
}

export const labels = { fuel: '燃料', payload: '载荷', thrust: '推力' }
export function changes(a: Design, b: Design) {
  return (Object.keys(labels) as (keyof Design)[]).filter(key => a[key] !== b[key])
}

export function signed(n: number, decimals = 0) {
  return (n > 0 ? '+' : '') + n.toFixed(decimals)
}
