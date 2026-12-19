import type { Design, Frame } from './sim'

export function LaunchView({ frame, design, phase }: { frame: Frame; design: Design; phase: string }) {
  const h = frame.h,
    t = frame.t,
    fuel = Math.max(0, Math.min(1, frame.fuel / design.fuel))
  const alt = Math.min(1, h / 12000)
  const ground = Math.min(500, h * 0.55)
  const showFlame = !!frame.lit && (phase === 'play' || phase === 'pause')
  const f = Math.floor(t * 12)
  const flick = f % 3
  const skyTop = `rgb(${60 - 50 * alt},${170 - 152 * alt},${225 - 175 * alt})`
  const skyBot = `rgb(${255 - 219 * alt},${235 - 170 * alt},${190 - 60 * alt})`
  const baseY = 340 - Math.min(26, h * 0.14)
  const rocketH = 210
  const top = baseY - rocketH
  const cx = 360

  return (
    <svg
      viewBox="0 0 720 420"
      width="100%"
      height="100%"
      preserveAspectRatio="xMidYMid slice"
      shapeRendering="crispEdges"
      style={{ display: 'block' }}
    >
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={skyTop} />
          <stop offset="80%" stopColor={skyBot} />
          <stop offset="100%" stopColor={alt > 0.6 ? '#04122b' : '#ffe8b0'} />
        </linearGradient>
        <linearGradient id="metal" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#c8d2dc" />
          <stop offset="35%" stopColor="#ffffff" />
          <stop offset="65%" stopColor="#e6edf3" />
          <stop offset="100%" stopColor="#8c99a6" />
        </linearGradient>
        <linearGradient id="orange" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#ff8a1f" />
          <stop offset="40%" stopColor="#ffd27a" />
          <stop offset="65%" stopColor="#ff9b2e" />
          <stop offset="100%" stopColor="#b34a00" />
        </linearGradient>
        <linearGradient id="sea" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#3d8fb8" />
          <stop offset="100%" stopColor="#1e5a80" />
        </linearGradient>
        <linearGradient id="grass" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#5aa84a" />
          <stop offset="100%" stopColor="#2f6b34" />
        </linearGradient>
        <clipPath id="winClip">
          <circle cx={cx} cy={top + 86} r="10" />
        </clipPath>
      </defs>
      <rect width="720" height="420" fill="url(#sky)" />
      {alt > 0.35 &&
        Array.from({ length: 26 }).map((_, i) => {
          const sx = (i * 97 + 37) % 720,
            sy = (i * 53 + 11) % 414
          const r = (i % 3) + 1
          return (
            <rect
              key={'s' + i}
              x={sx}
              y={sy}
              width={r}
              height={r}
              fill={i % 4 === 0 ? '#ffffff' : '#bfe3ff'}
              opacity={(alt - 0.35) / 0.65}
            />
          )
        })}
      <g opacity={Math.max(0, 1 - alt * 1.4)}>
        {Array.from({ length: 6 }).map((_, i) => {
          const cw = 46 + ((i * 29) % 34),
            ch = 10 + (i % 3) * 4
          const x = (i * 137 + t * 6) % 800 >> 0,
            y = 40 + ((i * 61) % 120) + h * 0.044
          return (
            <g key={'c' + i} transform={`translate(${x - cw},${y})`}>
              <rect x="0" y="0" width={cw} height={ch} fill="#ffffff" opacity="0.9" />
              <rect
                x={(cw * 0.15) | 0}
                y={(-ch / 2) | 0}
                width={(cw * 0.5) | 0}
                height={(ch / 2) | 0}
                fill="#ffffff"
                opacity="0.9"
              />
              <rect
                x={(cw * 0.55) | 0}
                y={(-ch * 0.7) | 0}
                width={(cw * 0.35) | 0}
                height={(ch * 0.7) | 0}
                fill="#ffffff"
                opacity="0.75"
              />
              <rect x="0" y={ch - 2} width={cw} height="2" fill="#cfe9ff" opacity="0.8" />
            </g>
          )
        })}
      </g>
      <g transform={`translate(0,${ground * 0.55})`} opacity={Math.max(0.25, 1 - alt)}>
        <path
          d="M0 250 L90 200 L160 226 L240 188 L330 228 L420 196 L520 222 L620 190 L720 220 L720 300 L0 300 Z"
          fill="#5b7f9e"
        />
        <path
          d="M0 268 L110 232 L220 258 L360 222 L480 256 L600 230 L720 252 L720 320 L0 320 Z"
          fill="#3e5e7c"
        />
      </g>
      <g transform={`translate(0,${ground * 0.55})`} opacity={Math.max(0.3, 1 - alt)}>
        <rect x="0" y="270" width="720" height="300" fill="url(#sea)" />
        {Array.from({ length: 9 }).map((_, i) => (
          <rect
            key={'w' + i}
            x={(i * 83 + ((t * 20) % 30)) % 720}
            y={282 + (i % 3) * 10}
            width={30 + (i % 4) * 10}
            height="2"
            fill="#9fe0ff"
            opacity="0.5"
          />
        ))}
      </g>
      <g transform={`translate(0,${ground})`}>
        <rect x="0" y="380" width="720" height="120" fill="url(#grass)" />
        <rect x="0" y="380" width="720" height="6" fill="#7fd05f" />
        <g transform={`translate(${-((t * 4) % 80)},0)`}>
          {Array.from({ length: 10 }).map((_, i) => (
            <g key={'tree' + i} transform={`translate(${i * 80 + 10},352)`}>
              <rect x="10" y="18" width="6" height="14" fill="#5a3d21" />
              <rect x="2" y="6" width="22" height="14" fill="#3d8a3d" />
              <rect x="6" y="0" width="14" height="8" fill="#56a84e" />
              <rect x="4" y="12" width="4" height="4" fill="#2f6b34" />
            </g>
          ))}
        </g>
        <rect x="0" y="362" width="720" height="18" fill="#4e8f3e" />
        <rect x="0" y="362" width="720" height="3" fill="#7fd05f" />
        <path d="M114 391h490l70 29H50Z" fill="#576677" />
        {Array.from({ length: 16 }, (_, i) => (
          <rect key={i} x={170 + i * 24} y="396" width="14" height="4" fill="#ffdd74" />
        ))}
        <path d="M460 366v-45h88v45z" fill="#798d9b" />
        <path d="M454 312h101v10H454z" fill="#ff7040" />
        <path d="M466 330h74v14h-74z" fill="#153855" />
        <path d="M468 332h70v6h-70z" fill="#79e0f1" />
        <path d="M504 312v-27" stroke="#33485c" strokeWidth="4" />
        <circle cx="504" cy="285" r="4" fill="#f4432b" />
        <g transform="translate(330,340)">
          <rect x="0" y="10" width="60" height="32" fill="#8a96a3" />
          <rect x="0" y="10" width="60" height="6" fill="#c3ced8" />
          <rect x="8" y="22" width="12" height="12" fill="#3a4652" />
          <rect x="28" y="22" width="24" height="10" fill="#5d6b7a" />
          <rect x="-6" y="38" width="72" height="10" fill="#5a6672" />
        </g>
        <g transform="translate(110 8)">
          <path fill="#b73929" d="M100 100h112v10H100zM100 211h110v9H100z" />
          <rect x="90" y="328" width="100" height="40" fill="#33485c" />
          <rect x="104" y={110} width="12" height="230" fill="#e8edf1" />
          <rect x="104" y={110} width="4" height="230" fill="#ffffff" />
          {Array.from({ length: 12 }).map((_, i) => {
            const y = 116 + i * 18
            return (
              <g key={'tw' + i}>
                <rect x="116" y={y} width="18" height="4" fill="#d6dde3" />
                <rect x="134" y={y + 4} width="18" height="4" fill="#e8edf1" />
                <rect x="152" y={y + 8} width="18" height="4" fill="#d6dde3" />
              </g>
            )
          })}
          {Array.from({ length: 6 }).map((_, i) => (
            <rect key={'tr' + i} x="104" y={116 + i * 38} width="66" height="5" fill="#c8302f" />
          ))}
          <rect x="164" y={110} width="6" height="230" fill="#9aa6b2" />
          <rect x="150" y={104} width="20" height="10" fill="#d6dde3" />
          <rect x="150" y={104} width="20" height="3" fill="#ffffff" />
        </g>
      </g>
      <g>
        {showFlame && (
          <g transform={`translate(${cx},${baseY + 8})`}>
            <rect x="-12" y="0" width="24" height={flick === 0 ? 26 : 34} fill="#ff9d1f" />
            <rect x="-7" y="0" width="14" height={flick === 1 ? 40 : 30} fill="#ffd84a" />
            <rect x="-3" y="0" width="6" height={flick === 2 ? 44 : 36} fill="#fff6b0" />
            <rect x="-18" y="4" width="10" height="12" fill="#ff6a00" opacity="0.8" />
            <rect x="8" y="4" width="10" height="12" fill="#ff6a00" opacity="0.8" />
            <rect x="-16" y="22" width="6" height="6" fill="#ffb347" />
            <rect x="10" y="18" width="5" height="5" fill="#ffb347" />
            <rect x="-4" y="30" width="4" height="4" fill="#ffcf66" />
          </g>
        )}
        <g>
          <polygon
            points={`${cx - 31},${baseY - 18} ${cx - 46},${baseY} ${cx - 31},${baseY} `}
            fill="#c8302f"
          />
          <polygon
            points={`${cx + 31},${baseY - 18} ${cx + 46},${baseY} ${cx + 31},${baseY} `}
            fill="#e8edf1"
          />
          <polygon
            points={`${cx - 31},${baseY - 18} ${cx - 31},${baseY} ${cx - 22},${baseY - 6}`}
            fill="#8c99a6"
          />
          <polygon
            points={`${cx + 31},${baseY - 18} ${cx + 31},${baseY} ${cx + 22},${baseY - 6}`}
            fill="#b0bcc6"
          />
          <rect x={cx - 29} y={baseY - 12} width="58" height="10" fill="#5d6b7a" />
          <rect x={cx - 24} y={baseY - 2} width="48" height="6" fill="#2e3843" />
          <rect x={cx - 18} y={baseY + 4} width="36" height="8" fill="#8a96a3" />
          <rect x={cx - 20} y={baseY + 8} width="40" height="4" fill="#3a4652" />
        </g>
        <g>
          <rect x={cx - 35} y={top} width={70} height={210 - 10} fill="url(#metal)" />
          <rect x={cx - 35} y={top} width="8" height={200} fill="#ffffff" opacity="0.5" />
          <rect x={cx + 27} y={top} width="8" height={200} fill="#6f7d8c" opacity="0.7" />
          <polygon
            points={`${cx},${top - 38} ${cx + 35},${top + 4} ${cx - 35},${top + 4}`}
            fill="url(#orange)"
          />
          <polygon
            points={`${cx},${top - 38} ${cx - 35},${top + 4} ${cx - 6},${top + 4}`}
            fill="#ffd27a"
            opacity="0.6"
          />
          <polygon
            points={`${cx},${top - 38} ${cx + 35},${top + 4} ${cx + 6},${top + 4}`}
            fill="#b34a00"
            opacity="0.5"
          />
          <path d={`M325 ${top + 7}h70v13h-70zM325 ${top + 171}h70v9h-70z`} fill="#fb7629" />
          <path d={`M325 ${baseY - 53}l-21 30v21h21zM395 ${baseY - 53}l21 30v21h-21z`} fill="#db4325" />
          <rect x={cx - 24} y={top + 30} width="48" height="10" fill="#e8edf1" />
          <rect x={cx - 24} y={top + 30} width="48" height="3" fill="#ffffff" />
          <rect x={cx - 24} y={top + 60} width="48" height="8" fill="#c8302f" />
          <rect x={cx - 24} y={top + 120} width="48" height="6" fill="#c8302f" />
          <rect x={cx - 24} y={top + 160} width="48" height="6" fill="#c8302f" />
          <rect x={cx - 16} y={top + 70} width="32" height="44" fill="#5d6b7a" />
          <rect x={cx - 14} y={top + 72} width="28" height="40" fill="#2e3843" />
          <circle cx={cx} cy={top + 86} r="10" fill="#8fd8ff" />
          <circle cx={cx} cy={top + 86} r="10" fill="none" stroke="#ffffff" strokeWidth="2" />
          <circle cx={cx - 3} cy={top + 83} r="3" fill="#ffffff" opacity="0.8" />
          <rect x={cx - 6} y={top + 130} width="12" height="20" fill="#8a96a3" />
          <rect x={cx - 6} y={top + 130} width="3" height="20" fill="#e8edf1" />
          <rect x={cx - 4} y={top + 132} width="8" height="16" fill="#3d8fb8" />
          <rect x={cx + 18} y={top + 72} width="8" height={Math.round(108)} fill="#22303c" />
          <rect
            x={cx + 18}
            y={top + 72 + Math.round(108 * (1 - fuel))}
            width="8"
            height={Math.round(108 * fuel)}
            fill="#ffd84a"
          />
          <rect
            x={cx + 20}
            y={top + 72 + Math.round(108 * (1 - fuel))}
            width="2"
            height={Math.round(108 * fuel)}
            fill="#fff6b0"
          />
          <rect x={cx - 16} y={top + 176} width="32" height="10" fill="#8a96a3" />
          <rect x={cx - 16} y={top + 176} width="32" height="3" fill="#ffffff" />
        </g>
        <g transform={`translate(${cx - 31},${baseY - 56})`}>
          <polygon points="0,0 18,10 18,26 0,26" fill="#e8edf1" />
          <polygon points="0,0 18,10 18,16 0,8" fill="#ffffff" />
          <polygon points="0,18 18,28 18,26 0,26" fill="#9aa6b2" />
        </g>
      </g>
    </svg>
  )
}
