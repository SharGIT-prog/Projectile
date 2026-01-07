import { rangeLevel1, rangeLevel2, rangeLevel3, maxHeightLevel3 } from './physics'

export type OptimizationTarget = 'max_range' | 'max_height' | 'min_time' | 'min_speed' | 'max_impact_velocity'

export function computeBestValue(target: OptimizationTarget, params: any){
  switch(target){
    case 'max_range':
      // For levels 1-3, we can compute range given params
      if(params.level===1) return rangeLevel1(params.u, params.theta, params.g)
      if(params.level===2) return rangeLevel2(params.u, params.h, params.g)
      if(params.level===3) return rangeLevel3(params.u, params.theta, params.h, params.g)
      return null
    case 'max_height':
      if(params.level===3) return maxHeightLevel3(params.u, params.theta, params.h, params.g)
      // For level 1, maxHeightLevel1 exists but keep generic
      return null
    default:
      return null
  }
}

export function scoreMaximize(userValue:number, bestValue:number, weight=1){
  if(bestValue===0) return 0
  return weight * Math.max(0, userValue / bestValue)
}

export function scoreMinimize(userValue:number, bestValue:number, weight=1){
  if(userValue===0) return 0
  return weight * Math.max(0, bestValue / userValue)
}
