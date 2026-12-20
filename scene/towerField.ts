import { blocks, type Box } from './blocks'
import { runwayAngle, runwayX } from './towerTraffic'

const chalk = '#fffceb', asphalt = '#4c6273', taxi = '#ffcb42'

function markings(b: Box) {
  const r: Box = (x,y,z,w,h,d,c) => b(
    runwayX(-53) + x*Math.cos(runwayAngle)+z*Math.sin(runwayAngle),
    y, -53+z*Math.cos(runwayAngle)-x*Math.sin(runwayAngle),
    w,h,d,c,0,0,runwayAngle)
  r(0,-.2,-79,21,.16,184,'#afbac0')
  r(0,-.08,-79,18,.08,184,asphalt)
  for (const side of [-1,1]) {
    r(side*8.3,0,-79,.19,.035,183,chalk)
    for (let z=9;z>-172;z-=7) r(side*9.5,0,z,.23,.24,.23,'#fff7a2')
    for (let i=0;i<5;i++) r(side*(1.1+i*1.45),0,9,.74,.035,5,chalk)
    for (let i=0;i<3;i++) r(side*(4+i),0,-15,.6,.04,6,chalk)
    r(side*4.5,0,-32,2,.04,9,chalk)
  }
  for (let i=-6;i>-170;i-=10) r(0,0,i,.34,.04,5,chalk)
  // 02 从塔台方向可读。
  const digits = ['1110111','1010001','1010111','1010100','1110111']
  digits.forEach((row,i)=>[...row].forEach((cell,j)=>{
    if (cell==='1') r((j-3)*.94,0,.2+i*1.12,.96,.045,1.13,chalk)
  }))
}

function hangar(b: Box, x: number,z: number, color: string) {
  b(x,0,z,21,7,13,'#dddcd2')
  b(x,0,z+6.53,17,5.4,.2,'#324b64')
  for (let i=-3;i<=3;i++) b(x+i*2.3,.15,z+6.69,2.17,4.9,.14,'#93b6c4')
  b(x,4,z+6.83,16,.74,.14,'#427591')
  b(x,6.4,z,22,1.2,14,color)
  b(x,7.6,z,18,1,14,color)
  b(x,8.6,z,13,.9,14,color)
  b(x,9.5,z,7,.5,14,'#e7f5f8')
  for (const dx of [-9,9]) b(x+dx,0,z+6.7,1,6.4,.5,'#fff4de')
}

export function makeField() {
  return blocks(b=>{
    // 海湾、远岸与山脊。分层的方块保留基地的像素轮廓。
    b(0,-3,-130,1000,1,910,'#24a8c2')
    for (let i=0;i<135;i++) {
      const x=Math.sin(i*152.4)*291, z=-235+Math.cos(i*51.1)*167
      b(x,-1.95,z,2+i%11,.04,.64,i%3?'#65dae0':'#c0f4e6')
    }
    for (let layer=0; layer<2; layer++) {
      for(let i=-22;i<=22;i++){
        const x=i*15, z=-358+layer*71
        const ht=14+18*(1+Math.sin(i*.71+layer))+11*Math.sin(i*1.25)+9*Math.cos(i*.49)-layer*16 - Math.max(0,30-10*Math.abs(i))
        if (ht<1) continue
        b(x,-2,z,15.1,ht,52,layer?'#469697':'#729fbb')
        b(x,ht-2,z,15.2,4,51,layer?'#69aea0':'#83b8c8')
        b(x,-2,z+23,15.1,ht*.48,21,layer?'#59a6a1':'#77a6b8')
      }
    }
    b(0,-2,-115,161,1.7,238,'#ffdfa0')
    b(0,-.33,-115,151,.18,230,'#80be61')
    for(let i=0;i<55;i++) {
      const x=68*Math.sin(i*12.2), z=-21-Math.abs(Math.sin(2.329*i))*195
      b(x,-.15,z,3+i%10,.025,1+i%5,i%2?'#97ce66':'#70b45d')
    }
    // 机坪、A 滑行道、检查车通道与等待线。
    b(-32,-.14,-42,62,.11,34,'#97acb4')
    b(-23,-.08,-41,70,.07,12,'#697d85')
    b(28,-.09,-68,41,.065,7,'#748b94')
    b(-23,-.01,-41,63,.035,.26,taxi)
    for (const z of [-46.5,-35.5]) b(-25,0,z,64,.04,.18,taxi)
    for(const x of [4.9,5.5]) b(x,.04,-41,.22,.04,11,taxi)
    for (const x of [6.1,6.7]) for (let i=0;i<7;i++) b(x,.04,-46+i*1.6,.24,.04,.95,taxi)
    for (let i=0;i<5;i++) {
      b(-10-i*11,-.03,-52,.16,.045,10,taxi)
      b(-10-i*11,-.03,-54,6,.045,.22,taxi)
    }
    markings(b)
    hangar(b,-46,-83,'#2483ad')
    hangar(b,-22,-83,'#f1683e')
    b(-35,-.14,-66,56,.09,16,'#9caeb8')
    for(let i=0;i<68;i++) {
      const side = i%2 ? 1 : -1
      const x = side*(37+(i*31)%36), z=-72-(i*41)%150
      if(side<0 && z>-96) continue
      b(x,0,z,.9,3,.9,'#9d7451')
      b(x,2,z,3,3+i%3,3,i%3?'#40946d':'#67af58')
      b(x,5+i%3,z,1.8,1.7,1.9,'#68ba62')
    }
    for (const [x,z] of [[27,-56],[-13,-68],[24,-119]]) {
      b(x,0,z,.35,6,.35,'#eee7ce')
      for (let j=0;j<5;j++) b(x+j*.72,5.6-j*.12,z,.74,.91-j*.11,.91-j*.11,j%2?'#ffffed':'#ff6335')
    }
    for(let i=0;i<7;i++) {
      b(42,12-i*2,-89,1.2,2,1.2,i%2?chalk:'#eb573d')
    }
    b(42,14,-89,2,1,2,'#e94c43')
  })
}

export function makeSkyClouds() {
  const clouds = blocks(b=>{
    for (const [x,y,z,s] of [[-55,31,-155,1],[43,22,-123,.73],[11,47,-186,1.2],[-10,19,-159,.48],[113,40,-155,1.1],[-135,27,-151,.95]]) {
      b(x,y,z,38*s,4*s,9,'#f3fffe')
      b(x+s*3,y+4*s,z,24*s,4*s,9,'#fffffb')
      b(x,y+8*s,z,12*s,5*s,10,'#fffdfa')
      b(x-8*s,y+5*s,z,9*s,4*s,8,'#fcfffa')
    }
  })
  return clouds
}

export function makeInspectionCar() {
  return blocks(b=>{
    b(0,.6,0,5,1.28,2.35,'#ff7b25')
    b(-.4,1.88,0,3,1.1,2.2,'#1b4663')
    b(-.4,2.98,0,3.2,.25,2.31,chalk)
    b(-.4,3.23,0,1,.45,.75,'#ff5224')
    for (const side of [-1,1]) {
      for (const x of [-1.5,1.5]) {
        b(x,0,side*1.1,1.1,1.1,.5,'#162842')
        b(x,.3,side*1.38,.5,.5,.08,'#92a6af')
      }
      for(let j=0;j<9;j++) b(j*.53-2.1,1.28,side*1.19,.53,.5,.09,j%2?chalk:'#222e3d')
    }
  })
}
