import * as T from 'three'
import { runway as finishX } from '../physics/flight'

// 同一批方块共用一次 GPU 绘制。坐标从块的底面中心开始。
export function blocks(make:(b:Box)=>void) {
  const cells: {m:T.Matrix4,c:T.Color}[]=[]
  const cursor=new T.Object3D()
  make((x,y,z,w,h,d,color,rz=0,rx=0,ry=0)=>{
    cursor.position.set(x,y+h/2,z)
    cursor.rotation.set(rx,ry,rz)
    cursor.scale.set(w,h,d)
    cursor.updateMatrix()
    cells.push({m:cursor.matrix.clone(),c:new T.Color(color)})
  })
  const mesh=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshLambertMaterial({flatShading:true}),cells.length)
  cells.forEach((v,i)=>{mesh.setMatrixAt(i,v.m);mesh.setColorAt(i,v.c)})
  mesh.computeBoundingSphere()
  mesh.castShadow = mesh.receiveShadow = true
  return mesh
}
export type Box=(x:number,y:number,z:number,w:number,h:number,d:number,color:string,rz?:number,rx?:number,ry?:number)=>void
function random(seed:number) {
  return ()=> (seed=(1664525*seed+1013904223)>>>0)/4294967296
}
const white='#fff9db', dark='#234358', red='#ed523c', glass='#409bc1', yellow='#ffc53c'

// 等效矩形翼，固定展弦比。翼端、工坊标尺和风洞使用同一个几何尺寸。
export const wingSpan = (area:number) => Math.sqrt(area * 6.8)
export const wingX = .54
export const axleY = 1.43
export const deckY = .24
export const propX = 3.62
export const propRadius = 1.25

export const partIds=['body','wing','tail','cabin','gear','engine'] as const
export type PartId=typeof partIds[number]

