import test from 'node:test'
import assert from 'node:assert/strict'
import { Box3, Matrix4, Vector3 } from 'three'
import { atTime, criticalAngle, missions, ranges, runway, simulate } from '../physics/flight'
import { axleY, deckY, makePlane, makeRunway, propRadius, wingSpan, wingX, laneOffset } from '../scene/blocks'
import { streamField } from '../scene/flow'
import { flightFrame, flightView, poseAt } from '../scene/tracking'

test('工坊 · 翼展与标尺匹配，机轮接地，桨尖有净空',()=>{
  assert.ok(propRadius<axleY)
  assert.ok(wingSpan(25)>wingSpan(13))
  for(const area of [ranges.area.min,13,25,ranges.area.max]){
    for(const alpha of [0,criticalAngle,ranges.alpha.max]){
      const mesh=makePlane(area,'#ff7427',alpha)
      mesh.computeBoundingBox()
      const bounds=mesh.boundingBox!
      assert.ok(Math.abs(bounds.min.y)<1e-6)
      assert.ok(Math.abs(bounds.max.z-bounds.min.z-wingSpan(area))<1e-5)
      mesh.geometry.dispose()
      for(const material of [mesh.material].flat())material.dispose()
      mesh.dispose()
    }
  }
})

test('风洞 · 两侧流线避开机身、平尾和翼面，仅过临界时上表面回卷',()=>{
  for(const area of [10,13,19,25,30]){
    for(let alpha=0;alpha<=ranges.alpha.max;alpha++){
      const field=streamField(area,alpha)
      const s=Math.sin(alpha*Math.PI/180), c=Math.cos(alpha*Math.PI/180)
      const halfChord=area/wingSpan(area)/2
      for(const side of [-1,1])for(const lane of [-6,-1,1,6]){
        for(let j=0;j<=200;j++){
          const p=field(12-24*j/200,lane,side)
          assert.ok(Math.abs(p.z)>1.95 && Math.abs(p.z)<wingSpan(area)/2)
          const lx=p.x*c+p.y*s-wingX, ly=p.y*c-p.x*s
          if(Math.abs(lx)<=halfChord+.01)assert.ok(ly*Math.sign(lane)>.14)
          if(alpha<=criticalAngle||lane<0)assert.equal(p.warm,0)
        }
      }
      assert.equal(field(-4,1,1).warm>0,alpha>criticalAngle)
    }
  }
})

test('终点 · 标杆不进入最大翼展，两机位置沿用实际仿真值',()=>{
  const halfSpan=wingSpan(ranges.area.max)/2
  for(const dual of [false,true]){
    const mesh=makeRunway(3,dual)
    const transform=new Matrix4()
    for(let j=0;j<mesh.count;j++){
      mesh.getMatrixAt(j,transform)
      const box=new Box3(new Vector3(-.5,-.5,-.5),new Vector3(.5,.5,.5)).applyMatrix4(transform)
      if(box.max.y<deckY+.1||box.max.x<runway-.1||box.min.x>runway+.1)continue
      for(const center of dual?[-laneOffset,laneOffset]:[0]){
        assert.ok(box.min.z>center+halfSpan||box.max.z<center-halfSpan)
      }
    }
    mesh.geometry.dispose()
    for(const material of [mesh.material].flat())material.dispose()
    mesh.dispose()
  }
  const m=missions[1], orange=simulate(m.initial,m), blue=simulate({...m.initial,alpha:12},m)
  for(const t of [0,4,8,4,orange.end.t,blue.end.t+1]){
    for(const [f,k] of [[orange,1],[blue,-1]] as const){
      const p=poseAt(f,t,k)
      assert.equal(p.sample.x,atTime(f,t).x)
      assert.equal(p.y,atTime(f,t).height+deckY)
    }
  }
  for(const f of [orange,blue])assert.deepEqual(poseAt(f,30,1),poseAt(f,f.end.t,1))
})

test('回放 · 桌面和手机在拖动、缩放及旋转时完整显示两架飞机',()=>{
  for(const m of missions){
    const orange=simulate(m.initial,m)
    const blue=simulate({...m.initial,area:25,alpha:12},m)
    for(const t of [0,4,8,blue.end.t,orange.end.t]){
      const poses=[poseAt(orange,t,1),poseAt(blue,t,-1)]
      for(const [w,h] of [[882,455],[362,262]]){
        for(const [yaw,pitch,zoom] of [[.32,.32,1],[1.58,.07,2.4],[-2,1.3,.73],[Math.PI,.5,2.4]]){
          const v=flightView(poses,{yaw,pitch,zoom})
          const frame=flightFrame(poses,v,w,h)
          const {x,y,z,scale}=frame
          for(const p of poses)for(const i of [-1,1])for(const j of [0,3.16])for(const k of [-1,1]){
            const corner=new Vector3(i*4.46,j,k*wingSpan(p.flight.design.area)/2)
              .applyAxisAngle(new Vector3(0,0,1),p.pitch)
              .add(new Vector3(p.sample.x-x,p.y-y,p.z-z))
            const dx=corner.x*Math.cos(v.yaw)-corner.z*Math.sin(v.yaw)
            const dy=corner.y*Math.cos(v.pitch)-(corner.x*Math.sin(v.yaw)+corner.z*Math.cos(v.yaw))*Math.sin(v.pitch)
            assert.ok(Math.abs(dx*scale)<w/2-10)
            assert.ok(Math.abs(dy*scale)<h/2-35)
          }
        }
      }
    }
  }
})
