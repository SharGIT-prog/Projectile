import React, { useState } from 'react'
import { timeOfFlightLevel1, rangeLevel1, maxHeightLevel1, timeOfFlightLevel2, rangeLevel2 } from '../../physics/physics'

export default function EducationalPanel(){
  const [level,setLevel] = useState(1)
  const [u,setU] = useState(20)
  const [theta,setTheta] = useState(45)
  const [h,setH] = useState(0)
  const [g,setG] = useState(9.81)
  const [result,setResult] = useState<string | null>(null)

  const compute = (which:'time'|'range'|'height')=>{
    if(level===1){
      if(which==='time'){
        const t = timeOfFlightLevel1(u,theta,g)
        setResult(`T = (2*u*sinθ)/g = ${t.toFixed(3)} s`)
      } else if(which==='range'){
        const r = rangeLevel1(u,theta,g)
        setResult(`R = (u^2*sin(2θ))/g = ${r.toFixed(3)} m`)
      } else {
        const hmax = maxHeightLevel1(u,theta,g)
        setResult(`H = (u^2*sin^2θ)/(2g) = ${hmax.toFixed(3)} m`)
      }
    } else if(level===2){
      if(which==='time'){
        const t = timeOfFlightLevel2(h,g)
        setResult(`T = sqrt(2h/g) = ${t.toFixed(3)} s`)
      } else if(which==='range'){
        const r = rangeLevel2(u,h,g)
        setResult(`R = u*T = ${r.toFixed(3)} m`)
      }
    }
  }

  return (
    <div className="panel">
      <h2>Educational Mode</h2>
      <div style={{display:'flex',gap:12,alignItems:'center'}}>
        <label>Level</label>
        <select value={level} onChange={(e)=>setLevel(Number(e.target.value))}>
          <option value={1}>1 — Normal</option>
          <option value={2}>2 — Horizontal</option>
          <option value={3}>3 — From Height</option>
        </select>

        <div className="slider">
          <label>u: {u} m/s</label>
          <input type="range" min="1" max="100" value={u} onChange={(e)=>setU(Number(e.target.value))} />
        </div>

        <div className="slider">
          <label>θ: {theta}°</label>
          <input type="range" min="0" max="90" value={theta} onChange={(e)=>setTheta(Number(e.target.value))} />
        </div>

        <div className="slider">
          <label>h: {h} m</label>
          <input type="range" min="0" max="50" value={h} onChange={(e)=>setH(Number(e.target.value))} />
        </div>

        <div className="slider">
          <label>g: {g}</label>
          <input type="range" min="1" max="20" step="0.01" value={g} onChange={(e)=>setG(Number(e.target.value))} />
        </div>
      </div>

      <div style={{display:'flex',gap:8,marginTop:12}}>
        <button onClick={()=>compute('time')}>Compute Time</button>
        <button onClick={()=>compute('range')}>Compute Range</button>
        <button onClick={()=>compute('height')}>Compute Height</button>
      </div>

      <div style={{marginTop:12}}>
        <strong>Result:</strong>
        <div>{result ?? '-'}</div>
      </div>
    </div>
  )
}
