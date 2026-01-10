import React, { useState } from 'react'
import GameMode from './components/Game/GameMode'
import VisualisationMode from './components/Visualisation/VisualisationMode'

const gravityPresets: {name:string,g:number,cls?:string}[] = [
  {name:'Mercury', g:3.7, cls:'mercury'},
  {name:'Venus', g:8.87, cls:'venus'},
  {name:'Earth', g:9.81, cls:'earth'},
  {name:'Moon', g:1.62, cls:'moon'},
  {name:'Mars', g:3.71, cls:'mars'},
  {name:'Jupiter', g:24.79, cls:'jupiter'},
  {name:'Saturn', g:10.44, cls:'saturn'},
  {name:'Uranus', g:8.69, cls:'uranus'},
  {name:'Neptune', g:11.15, cls:'neptune'},
  {name:'Pluto', g:0.62, cls:'pluto'},
  {name:'Sun', g:274, cls:'sun'}
]

export default function App() {
  const [mode,setMode] = useState<'game'|'visual'>('game')
  const [gravity,setGravity] = useState<{name:string,g:number,cls?:string}>(gravityPresets[2])

  const envClass = `env-${gravity.cls ?? 'cosmic'}`

  return (
    <div className={`app ${envClass}`}>
      <h1>Projectile Motion Game & Visualisation Platform</h1>
      <div style={{display:'flex',gap:12,alignItems:'center',marginBottom:12}}>
        <button onClick={()=>setMode('game')} className={mode==='game' ? '' : ''}>Game</button>
        <button onClick={()=>setMode('visual')} className={mode==='visual' ? '' : ''}>Visualisation</button>
      </div>

      {mode==='game' && <GameMode gravity={gravity} gravityPresets={gravityPresets} onChangeGravity={(g)=>setGravity(g)} />}
      {mode==='visual' && <VisualisationMode gravity={gravity} gravityPresets={gravityPresets} onChangeGravity={(g)=>setGravity(g)} />}
    </div>
  )
}
