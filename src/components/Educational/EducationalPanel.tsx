import React, { useState } from 'react'
import { timeOfFlightLevel1, rangeLevel1, maxHeightLevel1, timeOfFlightLevel2, rangeLevel2 } from '../../physics/physics'

export default function EducationalPanel(){
  const [level,setLevel] = useState(1)
  const [u,setU] = useState(20)
  const [theta,setTheta] = useState(45)
  const [h,setH] = useState(0)
  const [g,setG] = useState(9.81)
  const [result,setResult] = useState<React.ReactNode | null>(null)

  const renderSteps = (lines:string[])=>{
    return lines.map((l,i)=>(<div key={i}>{l}</div>))
  }

  const compute = (which:'time'|'range'|'height'|'velocity')=>{
    if(level===1){
      if(which==='time'){
        const t = timeOfFlightLevel1(u,theta,g)
        setResult(renderSteps([
          'Formula: T = (2 * u * sin(θ)) / g',
          `Substitute: u=${u}, θ=${theta}°, g=${g}`,
          `Compute: T = ${(2*u*Math.sin(theta*Math.PI/180)/g).toFixed(6)} s`,
        ]))
      } else if(which==='range'){
        const r = rangeLevel1(u,theta,g)
        setResult(renderSteps([
          'Formula: R = (u^2 * sin(2θ)) / g',
          `Substitute: u=${u}, θ=${theta}°`,
          `Compute: R = ${(u*u*Math.sin(2*theta*Math.PI/180)/g).toFixed(6)} m`,
        ]))
      } else if(which==='height'){
        const hmax = maxHeightLevel1(u,theta,g)
        setResult(renderSteps([
          'Formula: H = (u^2 * sin^2(θ)) / (2 * g)',
          `Substitute: u=${u}, θ=${theta}°`,
          `Compute: H = ${(hmax).toFixed(6)} m`,
        ]))
      } else if(which==='velocity'){
        const t = timeOfFlightLevel1(u,theta,g)/2
        const vx = u * Math.cos(theta*Math.PI/180)
        const vy = u * Math.sin(theta*Math.PI/180) - g * t
        setResult(renderSteps([
          'Formula: v = sqrt(vx^2 + vy^2)',
          `At t=${t.toFixed(3)} s (example), vx=${vx.toFixed(3)}, vy=${vy.toFixed(3)}`,
          `Speed = ${Math.sqrt(vx*vx + vy*vy).toFixed(6)} m/s`
        ]))
      }
    } else if(level===2){
      if(which==='time'){
        const t = timeOfFlightLevel2(h,g)
        setResult(renderSteps([
          'Formula: T = sqrt(2 * h / g)',
          `Substitute: h=${h}, g=${g}`,
          `Compute: T = ${t.toFixed(6)} s`
        ]))
      } else if(which==='range'){
        const r = rangeLevel2(u,h,g)
        setResult(renderSteps([
          'Formula: R = u * T',
          `T = sqrt(2h/g)`,
          `Compute: R = ${r.toFixed(6)} m`
        ]))
      }
    }
  }

  return (
    <div className="panel">
      <h2>Educational Mode</h2>
      <div style={{display:'flex',gap:12,alignItems:'center'}}>
        <label>Level</label>
        <select value={level} onChange={(e: React.ChangeEvent<HTMLSelectElement>)=>setLevel(Number(e.target.value))}>
          <option value={1}>1 — Normal</option>
          <option value={2}>2 — Horizontal</option>
          <option value={3}>3 — From Height</option>
        </select>

        <div className="slider">
          <label>u: {u} m/s</label>
          <input type="range" min="1" max="100" value={u} onChange={(e: React.ChangeEvent<HTMLInputElement>)=>setU(Number(e.target.value))} />
        </div>

        <div className="slider">
          <label>θ: {theta}°</label>
          <input type="range" min="0" max="90" value={theta} onChange={(e: React.ChangeEvent<HTMLInputElement>)=>setTheta(Number(e.target.value))} />
        </div>

        <div className="slider">
          <label>h: {h} m</label>
          <input type="range" min="0" max="50" value={h} onChange={(e: React.ChangeEvent<HTMLInputElement>)=>setH(Number(e.target.value))} />
        </div>

        <div className="slider">
          <label>g: {g}</label>
          <input type="range" min="1" max="20" step="0.01" value={g} onChange={(e: React.ChangeEvent<HTMLInputElement>)=>setG(Number(e.target.value))} />
        </div>
      </div>

      <div style={{display:'flex',gap:8,marginTop:12}}>
        <button onClick={()=>compute('time')}>Compute Time</button>
        <button onClick={()=>compute('range')}>Compute Range</button>
        <button onClick={()=>compute('height')}>Compute Height</button>
        <button onClick={()=>compute('velocity')}>Velocity (example)</button>
      </div>

      <div style={{marginTop:12}}>
        <strong>Step-by-step:</strong>
        <div>{result ?? '-'}</div>
      </div>
    </div>
  )
}
