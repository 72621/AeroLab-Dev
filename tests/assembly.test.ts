import test from 'node:test'
import assert from 'node:assert/strict'
import { Color, Matrix4 } from 'three'
import { makePlane, partIds, type PartId } from '../scene/blocks'

test('组装台 · 六组零件与试飞整机具有相同的方块、位置和颜色',()=>{
  assert.equal(partIds.length,6)
  for(const [area,alpha] of [[10,0],[13,6],[30,24]]){
    function cells(id?:PartId){
      const mesh=makePlane(area,'#ff7225',alpha,id)
      const matrix=new Matrix4(),paint=new Color()
      assert.ok(mesh.count>0)
      const rows=Array.from({length:mesh.count},(_,i)=>{
        mesh.getMatrixAt(i,matrix)
        mesh.getColorAt(i,paint)
        return matrix.elements.join(',')+'/'+paint.getHexString()
      })
      mesh.geometry.dispose()
      mesh.material.dispose()
      mesh.dispose()
      return rows
    }
    assert.deepEqual(partIds.flatMap(id=>cells(id)).sort(),cells().sort())
  }
})
