import {test} from 'node:test'
import assert from 'node:assert/strict'
import {voyage,berth,crossingSeconds} from '../scene/voyage'

for(const cols of [2,3]){
  test(cols+'列学习岛 · 右侧出发，停稳后才允许进入小屋',()=>{
    let last=voyage(cols,0)
    assert.ok(last.x>0)
    for(let i=1;i<100;i++){
      const frame=voyage(cols,crossingSeconds*i/100)
      assert.ok(frame.x<=last.x&&frame.reveal>=last.reveal)
      assert.equal(frame.arrived,false)
      last=frame
    }
    const dock=berth(cols)
    assert.ok(dock.x<0)
    assert.equal(last.speed,0)
    for(const time of [crossingSeconds,crossingSeconds+1]){
      const end=voyage(cols,time)
      assert.deepEqual([end.x,end.z,end.speed,end.arrived],[dock.x,dock.z,0,true])
    }
  })
}
