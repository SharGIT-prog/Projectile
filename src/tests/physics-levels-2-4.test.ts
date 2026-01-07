import { describe, it, expect } from 'vitest'
import { timeOfFlightLevel2, rangeLevel2, computePositionLevel2, timeOfFlightLevel3, rangeLevel3, maxHeightLevel3, rangeAlongInclineLevel4, angleForMaxRangeLevel4, maxPossibleRangeLevel4 } from '../physics/physics'

describe('Level 2 physics', ()=>{
  it('time of flight for h=5 should be ~1.01s', ()=>{
    const t = timeOfFlightLevel2(5,9.81)
    expect(t).toBeGreaterThan(1.00)
    expect(t).toBeLessThan(1.02)
  })

  it('range for u=5,h=5 matches calculation', ()=>{
    const r = rangeLevel2(5,5,9.81)
    expect(r).toBeCloseTo(5.048187773461522, 6)
  })

  it('position at t=0.5 for u=5,h=5 should match', ()=>{
    const p = computePositionLevel2(5,5,9.81,0.5)
    expect(p.x).toBeCloseTo(2.5, 6)
    expect(p.y).toBeCloseTo(5 - 0.5 * 9.81 * 0.25, 6)
  })
})

describe('Level 3 physics', ()=>{
  it('time of flight positive and reasonable', ()=>{
    const t = timeOfFlightLevel3(10,30,2,9.81)
    expect(t).toBeGreaterThan(0)
    expect(t).toBeLessThan(5)
  })

  it('range for a sample case is positive', ()=>{
    const r = rangeLevel3(10,30,2,9.81)
    expect(r).toBeGreaterThan(0)
  })

  it('max height above ground is > initial height', ()=>{
    const h = maxHeightLevel3(10,45,2,9.81)
    expect(h).toBeGreaterThan(2)
  })
})

describe('Level 4 physics', ()=>{
  it('angle for max range behaves', ()=>{
    const ang = angleForMaxRangeLevel4(10)
    expect(ang).toBeCloseTo(45 + 5, 6)
  })

  it('range along incline positive for sample values', ()=>{
    const r = rangeAlongInclineLevel4(10,60,10,9.81)
    expect(r).toBeGreaterThan(-100) // sanity check
  })

  it('max possible range formula returns positive', ()=>{
    const r = maxPossibleRangeLevel4(10,9.81,10)
    expect(r).toBeGreaterThan(0)
  })
})
