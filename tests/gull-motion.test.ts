import test from 'node:test'
import assert from 'node:assert/strict'
import { collision, glide, inside, rebound, velocity } from '../ui/gull/motion'

const b={w:390,h:844,size:80}

test('小鸥 · 四边快速碰撞向内回弹，落点不越界',()=>{
  for(const [x,y,vx,vy] of [[-1,220,-960,0],[320,220,960,0],[120,0,0,-960],[120,780,0,960]]){
    const hit=collision({x,y},{x:vx,y:vy},b)
    assert.ok(hit)
    const {at:rest}=rebound(hit.at,hit.outgoing,.1,b)
    assert.deepEqual(inside(rest,b),rest)
    assert.ok((rest.x-hit.at.x)*vx+(rest.y-hit.at.y)*vy<0)
  }
})
test('小鸥 · 慢放、贴边滑动和离开边缘不会撞晕',()=>{
  for(const v of [{x:-350,y:0},{x:0,y:1800},{x:1300,y:0}])
    assert.equal(collision({x:6,y:140},v,b),undefined)
  assert.equal(collision({x:30,y:100},{x:-1800,y:0},b),undefined)
})
test('小鸥 · 松手后能滑到边缘，停住再松手不继续滑行',()=>{
  const trail=[{x:50,y:60,t:0}]
  const v=velocity(trail,{x:160,y:60,t:60})
  assert.ok(glide({x:290,y:60},v,.02,b).hit)
  assert.deepEqual(velocity(trail,{x:160,y:60,t:230}),{x:0,y:0})
})
test('小鸥 · 相同滑行时间，帧率不影响落点',()=>{
  const p={x:140,y:220},v={x:600,y:400}
  const first=glide(p,v,.02,b)
  const two=glide(first.at,first.v,.02,b)
  const one=glide(p,v,.04,b)
  assert.ok(Math.hypot(two.at.x-one.at.x,two.at.y-one.at.y)<1e-6)
})

test('小鸥 · 斜撞右墙只反转水平分量，保留沿边速度',()=>{
  const hit=collision({x:304,y:260},{x:1250,y:-450},b)!
  assert.equal(hit.outgoing.x,-975)
  assert.equal(hit.outgoing.y,-450)
  const near=rebound(hit.at,hit.outgoing,.1,b)
  assert.ok(near.at.x<hit.at.x&&near.at.y<hit.at.y)
  assert.ok(Math.hypot(near.v.x,near.v.y)<Math.hypot(hit.outgoing.x,hit.outgoing.y))
})
test('小鸥 · 撞角后两轴反射，连续反弹与帧率无关',()=>{
  const hit=collision({x:304,y:6},{x:2100,y:-900},b)!
  assert.ok(hit.outgoing.x<0&&hit.outgoing.y>0)
  const once=rebound(hit.at,hit.outgoing,1,b)
  let frame={at:hit.at,v:hit.outgoing}
  for(let i=0;i<60;i++){
    frame=rebound(frame.at,frame.v,1/60,b)
    assert.deepEqual(inside(frame.at,b),frame.at)
  }
  assert.ok(Math.hypot(frame.at.x-once.at.x,frame.at.y-once.at.y)<1e-6)
  assert.ok(frame.v.x>0)
})
test('小鸥 · 同方向撞击越快，滑行越远',()=>{
  const wide={...b,w:1600}
  const run=(speed:number)=>{
    const hit=collision({x:6,y:200},{x:-speed,y:0},wide)!
    return rebound(hit.at,hit.outgoing,1,wide).at.x
  }
  assert.ok(run(2000)>run(850)*2)
})

test('小鸥 · 长按后一次快速拖到边缘也触发反弹，停住后松手不重复弹',()=>{
  const trail=[{x:10,y:200,t:0},{x:346,y:128,t:780}]
  const speed=velocity(trail,{x:346,y:128,t:800})
  const hit=collision({x:320,y:128},speed,b)
  assert.ok(hit&&hit.outgoing.x<0&&hit.outgoing.y<0)
  assert.deepEqual(velocity(trail,{x:346,y:128,t:1100}),{x:0,y:0})
})

test('小鸥 · 从画面中间快速抛向任意边框，滑行撞墙后都弹回场内',()=>{
  const mid={x:180,y:400}
  const flings=[{v:{x:2000,y:80}},{v:{x:-2000,y:80}},{v:{x:80,y:2000}},{v:{x:80,y:-2000}}]
  for(const {v} of flings){
    let at={...mid},vel={...v},hit=false,guard=0
    while(!hit&&++guard<1000){
      const seg=glide(at,vel,.05,b)
      at=seg.at;vel=seg.v;hit=seg.hit
    }
    assert.ok(hit,`应滑到边框: ${JSON.stringify(v)}`)
    // 撞墙后速度已朝场内（弹性反射），从墙上位置按衰减回弹继续
    const wall={
      x:vel.x!==v.x?(v.x<0?6:b.w-b.size-6):at.x,
      y:vel.y!==v.y?(v.y<0?6:b.h-b.size-6):at.y,
    }
    const rest=rebound(wall,vel,.5,b)
    assert.deepEqual(inside(rest.at,b),rest.at,'回弹后留在场界内')
  }
})
