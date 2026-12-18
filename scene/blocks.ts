import * as T from 'three'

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
  return mesh
}
export type Box=(x:number,y:number,z:number,w:number,h:number,d:number,color:string,rz?:number,rx?:number,ry?:number)=>void
function random(seed:number) {
  return ()=> (seed=(1664525*seed+1013904223)>>>0)/4294967296
}
const white='#fff9db', dark='#234358', red='#ed523c', glass='#409bc1', yellow='#ffc53c'

export function makePlane(area:number, color:string) {
  return blocks(b=>{
    const span=Math.sqrt(area*6.8)
    b(.1,.81,0,5.95,1.05,1.34,color)
    b(.9,.64,0,4.2,.25,1.17,white)
    b(-2.97,1.12,0,2.55,.72,.86,color)
    b(-3.82,1.64,0,1.2,1.17,.34,color)
    b(-4.05,2.79,0,.75,.26,.34,white)
    b(-3.5,1.39,0,1.36,.19,3.82,color)
    b(2.85,.94,0,1.01,.95,1.39,color)
    b(3.35,1.04,0,.3,.76,.92,dark)
    b(3.78,1.24,0,.4,.38,.38,color)
    b(2.6,.79,0,.28,1.11,1.42,white)
    b(.36,1.86,0,2.2,.77,1.16,dark)
    b(.36,2.63,0,1.88,.14,1.25,color)
    b(1.48,1.98,0,.07,.52,1.07,glass)
    b(.6,1.32,0,1.86,.16,span,color)
    for(const k of [-1,1]){
      b(.6,1.305,k*(span/2-.81),1.89,.2,.46,white)
      b(.53,1.33,k*(span/2-.15),1.52,.16,.5,color)
      b(.3,2.04,k*.58,1.8,.47,.04,glass)
      b(.38,1.93,k*.62,.1,.67,.065,dark)
      b(-1.85,1.36,k*.68,.85,.26,.04,white)
      b(.85,.27,k*.85,.16,.74,.16,dark)
      b(.85,0,k*.87,.54,.54,.29,'#1d2e3a')
      b(.85,.15,k*1.03,.23,.23,.09,'#c9d8d9')
    }
    b(-2.72,.15,0,.12,1,.14,dark); b(-2.72,0,0,.35,.35,.22,dark)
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
  b(0,.14,z,length,.06,w,'#536376')
  for(const k of [-1,1]){
    b(0,.2,z+k*(w/2-.35),length-.8,.021,.12,white)
    for(let i=-3;i<=3;i++)b(k*(length/2-2),.21,z+i*w*.109,2.3,.021,.41,white)
    for(let i=0;i<length/4;i++)b(-length/2+.6+4*i,.21,z+k*(w/2+.22),.3,.17,.22,yellow)
  }
  for(let i=-length/2+5;i<length/2-4;i+=4)b(i,.2,z,2,.04,.16,white)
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

export function makeRunway(obstacle:number,compare:boolean) {
  const rand=random(547)
  return blocks(b=>{
    b(96,-1.2,0,278,1.2,86,'#88ce5e')
    for(let i=0;i<450;i++){
      const x=rand()*275-40,z=rand()*84-42
      b(x,0,z,rand()*4+.5,.03,rand()*2+.2,rand()>.5?'#77bf55':'#a9da66')
    }
    for(let i=0;i<34;i++)pine(b,rand()*263-34,-22-rand()*15,.57+rand()*1.55)
    for(const z of compare?[-8,8]:[0]){
      const local:Box=(x,y,d,w,h,l,c)=>b(x+100,y,d,w,h,l,c)
      runway(local,z,210,12)
      for(let i=0;i<5;i++){
        b(i*50,0,z-6.4,.3,2.2,.3,white)
        b(i*50,2.18,z-6.4,.45,.58,.5,red)
      }
      if(obstacle>0)for(let j=0;j<12;j++)b(200,.2,z-5.5+j,.84,obstacle,1,j%2?white:red)
    }
  })
}
