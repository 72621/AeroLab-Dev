// 学员只选动作，台词和离线录音仍使用同一套晴空岛通话脚本。
type Choice = { label: string; error?: string }
export type Exchange = {
  title: string
  task: string
  call: string
  choices: [Choice, Choice]
  instruction: string
  readback: string
  clue: string
  why: string
  explanation: string
}

// 只有起飞指令需要按任务的风速区分音频。
export function clipId(step: number, line: 'call'|'tower'|'reply', wind: number) {
  const variant = step === 2 && line === 'tower' && wind ? '-'+wind : ''
  return step+'-'+line+variant
}

export function towerLesson(headwind: number): Exchange[] {
  const wind = headwind ? `地面风 020 度 ${headwind} 米每秒` : '静风'
  return [
    {
      title: '滑行', task: '飞机从机位出发，先去哪儿？',
      call: '晴空塔台，晴空 217，在 3 号机位，请求滑行。',
      choices: [
        { label: '滑到等待线前' },
        { label: '直接上跑道', error: '检查车还在跑道上。让橙机先沿滑行道走，停在黄色实线前。' }
      ],
      instruction: '晴空 217，沿 A 滑行至跑道 02 外等待。',
      readback: '沿 A 滑行至跑道 02 外等待，晴空 217。',
      clue: '飞机在地面上开动叫“滑行”。沿着图上的 A 滑行道找一找，哪里有黄色的等待线？',
      why: '滑行道和跑道有什么区别？',
      explanation: '滑行道连接停机位和跑道，飞机在这里慢慢行驶。跑道留给起飞加速和降落减速的飞机。'
    },
    {
      title: '等待', task: '飞行员准备好了，现在能起飞吗？',
      call: '晴空塔台，晴空 217，已到 A 等待点，准备好起飞。',
      choices: [
        { label: '允许起飞', error: '检查车还在跑道上。飞机加速后很难立刻停住，让它在线外等一等。' },
        { label: '等检查车离开' }
      ],
      instruction: '晴空 217，跑道 02 外等待，有车辆作业。',
      readback: '跑道 02 外等待，晴空 217。',
      clue: '看看窗外白色虚线旁的橙色检查车。飞机如果现在加速，会和谁共用一条路？',
      why: '飞行员为什么要把指令再说一次？',
      explanation: '把关键内容重复给塔台听，叫“复诵”。如果把“跑道外等待”听成“进入跑道”，塔台就有机会及时纠正。'
    },
    {
      title: '起飞', task: '跑道清空了，橙机该从哪一端起飞？',
      call: '晴空塔台，晴空 217，在跑道 02 外等待，请求起飞。',
      choices: [
        { label: '从 20 端起飞', error: '20 在跑道的另一头。飞行员报告的是 02，看看橙机旁边的白色数字。' },
        { label: '从 02 端起飞' }
      ],
      instruction: `晴空 217，${wind}，跑道 02，可以起飞。`,
      readback: '跑道 02，可以起飞，晴空 217。',
      clue: '同一条跑道可以有两个方向。把飞行员报出的数字和窗外跑道入口的数字对一对。',
      why: '同一条跑道为什么有两个号码？',
      explanation: '把跑道号码乘以 10，就能估算飞机朝向的罗盘读数。02 约是 20°，反方向要加 180°，约是 200°，所以另一端写着 20。'
    },
    {
      title: '移交', task: '飞机离地后，接下来该联系谁？',
      call: '晴空塔台，晴空 217，已离地，保持跑道航向。',
      choices: [
        { label: '联系离场管制' },
        { label: '联系地面管制', error: '地面管制主要照看机场地面上的交通。橙机已经飞起来了，找负责离场的管制员吧。' }
      ],
      instruction: '晴空 217，联系离场，频率 124.30。',
      readback: '联系离场，124.30，晴空 217，再见。',
      clue: '在晴空岛，塔台照看跑道附近的飞机。飞离机场时，负责离场的管制员会接手。',
      why: '为什么要换频道？',
      explanation: '各个管制席位分工合作。飞行员把电台从塔台的 118.70 调到离场的 124.30，就能听到下一位管制员的指令。'
    }
  ]
}

export type RadioState = {
  step: number
  error: string
  sent: string[]
}
export const startRadio: RadioState = {step: 0, error: '', sent: []}
type Action = {type: 'choose'; index: number} | {type: 'next'} | {type: 'reset'}

export function advanceRadio(state: RadioState, action: Action, rounds: Exchange[]): RadioState {
  if (action.type === 'reset') return startRadio
  const answered = state.step < state.sent.length
  if (action.type === 'next') {
    return answered && state.step + 1 < rounds.length
      ? {...state, step: state.step + 1, error: ''} : state
  }
  const round = rounds[state.step]
  const choice = round.choices[action.index]
  if (answered || !choice) return state
  if (choice.error) return {...state, error: choice.error}
  return {...state, error: '', sent: [...state.sent, round.instruction]}
}
