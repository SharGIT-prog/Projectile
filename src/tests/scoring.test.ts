import { describe, it, expect } from 'vitest'
import { scoreMaximize, scoreMinimize } from '../physics/scoring'

describe('scoring', ()=>{
  it('maximize scoring basic', ()=>{
    expect(scoreMaximize(8,10,2)).toBeCloseTo(1.6,6)
  })
  it('minimize scoring basic', ()=>{
    expect(scoreMinimize(2,1,3)).toBeCloseTo(1.5,6)
  })

  it('handles zero best value safely', ()=>{
    expect(scoreMaximize(5,0,2)).toBe(0)
  })

  it('handles zero user value in minimize', ()=>{
    expect(scoreMinimize(0,5,2)).toBe(0)
  })
})