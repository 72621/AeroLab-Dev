import { blocks, wingSpan, wingX } from './blocks'

const ivory='#fff9db', amber='#ffbc32', steel='#294962'

// 开放式海边机库。两面墙单独剖开，绕机查看时始终能看见机翼。
export function makeApron(){
  return blocks(b=>{
    b(0,-.6,0,25,.54,23,'#5b7480')
    for(let i=-5;i<=5;i++)for(let j=-5;j<=5;j++){
      b(i*2,-.06,j*2,1.977,.06,1.977,['#a0b4b7','#a7bbbd','#afc2c0'][Math.abs(i*3+j*7)%3])
    }
    b(0,0,0,15.6,.018,16.8,'#78959e')
    for(let i=-7;i<=7;i++) {
      b(i,.018,0,.016,.006,16,'#8ba8ad')
      b(0,.018,i,15,.006,.016,'#8ba8ad')
    }
    for(const k of [-1,1]){
      b(7.62*k,.02,0,.085,.008,16.55,amber)
      b(0,.02,8.21*k,15.28,.008,.085,amber)
      for(let i=-8;i<9;i++) {
        b(i*.72,.028,8*k,.33,.007,.32,i%2?steel:amber,0,0,.27)
      }
      for(let i=0;i<3;i++){
        const x=k*(6.85+i*.59)
        b(x,.02,-7,.43,.11,.43,steel)
        b(x,.13,-7,.28,.32,.28,'#ff7025')
        b(x,.45,-7,.22,.15,.22,ivory)
        b(x,.60,-7,.16,.26,.16,'#ff7025')
      }
    }
    // 停机定位圆、地面定位线
    for(let i=0;i<96;i++){
      const a=Math.PI*2*i/96
      const tick = i%8===0
      b(Math.cos(a)*5.9,.024,Math.sin(a)*5.9,tick ? .39 : .072,.008,.37,tick ? amber : ivory,0,0,-a)
    }
    for(let i=-9;i<10;i++)b(i*.7,.032,0,.42,.009,.05,ivory)
    // 工具小车、备件箱
    for(const [x,z,c] of [[-6.8,4.3,'#ef673a'],[-6.8,-3.2,'#3483ae'],[4.9,-7.21,'#ed7431']] as const){
      b(x,.18,z,1.75,.88,.87,c)
      b(x,1.06,z,1.84,.13,.92,steel)
      for(const k of [-1,1])b(x+.62*k,.03,z,.28,.29,.7,steel)
      for(let i=0;i<3;i++)b(x,.4+i*.26,z+.44,1.34,.05,.035,ivory)
      b(x-.38,1.2,z,.44,.34,.42,amber)
    }
  })
}
export function makeHangarWall(){
  return blocks(b=>{
    b(0,-.04,0,21,1.01,.42,steel)
    b(0,.97,0,21,2.75,.27,'#537e94')
    for(let i=-5;i<=5;i++){
      b(i*2,0,.23,.22,5.7,.48,steel)
      b(i*2,.01,.38,.28,1.18,.35,amber)
      b(i*2,3.06,.54,.17,.54,.46,ivory)
      if(i===5)continue
      b(i*2+1,1.3,.156,1.67,1.43,.085,'#79c9da')
      b(i*2+1,2.54,.2,1.67,.19,.08,'#c1f1eb')
      b(i*2+1,2.88,.25,1.95,.08,.36,steel)
    }
    b(0,3.64,0,21,.26,.91,ivory)
    b(0,5.51,0,21,.26,.91,'#326485')
    b(0,5.39,.15,20,.10,.47,amber)
  })
}

// 标尺两端精确落在投影翼尖的位置，切换视角时标尺跟飞机一起转动。
export function makeMeasure(area:number){
  const half=wingSpan(area)/2
  return blocks(b=>{
    const x=3.9
    b(x,.048,0,.039,.018,2*half,'#ffffff')
    for(let j=-Math.floor(half*2);j<=half*2;j++) {
      b(x-.07,.05,j*.5,j%2 ? .17 : .28,.024,.04,ivory)
    }
    for(const k of [-1,1]){
      b(x,.045,k*half,.68,.03,.105,amber)
      b((x+wingX)/2,.044,k*half,x-wingX,.02,.035,ivory)
      b(wingX,.046,k*half,.36,.028,.13,amber)
    }
  })
}

export function makeTunnelFloor(){
  return blocks(b=>{
    b(0,-5.26,0,54,.25,35,'#082739')
    for(let i=-16;i<=16;i++){
      b(0,-5,i,52,.027,.024,i%5?'#15526a':'#26859c')
      b(i,-5,0,.024,.025,35,i%5?'#15526a':'#26859c')
    }
    for(const k of [-1,1]){
      b(k*8,-5,0,.12,.1,17,'#39c2d4')
      for(let i=0;i<9;i++) b(k*8.3,-5,(i-4)*2,.6,.08,.12,'#61bac9')
      b(0,-5,k*8,16,.045,.05,'#39a3bc')
    }
  })
}
