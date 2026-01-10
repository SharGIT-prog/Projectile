import React, { useEffect, useRef, useState } from 'react'
import { computePositionLevel1, computePositionLevel2, computePositionLevel3, timeOfFlightLevel1, timeOfFlightLevel2, timeOfFlightLevel3, rangeLevel1, rangeLevel2, rangeLevel3, computeFlightTime, computeRange, computeMaxHeight, computeImpactVelocity } from '../../physics/physics' 

export default function Simulator({ onScore, playMode, skin, hideControls, params, launchSignal, resetSignal, onFlightComplete, env }: { onScore?: (userValue:number,best:number)=>void, playMode?: 'sim'|'game'|'edu', skin?: string, hideControls?: boolean, params?: {level:number,u:number,theta:number,h:number,alpha?:number,g:number}, launchSignal?: number, resetSignal?: number, onFlightComplete?: (results:any)=>void, env?: string }){
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const [level,setLevel] = useState(params?.level ?? 1)
  const [u,setU] = useState(params?.u ?? 20)
  const [theta,setTheta] = useState(params?.theta ?? 45)
  const [h,setH] = useState(params?.h ?? 0)
  const [alpha,setAlpha] = useState(params?.alpha ?? 10)
  const [g,setG] = useState(params?.g ?? 9.81)
  const [lastLaunchSignal, setLastLaunchSignal] = useState<number|undefined>(undefined)
  // when embedded (game mode), hide internal controls
  const showControls = !hideControls
  const animRef = useRef<number| null>(null)
  const launchStartRef = useRef<number | null>(null)
  const particlesRef = useRef<Array<{x:number,y:number,vx:number,vy:number,life:number}>>([])
  const lastFrameRef = useRef<number | null>(null)
  const [isLaunched,setIsLaunched] = useState(false)
  const [points,setPoints] = useState<Array<{x:number,y:number}>>([])
  const [flightTime,setFlightTime] = useState<number | null>(null)
  const scale = 10 // pixels per meter

  useEffect(()=>{
    const canvas = canvasRef.current!
    const ctx = canvas.getContext('2d')!
    canvas.width = canvas.clientWidth * devicePixelRatio
    canvas.height = canvas.clientHeight * devicePixelRatio
    ctx.scale(devicePixelRatio,devicePixelRatio)

    // compute dynamic layout parameters per-draw to auto-fit the whole trajectory
    const draw = (t:number)=>{
      const now = t
      const dt = lastFrameRef.current ? (t - lastFrameRef.current)/1000 : 0
      lastFrameRef.current = t
      ctx.clearRect(0,0,canvas.clientWidth,canvas.clientHeight)

      // sample analytic trajectory across time to determine extents (world coordinates)
      let tf = 2 // fallback
      if(level===1){ tf = timeOfFlightLevel1(u,theta,g) }
      else if(level===2){ tf = timeOfFlightLevel2(h,g) }
      else if(level===3){ tf = timeOfFlightLevel3(u,theta,h,g) }
      else {
        // incline: compute using incline-frame math (see below)
        const alphaRad = alpha * Math.PI / 180
        const thetaRad = theta * Math.PI / 180
        const thetaRel = thetaRad - alphaRad
        const u_par = u * Math.cos(thetaRel)
        const u_perp = u * Math.sin(thetaRel)
        const g_perp = g * Math.cos(alphaRad)
        if(Math.abs(g_perp) > 1e-9){
          tf = 2 * u_perp / g_perp
          if(!(tf>0)) tf = timeOfFlightLevel1(u,theta,g)
        } else {
          tf = timeOfFlightLevel1(u,theta,g)
        }
      }

      // sample points to compute bounds
      const samples = 240
      const worldPts:Array<{x:number,y:number}> = []
      for(let i=0;i<=samples;i++){
        const tt = (i/samples) * tf
        let wx = 0, wy = 0
        if(level===1){ const p = computePositionLevel1(u,theta,g,tt); wx = p.x; wy = p.y }
        else if(level===2){ const p = computePositionLevel2(u,h,g,tt); wx = p.x; wy = p.y }
        else if(level===3){ const p = computePositionLevel3(u,theta,h,g,tt); wx = p.x; wy = p.y }
        else {
          // incline frame
          const alphaRad = alpha * Math.PI / 180
          const thetaRad = theta * Math.PI / 180
          const thetaRel = thetaRad - alphaRad
          const u_par = u * Math.cos(thetaRel)
          const u_perp = u * Math.sin(thetaRel)
          const g_par = g * Math.sin(alphaRad)
          const g_perp = g * Math.cos(alphaRad)
          const xprime = u_par * tt - 0.5 * g_par * tt * tt
          const yprime = u_perp * tt - 0.5 * g_perp * tt * tt
          const xw = xprime * Math.cos(alphaRad) - yprime * Math.sin(alphaRad)
          const yw = xprime * Math.sin(alphaRad) + yprime * Math.cos(alphaRad)
          wx = xw; wy = Math.max(yw, 0)
        }
        worldPts.push({x:wx,y:wy})
      }

      // compute bounds (we keep minY at 0 so ground aligned)
      let minX = Infinity, maxX = -Infinity, maxY = 0
      for(const p of worldPts){ if(p.x < minX) minX = p.x; if(p.x > maxX) maxX = p.x; if(p.y > maxY) maxY = p.y }
      if(minX === Infinity){ minX = 0; maxX = 10 }
      if(maxY < 0) maxY = 0

      // mapping to canvas with margins
      const margin = 24
      const cw = canvas.clientWidth
      const ch = canvas.clientHeight
      const widthWorld = Math.max(1, maxX - Math.min(0, minX))
      const heightWorld = Math.max(1, maxY - 0)
      let scaleX = (cw - 2*margin) / widthWorld
      let scaleY = (ch - 2*margin) / heightWorld
      let localScale = Math.min(scaleX, scaleY)
      // clamp scale to reasonable bounds
      localScale = Math.max(4, Math.min(localScale, 80))

      const worldOffsetX = Math.min(0, minX)
      const mapX = (wx:number) => Math.round(margin + (wx - worldOffsetX) * localScale)
      const mapY = (wy:number) => Math.round(ch - margin - (wy - 0) * localScale)

      // draw planet-specific background in the scene area (above ground)
      const groundY = mapY(0)
      const bgTop = 0
      const bgBottom = groundY
      // helper to draw per-planet styles
      const drawPlanetBg = (name:string|undefined)=>{
        if(!name) return
        const n = name.toLowerCase()
        if(n === 'mercury'){
          // dark rocky gradient with small crater dots
          const g1 = ctx.createLinearGradient(0,bgTop,0,bgBottom)
          g1.addColorStop(0,'#2b2b2b')
          g1.addColorStop(1,'#151515')
          ctx.fillStyle = g1
          ctx.fillRect(0,bgTop,cw,bgBottom)
          ctx.fillStyle = 'rgba(180,180,180,0.06)'
          for(let i=0;i<80;i++){ const rx = Math.random()*cw; const ry = Math.random()*bgBottom; ctx.beginPath(); ctx.arc(rx,ry,1+Math.random()*3,0,Math.PI*2); ctx.fill() }
        } else if(n === 'venus'){
          // pale yellow cloud swirls
          const g = ctx.createLinearGradient(0,bgTop,0,bgBottom)
          g.addColorStop(0,'#fff7db')
          g.addColorStop(1,'#f5e0b3')
          ctx.fillStyle = g
          ctx.fillRect(0,bgTop,cw,bgBottom)
          ctx.fillStyle = 'rgba(255,255,255,0.06)'
          for(let i=0;i<30;i++){ ctx.beginPath(); ctx.ellipse(Math.random()*cw, Math.random()*bgBottom, 60+Math.random()*80, 20+Math.random()*30, Math.random(), 0, Math.PI*2); ctx.fill() }
        } else if(n === 'earth'){
          const g = ctx.createLinearGradient(0,bgTop,0,bgBottom)
          g.addColorStop(0,'#a0d8ff')
          g.addColorStop(0.6,'#4fb36e')
          g.addColorStop(1,'#2b6ea3')
          ctx.fillStyle = g
          ctx.fillRect(0,bgTop,cw,bgBottom)
          // soft cloud streaks
          ctx.fillStyle = 'rgba(255,255,255,0.06)'
          for(let i=0;i<20;i++){ ctx.beginPath(); ctx.ellipse(Math.random()*cw, Math.random()*bgBottom, 120+Math.random()*160, 24+Math.random()*40, Math.random()*0.2, 0, Math.PI*2); ctx.fill() }
        } else if(n === 'mars'){
          const g = ctx.createLinearGradient(0,bgTop,0,bgBottom)
          g.addColorStop(0,'#ff9a76')
          g.addColorStop(1,'#7a2b1c')
          ctx.fillStyle = g
          ctx.fillRect(0,bgTop,cw,bgBottom)
          ctx.fillStyle = 'rgba(80,30,20,0.06)'
          for(let i=0;i<60;i++){ ctx.beginPath(); ctx.arc(Math.random()*cw, Math.random()*bgBottom, 1+Math.random()*4,0,Math.PI*2); ctx.fill() }
        } else if(n === 'jupiter'){
          // horizontal bands
          const bands = [{c:'#f1c27a'},{c:'#d0874b'},{c:'#efb87a'},{c:'#c36c30'}]
          for(let i=0;i<10;i++){ ctx.fillStyle = bands[i % bands.length].c; ctx.fillRect(0, i*(bgBottom/10), cw, bgBottom/10) }
          // subtle storms
          ctx.fillStyle = 'rgba(255,255,255,0.06)'
          ctx.beginPath(); ctx.ellipse(cw*0.7, bgBottom*0.4, 80, 40, 0, 0, Math.PI*2); ctx.fill()
        } else if(n === 'saturn'){
          const g = ctx.createLinearGradient(0,bgTop,0,bgBottom)
          g.addColorStop(0,'#fff1d6')
          g.addColorStop(1,'#e6d0a1')
          ctx.fillStyle = g
          ctx.fillRect(0,bgTop,cw,bgBottom)
          // faint rings (background arc)
          ctx.strokeStyle = 'rgba(255,255,255,0.06)'
          ctx.lineWidth = 4
          ctx.beginPath()
          ctx.ellipse(cw*0.5, bgBottom*0.2, cw*0.7, bgBottom*0.5, -0.4, 0, Math.PI)
          ctx.stroke()
        } else if(n === 'uranus'){
          const g = ctx.createLinearGradient(0,bgTop,0,bgBottom)
          g.addColorStop(0,'#c9f0ff')
          g.addColorStop(1,'#7bd0e6')
          ctx.fillStyle = g
          ctx.fillRect(0,bgTop,cw,bgBottom)
        } else if(n === 'neptune'){
          const g = ctx.createLinearGradient(0,bgTop,0,bgBottom)
          g.addColorStop(0,'#2074b6')
          g.addColorStop(1,'#072a56')
          ctx.fillStyle = g
          ctx.fillRect(0,bgTop,cw,bgBottom)
        } else if(n === 'pluto'){
          const g = ctx.createLinearGradient(0,bgTop,0,bgBottom)
          g.addColorStop(0,'#e9d8c1')
          g.addColorStop(1,'#927e64')
          ctx.fillStyle = g
          ctx.fillRect(0,bgTop,cw,bgBottom)
        } else if(n === 'moon'){
          const g = ctx.createLinearGradient(0,bgTop,0,bgBottom)
          g.addColorStop(0,'#bdbdbd')
          g.addColorStop(1,'#6f6f6f')
          ctx.fillStyle = g
          ctx.fillRect(0,bgTop,cw,bgBottom)
          ctx.fillStyle = 'rgba(0,0,0,0.06)'
          for(let i=0;i<120;i++){ ctx.beginPath(); ctx.arc(Math.random()*cw, Math.random()*bgBottom, 1+Math.random()*6,0,Math.PI*2); ctx.fill() }
        } else {
          // cosmic / custom
          const g = ctx.createLinearGradient(0,bgTop,0,bgBottom)
          g.addColorStop(0,'#0b1020')
          g.addColorStop(1,'#02030a')
          ctx.fillStyle = g
          ctx.fillRect(0,bgTop,cw,bgBottom)
          // stars
          ctx.fillStyle = 'rgba(130,100,255,0.6)'
          for(let i=0;i<80;i++){ ctx.fillRect(Math.random()*cw, Math.random()*bgBottom, 1+Math.random()*2, 1+Math.random()*2) }
        }
      }

      // draw background for provided env
      drawPlanetBg(env)

      // draw ground (solid) on top
      ctx.fillStyle = '#123'
      ctx.fillRect(0, groundY, cw, ch - groundY)

      // thin grid lines (approximate grid at 1m intervals scaled)
      ctx.save()
      ctx.strokeStyle = 'rgba(255,255,255,0.03)'
      ctx.lineWidth = 1
      const metersPerVLine = Math.max(1, Math.round(50 / localScale))
      for(let gx = Math.floor(worldOffsetX); gx < worldOffsetX + (cw - 2*margin)/localScale + 2; gx += metersPerVLine){
        const px = mapX(gx)
        ctx.beginPath()
        ctx.moveTo(px, groundY)
        ctx.lineTo(px, 0)
        ctx.stroke()
      }
      for(let gy = 0; gy < ch; gy += Math.max(50, Math.round(30 * (50/localScale)))){
        ctx.beginPath()
        ctx.moveTo(0, gy)
        ctx.lineTo(200, gy)
        ctx.stroke()
      }
      ctx.restore()

      // draw incline line if level 4
      if(level === 4){
        // compute incline endpoints in world coords for x from 0..maxX
        ctx.save()
        ctx.strokeStyle = '#2dd4bf'
        ctx.lineWidth = 2
        ctx.beginPath()
        const startPx = mapX(0), startPy = mapY(0)
        ctx.moveTo(startPx, startPy)
        const endPx = mapX(maxX)
        const slopeY = mapY(0) - mapY(Math.tan(alpha * Math.PI/180) * (maxX))
        ctx.lineTo(endPx, mapY(Math.tan(alpha * Math.PI/180) * (maxX)))
        ctx.stroke()
        ctx.restore()
      }

      // update and draw particles (launch puff)
      particlesRef.current = particlesRef.current.map((p:{x:number,y:number,vx:number,vy:number,life:number}) => ({
        ...p,
        x: p.x + p.vx * dt,
        y: p.y + p.vy * dt,
        vy: p.vy + 20 * dt,
        life: p.life - dt
      })).filter((p:{x:number,y:number,vx:number,vy:number,life:number}) => p.life > 0)

      for(const p of particlesRef.current){
        const px = mapX(p.x)
        const py = mapY(p.y)
        const a = Math.max(0, Math.min(1, p.life / 0.7))
        ctx.fillStyle = `rgba(250,204,21,${a*0.7})`
        ctx.beginPath()
        ctx.arc(px,py,4*(a+0.2),0,Math.PI*2)
        ctx.fill()
      }

      // draw trail
      for(let i=0;i<points.length;i++){
        const p = points[i]
        const px = mapX(p.x)
        const py = mapY(p.y)
        const alphaFade = (i+1)/points.length
        ctx.fillStyle = `rgba(96,165,250,${alphaFade*0.9})`
        const radius = 6 * (0.6 + alphaFade*0.6)
        ctx.beginPath()
        ctx.arc(px,py,radius,0,Math.PI*2)
        ctx.fill()
      }

      // draw projectile at last point and height indicator for levels 2 & 3
      if(points.length>0){
        const last = points[points.length-1]
        const x = mapX(last.x)
        const y = mapY(last.y)

        if(level===2 || level===3){
          ctx.save()
          ctx.strokeStyle = 'rgba(255,255,255,0.15)'
          ctx.setLineDash([4,4])
          ctx.beginPath()
          ctx.moveTo(x, y)
          ctx.lineTo(x, mapY(0))
          ctx.stroke()
          ctx.restore()

          ctx.fillStyle = '#ffffff'
          ctx.font = '12px sans-serif'
          const hLabel = `${Math.max(last.y,0).toFixed(2)} m`
          ctx.fillText(hLabel, x + 8, y - 8)
        }

        // skin color and drawing
        const skinColor = skin === 'tennis' ? '#86efac' : (skin === 'cannon' ? '#94a3b8' : (skin==='arrow'? '#fca5a5' : (skin==='meteor'? '#fb923c' : '#cbd5e1')))
        ctx.fillStyle = skinColor
        ctx.beginPath()
        ctx.arc(x,y,10,0,Math.PI*2)
        ctx.fill()

        ctx.beginPath()
        ctx.fillStyle = skinColor
        ctx.globalAlpha = 0.12
        ctx.arc(x,y,26,0,Math.PI*2)
        ctx.fill()
        ctx.globalAlpha = 1

        // for incline, draw projection point (s along incline)
        const lastWithS = points[points.length-1] as any
        if(level===4 && lastWithS && typeof lastWithS.s === 'number'){
          const s = lastWithS.s
          // compute world coords of (s,0) in incline frame
          const alphaRad = alpha * Math.PI / 180
          const px = mapX(s * Math.cos(alphaRad) - 0 * Math.sin(alphaRad))
          const py = mapY(s * Math.sin(alphaRad) + 0 * Math.cos(alphaRad))
          ctx.save()
          ctx.fillStyle = '#fef08a'
          ctx.beginPath()
          ctx.arc(px,py,6,0,Math.PI*2)
          ctx.fill()
          ctx.restore()
        }
      }

      // advance simulation if launched
      if(isLaunched && launchStartRef.current){
        const elapsed = (now - launchStartRef.current)/1000
        let tSim = elapsed
        let stop = false
        let wx = 0, wy = 0, sAlong = undefined

        if(level===1){
          const tfLocal = timeOfFlightLevel1(u,theta,g)
          setFlightTime(tfLocal)
          if(tSim>tfLocal){ tSim = tfLocal; stop=true }
          const p = computePositionLevel1(u,theta,g,tSim); wx = p.x; wy = p.y
        } else if(level===2){
          const tfLocal = timeOfFlightLevel2(h,g)
          setFlightTime(tfLocal)
          if(tSim>tfLocal){ tSim = tfLocal; stop=true }
          const p = computePositionLevel2(u,h,g,tSim); wx = p.x; wy = p.y
        } else if(level===3){
          const tfLocal = timeOfFlightLevel3(u,theta,h,g)
          setFlightTime(tfLocal)
          if(tSim>tfLocal){ tSim = tfLocal; stop=true }
          const p = computePositionLevel3(u,theta,h,g,tSim); wx = p.x; wy = p.y
        } else {
          // incline coordinate approach
          const alphaRad = alpha * Math.PI/180
          const thetaRad = theta * Math.PI/180
          const thetaRel = thetaRad - alphaRad
          const u_par = u * Math.cos(thetaRel)
          const u_perp = u * Math.sin(thetaRel)
          const g_par = g * Math.sin(alphaRad)
          const g_perp = g * Math.cos(alphaRad)
          let tHit = 0
          if(Math.abs(g_perp) > 1e-9){
            tHit = 2 * u_perp / g_perp
          }
          if(!(tHit>0)){
            const tfLocal = timeOfFlightLevel1(u,theta,g)
            setFlightTime(tfLocal)
            if(tSim>tfLocal){ tSim = tfLocal; stop=true }
            const p = computePositionLevel1(u,theta,g,tSim); wx = p.x; wy = p.y
          } else {
            setFlightTime(tHit)
            if(tSim>tHit){ tSim = tHit; stop=true }
            const xprime = u_par * tSim - 0.5 * g_par * tSim * tSim
            const yprime = u_perp * tSim - 0.5 * g_perp * tSim * tSim
            // rotate back to world
            wx = xprime * Math.cos(alphaRad) - yprime * Math.sin(alphaRad)
            wy = xprime * Math.sin(alphaRad) + yprime * Math.cos(alphaRad)
            sAlong = xprime
          }
        }

        setPoints((prev:Array<{x:number,y:number,s?:number}>)=>{
          const next = [...prev,{x:wx,y:Math.max(wy,0), s:sAlong}]
          if(next.length>240) next.shift()
          return next
        })

        if(stop){
          setIsLaunched(false)
          launchStartRef.current = null
          // compute and report metrics on finish
          const results = {
            range: computeRange(level, {u,theta,h,g,alpha}),
            maxHeight: computeMaxHeight(level, {u,theta,h,g}),
            flightTime: computeFlightTime(level, {u,theta,h,g}),
            impactVelocity: computeImpactVelocity(level, {u,theta,h,g})
          }
          if(onFlightComplete) onFlightComplete(results)
        }
      }

      animRef.current = requestAnimationFrame(draw)
    }

    animRef.current = requestAnimationFrame(draw)
    return ()=>{if(animRef.current) cancelAnimationFrame(animRef.current)}
  },[u,theta,h,alpha,g,isLaunched,points,level])

  const launch = ()=>{
    setPoints([])
    setIsLaunched(true)
    launchStartRef.current = performance.now()
    // create particles for a launch puff
    particlesRef.current = Array.from({length:12}).map(()=>({
      x: 0,
      y: 0,
      vx: (Math.random()-0.5) * 2,
      vy: - (0.5 + Math.random()*2),
      life: 0.5 + Math.random() * 0.6
    }))
  }

  // respond to external params changes
  useEffect(()=>{
    if(params){
      setLevel(params.level ?? 1)
      setU(params.u ?? u)
      setTheta(params.theta ?? theta)
      setH(params.h ?? h)
      setAlpha(params.alpha ?? alpha)
      setG(params.g ?? g)
    }
  },[params])

  // trigger launch from parent via launchSignal (incremental)
  useEffect(()=>{
    if(typeof launchSignal === 'number' && launchSignal !== lastLaunchSignal){
      setLastLaunchSignal(launchSignal)
      launch()
    }
  },[launchSignal])

  // reset/clear state when parent sends resetSignal
  useEffect(()=>{
    if(typeof resetSignal === 'number'){
      reset()
    }
  },[resetSignal])

  const reset = ()=>{
    setPoints([])
    setIsLaunched(false)
    launchStartRef.current = null
    setFlightTime(null)
  }

  const bestRange = ()=>{
    if(level===1) return rangeLevel1(u,theta,g)
    if(level===2) return rangeLevel2(u,h,g)
    if(level===3) return rangeLevel3(u,theta,h,g)
    return null
  }

  return (
    <div className="panel">
      {showControls && (
      <div className="controls">
        <div style={{display:'flex',gap:12,alignItems:'center'}}>
          <label>Level:</label>
          <select value={level} onChange={(e: React.ChangeEvent<HTMLSelectElement>)=>{setLevel(Number(e.target.value)); reset()}} disabled={isLaunched}>
            <option value={1}>1 — Normal</option>
            <option value={2}>2 — Horizontal</option>
            <option value={3}>3 — From Height</option>
            <option value={4}>4 — Inclined Plane</option>
          </select>
        </div>

        <div className="slider">
          <label>Speed: {u} m/s</label>
          <input type="range" min="1" max="100" value={u} onChange={(e: React.ChangeEvent<HTMLInputElement>)=>setU(Number(e.target.value))} disabled={isLaunched} />
          <input type="number" value={u} onChange={(e)=>setU(Number(e.target.value))} style={{width:80,marginLeft:8}} disabled={isLaunched} />
        </div>

        {level!==2 && (
          <div className="slider">
            <label>Angle: {theta}°</label>
            <input type="range" min="0" max="90" value={theta} onChange={(e: React.ChangeEvent<HTMLInputElement>)=>setTheta(Number(e.target.value))} disabled={isLaunched} />
            <input type="number" value={theta} onChange={(e)=>setTheta(Number(e.target.value))} style={{width:80,marginLeft:8}} disabled={isLaunched} />
          </div>
        )}

        {(level===2 || level===3) && (
          <div className="slider">
            <label>Height: {h} m</label>
            <input type="range" min="0" max="50" value={h} onChange={(e: React.ChangeEvent<HTMLInputElement>)=>setH(Number(e.target.value))} disabled={isLaunched} />
            <input type="number" value={h} onChange={(e)=>setH(Number(e.target.value))} style={{width:80,marginLeft:8}} disabled={isLaunched} />
          </div>
        )}

        {level===4 && (
          <div className="slider">
            <label>Incline α: {alpha}°</label>
            <input type="range" min="0" max="90" value={alpha} onChange={(e: React.ChangeEvent<HTMLInputElement>)=>setAlpha(Number(e.target.value))} disabled={isLaunched} />
            <input type="number" value={alpha} onChange={(e)=>setAlpha(Number(e.target.value))} style={{width:80,marginLeft:8}} disabled={isLaunched} />
          </div>
        )}

        <div className="slider">
          <label>g: {g.toFixed(2)}</label>
          <input type="range" min="0" max="30" step="0.01" value={g} onChange={(e: React.ChangeEvent<HTMLInputElement>)=>setG(Number(e.target.value))} disabled={isLaunched} />
          <input type="number" value={g} onChange={(e)=>setG(Number(e.target.value))} style={{width:80,marginLeft:8}} disabled={isLaunched} />
        </div>

        <div style={{display:'flex',gap:8,alignItems:'center'}}>
          <button onClick={launch} disabled={isLaunched}>Launch</button>
          <button onClick={reset}>Reset</button>
        </div>

        <div style={{marginLeft:12}}>
          <div>Flight time: {flightTime ? flightTime.toFixed(2)+' s' : '-'}</div>
          <div>Best range: {bestRange() ? (bestRange() as number).toFixed(2)+' m' : '-'}</div>
        </div>
      </div>
      )}

      <div className="canvas">
        <canvas ref={canvasRef} style={{width:'100%',height:'100%'}} />
      </div>
    </div>
  )
}
