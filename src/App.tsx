import React, { useState } from 'react'
import Simulator from './components/Simulator/Simulator'
import GameMode from './components/Game/GameMode'
import EducationalPanel from './components/Educational/EducationalPanel'

export default function App() {
  const [mode,setMode] = useState<'sim'|'game'|'edu'>('sim')
  return (
    <div className="app">
      <h1>Projectile Simulator</h1>
      <div style={{display:'flex',gap:12,alignItems:'center',marginBottom:12}}>
        <button onClick={()=>setMode('sim')}>Simulator</button>
        <button onClick={()=>setMode('game')}>Game</button>
        <button onClick={()=>setMode('edu')}>Educational</button>
      </div>
      {mode==='sim' && <Simulator />}
      {mode==='game' && <GameMode />}
      {mode==='edu' && <EducationalPanel />}
    </div>
  )
}
