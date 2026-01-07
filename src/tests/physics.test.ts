import { computePositionLevel1, timeOfFlightLevel1, maxHeightLevel1, rangeLevel1 } from '../physics/physics'
import { describe, it, expect } from 'vitest'

describe('Level 1 physics', ()=>{
  it('time of flight for u=10, theta=45 ~ 1.44s', ()=>{
    const t = timeOfFlightLevel1(10,45,9.81)
    expect(t).toBeGreaterThan(1.43)
    expect(t).toBeLessThan(1.46)
  })

  it('max height for u=10, theta=90 = ~5.1', ()=>{
    const h = maxHeightLevel1(10,90,9.81)
    expect(h).toBeGreaterThan(5.09)
    expect(h).toBeLessThan(5.11)
  })

  it('range for u=10, theta=45 ~ 10.19', ()=>{
    const r = rangeLevel1(10,45,9.81)
    expect(r).toBeGreaterThan(10.18)
    expect(r).toBeLessThan(10.20)
  })

  it('position at t=0.5 should be consistent', ()=>{
    const p = computePositionLevel1(20,45,9.81,0.5)
    // debug: inspect values
    // console.log('DEBUG pos', p)
    expect(p.x).toBeGreaterThan(6.9)
    expect(p.x).toBeLessThan(7.2)
    // vertical position reduced by gravity at t=0.5s for these params
    expect(p.y).toBeGreaterThan(5.83)
    expect(p.y).toBeLessThan(5.86)
  })
})