// 整机、组装件和零件缩略图共用同一份几何数据。
export function makePlane(area:number, color:string, incidence=0, part?:PartId) {
  const span = wingSpan(area), chord = area/span
  const rubber = '#172638', shell = '#fff4d9', frame = '#123346'
  return blocks(b=>{
    const draw=(id:PartId):Box=>!part||part===id?b:()=>{}
    const body=draw('body'),wing=draw('wing'),tail=draw('tail')
    const cabin=draw('cabin'),gear=draw('gear'),engine=draw('engine')
    // +X 是机头。机身与机轮始终共用 y=0 的接地面，工坊只转动机翼。
    body(-.18,.87,0,5.84,1.02,1.32,color)
    body(.32,.72,0,4.82,.24,1.16,shell)
    body(-2.71,1.12,0,2.52,.7,.84,color)
    body(-3.67,1.35,0,1.42,.51,.55,color)
    tail(-3.78,1.78,0,1.35,.58,.29,color)
    tail(-3.96,2.36,0,1.01,.53,.3,color)
    tail(-4.08,2.89,0,.78,.22,.31,shell)
    tail(-4.29,1.89,0,.3,.96,.33,frame)
    tail(-3.57,1.61,0,1.29,.16,3.9,color)
    tail(-3.77,1.57,0,.46,.08,3.75,frame)
    // 发动机整流罩、散热口、螺旋桨轮毂
    engine(2.92,.88,0,.93,1.12,1.42,color)
    engine(2.58,.86,0,.19,1.16,1.45,shell)
    engine(3.35,1.01,0,.36,.84,1.06,frame)
    engine(propX,axleY-.22,0,.41,.44,.44,color)
    engine(propX+.25,axleY-.14,0,.14,.28,.28,shell)
    // 玻璃座舱和窗框
    cabin(.39,1.89,0,2.18,.79,1.21,frame)
    cabin(.42,2.66,0,1.96,.12,1.29,shell)
    cabin(.41,2.78,0,1.67,.09,1.08,color)
    cabin(1.51,2.01,0,.13,.58,1.06,'#4ac4df',.18)
    cabin(1.55,1.86,0,.35,.18,1.24,frame)
    cabin(-.97,1.85,0,.39,.46,1.08,color)
    cabin(-1.43,1.88,0,.07,.66,.07,frame)
    for (const k of [-1,1]) {
      cabin(.4,2,k*.615,1.93,.53,.05,'#3194b1')
      cabin(.39,2.41,k*.642,1.95,.12,.02,'#99f4fa')
      cabin(.45,1.95,k*.66,.11,.64,.06,frame)
      body(-1.86,1.36,k*.67,1.33,.21,.04,shell)
      body(-2.45,1.25,k*.69,.18,.45,.05,shell)
      tail(-3.56,1.595,k*1.67,1.32,.2,.26,shell)
      tail(-3.73,2.02,k*.16,.38,.23,.03,shell)
      for (let i=0;i<3;i++) body(2.07+i*.13,1.66,k*.67,.069,.22,.06,frame)
      // 翼面各部件都绕翼弦中心旋转。翼尖的两个色块也在真实翼展以内。
      const panel=(x:number,y:number,z:number,w:number,h:number,d:number,c:string)=>{
        const a = incidence * Math.PI/180
        wing(wingX+x*Math.cos(a)-y*Math.sin(a),axleY+x*Math.sin(a)+y*Math.cos(a)-h/2,k*z,w,h,d,c,a)
      }
      const tip = span/2
      panel(0,0,tip/2,chord,.18,tip,color)
      panel(.12*chord,.095,tip/2,chord*.48,.052,tip-.12,color)
      panel(-.36*chord,.098,tip*.54,chord*.029,.025,tip*.73,'#9b573e')
      panel(0,0,tip-.88,chord+.012,.26,.43,shell)
      panel(0,0,tip-1.31,chord+.012,.26,.12,shell)
      panel(0,0,tip-.14,chord+.01,.26,.28,frame)
      panel(chord*.31,.14,tip-.10,.28,.1,.18,k>0?'#59f7a4':'#ff5646')
      gear(.89,.26,k*.88,.15,.73,.15,frame,0,-k*.24)
      gear(.88,0,k*1.01,.56,.56,.32,rubber)
      gear(.88,.14,k*1.18,.28,.28,.07,'#b5d3d8')
      gear(.88,.208,k*1.22,.14,.14,.04,frame)
    }
    gear(-2.72,.16,0,.15,1.02,.17,frame)
    gear(-2.72,0,0,.37,.37,.24,rubber)
  })
}

function pine(b:Box,x:number,z:number,k:number) {
  b(x+.42,.02,z+.15,2.35*k,.05,2*k,'#60994e')
  b(x,0,z,.45*k,1.4*k,.45*k,'#925433')
  for(let i=0;i<4;i++){
    const w=(2.28-.49*i)*k
    b(x,(.78+i*.73)*k,z,w,.94*k,w,['#13785c','#188f65','#2daf67','#5ac967'][i])
  }
}
function runway(b:Box,z:number,length:number,w:number) {
  b(0,.04,z,length+1,.09,w+.9,'#a5aa9f')
  b(0,.13,z,length,.108,w,'#485d74')
  for(const k of [-1,1]){
    b(0,.238,z+k*(w/2-.35),length-.8,.01,.12,white)
    for(let i=-3;i<=3;i++)b(k*(length/2-2),.238,z+i*w*.109,2.3,.01,.41,white)
    for(let i=0;i<length/4;i++)b(-length/2+.6+4*i,.21,z+k*(w/2+.22),.3,.17,.22,yellow)
  }
  for(let i=-length/2+5;i<length/2-4;i+=4)b(i,.238,z,2,.01,.16,white)
}

