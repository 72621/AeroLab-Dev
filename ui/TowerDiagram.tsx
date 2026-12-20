import { movementTime } from '../scene/towerTraffic'

function Plane() {
  return <g stroke="#173651" strokeLinejoin="round" strokeWidth="1.8" fill="#ff8437">
    <path d="M-17 -3h9l-5-8h4l10 8h10q6 0 8 3-2 3-8 3H1l-10 8h-4l5-8h-9l-3 3h-2l1-6-1-6h2z"/>
    <path d="M10-2v4" stroke="#fff8dc" strokeWidth="3"/>
  </g>
}

function TaxiMap({stage}: {stage:number}) {
  return <>
    <path fill="#cfe6c0" d="M0 0h324v110H0z"/>
    <path fill="#98c684" d="M0 10h17v8H0zM198 94h22v7h-22zM302 68h22v9h-22zM4 90h32v5H4z"/>
    <path fill="#7a9098" d="M0 37h265v37H0z"/>
    <path d="M0 55H231" stroke="#ffdf66" strokeWidth="2.5"/>
    <path d="M177 37V74M182 37V74" stroke="#ffdf66" strokeWidth="3"/>
    <path d="M188 37V74M193 37V74" stroke="#ffdf66" strokeWidth="3" strokeDasharray="5 3"/>
    <rect x="227" y="0" width="70" height="102" fill="#415b71"/>
    <path d="M232 0V98H292V0" fill="none" stroke="#fffceb" strokeWidth="2"/>
    <path d="M262 0V56" fill="none" stroke="#fffceb" strokeWidth="2" strokeDasharray="7 5"/>
    <path stroke="#fffceb" strokeWidth="3" d="M240 83v11m6-11v11m6-11v11m6-11v11m8-11v11m6-11v11m6-11v11m6-11v11"/>
    <text x="262" y="78" fill="#fffceb" fontSize="21">02</text>
    <text x="90" y="25">A 滑行道</text>
    <text x="181" y="97">等待线</text>
    <text x="42" y="97">3 号机位</text>
    <g className="atc-car" style={{transform:stage>=2?'translate(309px,22px)':'translate(262px,22px)'}}>
      <g stroke="#173651" strokeWidth="1.5">
        <path d="M-14 6V-7H4v3h6l4 5v5z" fill="#ff9835"/>
        <path d="M5-3h4l3 4H5z" fill="white"/>
        <path d="M-11 0H2" stroke="white" strokeWidth="3" strokeDasharray="4 2"/>
        <circle cx="-8" cy="7" r="3" fill="#173651"/><circle cx="9" cy="7" r="3" fill="#173651"/>
      </g>
    </g>
    {stage<2 && <><text x="180" y="25">检查车</text><path d="M206 21h32l-5-4m5 4-5 4" fill="none" stroke="currentColor" strokeWidth="1.6"/></>}
    <g className="atc-taxi" style={{transform:stage?'translate(146px,55px)':'translate(42px,55px)'}}><Plane/></g>
  </>
}

function Runway({flying,wind}:{flying:boolean;wind:number}) {
  return <>
    <rect width="324" height="110" fill="#cfe6c0"/>
    <text x="162" y="22">{wind ? '逆风 '+wind+' 米/秒' : '静风'} · {flying ? '沿 02 方向起飞' : '跑道已清空'}</text>
    <rect x="9" y="30" width="306" height="49" rx="2" fill="#415b71"/>
    <path stroke="#fffceb" strokeWidth="2" d="M12 34h300M12 75h300"/>
    <path d="M63 55h198" stroke="#fffceb" strokeWidth="2.5" strokeDasharray="10 7"/>
    <g fill="#fffceb" fontSize="22"><text x="39" y="62">02</text><text x="285" y="62">20</text></g>
    <text x="83" y="100">02 方向 →</text><text x="241" y="100">← 20 方向</text>
    <g className="atc-roll" style={{transform:flying?'translate(289px,19px)':'translate(82px,55px)'}}><Plane/></g>
  </>
}

function RadioLink({handoff}:{handoff:boolean}) {
  return <>
    <rect width="324" height="110" fill="#deeff3"/>
    <path fill="#bdd9df" d="M0 97h324v13H0z"/>
    {[false,true].map((departure,i)=><g key={i} transform={`translate(${i ? 263 : 61} 0)`}>
      <rect x="-50" y="10" width="100" height="78" rx="8" fill={handoff===departure?'#164960':'#fffdf3'}/>
      <g fill={handoff===departure?'#fffdf3':'#275268'}>
        <text y="34">{i?'离场管制':'塔台'}</text>
        <text y="55" fontSize="18">{i?'124.30':'118.70'}</text>
        <text y="75" fontSize="12">{handoff===departure?'已接通':handoff?'已移交':'待接通'}</text>
      </g>
    </g>)}
    <path d="M124 50h73l-7-6m7 6-7 6" stroke="#43868c" strokeWidth="2" fill="none"/>
    <g className="atc-link" style={{transform:handoff?'translate(183px,36px)':'translate(143px,36px)'}}><Plane/></g>
    <text x="162" y="75" fontSize="12">MHz</text>
  </>
}

// 每一步只突出一个判断依据。位置与 3D 画面共用同一阶段，回放时从上一阶段开始。
export function TowerDiagram({step,stage,wind,started}: {step:number;stage:number;wind:number;started:number}) {
  const label = step === 1 && stage === 2 ? '检查车驶离跑道，橙机仍在等待线外。' : [
    '橙机在 3 号机位，前方是 A 滑行道和黄色等待线。检查车在 02 跑道上。',
    '橙机在等待线外，检查车还在跑道上。',
    '检查车已离开。橙机在 02 端，另一端是 20。',
    '飞机已离地。塔台频率 118.70，离场频率 124.30。',
    '离场管制已接手。'
  ][stage]
  return <svg key={started} className={`atc-diagram motion-${started ? stage : 0}`} style={{animationDuration:movementTime[stage]+'ms'}}
    viewBox="0 0 324 110" role="img" aria-label={label}>
    {step<2 ? <TaxiMap stage={stage}/> : step===2 ? <Runway flying={stage>2} wind={wind}/> : <RadioLink handoff={stage>3}/>}
  </svg>
}
