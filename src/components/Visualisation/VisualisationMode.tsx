import React, { useState } from 'react'
import Simulator from '../Simulator/Simulator'
import { timeOfFlightLevel1, rangeLevel1, maxHeightLevel1, timeOfFlightLevel2, rangeLevel2, timeOfFlightLevel3, rangeLevel3, maxHeightLevel3, computePositionLevel1, computePositionLevel2, computePositionLevel3 } from '../../physics/physics'

export default function VisualisationMode({ gravity, gravityPresets, onChangeGravity }: { gravity: {name:string,g:number,cls?:string}, gravityPresets: {name:string,g:number,cls?:string}[], onChangeGravity: (g:{name:string,g:number,cls?:string})=>void }){
  const [level,setLevel] = useState(1)
  const [u,setU] = useState(20)
  const [theta,setTheta] = useState(45)
  const [h,setH] = useState(0)
  const [alpha,setAlpha] = useState(0)
  const [g,setG] = useState(gravity.g)

  React.useEffect(()=>{
    setG(gravity.g)
  },[gravity.g])

  const [selected, setSelected] = useState<'range'|'height'|'time'|'velocity'|'time_to_max'|'vel_at_max'>('range')
  const [tValue, setTValue] = useState(1)
  const [result, setResult] = useState<React.ReactNode | null>(null)

  const compute = ()=>{
    // level 1
    if(level===1){
      if(selected==='time'){
        const t = timeOfFlightLevel1(u,theta,g)
        setResult(<div>
          <div>Formula: T = (2 * u * sin(θ)) / g</div>
          <div>Substitute: u={u}, θ={theta}°, g={g}</div>
          <div>Result: {t.toFixed(6)} s</div>
        </div>); return
      }
      if(selected==='range'){
        const r = rangeLevel1(u,theta,g)
        setResult(<div>
          <div>Formula: R = (u^2 * sin(2θ)) / g</div>
          <div>Substitute: u={u}, θ={theta}°</div>
          <div>Result: {r.toFixed(6)} m</div>
        </div>); return
      }
      if(selected==='height'){
        const hmax = maxHeightLevel1(u,theta,g)
        setResult(<div>
          <div>Formula: H = (u^2 * sin^2(θ)) / (2 * g)</div>
          <div>Substitute: u={u}, θ={theta}°</div>
          <div>Result: {hmax.toFixed(6)} m</div>
        </div>); return
      }
      if(selected==='velocity'){
        const pos = computePositionLevel1(u,theta,g,tValue)
        const speed = Math.sqrt(pos.vx*pos.vx + pos.vy*pos.vy)
        setResult(<div>
          <div>At t={tValue}s, vx={pos.vx.toFixed(3)}, vy={pos.vy.toFixed(3)}</div>
          <div>Speed = {speed.toFixed(6)} m/s</div>
        </div>); return
      }
    }

    // level 2
    if(level===2){
      if(selected==='time'){
        const t = timeOfFlightLevel2(h,g)
        setResult(<div>
          <div>Formula: T = sqrt(2 * h / g)</div>
          <div>Substitute: h={h}, g={g}</div>
          <div>Result: {t.toFixed(6)} s</div>
        </div>); return
      }
      if(selected==='range'){
        const r = rangeLevel2(u,h,g)
        setResult(<div>
          <div>Formula: R = u * T</div>
          <div>T = sqrt(2h/g)</div>
          <div>Result: {r.toFixed(6)} m</div>
        </div>); return
      }
      if(selected==='velocity'){
        const pos = computePositionLevel2(u,h,g,tValue)
        const speed = Math.sqrt(pos.vx*pos.vx + pos.vy*pos.vy)
        setResult(<div>
          <div>At t={tValue}s, vx={pos.vx.toFixed(3)}, vy={pos.vy.toFixed(3)}</div>
          <div>Speed = {speed.toFixed(6)} m/s</div>
        </div>); return
      }
    }

    // level 3
    if(level===3){
      if(selected==='time'){
        const t = timeOfFlightLevel3(u,theta,h,g)
        setResult(<div>
          <div>Formula: T = (u*sin(θ) + sqrt(u^2 sin^2(θ) + 2 g h))/g</div>
          <div>Result: {t.toFixed(6)} s</div>
        </div>); return
      }
      if(selected==='range'){
        const r = rangeLevel3(u,theta,h,g)
        setResult(<div>
          <div>Formula: R = u*cos(θ) * T</div>
          <div>Result: {r.toFixed(6)} m</div>
        </div>); return
      }
      if(selected==='height'){
        const hmax = maxHeightLevel3(u,theta,h,g)
        setResult(<div>
          <div>Formula: H = h + (u^2 * sin^2(θ)) / (2 * g)</div>
          <div>Result: {hmax.toFixed(6)} m</div>
        </div>); return
      }
      if(selected==='velocity'){
        const pos = computePositionLevel3(u,theta,h,g,tValue)
        const speed = Math.sqrt(pos.vx*pos.vx + pos.vy*pos.vy)
        setResult(<div>
          <div>At t={tValue}s, vx={pos.vx.toFixed(3)}, vy={pos.vy.toFixed(3)}</div>
          <div>Speed = {speed.toFixed(6)} m/s</div>
        </div>); return
      }
    }

    // level 4 (inclined plane): provide range and time-of-impact estimation
    if(level===4){
      if(selected==='range'){
        // approximate using formula
        const alphaRad = alpha * Math.PI / 180
        const r = (2 * u*u * Math.cos(theta*Math.PI/180) * Math.sin((theta-alpha)*Math.PI/180)) / (g * Math.cos(alphaRad))
        setResult(<div>
          <div>Formula: R = (2 * u^2 * cos(θ) * sin(θ - α)) / (g * cos(α))</div>
          <div>Result: {r.toFixed(6)} m (along incline)</div>
        </div>); return
      }
      if(selected==='velocity'){
        // compute impact time approx and velocity at impact
        const alphaRad = alpha * Math.PI / 180
        const thetaRad = theta * Math.PI / 180
        const B = u * (Math.sin(thetaRad) - Math.cos(thetaRad) * Math.tan(alphaRad))
        const A = -0.5 * g
        let tHit = -B / A
        if(!(tHit>0)) tHit = timeOfFlightLevel1(u,theta,g)
        const pos = computePositionLevel1(u,theta,g,tHit)
        const vx = u * Math.cos(thetaRad)
        const vy = u * Math.sin(thetaRad) - g * tHit
        const speed = Math.sqrt(vx*vx + vy*vy)
        setResult(<div>
          <div>Estimated impact time: {tHit.toFixed(6)} s</div>
          <div>Impact speed: {speed.toFixed(6)} m/s</div>
        </div>); return
      }
    }

    setResult(<div>-</div>)
  }

  const setGravityPick = (val:number)=>{
    const preset = gravityPresets.find(p=>Math.abs(p.g - val) < 1e-6) || {name:'Custom', g:val, cls:'cosmic'}
    setG(val)
    onChangeGravity(preset)
  }

  return (
    <div className="panel">
      <h2>Visualisation Mode — Simulation + Calculator</h2>
      <div style={{display:'flex',gap:12}}>
        <div style={{flex:1}}>
          <Simulator params={{level,u,theta,h,alpha,g}} skin={'metal'} playMode={'sim'} />
        </div>
        <div style={{width:360}} className="panel">
          <div style={{display:'flex',gap:8,alignItems:'center'}}>
            <label>Level</label>
            <select value={level} onChange={(e: React.ChangeEvent<HTMLSelectElement>)=>setLevel(Number(e.target.value))}>
              <option value={1}>1 — Normal</option>
              <option value={2}>2 — Horizontal</option>
              <option value={3}>3 — From Height</option>
              <option value={4}>4 — Inclined Plane</option>
            </select>
          </div>

          <div style={{marginTop:8}}>
            <h4>Parameters</h4>
            <div>Speed: <input type="range" min={1} max={100} value={u} onChange={(e: React.ChangeEvent<HTMLInputElement>)=>setU(Number(e.target.value))} /> {u} m/s</div>
            {level!==2 && (<div>Angle: <input type="range" min={0} max={90} value={theta} onChange={(e: React.ChangeEvent<HTMLInputElement>)=>setTheta(Number(e.target.value))} /> {theta}°</div>)}
            {level!==1 && (<div>Height: <input type="range" min={0} max={50} value={h} onChange={(e: React.ChangeEvent<HTMLInputElement>)=>setH(Number(e.target.value))} /> {h} m</div>)}
            {level===4 && (<div>Incline α: <input type="range" min={0} max={90} value={alpha} onChange={(e: React.ChangeEvent<HTMLInputElement>)=>setAlpha(Number(e.target.value))} /> {alpha}°</div>)}

            <div style={{marginTop:8}}>
              <label>Gravity preset</label>
              <select value={g} onChange={(e)=>setGravityPick(Number(e.target.value))}>
                {gravityPresets.map(p=> <option key={p.name} value={p.g}>{p.name} ({p.g} m/s²)</option>)}
                <option value={0}>Custom...</option>
              </select>
            </div>
          </div>

          <div style={{marginTop:12}}>
            <h4>Calculator</h4>
            <div>
              <label>Quantity</label>
              <select value={selected} onChange={(e: React.ChangeEvent<HTMLSelectElement>)=>setSelected(e.target.value as any)}>
                <option value={'range'}>Horizontal range</option>
                <option value={'height'}>Maximum height above ground</option>
                <option value={'time'}>Time of flight</option>
                <option value={'velocity'}>Velocity at time t</option>
                <option value={'time_to_max'}>Time to reach maximum height</option>
                <option value={'vel_at_max'}>Velocity at maximum height</option>
              </select>
              {selected === 'velocity' && (
                <div style={{marginTop:6}}>
                  <label>t (s):</label>
                  <input type="number" min="0" step="0.01" value={tValue} onChange={(e)=>setTValue(Number(e.target.value))} />
                </div>
              )}
            </div>
            <div style={{marginTop:8}}>
              <button onClick={compute}>Compute</button>
            </div>

            <div style={{marginTop:12}}>
              <strong>Steps:</strong>
              <div style={{marginTop:8}}>{result ?? '-'}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}