export function makeIsland() {
  const rand=random(919)
  return blocks(b=>{
    const rows=[13,19,22,25,27,29,29,30,31,31,31,31,30,30,28,27,24,20,15,9]
    rows.forEach((extent,i)=>{
      const z=i*2-19, x=1.4*Math.sin(i*.7)
      b(x,-1.69,z,2*extent+12,.14,2.01,'#3ad5d4')
      b(x,-1.55,z,2*extent+7,.1,2.02,'#83ece3')
      b(x,-1.45,z,2*extent+4,.17,2.03,'#d7ffff')
      b(x,-1.3,z,2*extent+2.8,.84,2.04,'#db9b56')
      b(x,-.54,z,2*extent+1.6,.23,2.05,'#ffdd91')
      b(x,-.34,z,2*extent,.34,2,['#8ccf57','#95d05a','#92cc51'][i%3])
      for(let j=0;j<extent/4;j++)b(x+(rand()-.5)*(2*extent-2),.01,z+rand()-.5,.6+rand()*1.6,.015,.55,rand()<.5?'#76bb57':'#b1df64')
    })
    for(let k of [-1,1]){
      for(let i=0;i<13;i++){
        const a=rand()*Math.PI, x=k*(33+rand()*6)*Math.sin(a),z=(23+rand()*5)*Math.cos(a)
        const s=.4+rand()*1.2
        b(x,-1.48,z,2.8*s,.1,2.6*s,'#c0fbef')
        b(x,-1.39,z,1.9*s,.9*s,1.66*s,'#708b92')
        b(x,-1.39+.9*s,z,1.15*s,.46*s,1.06*s,'#91ac9e')
      }
    }
    // 停机坪和滑行道
    b(-1,.035,-5,47,.06,10,'#bdc2b4')
    b(-1,.06,-2.3,49,.07,3.4,'#788996')
    b(-1,.135,-2.3,49,.015,.13,yellow)
    for(const x of [-23,-11,4,21]){
      b(x,.05,-.13,2.8,.08,4.3,'#788996'); b(x,.14,-.13,.13,.02,4.3,yellow)
    }
    runway(b,4,55,7)
    for(const [x,z,k] of [[-22,-12,1.3],[-26,-10,1.1],[-27,-7,.8],[-23,-15,1.2],
      [-11,-14,1.2],[-6,-16,1.5],[-4,-16,.88],[7,-15,1.4],[11,-14,1.1],[23,-11,1.3],
      [26,-8,.84],[27,-5,.68],[-21,12,1],[-18,14,.87],[-16,11,.75],[-11,16,.83],
      [10,16,.67],[15,13,.85],[19,11,1],[22,11,.7],[26,10,.84]])pine(b,x,z,k)

    // 蓝顶机库
    const hx=-15
    b(hx,0,-9,14,.21,9.8,'#849193')
    b(hx,.21,-9,12.6,4.7,8.4,'#efe9c8')
    for(let i=0;i<4;i++){
      b(hx,4.9+i*.42,-9,13.45-i*2.55,.46,9.24,i?'#3786be':'#236caa')
      for(let j=0;j<4;j++) b(hx,5.26+i*.42,-12.8+j*2.6,13.55-i*2.55,.18,.15,'#78bee1')
    }
    b(hx,.22,-4.77,9.3,3.88,.25,'#243a4e')
    for(let i=0;i<4;i++)b(hx,2.86+i*.32,-4.53,9.35,.3,.28,'#7eb1c1')
    for(const k of [-1,1]){
      b(hx+k*4.9,.2,-4.54,.48,4.34,.47,'#e6a03d')
      b(hx+k*5.91,.22,-4.67,.66,1.9,.33,'#d47435')
    }
    b(hx,4.26,-4.44,10.3,.35,.8,white)
    b(hx,4.85,-4.34,1.84,.63,.22,yellow)
    for(let i=0;i<4;i++) b(hx+6.35,2.53,-11.7+i*1.69,.2,1.3,1.18,glass)
    // 机场塔台与雷达
    b(0,.1,-11,8.2,.62,7.2,'#89969c')
    b(0,.72,-11,5.1,8,4.7,'#fff0cf')
    for(let j=0;j<3;j++){
      b(0,2.4+1.9*j,-8.62,2.75,.98,.1,glass)
      b(2.58,2.4+1.9*j,-11,.1,.98,2.94,dark)
    }
    b(0,1,-8.62,1.4,1.6,.14,dark)
    b(0,7.78,-11,7.25,.66,6.51,dark)
    b(0,8.44,-11,6.46,2.03,5.9,'#3f96bd')
    for(let i=-3;i<=3;i++)b(i,8.44,-8.04,.13,2.03,.15,dark)
    b(0,10.47,-11,7.16,.5,6.41,white)
    for(let i=0;i<8;i++)b(-3.08+.88*i,10.97,-11,.881,.66,6.2,i%2?red:white)
    b(0,11.63,-11,4.3,.52,4.1,'#6991a1')
    b(0,12.15,-11,.38,1.3,.38,dark)
    b(2.2,11.4,-12,.13,4,.13,red);b(2.2,15.4,-12,.3,.37,.3,white)
    // 橙色风洞与防护圈
    const tx=15
    b(tx,.11,-9,12.5,.58,10,'#889ba4')
    b(tx,.69,-9,10.5,5.6,7.8,'#478da3')
    for(let i=0;i<4;i++){
      b(tx,6.28,-12.42+2.28*i,10.86,.39,.4,'#7ad6e7')
      b(tx+5.28,1,-12.42+2.28*i,.32,5.4,.42,white)
    }
    b(tx,.7,-5.04,9.84,5.7,.64,'#ed732d')
    b(tx,1.04,-4.64,7.36,5.24,.3,dark)
    b(tx,1.47,-4.47,5.45,4.41,.2,'#0c2f47')
    for(let k of [-1,1]){
      b(tx+k*4.43,.84,-4.46,.67,5.28,.46,'#ffbd52')
      b(tx+k*2.5,6.28,-9,1,1.21,6.11,'#75bace')
    }
    b(tx,6.37,-5,10.31,.53,1.18,'#ffc450')
    // 集装箱、塔台车和风向袋
    for (const [x,z] of [[-9,11],[-6,11],[-6,14],[5,-6],[8,-6]]) {
      b(x,.1,z,2.8,1.49,2.2,x===-6?'#eb7131':'#4087ac')
      for(let j=-1;j<=1;j++)b(x+j,.12,z+1.1,.09,1.44,.09,white)
    }
    b(-7,.21,-2.24,3.3,1.12,1.65,'#e97933')
    b(-5.64,1.03,-2.24,1.28,.82,1.6,white);b(-5.64,1.21,-1.42,1,.44,.09,dark)
    for(const x of [-8,-5.79])b(x,.16,-2.24,.54,.54,1.87,dark)
    b(12,0,10,.17,4,.17,white)
    for(let i=0;i<6;i++)b(12-.58*i,3.59-.09*i,10,.64,1-.1*i,1-.1*i,i%2?white:red)
    // 近岸木栈桥
    for(let i=0;i<11;i++)b(2,-.22,17.4+i*.92,4.62,.39,.85,i%2?'#e6ac68':'#dc9256')
    for(let i=0;i<4;i++)for(const k of [-1,1]){
      b(2+k*2.15,-1.43,17.4+i*3,.46,2.14,.46,'#8e4d33')
      b(2+k*2.15,.71,17.4+i*3,.53,.18,.53,white)
    }
    b(7,-1.4,24,5.26,.88,2.48,red);b(7,-.52,24,6.32,.4,3.03,white)
    b(6.68,-.12,24,2.7,1.13,2,glass);b(6.68,1.01,24,2.98,.22,2.28,white)
    b(7.6,1.23,24,.13,1.25,.13,dark)
    // 把外海铺成有潮线、沙滩和松树的小岛，给航道留出空间。
    for(const [x,z,r] of [[-43,-14,5],[38,-32,5],[51,8,4],[-49,12,4],[27,53,5],[-15,-49,4],[-6,59,3]]){
      for(let j=-3;j<=3;j++){
        const width=r*[.86,1.44,1.96,2.12,1.97,1.65,.92][j+3]
        const here=z+j*r*.32
        b(x,-1.65,here,width+4,.14,r*.33,'#62e3d6')
        b(x,-1.51,here,width+1.7,.12,r*.33,'#b4fff0')
        b(x,-1.4,here,width,1.04,r*.33,'#ffda8e')
        b(x,-.36,here,width-.92,.42,r*.33,'#8bcc5a')
      }
      pine(b,x-r*.5,z,.9)
      pine(b,x-r*.2,z-r*.4,1.2)
      pine(b,x+r*.45,z+r*.3,.76)
    }
    // 西北侧航标灯塔
    const lx=-41,lz=-14
    b(lx,0,lz,3.6,.7,3.6,dark)
    for(let j=0;j<4;j++)b(lx,.7+j*1.45,lz,2.8-j*.25,1.45,2.8-j*.25,j%2?red:white)
    b(lx,6.5,lz,3,.35,3,dark)
    b(lx,6.85,lz,1.8,1.3,1.8,'#ffe564')
    b(lx,8.15,lz,2.6,.4,2.6,red)
    b(lx,8.55,lz,1.6,.48,1.6,red)
    b(lx,9.03,lz,.25,1.2,.25,dark)
    // 南侧学习工坊高地
    const shore=[9,14,16,16,15,12,8]
    shore.forEach((w,i)=>{
      const z=26+i*1.5
      b(0,-1.67,z,w+4,.12,1.52,'#6ce4d9')
      b(0,-1.55,z,w+2,.12,1.52,'#cbfff3')
      b(0,-1.43,z,w+1,1.2,1.52,'#f6cc85')
      b(0,-.23,z,w,.33,1.51,'#92cd50')
    })
    pine(b,6.15,29,.82)
    pine(b,-6.5,30,.67)
    pine(b,-5.6,32,1.02)
    // 岛外的礁石与浮标，让扩大的海面有参照物
    for(const [x,z,s] of [[-58,-24,1.4],[58,20,1.2],[-46,26,1],[48,-40,1.6],[-20,-58,1.2],[34,-56,.9],[60,-14,1.1]]){
      b(x,-1.45,z,3.2*s,1*s,2.6*s,'#7f9298')
      b(x,-.45,z,1.6*s,.7*s,1.4*s,'#9fb3ac')
    }
    for(const [x,z] of [[-30,16],[30,16],[-30,-16],[30,-16],[-40,0],[40,0],[0,20],[0,-20]]){
      b(x,-1.5,z,.7,1.3,.7,red);b(x,-.2,z,.9,.34,.9,white)
    }
  })
}

