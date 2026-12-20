// 晴空岛的空地通话教学脚本。每一轮都必须得到正确复诵才能进入下一轮。
type Choice = { text: string; error?: string }
export type Exchange = {
  title: string
  task: string
  call: string
  choices: Choice[]
  readback: string
  tip: string
  result: string
}

// 目前任务风速包含静风、5 m/s 和 8 m/s，只有起飞指令需要按风速区分音频。
export function clipId(step: number, line: 'call'|'tower'|'reply', wind: number) {
  const variant = step === 2 && line === 'tower' && wind ? '-'+wind : ''
  return step+'-'+line+variant
}

export function towerLesson(headwind: number): Exchange[] {
  const wind = headwind ? `地面风 020 度 ${headwind} 米每秒` : '静风'
  return [
    {
      title: '滑行', task: '引导飞机到等待点',
      call: '晴空塔台，晴空 217，在 3 号机位，请求滑行。',
      choices: [
        { text: '沿 A 滑行至跑道 02 外等待。' },
        { text: '沿 A 滑行，进入跑道 02。', error: '检查车还在跑道上。请让飞机停在跑道外的等待点。' },
        { text: '沿 A 滑行至跑道 20 外等待。', error: '看跑道入口的编号。今天从 02 端起飞，20 是反方向。' }
      ],
      readback: '沿 A 滑行至跑道 02 外等待，晴空 217。',
      tip: '先看橙色飞机的位置。A 是滑行道，02 是今天使用的跑道入口。滑行许可要说清停在哪里。',
      result: '橙机沿 A 滑行道前往等待点。'
    },
    {
      title: '等待', task: '检查跑道能否使用',
      call: '晴空塔台，晴空 217，已到 A 等待点，准备好起飞。',
      choices: [
        { text: '跑道 02，可以起飞。', error: '检查车还在跑道上。请让飞机继续等待。' },
        { text: '进入跑道 02 等待。', error: '进入跑道也会和检查车冲突。先在等待线外停住。' },
        { text: '跑道 02 外等待，有车辆作业。' }
      ],
      readback: '跑道 02 外等待，晴空 217。',
      tip: '留意跑道上的检查车。飞行员报告“准备好”后，仍需由你判断能否放行。',
      result: '飞机在等待线外停稳，检查车正驶离跑道。'
    },
    {
      title: '起飞', task: '核对呼号和跑道',
      call: '晴空塔台，晴空 217，在跑道 02 外等待，请求起飞。',
      choices: [
        { text: '跑道 20，可以起飞。', error: '跑道方向反了。把飞行员报告的 02 与窗外的入口编号核对一下。' },
        { text: '跑道 02，可以起飞。' },
        { text: '跑道 02，继续滑行。', error: '检查车已离开。请明确给出起飞许可。' }
      ],
      readback: '跑道 02，可以起飞，晴空 217。',
      tip: `检查车已报告脱离跑道。${wind}。发出许可后，再听一遍飞行员复诵的跑道号。`,
      result: '橙机进入 02 跑道，加速滑跑后离地。'
    },
    {
      title: '移交', task: '移交给离场管制',
      call: '晴空塔台，晴空 217，已离地，保持跑道航向。',
      choices: [
        { text: '联系离场，频率 118.70。', error: '118.70 是当前塔台频率。请核对离场席位的频率。' },
        { text: '联系地面，频率 121.90。', error: '飞机已经离地，下一站是离场管制。' },
        { text: '联系离场，频率 124.30。' }
      ],
      readback: '联系离场，124.30，晴空 217，再见。',
      tip: '塔台使用 118.70 MHz。下一位管制员在离场席位，注意核对新频率中的每一位数字。',
      result: '晴空 217 已复诵离场频率，完成移交。'
    }
  ]
}

export function transmission(round: Exchange, index: number, wind: number) {
  const choice = round.choices[index]
  if (!choice || choice.error) return null
  const report = round.title === '起飞' ? (wind ? `地面风 020 度 ${wind} 米每秒，` : '静风，') : ''
  return `晴空 217，${report}${choice.text}`
}

export type RadioState = {
  step: number
  choice: number | null
  error: string
  corrections: number
  sent: string[]
}
export const startRadio: RadioState = {step: 0, choice: null, error: '', corrections: 0, sent: []}
type Action = {type: 'pick'; index: number} | {type: 'send'} | {type: 'next'} | {type: 'reset'}

export function advanceRadio(state: RadioState, action: Action, rounds: Exchange[], wind: number): RadioState {
  const round = rounds[state.step]
  if (action.type === 'reset') return startRadio
  const answered = state.step < state.sent.length
  if (action.type === 'next') {
    return answered && state.step + 1 < rounds.length
      ? {...state, step: state.step + 1, choice: null, error: ''} : state
  }
  if (answered) return state
  if (action.type === 'pick') {
    return round.choices[action.index] ? {...state, choice: action.index, error: ''} : state
  }
  if (state.choice === null) return state
  const message = transmission(round, state.choice, wind)
  if (!message) return {...state, choice: null, error: round.choices[state.choice].error!, corrections: state.corrections + 1}
  return {...state, sent: [...state.sent, message]}
}
