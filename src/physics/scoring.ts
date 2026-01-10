import { rangeLevel1, rangeLevel2, rangeLevel3, maxHeightLevel1, maxHeightLevel3, computeRange, computeMaxHeight, computeFlightTime, computeImpactVelocity } from './physics'

export type OptimizationTarget = 'max_range' | 'max_height' | 'min_time' | 'max_impact_velocity'

// Compute best possible value for an objective given current params (optimizing angle where helpful)
export function computeBestPossible(target: OptimizationTarget, params: {level:number,u:number,h:number,g:number,alpha?:number}){
  const {level,u,h,g} = params
  if(target==='max_range'){
    if(level===1){
      // max when sin2θ = 1
      return (u*u)/g
    }
    if(level===2){
      return u * Math.sqrt((2*h)/g)
    }
    if(level===3){
      // search angle 0..90 to maximize range
      let best = 0
      for(let deg=0; deg<=90; deg+=0.5){
        const r = rangeLevel3(u,deg,h,g)
        if(r>best) best = r
      }
      return best
    }
    if(level===4 && params.alpha!==undefined){
      // search theta
      let best = 0
      for(let deg=0; deg<=90; deg+=0.5){
        const r = rangeLevel1(u,deg,g) // approximation
        if(r>best) best = r
      }
      return best
    }
  }

  if(target==='max_height'){
    if(level===1) return maxHeightLevel1(u,90,g) // use theta=90 for max
    if(level===2) return h
    if(level===3) return maxHeightLevel3(u,90,h,g)
  }

  if(target==='min_time'){
    if(level===1){
      // minimal time approaches 0 as angle -> 0; but clamp to small positive
      let best = Infinity
      for(let deg=1; deg<=90; deg+=0.5){
        const t = (2 * u * Math.sin(deg * Math.PI/180))/g
        if(t<best) best = t
      }
      return best
    }
    if(level===2) return Math.sqrt((2*h)/g)
    if(level===3){
      // numerical minimize over angle
      let best = Infinity
      for(let deg=0.5; deg<=90; deg+=0.5){
        const t = (u * Math.sin(deg*Math.PI/180) + Math.sqrt(u*u * Math.sin(deg*Math.PI/180) * Math.sin(deg*Math.PI/180) + 2 * g * h)) / g
        if(t<best) best = t
      }
      return best
    }
  }

  if(target==='max_impact_velocity'){
    // approximate by searching angle
    let best = 0
    for(let deg=0; deg<=90; deg+=0.5){
      const t = computeFlightTime(params.level, {u,theta:deg,h,g})
      const v = computeImpactVelocity(params.level, {u,theta:deg,h,g})
      if(v>best) best=v
    }
    return best
  }

  return null
}

export function scoreMaximize(userValue:number, bestValue:number, weight=1){
  if(bestValue===0 || bestValue===null) return 0
  return weight * Math.max(0, userValue / bestValue)
}

export function scoreMinimize(userValue:number, bestValue:number, weight=1){
  if(userValue===0 || bestValue===null) return 0
  return weight * Math.max(0, bestValue / userValue)
}

export function computeRoundScore(level:number, params:{u:number,theta:number,h:number,g:number,alpha?:number}, objectives:Array<{target:OptimizationTarget,weight:number}>, shotValues:{range:number,maxHeight:number,flightTime:number,impactVelocity:number}, timeRemaining:number, roundTime:number){
  let total = 0
  const breakdown:{target:string,score:number,raw:number,best:number}[] = []

  for(const obj of objectives){
    const best = computeBestPossible(obj.target, {level, ...params})
    let userVal = 0
    if(obj.target==='max_range') userVal = shotValues.range
    if(obj.target==='max_height') userVal = shotValues.maxHeight
    if(obj.target==='min_time') userVal = shotValues.flightTime
    if(obj.target==='max_impact_velocity') userVal = shotValues.impactVelocity

    let score = 0
    if(obj.target==='min_time') score = scoreMinimize(userVal, best as number, obj.weight)
    else score = scoreMaximize(userVal, best as number, obj.weight)
    breakdown.push({target:obj.target, score, raw:userVal, best: best as number})
    total += score
  }

  // time bonus: proportional to fraction of time left (0..0.5 multiplier)
  const timeFrac = Math.max(0, timeRemaining / roundTime)
  const timeBonus = 1 + (timeFrac * 0.5)
  const totalWithBonus = total * timeBonus

  return { total, totalWithBonus, timeBonus, breakdown }
}
