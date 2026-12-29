import { useEffect, useRef, useState } from 'react'
import { CornerDownLeft, Image, Search, Activity, FolderOpen, Gift } from 'lucide-react'
import { Modal, projectInfo } from './ui'
import { normalize, searchable } from './Catalog'
import { orderedProjects } from './projects'
import type { Repo } from './github'
import './finder.css'

type Props = { repos:Repo[]; close:()=>void; open:(name:string)=>void; expand:()=>void }
export default function Finder({repos,close,open,expand}:Props) {
  const [query,update] = useState('')
  const [index,point] = useState(0)
  const input = useRef<HTMLInputElement>(null)
  useEffect(()=>{ input.current?.focus() },[])
  const controls = [
    {title:'Open the lab',icon:<Image/>,run:()=>{location.hash='scene'}},
    {title:'All projects',icon:<FolderOpen/>,run:()=>{expand();location.hash='projects'}},
    {title:'GitHub activity',icon:<Activity/>,run:()=>{location.hash='activity'}},
    {title:'Resources',icon:<Gift/>,run:()=>{location.hash='resources'}},
  ]
  const choices = [
    ...orderedProjects(repos).map(r=>{
      const info=projectInfo(r)
      return { title:info.title, detail:info.category, search:searchable(r),
        icon:<img src={info.cover} alt=""/>, run:()=>open(r.name) }
    }),
    ...controls.map(c=>({...c,detail:'Shortcut',search:normalize(c.title)})),
  ].filter(c=>normalize(query).split(/\s+/).every(t=>c.search.includes(t)))
  const active = Math.min(index,choices.length-1)
  function select(i:number) {
    if (!choices[i]) return
    close()
    choices[i].run()
  }
  return <Modal title="Quick search" close={close}>
    <div className="finder">
      <label><Search size={19}/><input ref={input} placeholder="Find a project or a shortcut" aria-label="Quick search"
        role="combobox" aria-controls="matches" aria-expanded="true" aria-autocomplete="list"
        aria-activedescendant={active>=0?'match-'+active:undefined}
        value={query} onChange={e=>{update(e.target.value);point(0);document.getElementById('matches')?.scrollTo(0,0)}}
        onKeyDown={e=>{
          if (!choices.length) return
          if(e.key==='Enter' && !e.nativeEvent.isComposing) { e.preventDefault(); select(active) }
          if (e.key==='ArrowDown'||e.key==='ArrowUp') {
            e.preventDefault()
            const next=(active+(e.key==='ArrowDown'?1:-1)+choices.length)%choices.length
            point(next)
            document.getElementById('match-'+next)?.scrollIntoView({block:'nearest',behavior:'instant'})
          }
        }}/></label>
      <div id="matches" role="listbox" aria-label="Search results">
        {choices.map(({title,detail,icon},i)=><button id={'match-'+i} key={title+detail} role="option"
          tabIndex={-1} aria-selected={active===i} onPointerMove={e=>{if(e.pointerType==='mouse')point(i)}} onClick={()=>select(i)}>
          <span>{icon}</span>{title}<small>{detail}</small>{active===i && <CornerDownLeft size={15}/>}
        </button>)}
      </div>
      {!choices.length && <p role="status">No matches. Try a project name or a language.</p>}
    </div>
  </Modal>
}