// 南侧岛上的学习工坊：阶梯课堂 + 露天讲堂。与设计工坊分开，只作教学展示。
export function makeAcademy(){
  const walls='#efe2c0', roof='#3f7fa8', trim='#e8a23c', glass='#5fb8d6', board='#1e4a3a'
  return blocks(b=>{
    // 主楼基座与外墙
    b(0,0,30.2,10.4,.34,5.4,'#8d9aa0')
    b(0,.34,30.2,9,.3,4.6,'#c9c2a8')
    b(0,.64,32.1,8.6,3.2,.3,walls)
    for(const k of [-1,1])b(k*4.35,.64,30.2,.3,3.2,4.6,walls)
    // 正面三间教室的开窗与门
    for(const x of [-2.6,0,2.6]){
      b(x,.9,30.02,1.7,1.5,.1,glass)
      b(x,2.38,30.04,1.9,.16,.12,trim)
      b(x,.64,30.0,1.5,1.1,.12,'#3d5a6c')
      b(x,1.74,30.06,1.5,.1,.12,trim)
    }
    // 双坡蓝色屋顶与屋脊
    for(let i=0;i<7;i++){
      const w=9.2-i*1.2
      b(0,3.84+i*.36,30.2,w,.36,5.0-i*.62,i%2?roof:'#4a8db6')
    }
    b(0,6.3,30.2,.5,.34,6.2,trim)
    // 山墙与门楣招牌
    b(0,3.9,29.9,1.9,.62,.22,trim)
    b(0,4.56,29.9,1.5,.3,.16,'#fff9db')
    // 露天讲堂：半圆台阶、讲台与黑板
    for(let i=0;i<4;i++){
      const r=3.2+i*.95
      for(let j=0;j<9;j++){
        const a=Math.PI*(.12+.76*j/8)
        b(Math.sin(a)*r,.34+i*.3,27.6+Math.cos(a)*r*1.05,1.25,.3,.9,i%2?'#d8d2bb':'#c5bfa8',a)
      }
    }
    b(0,.34,26.6,5.2,.44,1.5,'#b7ad92')
    b(0,.78,26.9,4.4,1.9,.24,board)
    b(0,2.7,26.9,4.6,.18,.26,trim)
    for(const k of [-1,1])b(k*2.1,.78,26.9,.16,2.1,.3,trim)
    // 黑板上的粉笔刻度线
    for(let i=0;i<4;i++)b(-1.5+i*1.0,1.6+((i%2)*.35),26.76,.6,.07,.03,'#e8f3ea')
    // 旗杆与风向标
    b(5.9,0,31.5,.24,6.4,.24,'#fff9db')
    b(5.9,6.4,31.9,.5,.36,1.2,red)
    b(5.9,6.9,32.3,.22,.22,.9,trim)
  })
}

