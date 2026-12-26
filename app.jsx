import React,{useState,useEffect,useRef} from 'react'
import {createRoot} from 'react-dom/client'
import config from './settings.json'
import {demo,save,csv,historyList,readReport,submit,downloadExample} from './data.js'
import Insights from './Insights.jsx'

function Plot({points}){
  const values=points.map(p=>p[1])
  const min=Math.min(0,...values), span=Math.max(0,...values)-min || 1
  return points.map(([name,v])=><div className="bar" key={name}>
    <b>{name}</b><span><em style={{left:100*(Math.min(v,0)-min)/span+'%',width:100*Math.abs(v)/span+'%',background:v<0?'#cb7126':undefined}}/></span>{v}
  </div>)
}

function Results({data}){
  const [filter,setFilter]=useState('')
  const [sort,setSort]=useState([0,1])
  const [column,dir]=sort
  const rows=data.rows.filter(r=>r.join(' ').toLowerCase().includes(filter.toLowerCase()))
  rows.sort((a,b)=>dir*String(a[column]).localeCompare(String(b[column]),'en',{numeric:true}))
  if(rows.every(r=>typeof r[column]==='number')) rows.sort((a,b)=>dir*(a[column]-b[column]))
  return <article>
    <div className="row"><h2>Results · {rows.length}</h2><nav>
      <input type="search" placeholder="Filter rows" aria-label="Filter results" value={filter} onChange={e=>setFilter(e.target.value)}/>
      <button onClick={()=>csv(data.columns,rows)}>Export filtered CSV</button>
    </nav></div>
    <div className="scroll"><table><thead><tr>{data.columns.map((c,i)=>
      <th key={c}><button onClick={()=>setSort([i,i===column?-dir:1])}>{c} {i===column?(dir===1?'↑':'↓'):'↕'}</button></th>)}</tr></thead>
      <tbody>{rows.map((r,i)=><tr key={i}>{r.map((v,j)=><td key={j}>{v}</td>)}</tr>)}</tbody></table></div>
  </article>
}

function Workspace(){
  const [runs,setRuns]=useState([]),[active,setActive]=useState(null),[baseline,setBaseline]=useState(null)
  const [error,setError]=useState(''),[busy,setBusy]=useState(false)
  const current=useRef(0), comparison=useRef(0)
  async function load(id){
    const ticket=++current.current
    const data=await readReport(id)
    if(ticket===current.current){setActive({id,data});setError('')}
  }
  async function compare(id){
    const ticket=++comparison.current
    const data=id?await readReport(id):null
    if(ticket===comparison.current)setBaseline(data?{id,data}:null)
  }
  async function refresh(id){
    const list=await historyList()
    setRuns(list)
    if(list.length) await load(id||list[0].id)
  }
  function fail(e){setError(e.message)}
  useEffect(()=>{refresh().catch(fail)},[])
  async function run(e){
    e.preventDefault();setBusy(true)
    const form=e.currentTarget
    try{
      const {id}=await submit(form.elements.trace.files[0],+form.elements.setting.value)
      await refresh(id)
    }catch(e){fail(e)}finally{setBusy(false)}
  }
  const options=runs.map(r=><option key={r.id} value={r.id}>#{r.id} · {r.utc} · {r.setting}</option>)
  const data=active?.data
  return <>
    <header><strong><i>◩</i> {config.name}</strong><span className="pill">{demo?'Synthetic examples':'Connected API'} · React</span><button onClick={downloadExample}>Sample CSV ↓</button></header>
    <h1>{config.title}</h1>
    {demo?<p>Explore three precomputed runs. Start the local API to analyze your own data.</p>:
    <form onSubmit={run}>
      <label>CSV · optional for sample<input type="file" name="trace" accept=".csv"/></label>
      <label>{config.setting}<input name="setting" type="number" min={config.min} max={config.max} step={config.step} defaultValue={config.default} required/></label>
      <button className="primary" disabled={busy}>{busy?'Computing…':'Run analysis'}</button>
    </form>}
    {error&&<div role="alert">{error}</div>}
    {data&&<>
      <div className="panel row">
        <label>Report · {config.setting}<select value={active.id} onChange={e=>load(+e.target.value).catch(fail)}>{options}</select></label>
        <label>Compare against<select value={baseline?.id||''} onChange={e=>compare(+e.target.value).catch(fail)}><option value="">No comparison</option>{options}</select></label>
        <button onClick={()=>save(JSON.stringify(data,null,2),'report-'+active.id+'.json','application/json')}>JSON report ↓</button>
      </div>
      <div className="kpis">{Object.entries(data.metrics).map(([k,v])=><div key={k}><small>{k}</small><b>{v}</b>
        {baseline&&<output>Δ {+(v-baseline.data.metrics[k]).toFixed(4)}</output>}</div>)}</div>
      <div className="split"><article><h2>{config.chart}</h2><Plot points={data.chart}/><p>{config.note}</p></article>
      <article><Insights key={active.id} data={data}/></article></div>
      <Results key={active.id} data={data}/>
    </>}
  </>
}
createRoot(document.querySelector('app-root')).render(<Workspace/>)
