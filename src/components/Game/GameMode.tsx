import React, { useState } from 'react'
import { computeBestValue, scoreMaximize } from '../../physics/scoring'
import Simulator from '../Simulator/Simulator'

import metal from '../../assets/skins/metal.svg'
import tennis from '../../assets/skins/tennis.svg'
import cannon from '../../assets/skins/cannon.svg'

const skins = [
  { id: 'metal', label: 'Metal Ball', color: '#cbd5e1', svg: metal },
  { id: 'tennis', label: 'Tennis', color: '#86efac', svg: tennis },
  { id: 'cannon', label: 'Cannonball', color: '#94a3b8', svg: cannon },
]

export default function GameMode(){
  const [target] = useState<'max_range'>('max_range')
  const [weight] = useState(2)
  const [selectedSkin,setSelectedSkin] = useState(skins[0].id)
  const [lastScore,setLastScore] = useState<number | null>(null)

  // For MVP we'll connect only to the Simulator's best range computation via a shared DOM event
  const handleScore = (userValue:number, bestValue:number)=>{
    const s = scoreMaximize(userValue,bestValue,weight)
    setLastScore(s)
  }

  return (
    <div>
      <h2>Game Mode</h2>
      <div style={{display:'flex',gap:12}}>
        <div style={{flex:1}}>
          <Simulator onScore={handleScore} playMode="game" skin={selectedSkin} />
        </div>
        <div style={{width:240}} className="panel">
          <h3>Objective: Maximize Range</h3>
          <div>Weight: {weight}</div>
          <div style={{marginTop:12}}>
            <label>Choose Skin</label>
            <div style={{display:'flex',gap:8,marginTop:8}}>
              {skins.map(s=> (
                <button key={s.id} onClick={()=>setSelectedSkin(s.id)} style={{display:'flex',alignItems:'center',gap:8,padding:8,borderRadius:6,border:selectedSkin===s.id? '2px solid #fff':'none',background:'transparent'}}>
                  <img src={s.svg} alt={s.label} style={{width:40,height:40}} />
                  <div>{s.label}</div>
                </button>
              ))}
            </div>
          </div>

          <div style={{marginTop:16}}>
            <h4>Last Score</h4>
            <div style={{fontSize:24}}>{lastScore !== null ? lastScore.toFixed(2) : '-'}</div>
          </div>
        </div>
      </div>
    </div>
  )
}
