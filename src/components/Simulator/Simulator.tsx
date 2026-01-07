import React, { useEffect, useRef, useState } from 'react'
import { computePositionLevel1, computePositionLevel2, computePositionLevel3, timeOfFlightLevel1, timeOfFlightLevel2, timeOfFlightLevel3, rangeLevel1, rangeLevel2, rangeLevel3 } from '../../physics/physics'

export default function Simulator({ onScore, playMode, skin }: { onScore?: (userValue:number,best:number)=>void, playMode?: 'sim'|'game'|'edu', skin?: string }){
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const [level,setLevel] = useState(1)
  const [u,setU] = useState(20)
  const [theta,setTheta] = useState(45)
  const [h,setH] = useState(0)
  const [alpha,setAlpha] = useState(10)
  const [g,setG] = useState(9.81)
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

    const originX = 50
    const originY = canvas.clientHeight - 20

    const draw = (t:number)=>{
      const now = t
      const dt = lastFrameRef.current ? (t - lastFrameRef.current)/1000 : 0
      lastFrameRef.current = t
      ctx.clearRect(0,0,canvas.clientWidth,canvas.clientHeight)
      // draw ground
      ctx.fillStyle = '#123'
      ctx.fillRect(0,originY,canvas.clientWidth,canvas.clientHeight-originY)

      // thin grid lines
      ctx.save()
      ctx.strokeStyle = 'rgba(255,255,255,0.03)'
      ctx.lineWidth = 1
      for(let gx=0; gx<canvas.clientWidth; gx+=50){
        ctx.beginPath()
        ctx.moveTo(gx, originY - 0)
        ctx.lineTo(gx, 0)
        ctx.stroke()
      }
      for(let gy=originY; gy>0; gy-=50){
        ctx.beginPath()
        ctx.moveTo(0, gy)
        ctx.lineTo(200, gy)
        ctx.stroke()
      }
      ctx.restore()

      // draw incline indicator if level 4
      if(level === 4){
        ctx.save()
        ctx.strokeStyle = '#2dd4bf'
        ctx.lineWidth = 2
        ctx.beginPath()
        ctx.moveTo(0, originY)
        const rise = Math.tan(alpha * Math.PI / 180) * canvas.clientWidth
        ctx.lineTo(canvas.clientWidth, originY - rise)
        ctx.stroke()
        ctx.restore()
      }

      // update and draw particles (launch puff)
      particlesRef.current = particlesRef.current.map(p => ({
        ...p,
        x: p.x + p.vx * dt,
        y: p.y + p.vy * dt,
        vy: p.vy + 20 * dt,
        life: p.life - dt
      })).filter(p => p.life > 0)

      for(const p of particlesRef.current){
        const px = originX + p.x * scale
        const py = originY - p.y * scale
        const a = Math.max(0, Math.min(1, p.life / 0.7))
        ctx.fillStyle = `rgba(250,204,21,${a*0.7})`
        ctx.beginPath()
        ctx.arc(px,py,4*(a+0.2),0,Math.PI*2)
        ctx.fill()
      }

      // draw trail with fading alpha
      for(let i=0;i<points.length;i++){
        const p = points[i]
        const px = originX + p.x * scale
        const py = originY - p.y * scale
        const alpha = (i+1)/points.length
        ctx.fillStyle = `rgba(96,165,250,${alpha*0.9})`
        const radius = 6 * (0.6 + alpha*0.6)
        ctx.beginPath()
        ctx.arc(px,py,radius,0,Math.PI*2)
        ctx.fill()
      }

      // draw projectile at last point
      if(points.length>0){
        const last = points[points.length-1]
        const x = originX + last.x * scale
        const y = originY - last.y * scale
        // skin color mapping
        const skinColor = skin === 'tennis' ? '#86efac' : (skin === 'cannon' ? '#94a3b8' : '#cbd5e1')
        ctx.fillStyle = skinColor
        ctx.beginPath()
        ctx.arc(x,y,10,0,Math.PI*2)
        ctx.fill()

        // add glow
        ctx.beginPath()
        ctx.fillStyle = skinColor
        ctx.globalAlpha = 0.12
        ctx.arc(x,y,26,0,Math.PI*2)
        ctx.fill()
        ctx.globalAlpha = 1
      }

      // advance simulation if launched
      if(isLaunched && launchStartRef.current){
        const elapsed = (now - launchStartRef.current)/1000
        let tSim = elapsed
        let stop = false
        let pos
        if(level===1){
          const tf = timeOfFlightLevel1(u,theta,g)
          setFlightTime(tf)
          if(tSim>tf){ tSim = tf; stop=true }
          pos = computePositionLevel1(u,theta,g,tSim)
        } else if(level===2){
          const tf = timeOfFlightLevel2(h,g)
          setFlightTime(tf)
          if(tSim>tf){ tSim=tf; stop=true }
          pos = computePositionLevel2(u,h,g,tSim)
        } else if(level===3){
          const tf = timeOfFlightLevel3(u,theta,h,g)
          setFlightTime(tf)
          if(tSim>tf){ tSim=tf; stop=true }
          pos = computePositionLevel3(u,theta,h,g,tSim)
        } else {
          // level 4: approximate using level 1 trajectory (visual only)
          const tf = timeOfFlightLevel1(u,theta,g)
          setFlightTime(tf)
          if(tSim>tf){ tSim=tf; stop=true }
          pos = computePositionLevel1(u,theta,g,tSim)
        }

        setPoints(prev=>{
          const next = [...prev,{x:pos.x,y:Math.max(pos.y,0)}]
          // cap length to keep performance
          if(next.length>240) next.shift()
          return next
        })

        if(stop){
          setIsLaunched(false)
          launchStartRef.current = null
          // compute score when finished if in game mode
          const best = bestRange()
          if(onScore && best != null){
            const userRange = pos.x
            onScore(userRange, best)
          }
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
      <div className="controls">
        <div style={{display:'flex',gap:12,alignItems:'center'}}>
          <label>Level:</label>
          <select value={level} onChange={(e)=>{setLevel(Number(e.target.value)); reset()}}>
            <option value={1}>1 — Normal</option>
            <option value={2}>2 — Horizontal</option>
            <option value={3}>3 — From Height</option>
            <option value={4}>4 — Inclined Plane (visual)</option>
          </select>
        </div>

        <div className="slider">
          <label>Speed: {u} m/s</label>
          <input type="range" min="1" max="100" value={u} onChange={(e)=>setU(Number(e.target.value))} />
        </div>

        {level!==2 && (
          <div className="slider">
            <label>Angle: {theta}°</label>
            <input type="range" min="0" max="90" value={theta} onChange={(e)=>setTheta(Number(e.target.value))} />
          </div>
        )}

        {level!==1 && (
          <div className="slider">
            <label>Height: {h} m</label>
            <input type="range" min="0" max="50" value={h} onChange={(e)=>setH(Number(e.target.value))} />
          </div>
        )}

        {level===4 && (
          <div className="slider">
            <label>Incline α: {alpha}°</label>
            <input type="range" min="-45" max="45" value={alpha} onChange={(e)=>setAlpha(Number(e.target.value))} />
          </div>
        )}

        <div className="slider">
          <label>g: {g.toFixed(2)}</label>
          <input type="range" min="1" max="20" step="0.01" value={g} onChange={(e)=>setG(Number(e.target.value))} />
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

      <div className="canvas">
        <canvas ref={canvasRef} style={{width:'100%',height:'100%'}} />
      </div>
    </div>
  )
}