// 基地北侧的塔台。下部是设备层，中部是值班层，顶部玻璃舱用于空管指挥。
export function makeTower(){
  const concrete='#d6d4bd', trim='#e8a23c', glass='#4aa9c3', dark='#274b60'
  return blocks(b=>{
    b(0,-.02,0,7.4,.32,6.2,'#87949a')
    b(0,.3,0,5.7,2.15,4.5,concrete)
    b(0,2.45,0,3.15,4.5,2.75,concrete)
    // 交替窗带让塔台在全景中一眼可辨。
    for(const y of [2.85,4.05,5.25]){
      b(0,y,-1.4,2.5,.72,.08,glass)
      b(-1.3,y,0,.08,.72,2.65,glass)
      b(1.3,y,0,.08,.72,2.65,glass)
    }
    for(const x of [-1.55,1.55]){
      b(x,2.8,0,.18,4.65,.18,dark)
      b(x,5.96,0,.25,.2,3.05,trim)
    }
    // 顶层环形指挥室和屋檐。
    b(0,6.35,0,4.25,.24,3.7,trim)
    b(0,6.58,0,4.05,1.35,3.5,glass)
    b(0,7.95,0,4.55,.25,3.9,dark)
    b(0,8.2,0,3.4,.16,2.8,trim)
    // 楼梯塔与红白航空标识。
    b(-2.25,2.2,1.7,.42,4.6,.42,dark)
    b(-2.25,4.7,1.92,.75,.42,.16,'#f4f1db')
    b(-2.25,5.25,1.92,.75,.42,.16,'#e45d45')
    b(0,8.36,0,.22,3.2,.22,'#eef4de')
    b(0,11.48,0,.52,.28,.52,'#e45d45')
  })
}

