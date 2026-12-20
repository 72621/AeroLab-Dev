import {berth} from './voyage'
import { blocks } from './blocks'
export function makeCampus(cols: number) {
  const rows = 6 / cols
  return blocks((b) => {
    const hw = cols * 8 + 1,
      hd = rows * 8 + 1
    const dock=berth(cols)
    const islandH = 0
    const seed = (n: number) => {
      let s = n % 2147483647
      if (s <= 0) s += 2147483646
      return () => {
        s = (s * 16807) % 2147483647
        return (s - 1) / 2147483646
      }
    }
    const rnd = seed(20240611)

    for (let z = -hd; z <= hd; z++) {
      const edge = Math.max(0, Math.abs(z) - hd + 5)
      const w = hw - Math.round(edge * edge * 0.21)
      b(0, -1.32, z, 2 * w + 3 + rnd(), 0.12, 1, '#a1f1ea')
      b(0, -1.2, z, 2 * w + 1, 0.81, 1, '#ffdc89')
      b(0, -0.39, z, 2 * w - 2, 0.39, 1, Math.floor(z / 3) % 2 ? '#abd96a' : '#b3de72')
    }
    for (let i = 0; i < 1200; i++) {
      const x = rnd() * 160 - 80,
        z = rnd() * 120 - 60
      if (Math.abs(x) > hw + 2 || Math.abs(z) > hd + 1)
        b(x, -1.25, z, 0.25 + rnd() * 1.5, 0.04, 0.12, i % 3 ? '#92e8f8' : '#fffafa')
    }
    for (let r = 0; r < rows; r++) {
      const z = (r - (rows - 1) / 2) * 16 + 5
      b(0, 0, z, hw * 2 - 9, 0.06, 2.1, '#f5daa2')
      for (let i = -hw + 5; i < hw - 4; i += 2) b(i, 0.06, z, 1.91, 0.02, 1.7, '#ffebc4')
    }
    for (let i = 1; i < cols; i++) b((i - cols / 2) * 16, 0, 5, 1.9, 0.05, hd * 2 - 16, '#f5daa2')
    if (cols === 3) {
      b(0, 0, 0, 40, 0.07, 3.25, '#506984')
      for (let x = -18; x <= 18; x += 2) b(x, 0.07, 0, 1, 0.02, 0.15, '#fff9e7')
      for (const s of [-1, 1])
        for (let i = -2; i <= 2; i++) b(s * 19, 0.07, i * 0.55, 1.5, 0.02, 0.3, '#fff9e7')
    }
    // houses centers
    const centers: Array<[number, number, number, number]> = []
    for (let c = 0; c < cols; c++)
      for (let r = 0; r < rows; r++) {
        const cx = (c - (cols - 1) / 2) * 16,
          cz = (r - (rows - 1) / 2) * 16
        centers.push([cx, cz, c, r])
      }

    for (const [x, z] of centers) b(x, 0, z + 3.6, 2, 0.05, 2, '#efcf99')
    // pine trees layered, flowers, lamps, fences
    const tree = (x: number, z: number, s: number) => {
      b(x, islandH, z, 0.5 * s, 1.8 * s, 0.5 * s, '#8a5a35')
      const green = ['#2e8b57', '#3c9d62', '#50b36f']
      for (let l = 0; l < 4; l++) {
        const w = 2.4 * s - l * 0.45 * s
        b(x, islandH + 1 * s + l * 0.75 * s, z, w, 0.83 * s, w, green[l % 3], 0, 0, 0.1)
      }
    }

    for (const [x, z] of centers) {
      tree(x - 5.8, z - 2, 0.84 + rnd() * 0.4)
      tree(x - 5.4, z, 0.68)
      tree(x + 5.5, z + 1.2, 0.85)
      tree(x + 3.8, z - 4.8, 1)
    }
    for (let i = 0; i < Math.floor(cols * rows * 4); i++) {
      const x = Math.round((rnd() * 2 - 1) * (hw - 3)),
        z = Math.round((rnd() * 2 - 1) * (hd - 3))
      let ok = true
      for (const [cx, cz] of centers) {
        if (Math.abs(x - cx) < 5.5 && Math.abs(z - cz) < 4.5) {
          ok = false
          break
        }
      }
      if (Math.abs(x) < 2.5) ok = false
      if (!ok) continue
      const col = ['#ff6fa8', '#ffd166', '#ff8c42', '#c77dff', '#7be0ff'][Math.floor(rnd() * 5)]
      b(x, islandH + 0.08, z, 0.3, 0.3, 0.3, col)
      b(x + 0.35, islandH + 0.08, z + 0.2, 0.22, 0.22, 0.22, col)
      b(x - 0.2, islandH, z, 0.2, 0.45, 0.2, '#3c9d62')
    }
    const lamp = (x: number, z: number) => {
      b(x, islandH, z, 0.25, 2.6, 0.25, '#3d4a5c')
      b(x, islandH + 2.65, z, 0.42, 0.42, 0.42, '#fff4b0')
      b(x, islandH + 2.4, z + 0.12, 0.6, 0.18, 0.28, '#3d4a5c')
    }
    for (const [x, z] of centers) lamp(x + 4, z + 3.4)
    // fences around grass edges, gaps
    for (let x = -hw + 2; x <= hw - 2; x += 1) {
      if ((x + 100) % 9 === 0) continue
      b(x, islandH, -hd + 2, 0.18, 0.7, 0.18, '#f0d9a6')
      b(x, islandH + 0.45, -hd + 2, 1, 0.12, 0.12, '#f0d9a6')
      if(Math.abs(x-dock.x)<2)continue
      b(x, islandH, hd - 2, 0.18, 0.7, 0.18, '#f0d9a6')
      b(x, islandH + 0.45, hd - 2, 1, 0.12, 0.12, '#f0d9a6')
    }
    for (let z = -hd + 2; z <= hd - 2; z += 1) {
      if (Math.abs(z - hd * 0.22) < 1.6) continue
      if ((z + 100) % 9 === 0) continue
      b(-hw + 2, islandH, z, 0.18, 0.7, 0.18, '#f0d9a6')
      b(-hw + 2, islandH + 0.45, z, 0.12, 0.12, 1, '#f0d9a6')
      b(hw - 2, islandH, z, 0.18, 0.7, 0.18, '#f0d9a6')
      b(hw - 2, islandH + 0.45, z, 0.12, 0.12, 1, '#f0d9a6')
    }
    // 学习岛南岸的登船栈桥
    for(let i=0;i<10;i++)b(dock.x,.01,hd-3+i*.65,3.2,.14,.61,i%2?'#ce884a':'#e89e56')
    for(const sign of [-1,1]){
      b(dock.x+sign*1.45,-1.25,hd+2.5,.35,1.9,.35,'#6f4834')
      b(dock.x+sign*1.45,.65,hd+2.5,.38,.15,.38,'#fff8d9')
    }
    // wooden pier at +x or +z edge
    const pierZ = Math.floor(hd * 0.22)
    for (let x = hw - 3; x <= hw + 7; x++) {
      b(x, -0.09, pierZ, 1, 0.18, 2.4, '#a86b3c')
      if (x % 2 === 0) {
        b(x, -0.95, pierZ - 1, 0.28, 1.0, 0.28, '#7a4d2b')
        b(x, -0.95, pierZ + 1, 0.28, 1.0, 0.28, '#7a4d2b')
      }
    }
    b(hw + 6, -0.05, pierZ - 1.2, 0.6, 0.5, 0.6, '#e8c37a')
    // rocks at coast
    for (let i = 0; i < 26; i++) {
      const a = rnd() * Math.PI * 2
      const x = Math.round(Math.cos(a) * (hw - 1 + rnd() * 3)),
        z = Math.round(Math.sin(a) * (hd - 1 + rnd() * 3))
      if (Math.abs(x) < hw - 1 && Math.abs(z) < hd - 1) continue
      b(x, -0.9, z, 1.2, 0.8, 1.2, '#8d99a6')
      b(x + 0.3, -0.35, z, 0.7, 0.5, 0.7, '#b8c2cc')
    }
    // buoys
    const buoy = (x: number, z: number, col: string) => {
      b(x, -1.05, z, 0.6, 0.8, 0.6, col)
      b(x, -0.35, z, 0.25, 0.55, 0.25, '#f7f7f7')
      b(x, -0.05, z, 0.32, 0.35, 0.32, '#ff5252')
    }
    buoy(-hw - 4, -hd * 0.3, '#ff5252')
    buoy(hw + 5, hd * 0.2, '#ffd84a')
    buoy(-hw * 0.8, hd + 5, '#7be0ff')
    buoy(hw * 0.5, -hd - 5, '#ff8c42')
    // small sailboats
    const boat = (x: number, z: number) => {
      b(x, -1.1, z, 2.2, 0.45, 1.1, '#ffffff')
      b(x, -0.6, z, 0.18, 2.2, 0.18, '#8a5a35')
      b(x + 0.5, -0.5, z, 0.9, 1.4, 0.12, '#ff9ec7', 0, 0, 0.1)
    }
    boat(-hw - 6, hd * 0.45)
    boat(hw + 7, -hd * 0.35)
  })
}
