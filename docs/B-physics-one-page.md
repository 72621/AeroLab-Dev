# B · 飞行模型一页说明

交付给 A（场景）、C（导师）、D（前端）。对应分支 `feat/physics`，提交 `79ab938`。公式只维护在 `physics/flight.ts`，接口见 `shared/types.ts`。

## 1. 升力与阻力（`tunnel`，风洞与飞行共用）
- 动压 q = ½·ρ·v²，ρ = 1.225 kg/m³；S = `design.area`；v = 合速度 = √((vx + 逆风)² + vy²)
- 升力系数 `cl = (0.22 + 0.095·min(α, 14°)) · exp(−0.135·max(0, α − 14°))`
- 阻力系数 `cd = 0.032 + 0.047·cl² + 0.02·max(0, α − 14°)`
- 升力 L = q·S·cl，阻力 D = q·S·cd，单位 N；失速判定 `stalled = α > 14°`

## 2. 质量设定
- `总质量 = 机身 mass + 机翼面积 × 11 kg/m² + 关卡载荷 payload`
- 每加 1 m² 机翼，机身质量不变但总质量 +11 kg。第 3 关 18 → 22 m² 时总质量 1618 → 1662 kg（+44 kg），**不能宣称质量完全不变**。

## 3. 14° 临界迎角（教学假设）
- α ≤ 14° 为附着流，14° 时 cl 峰值 = 1.55；15° 起失速，cl ≈ 1.35 且 `stalled=true`
- 试飞 `passed` 要求 `design.alpha ≤ 14`，所以 21° 橙机直接判「迎角超过失速阈值」

## 4. 参数步长与功率上限（`constrain`）
- ranges：面积 10–30 步长 1、质量 700–1200 步长 10、功率 90–210 步长 5、迎角 0–24 步长 1
- 先按步长取整，再夹到 [min, max]；功率上限 = `mission.powerCap`（关 01=210、关 02=190、关 03=195 kW）
- 例：关 03 请求 210 kW → 195 kW（有对应测试）

## 5. 推进与简化爬升
- 推力 = 0.8·power·1000 / max(18, 合速) N（低空速限幅）
- 期望爬升率 targetVy = clamp(0.8, 0.18·vx, 6) m/s；升力按需截断 `lift = min(可用, 需求)`
- 二维质点积分 dt = 0.025 s、上限 1200 步、跑道上有摩擦；教学简化，不代表真实包线

## 6. 能耗与评分
- `energy = power(kW) × t(s)`，单位 kJ，是模型估计（未细分推/阻做功）
- `score = min(100, 60 + 40·max(0, 1 − energy/2400))`，仅通过时有分

## 7. 通过判定与四种结果（C 的文案依据）
- `passed = end.x ≥ 200−1e-4 且 end.height > mission.obstacle 且 design.alpha ≤ 14`
- 结果：`试飞成功` / `迎角超过失速阈值` / `跑道内未能离地`（`liftoff === null`）/ `净空不足`（离地但终点高 ≤ 障碍）
- 例：关 03 18 m² 在 149.7 m 离地但终点高 0.8 m < 4 m → 净空不足；22 m² 终点高 5.3 m → 通过

## 8. 给 A / D 的回放接口
- `Flight.samples`：`{t, x, height, speed, lift, energy}`，约每 0.1 s 一帧，x 单调不减、数值有限
- `atTime(flight, t)`：t ∈ [0, end.t] 线性插值，t ≥ end.t 返回末帧；暂停条直接传 t=4 / t=8
- 单位已与 D 的图表核对：横轴秒、高度 m、速度 m/s、升力 N、能耗 kJ

## 9. 关卡清单（B 关卡设计，已扩到 6 关）
| id | 名称 | 教学点 | 原机问题 | 一条达标路径（示例） |
|----|------|--------|----------|----------------------|
| 01 | 飞起来 | 迎角太小、升力不足 | 未离地 | 迎角 12° |
| 02 | 消失的升力 | 14° 失速阈值 | 迎角 21° 失速 | 迎角 12° |
| 03 | 极限工程师 | 翼载荷 × 逆风 × 载荷 | 未离地 | 迎角 12° + 面积 22 m² |
| 04 | 过重的货舱 | 载荷/翼载荷（600 kg） | 未离地 | 面积 26 m² + 功率 210 kW（或减重） |
| 05 | 逆风与失速 | 地速 ≠ 空速，失速看迎角 | 迎角 17° 失速 | 迎角 12° |
| 06 | 六米高墙 | 多参数组合 | 未离地 | 面积 26 m² + 迎角 13° + 功率 185 kW |

## 10. 单因素实验台（`physics/lab.ts`，交付 A/D 画曲线的数据接口）
- `sweep(design, mission, factor, step?)` → `{factor, label, unit, baseline, points[]}`；每个 point 含 `{value, design, flight, liftoff, endHeight, passed, score, reason, energy, stallMargin}`，全部由 `simulate` 产生，保证与试飞一致
- `attribute(flight, mission)` → `Bottleneck[]`（每因素一条）：`{factor, verdict: already-ok | must-increase | must-decrease | impossible, current, target?, delta, evidence}`；`impossible` = 单参数范围内无解，UI 应提示组合改装
- 例：关 03 迎角 12° 扫面积，18 → 22 m² 恰好是末端 0.8 m → 5.3 m 的翻盘点
