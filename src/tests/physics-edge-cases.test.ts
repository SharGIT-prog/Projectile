import { describe, it, expect } from 'vitest'
import { timeOfFlightLevel1, rangeLevel1, timeOfFlightLevel2 } from '../physics/physics'

describe('physics edge cases', ()=>{
  it('level1 theta=0 gives time 0 and range 0', ()=>{
    expect(timeOfFlightLevel1(10,0,9.81)).toBeCloseTo(0,6)
    expect(rangeLevel1(10,0,9.81)).toBeCloseTo(0,6)
  })

  it('level2 h=0 gives time 0', ()=>{
    expect(timeOfFlightLevel2(0,9.81)).toBeCloseTo(0,6)
  })
})