export function makeWater(){
  const rand=random(578)
  return blocks(b=>{
    for(let i=0;i<1300;i++){
      const x=rand()*160-80,z=rand()*150-75
      if(x*x/1024+z*z/475<1) continue
      b(x,-1.72,z,.34+rand()*2.6,.06,.13+rand()*.23,['#81dbea','#d0fffa','#37b3d1'][i%3])
    }
  })
}

export const laneOffset = 8.5
export const postOffset = (dual:boolean) => (dual ? laneOffset : 0) + 14
// 终点线保持在 finishX；标杆组向后让出机头余量（propX≈3.62）。
// 失败飞机停在终点线时机头约伸出 3.6，标杆放在 +6 处避免穿过机身。
// 仅调整绘制位置，判定仍以 finishX 处的高度为准，不改物理数据。
export const gateX = finishX + 6

export function makeRunway(obstacle:number,compare:boolean) {
  const rand=random(547)
  return blocks(b=>{
    // 两条跑道在同一物理坐标系内。将标杆放在最大翼展以外，留出中间通道。
    const midway=finishX/2, length=finishX+170
    b(midway,-1.65,0,length,1.65,90,'#8ac962')
    b(midway,-1.96,0,length+1,1,94,'#ffe4a6')
    b(midway,-2.06,0,length+3,.2,97,'#cbffff')
    b(midway,-2.16,0,length+6,.24,103,'#42d7ce')
    b(midway,-2.60,0,length+85,.32,250,'#27adcd')
    for(let i=0;i<660;i++){
      const x=rand()*length-85,z=rand()*86-43
      b(x,.002,z,rand()*5+.5,.024,rand()*2+.2,rand()>.5?'#71bc57':'#aada69')
    }
    for(let i=0;i<67;i++){
      const x=rand()*length-85
      if(Math.abs(x-finishX)>6)pine(b,x,-24-rand()*18,.7+rand()*.9)
    }
    // 岸外浪花和远处的云层，让爬升后的飞机轮廓以天空为背景。
    for(let i=0;i<550;i++){
      b(rand()*length-85,-2.27,-53-rand()*60,.8+rand()*5,.08,rand()*.56+.1,'#c7fcfa')
    }
    for(let i=0;i<14;i++){
      const x=i*32-80, z=-106-rand()*14, y=2+rand()*9
      b(x,y,z,16,1.4,6,'#fffcef')
      b(x-2,y+1,z,8,2,5,'#fdfcf6')
      b(x-3,y+2,z,4,2,5,'#fffef2')
    }
    for(let i=0;i<6;i++){
      const x=10+i*42, z=-31-(i%2)*5
      b(x,0,z,11,3,7,'#ffecb5')
      b(x,3,z,11.7,.59,7.8,i%2?'#297ca4':'#e86d3d')
      b(x,3.59,z,9.9,.47,6,i%2?'#51aed0':'#ff9955')
      for(let j=-2;j<=2;j++)b(x+2*j,.94,z+3.55,1.4,1.54,.14,dark)
    }
    for(const z of compare?[-laneOffset,laneOffset]:[0]){
      const local:Box=(x,y,d,w,h,l,c)=>b(x+midway,y,d,w,h,l,c)
      runway(local,z,finishX+14,14)
      for(let i=0;i<=finishX;i+=10){
        for(const side of [-1,1]){
          b(i,.25,z+side*5.95,.22,.018,i%50===0?1.2:.48,i%50===0?yellow:white)
          if(i%50===0) b(i,.25,z+side*4.35,1.4,.02,.58,white)
        }
      }
      // 地面光带标明终点，零高度的任务不绘制空中标杆。
      for(let j=-7;j<=7;j++)b(finishX,.252,z+j*.84,.36,.025,.83,j%2?white:yellow)
    }
    const edge=postOffset(compare)
    for (const side of [-1,1]) {
      const z=edge*side
      b(gateX,0,z,.84,.28,.84,dark)
      const n=Math.ceil(obstacle*2)
      for(let j=0;j<n;j++)b(gateX,deckY+j*obstacle/n,z,.34,obstacle/n,.34,j%2?white:red)
      b(gateX,deckY+obstacle,z,.5,.16,.5,yellow)
    }
  })
}
