import React,{useState} from 'react'
export default function Insights({data}){
  const ordered=[...data.rows].sort((a,b)=>b[4]-a[4])
  const [id,select]=useState(ordered[0][0])
  const index=data.rows.findIndex(r=>r[0]===id)
  const row=data.rows[index]
  const total=data.rows.slice(0,index+1).reduce((acc,r)=>acc+r[4],0)
  return <>
    <h2>Sector replay</h2>
    <p>Largest delta {ordered[0][0]} · smallest delta {ordered.at(-1)[0]}</p>
    <hr/><label>Sector {id} · {row[1]} m<input type="range" min="0" max={data.rows.length-1} value={index}
      onChange={e=>select(data.rows[e.target.value][0])}/></label>
    <div className="detail"><b>{Math.abs(row[4])} ms {row[4]===0?'difference':row[4]>0?'lost':'gained'}</b>
    <p>Approximate cumulative delta {total.toFixed(1)} ms</p></div>
    <p>Candidate {row[3]} ms · Reference {row[2]} ms</p>
  </>
}
