export function degToRad(deg: number){
  return deg * Math.PI / 180
}

export function computePositionLevel1(u:number, thetaDeg:number, g:number, t:number){
  // Normal projectile from ground
  const theta = degToRad(thetaDeg)
  const vx = u * Math.cos(theta)
  const vy = u * Math.sin(theta) - g * t
  const x = vx * t
  const y = u * Math.sin(theta) * t - 0.5 * g * t * t
  return {x, y, vx, vy}
}

export function timeOfFlightLevel1(u:number,thetaDeg:number,g:number){
  const theta = degToRad(thetaDeg)
  return (2 * u * Math.sin(theta)) / g
}

export function maxHeightLevel1(u:number,thetaDeg:number,g:number){
  const theta = degToRad(thetaDeg)
  return (u*u * Math.sin(theta) * Math.sin(theta)) / (2 * g)
}

export function rangeLevel1(u:number,thetaDeg:number,g:number){
  const theta = degToRad(thetaDeg)
  return (u*u * Math.sin(2*theta)) / g
}

// Level 2: horizontal projectile from height h
export function timeOfFlightLevel2(h:number,g:number){
  return Math.sqrt((2*h)/g)
}

export function rangeLevel2(u:number,h:number,g:number){
  return u * timeOfFlightLevel2(h,g)
}

export function computePositionLevel2(u:number,h:number,g:number,t:number){
  const x = u * t
  const y = h - 0.5 * g * t * t
  const vx = u
  const vy = g * t
  return {x,y,vx,vy}
}

// Level 3: projectile launched from height h at angle
export function timeOfFlightLevel3(u:number,thetaDeg:number,h:number,g:number){
  const theta = degToRad(thetaDeg)
  return (u * Math.sin(theta) + Math.sqrt(u*u * Math.sin(theta) * Math.sin(theta) + 2 * g * h)) / g
}

export function computePositionLevel3(u:number,thetaDeg:number,h:number,g:number,t:number){
  const theta = degToRad(thetaDeg)
  const vx = u * Math.cos(theta)
  const vy = u * Math.sin(theta) - g * t
  const x = vx * t
  const y = h + u * Math.sin(theta) * t - 0.5 * g * t * t
  return {x,y,vx,vy}
}

export function rangeLevel3(u:number,thetaDeg:number,h:number,g:number){
  const t = timeOfFlightLevel3(u,thetaDeg,h,g)
  const theta = degToRad(thetaDeg)
  return u * Math.cos(theta) * t
}

export function maxHeightLevel3(u:number,thetaDeg:number,h:number,g:number){
  const theta = degToRad(thetaDeg)
  return h + (u*u * Math.sin(theta) * Math.sin(theta)) / (2 * g)
}

// Level 4: projectile on inclined plane
export function rangeAlongInclineLevel4(u:number,thetaDeg:number,alphaDeg:number,g:number){
  const theta = degToRad(thetaDeg)
  const alpha = degToRad(alphaDeg)
  return (2 * u*u * Math.cos(theta) * Math.sin(theta - alpha)) / (g * Math.cos(alpha))
}

export function angleForMaxRangeLevel4(alphaDeg:number){
  return 45 + (alphaDeg / 2)
}

export function maxPossibleRangeLevel4(u:number,g:number,alphaDeg:number){
  const alpha = degToRad(alphaDeg)
  return (u*u) / (g * (1 + Math.sin(alpha)))
}

// Helpers to compute metrics for a shot
export function computeFlightTime(level:number, params:{u:number,theta:number,h:number,g:number}){
  const {u,theta,h,g} = params
  if(level===1) return timeOfFlightLevel1(u,theta,g)
  if(level===2) return timeOfFlightLevel2(h,g)
  if(level===3) return timeOfFlightLevel3(u,theta,h,g)
  // level 4: approximate using level1 formula
  return timeOfFlightLevel1(u,theta,g)
}

export function computeRange(level:number, params:{u:number,theta:number,h:number,g:number,alpha?:number}){
  const {u,theta,h,g,alpha} = params
  if(level===1) return rangeLevel1(u,theta,g)
  if(level===2) return rangeLevel2(u,h,g)
  if(level===3) return rangeLevel3(u,theta,h,g)
  if(level===4 && alpha!==undefined) return rangeAlongInclineLevel4(u,theta,alpha,g)
  return 0
}

export function computeMaxHeight(level:number, params:{u:number,theta:number,h:number,g:number}){
  const {u,theta,h,g} = params
  if(level===1) return maxHeightLevel1(u,theta,g)
  if(level===2) return h
  if(level===3) return maxHeightLevel3(u,theta,h,g)
  return h
}

export function computeImpactVelocity(level:number, params:{u:number,theta:number,h:number,g:number}){
  const {u,theta,h,g} = params
  const t = computeFlightTime(level,params)
  if(level===1){
    const thetaRad = degToRad(theta)
    const vx = u * Math.cos(thetaRad)
    const vy = u * Math.sin(thetaRad) - g * t
    return Math.sqrt(vx*vx + vy*vy)
  }
  if(level===2){
    const vx = u
    const vy = g * t
    return Math.sqrt(vx*vx + vy*vy)
  }
  if(level===3){
    const thetaRad = degToRad(theta)
    const vx = u * Math.cos(thetaRad)
    const vy = u * Math.sin(thetaRad) - g * t
    return Math.sqrt(vx*vx + vy*vy)
  }
  return 0
}
