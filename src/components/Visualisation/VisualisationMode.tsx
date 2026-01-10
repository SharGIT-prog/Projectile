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

  const [launchSignal, setLaunchSignal] = useState(0)
  const [resetSignal, setResetSignal] = useState(0)
  const [flightActive, setFlightActive] = useState(false)

  // Unit controls
  const [lengthUnit, setLengthUnit] = useState<'m'|'cm'|'km'|'ft'|'in'>('m')
  const [speedUnit, setSpeedUnit] = useState<'m/s'|'km/h'|'ft/s'>('m/s')

  const toBaseLength = (val:number, unit:string)=>{
    switch(unit){
      case 'm': return val
      case 'cm': return val / 100
      case 'km': return val * 1000
      case 'ft': return val * 0.3048
      case 'in': return val * 0.0254
      default: return val
    }
  }
  const fromBaseLength = (val:number, unit:string)=>{
    switch(unit){
      case 'm': return val
      case 'cm': return val * 100
      case 'km': return val / 1000
      case 'ft': return val / 0.3048
      case 'in': return val / 0.0254
      default: return val
    }
  }
  const toBaseSpeed = (val:number, unit:string)=>{
    switch(unit){
      case 'm/s': return val
      case 'km/h': return val * (1000/3600)
      case 'ft/s': return val * 0.3048
      default: return val
    }
  }
  const fromBaseSpeed = (val:number, unit:string)=>{
    switch(unit){
      case 'm/s': return val
      case 'km/h': return val * 3.6
      case 'ft/s': return val / 0.3048
      default: return val
    }
  }

  // when user edits the textbox with unit, update base state
  const onSpeedInput = (display:number)=>{
    setU(toBaseSpeed(display, speedUnit))
  }
  const onHeightInput = (display:number)=>{
    setH(toBaseLength(display, lengthUnit))
  }
  const compute = ()=>{
    const thetaRad = theta * Math.PI / 180

    // time to max height and speed at max are common formulas; for horizontal mode (level 2) handle as special case
    if(selected === 'time_to_max'){
      if(level===2){ setResult(<div>Time to reach max height: 0 s (horizontal launch)</div>); return }
      const tMax = (u * Math.sin(thetaRad)) / g
      setResult(<div>
        <div>Formula: t_max = (u * sin(θ)) / g</div>
        <div>Substitute: u={u}, θ={theta}°, g={g}</div>
        <div>Result: {tMax.toFixed(6)} s</div>
      </div>); return
    }

    if(selected === 'vel_at_max'){
      if(level===2){ setResult(<div>Speed at max height: {u.toFixed(6)} m/s (horizontal launch)</div>); return }
      const vx = u * Math.cos(thetaRad)
      setResult(<div>
        <div>vx = u * cos(θ)</div>
        <div>Substitute: u={u}, θ={theta}°</div>
        <div>Result: {vx.toFixed(6)} m/s</div>
      </div>); return
    }

    // level 1
    if(level===1){
      if(selected==='time'){
        const t = timeOfFlightLevel1(u,theta,g)
        setResult(<div>
          <div>Formula: T = (2 * u * sin(θ)) / g</div>
          <div>Substitute: u={fromBaseSpeed(u, speedUnit)} {speedUnit}, θ={theta}°, g={g}</div>
          <div>Result: {t.toFixed(6)} s</div>
        </div>); return
      }
      if(selected==='range'){
        const r = rangeLevel1(u,theta,g)
        setResult(<div>
          <div>Formula: R = (u^2 * sin(2θ)) / g</div>
          <div>Substitute: u={fromBaseSpeed(u,speedUnit)} {speedUnit}, θ={theta}°</div>
          <div>Result: {fromBaseLength(r, lengthUnit).toFixed(6)} {lengthUnit}</div>
        </div>); return
      }
      if(selected==='height'){
        const hmax = maxHeightLevel1(u,theta,g)
        setResult(<div>
          <div>Formula: H = (u^2 * sin^2(θ)) / (2 * g)</div>
          <div>Substitute: u={fromBaseSpeed(u,speedUnit)} {speedUnit}, θ={theta}°</div>
          <div>Result: {fromBaseLength(hmax,lengthUnit).toFixed(6)} {lengthUnit}</div>
        </div>); return
      }
      if(selected==='velocity'){
        const pos = computePositionLevel1(u,theta,g,tValue)
        const speed = Math.sqrt(pos.vx*pos.vx + pos.vy*pos.vy)
        setResult(<div>
          <div>At t={tValue}s, vx={pos.vx.toFixed(3)}, vy={pos.vy.toFixed(3)}</div>
          <div>Speed = {fromBaseSpeed(speed,speedUnit).toFixed(6)} {speedUnit}</div>
        </div>); return
      }
    }

    if(level===2){
      if(selected==='time'){
        const t = timeOfFlightLevel2(h,g)
        setResult(<div>
          <div>Formula: T = sqrt(2 * h / g)</div>
          <div>Substitute: h={fromBaseLength(h,lengthUnit)} {lengthUnit}, g={g}</div>
          <div>Result: {t.toFixed(6)} s</div>
        </div>); return
      }
      if(selected==='range'){
        const r = rangeLevel2(u,h,g)
        setResult(<div>
          <div>Formula: R = u * T</div>
          <div>T = sqrt(2h/g)</div>
          <div>Result: {fromBaseLength(r,lengthUnit).toFixed(6)} {lengthUnit}</div>
        </div>); return
      }
      if(selected==='height'){
        setResult(<div>Max height above the ground = initial height h = {fromBaseLength(h,lengthUnit).toFixed(6)} {lengthUnit}</div>); return
      }
      if(selected==='velocity'){
        const pos = computePositionLevel2(u,h,g,tValue)
        const speed = Math.sqrt(pos.vx*pos.vx + pos.vy*pos.vy)
        setResult(<div>
          <div>At t={tValue}s, vx={pos.vx.toFixed(3)}, vy={pos.vy.toFixed(3)}</div>
          <div>Speed = {fromBaseSpeed(speed,speedUnit).toFixed(6)} {speedUnit}</div>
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
          <div>Result: {fromBaseLength(r,lengthUnit).toFixed(6)} {lengthUnit}</div>
        </div>); return
      }
      if(selected==='height'){
        const hmax = maxHeightLevel3(u,theta,h,g)
        setResult(<div>
          <div>Formula: H = h + (u^2 * sin^2(θ)) / (2 * g)</div>
          <div>Result: {fromBaseLength(hmax,lengthUnit).toFixed(6)} {lengthUnit}</div>
        </div>); return
      }
      if(selected==='velocity'){
        const pos = computePositionLevel3(u,theta,h,g,tValue)
        const speed = Math.sqrt(pos.vx*pos.vx + pos.vy*pos.vy)
        setResult(<div>
          <div>At t={tValue}s, vx={pos.vx.toFixed(3)}, vy={pos.vy.toFixed(3)}</div>
          <div>Speed = {fromBaseSpeed(speed,speedUnit).toFixed(6)} {speedUnit}</div>
        </div>); return
      }
    }

    // level 4 (inclined plane): provide range and time-of-impact estimation
    if(level===4){
      if(selected==='range'){
        const alphaRad = alpha * Math.PI / 180
        const thetaRad = theta * Math.PI / 180
        const thetaRel = thetaRad - alphaRad
        const u_par = u * Math.cos(thetaRel)
        const u_perp = u * Math.sin(thetaRel)
        const g_par = g * Math.sin(alphaRad)
        const g_perp = g * Math.cos(alphaRad)
        if(!(Math.abs(g_perp) > 1e-9)){
          setResult(<div>Cannot compute range: incline angle causes g_perp≈0</div>); return
        }
        const T = 2 * u_perp / g_perp
        const R = u_par * T - 0.5 * g_par * T * T
        setResult(<div>
          <div>Compute in incline-frame: x'(t)=u_par*t - 0.5*g_par*t² where u_par=u*cos(θ-α)</div>
          <div>t_hit = 2*u_perp / g_perp where u_perp=u*sin(θ-α)</div>
          <div>Result: R = {R.toFixed(6)} m (along incline)</div>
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

  const envPreset = gravityPresets.find(p=>Math.abs(p.g - g) < 1e-6)
  const envClass = envPreset ? ('env-' + envPreset.name.toLowerCase()) : 'env-cosmic'

  const doLaunch = ()=>{
    if(flightActive) return
    setFlightActive(true)
    setLaunchSignal(s=>s+1)
  }
  const doReset = ()=>{
    setResetSignal(s=>s+1)
    setFlightActive(false)
  }

  const onFlightCompleteLocal = (res:any)=>{
    // Show summary briefly
    setResult(<div>Range: {res.range.toFixed(3)} m • Max H: {res.maxHeight.toFixed(3)} m • Time: {res.flightTime.toFixed(3)} s</div>)
    setFlightActive(false)
  }

  return (
    <div className="panel">
      <h2>Visualisation Mode — Simulation + Calculator</h2>
      <div style={{display:'flex',gap:12}}>
        <div style={{flex:1}} className={`sim-wrap`}>
          <Simulator hideControls env={envPreset?.name?.toLowerCase()} params={{level,u,theta,h,alpha,g}} skin={'metal'} playMode={'sim'} launchSignal={launchSignal} resetSignal={resetSignal} onFlightComplete={onFlightCompleteLocal} />
        </div>
        <div style={{width:360}} className="panel">
          <div style={{display:'flex',gap:8,alignItems:'center'}}>
            <label>Level</label>
            <select value={level} onChange={(e: React.ChangeEvent<HTMLSelectElement>)=>setLevel(Number(e.target.value))} disabled={flightActive}>
              <option value={1}>1 — Normal</option>
              <option value={2}>2 — Horizontal</option>
              <option value={3}>3 — From Height</option>
              <option value={4}>4 — Inclined Plane</option>
            </select>
          </div>

          <div style={{marginTop:8}}>
            <h4>Parameters</h4>
            <div style={{display:'flex',alignItems:'center',gap:8}}>Speed:
              <input type="range" min={1} max={200} value={Math.round(fromBaseSpeed(u, speedUnit))} onChange={(e: React.ChangeEvent<HTMLInputElement>)=>onSpeedInput(Number(e.target.value))} disabled={flightActive} />
              <input type="number" value={Number(fromBaseSpeed(u, speedUnit).toFixed(2))} onChange={(e)=>onSpeedInput(Number(e.target.value))} style={{width:80}} disabled={flightActive} />
              <select value={speedUnit} onChange={(e)=>setSpeedUnit(e.target.value as any)} disabled={flightActive}>
                <option value={'m/s'}>m/s</option>
                <option value={'km/h'}>km/h</option>
                <option value={'ft/s'}>ft/s</option>
              </select>
            </div>

            {level!==2 && (
              <div style={{display:'flex',alignItems:'center',gap:8}}>
                Angle:
                <input type="range" min={0} max={90} value={theta} onChange={(e: React.ChangeEvent<HTMLInputElement>)=>setTheta(Number(e.target.value))} disabled={flightActive} />
                <input type="number" value={theta} onChange={(e)=>setTheta(Number(e.target.value))} style={{width:80}} disabled={flightActive} /> {theta}°
              </div>
            )}

            {(level===2 || level===3) && (
              <div style={{display:'flex',alignItems:'center',gap:8}}>
                Height:
                <input type="range" min={0} max={200} value={Math.round(fromBaseLength(h, lengthUnit))} onChange={(e: React.ChangeEvent<HTMLInputElement>)=>onHeightInput(Number(e.target.value))} disabled={flightActive} />
                <input type="number" value={Number(fromBaseLength(h, lengthUnit).toFixed(2))} onChange={(e)=>onHeightInput(Number(e.target.value))} style={{width:80}} disabled={flightActive} />
                <select value={lengthUnit} onChange={(e)=>setLengthUnit(e.target.value as any)} disabled={flightActive}>
                  <option value={'m'}>m</option>
                  <option value={'cm'}>cm</option>
                  <option value={'km'}>km</option>
                  <option value={'ft'}>ft</option>
                  <option value={'in'}>in</option>
                </select>
              </div>
            )}

            {level===4 && (
              <div style={{display:'flex',alignItems:'center',gap:8}}>
                Incline α:
                <input type="range" min={0} max={90} value={alpha} onChange={(e: React.ChangeEvent<HTMLInputElement>)=>setAlpha(Number(e.target.value))} disabled={flightActive} />
                <input type="number" value={alpha} onChange={(e)=>setAlpha(Number(e.target.value))} style={{width:80}} disabled={flightActive} /> {alpha}°
              </div>
            )}

            <div style={{display:'flex',alignItems:'center',gap:8,marginTop:8}}>
              <label>Gravity preset</label>
              <select value={g} onChange={(e)=>setGravityPick(Number(e.target.value))} disabled={flightActive}>
                {gravityPresets.map(p=> <option key={p.name} value={p.g}>{p.name} ({p.g} m/s²)</option>)}
                <option value={0}>Custom...</option>
              </select>
            </div>

            <div style={{display:'flex',gap:8,marginTop:12}}>
              <button onClick={doLaunch} disabled={flightActive}>Launch</button>
              <button onClick={doReset}>Reset</button>
            </div>
          </div>

          <div style={{marginTop:12}}>
            <h4>Calculator</h4>
            <div>
              <label>Quantity</label>
              <select value={selected} onChange={(e: React.ChangeEvent<HTMLSelectElement>)=>setSelected(e.target.value as any)}>
                <option value={'range'}>{level===4? 'Range on Incline' : 'Horizontal range'}</option>
                <option value={'height'}>Maximum height above ground</option>
                <option value={'time'}>Time of flight</option>
                <option value={'velocity'}>Velocity at time t</option>
                <option value={'time_to_max'}>Time to reach maximum height</option>
                <option value={'vel_at_max'}>Velocity at maximum height</option>
              </select>
              {selected === 'velocity' && (
                <div style={{marginTop:6}}>
                  <label>t (s):</label>
                  <input type="number" min="0" step="0.01" value={tValue} onChange={(e)=>setTValue(Number(e.target.value))} disabled={flightActive} />
                </div>
              )}
            </div>
            <div style={{marginTop:8}}>
              <button onClick={compute} disabled={flightActive}>Compute</button>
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