import React, { useEffect, useState } from 'react'
import Simulator from '../Simulator/Simulator'
import { computeRoundScore } from '../../physics/scoring'

export default function GameMode({ gravity, gravityPresets, onChangeGravity }: { gravity: {name:string,g:number,cls?:string}, gravityPresets: {name:string,g:number,cls?:string}[], onChangeGravity: (g:{name:string,g:number,cls?:string})=>void }){
  const [level,setLevel] = useState(1)
  const [u,setU] = useState(20)
  const [theta,setTheta] = useState(45)
  const [h,setH] = useState(0)
  const [alpha,setAlpha] = useState(0)
  const [g,setG] = useState(gravity.g)
  const [skin,setSkin] = useState('metal')

  // keep local g in sync with global gravity prop
  React.useEffect(()=>{
    setG(gravity.g)
  },[gravity.g])

  const [roundTime,setRoundTime] = useState(20) // seconds
  const [timeLeft,setTimeLeft] = useState<number | null>(null)
  const [running,setRunning] = useState(false)
  const [flightActive,setFlightActive] = useState(false)
  const [launchSignal,setLaunchSignal] = useState(0)
  const [resetSignal,setResetSignal] = useState(0)

  // Hidden objectives (scoring metrics): max_range (2), max_height (1), min_time (3)
  const [objectives,setObjectives] = useState<Array<{target:any,weight:number}>>([
    {target:'max_range',weight:2},
    {target:'max_height',weight:1},
    {target:'min_time',weight:3}
  ])

  const [lastResult,setLastResult] = useState<any>(null)
  const [lastScore,setLastScore] = useState<any>(null)
  const [highScore,setHighScore] = useState<number>(0)
  const [roundStartAt,setRoundStartAt] = useState<number| null>(null)
  const [lastAttemptTime,setLastAttemptTime] = useState<number | null>(null)
  const [showDetails,setShowDetails] = useState(false)

  useEffect(()=>{
    let timer:any
    if(running && timeLeft !== null){
      timer = setInterval(()=>{
        setTimeLeft(v=>{
          if(v===null) return null
          if(v<=1){ clearInterval(timer); stopRound(); return 0 }
          return v-1
        })
      },1000)
    }
    return ()=> clearInterval(timer)
  },[running,timeLeft])

  const startRound = ()=>{
    setTimeLeft(roundTime)
    setRunning(true)
    setLastResult(null)
    setLastScore(null)
    setRoundStartAt(Date.now())
    setLastAttemptTime(null)
  }

  const stopRound = ()=>{
    setRunning(false)
    setTimeLeft(null)
    setRoundStartAt(null)
    setResetSignal(s=>s+1) // cancel/clear any in-flight simulation in child
  }

  const launch = ()=>{
    if(!running) return
    // record time taken for attempt (roundTime - timeLeft)
    const taken = (roundStartAt && timeLeft!==null) ? (roundTime - timeLeft) : null
    setLastAttemptTime(taken)
    setLastScore(null) // clear before computing new
    setLastResult(null)
    setFlightActive(true)
    // stop the round timer immediately when launch occurs
    setRunning(false)
    setTimeLeft(null)
    setLaunchSignal(s=>s+1)
  }

  const onFlightComplete = (results:any)=>{
    setLastResult(results)
    // compute scoring
    const params = {u,theta,h,g,alpha}
    const scoring = computeRoundScore(level, params, objectives, {range:results.range, maxHeight:results.maxHeight, flightTime:results.flightTime, impactVelocity:results.impactVelocity}, (timeLeft ?? 0), roundTime)
    setLastScore(scoring)
    // update high score
    if(scoring && scoring.totalWithBonus && scoring.totalWithBonus > highScore){
      setHighScore(scoring.totalWithBonus)
    }
    // flight finished -> enable starting new rounds again
    setFlightActive(false)
  }

  const setGravityPreset = (val:number)=>{
    const preset = gravityPresets.find(p=>Math.abs(p.g - val) < 1e-6) || {name:'Custom', g:val, cls:'cosmic'}
    setG(val)
    onChangeGravity(preset)
  }

  const toggleObjective = (target:string)=>{
    setObjectives(prev=>{
      if(prev.find(p=>p.target===target)) return prev.filter(p=>p.target!==target)
      return [...prev,{target,weight:1}]
    })
  }

  const envPreset = gravityPresets.find(p=>Math.abs(p.g - g) < 1e-6)
  const envClass = envPreset ? ('env-' + envPreset.name.toLowerCase()) : 'env-cosmic'
  return (
    <div className={`panel game-mode`}>      <h2>Game Mode — Optimization Rounds</h2>
      <div style={{display:'flex',gap:12}}>
        <div style={{flex:1}} className={`sim-wrap`}>
          <Simulator hideControls env={envPreset?.name?.toLowerCase()} params={{level,u,theta,h,alpha,g}} launchSignal={launchSignal} resetSignal={resetSignal} onFlightComplete={onFlightComplete} skin={skin} playMode={'game'} />
        </div>

        <div style={{width:320}} className="panel">
          <h3>Round Controls</h3>
          <div style={{display:'flex',gap:8,alignItems:'center'}}>
            <label>Level</label>
            <select value={level} onChange={(e)=>setLevel(Number(e.target.value))} disabled={running}>
              <option value={1}>1 — Normal</option>
              <option value={2}>2 — Horizontal</option>
              <option value={3}>3 — From Height</option>
              <option value={4}>4 — Inclined Plane</option>
            </select>
          </div>

          <div style={{marginTop:8}}>
            <label>Projectile Visual</label>
            <select value={skin} onChange={(e: React.ChangeEvent<HTMLSelectElement>)=>setSkin(e.target.value)} disabled={running}>
              <option value={'ball'}>Ball</option>
              <option value={'metal'}>Metal</option>
              <option value={'tennis'}>Tennis</option>
              <option value={'cannon'}>Cannonball</option>
              <option value={'arrow'}>Arrow</option>
              <option value={'meteor'}>Meteor</option>
              <option value={'orb'}>Energy orb</option>
            </select>
          </div>

          <div style={{marginTop:8}}>
            <label>Gravity preset</label>
            <select value={g} onChange={(e: React.ChangeEvent<HTMLSelectElement>)=>setGravityPreset(Number(e.target.value))} disabled={running}>
              {gravityPresets.map(p=> <option key={p.name} value={p.g}>{p.name} ({p.g} m/s²)</option>)}
              <option value={0}>Custom...</option>
            </select>

          </div>

          <div style={{marginTop:8}}>
            <h4>Parameters</h4>
            <div>Speed: <input type="range" min={1} max={100} value={u} onChange={(e: React.ChangeEvent<HTMLInputElement>)=>setU(Number(e.target.value))} disabled={running} /> {u} m/s</div>
            {level!==2 && (<div>Angle: <input type="range" min={0} max={90} value={theta} onChange={(e: React.ChangeEvent<HTMLInputElement>)=>setTheta(Number(e.target.value))} disabled={running || flightActive} /> {theta}°</div>)}
            {(level===2 || level===3) && (<div>Height: <input type="range" min={0} max={50} value={h} onChange={(e: React.ChangeEvent<HTMLInputElement>)=>setH(Number(e.target.value))} disabled={running || flightActive} /> {h} m</div>)}
            {level===4 && (<div>Incline α: <input type="range" min={0} max={90} value={alpha} onChange={(e: React.ChangeEvent<HTMLInputElement>)=>setAlpha(Number(e.target.value))} disabled={running || flightActive} /> {alpha}°</div>)}
          </div>

          <div style={{marginTop:12,display:'flex',gap:8,alignItems:'center'}}>
            <button onClick={startRound} className="secondary" disabled={running || flightActive}>Start Round ({roundTime}s)</button>
            {running ? <button onClick={stopRound} className="secondary">Stop Round</button> : null}
            <button onClick={launch} disabled={!running}>Launch</button>
            <div style={{marginLeft:8}}>Time left: {timeLeft!==null? `${timeLeft}s` : '-'}</div>
          </div>

          <div style={{marginTop:12}}>
            <h4>Last Result</h4>
            <div>Range: {lastResult ? lastResult.range.toFixed(2) + ' m' : '-'}</div>
            <div>Max height: {lastResult ? lastResult.maxHeight.toFixed(2) + ' m' : '-'}</div>
            <div>Time: {lastResult ? lastResult.flightTime.toFixed(2) + ' s' : '-'}</div>
            <div>Impact speed: {lastResult ? lastResult.impactVelocity.toFixed(2) + ' m/s' : '-'}</div>

            {lastScore && (
              <div style={{marginTop:8}}>
                <h5 style={{display:'flex',alignItems:'center',gap:8}}>
                  <span>Score</span>
                  <div className="score-box" style={{marginLeft:'auto'}}>{lastScore.totalWithBonus.toFixed(2)}</div>
                </h5>

                <div className="score-meta" style={{marginTop:8}}>
                  <div>Raw: {lastScore.total.toFixed(2)}</div>
                  <div>Time bonus x{lastScore.timeBonus.toFixed(2)}</div>
                  <div style={{marginLeft:8}} className={lastScore.totalWithBonus === highScore ? 'score-high' : ''} title="Session high">{highScore ? `High: ${highScore.toFixed(2)}` : 'High: -'}</div>
                  <span className={`caret ${showDetails ? 'open' : ''}`} onClick={()=>setShowDetails(s=>!s)} aria-expanded={showDetails} style={{marginLeft:'auto'}}>▾</span>
                </div>

                {showDetails && (
                  <div className="score-details">
                    {lastScore.breakdown.map((b:any)=> {
                      const label = b.target === 'max_range' ? 'Range (m)' : b.target === 'max_height' ? 'Max height (m)' : b.target === 'min_time' ? 'Flight time (s)' : b.target
                      return (<div key={b.target}>{label}: you {b.raw.toFixed(2)} • best {b.best.toFixed(2)} • score {b.score.toFixed(2)}</div>)
                    })}
                  </div>
                )}

              </div>
            )}

            <div style={{marginTop:12}}>
              <h4>High Score</h4>
              <div>{highScore ? highScore.toFixed(2) : '-'}</div>
              <div>Last attempt time: {lastAttemptTime !== null ? `${lastAttemptTime}s` : '-'}</div>
            </div>

          </div>
        </div>
      </div>
    </div>
  )
}
