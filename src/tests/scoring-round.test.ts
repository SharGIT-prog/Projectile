import { describe, it, expect } from 'vitest'
import { computeRoundScore, OptimizationTarget } from '../physics/scoring'

describe('computeRoundScore', ()=>{
  it('computes scores and applies time bonus', ()=>{
    const level = 1
    const params = {u:20,theta:45,h:0,g:9.81}
    const objectives: Array<{target: OptimizationTarget, weight:number}> = [{target:'max_range', weight:2}, {target:'max_height', weight:1}]
    const shotValues = {range: 40, maxHeight: 10, flightTime:1.5, impactVelocity: 20}
    const res = computeRoundScore(level, params, objectives, shotValues, 10, 20)
    expect(res.total).toBeGreaterThanOrEqual(0)
    expect(res.timeBonus).toBeGreaterThan(1)
    expect(res.totalWithBonus).toBeCloseTo(res.total * res.timeBonus, 6)
  })
})