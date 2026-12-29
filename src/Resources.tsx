import { useState } from 'react'
import { ArrowRight, ArrowUpRight, AudioLines, Boxes, Download, Library, SquareTerminal } from 'lucide-react'
import { CopyButton, Modal } from './ui'
import { packs, prompts, tours, previews } from './library'
import { projects } from './projects'
import './resources.css'

const shelves = [
  { title: 'Sprite packs', icon: Boxes, note: 'Grab a flask, a robot or the whole lab.', link: 'Browse packs' },
  { title: 'Prompt library', icon: SquareTerminal, note: 'Prototype a game, track down a bug or recut a scene.', link: 'Browse prompts' },
  { title: 'Larsen soundtrack', icon: AudioLines, note: 'Four tours, twelve tracks and one very loud rooster.', link: 'View tracks' },
]

export function Resources() {
  const [active, setActive] = useState<number>()
  return <section className="wrap block" id="resources">
    <div className="section-title"><h2><Library/>Resources</h2></div>
    <div className="cards shelves">
      {shelves.map(({title, icon: Icon, note, link}, i) => <article key={title}>
        <Icon size={28}/><h3>{title}</h3>
        <p>{note}</p>
        <button className="flat" onClick={() => setActive(i)}>{link} <ArrowRight size={17}/></button>
      </article>)}
    </div>
    {active !== undefined && <Modal title={shelves[active].title} close={() => setActive(undefined)}>
      {active === 0 && packs.map(pack => <article className="pack" key={pack.title}>
        <h3>{pack.title}<span className="pack-price">{pack.price}</span></h3>
        <p>{pack.description}</p>
        {!pack.checkout && pack.sprites?.length ? <div className="sprite-grid">
          {pack.sprites.map(name => {
            const file = './packs/png/' + name.toLowerCase().replaceAll(' ', '-') + '.png'
            return <a key={name} href={file} download aria-label={'Download ' + name + ' PNG'}>
              <img src={file} width={48} height={48} alt=""/>
              <span>{name}</span>
              <Download size={13} aria-hidden="true"/>
            </a>
          })}
        </div> : <img src={pack.preview} alt={pack.title + ' preview'}/>}
        {pack.checkout
          ? <a href={pack.checkout} className="btn primary" target="_blank" rel="noreferrer">Buy pack <ArrowUpRight size={17}/></a>
          : <a className="btn primary" href={pack.file} download><Download size={18}/>Download ZIP</a>}
        {pack.terms && <small className="pack-terms">{pack.terms}</small>}
      </article>)}
      {active === 1 && prompts.map(prompt => <article key={prompt.title} className="prompt">
        <h3>{prompt.title}</h3>
        <p>{prompt.text}</p><CopyButton value={prompt.text} label="Copy prompt"/>
      </article>)}
      {active === 2 && <>
        <img className="project-art" src="./img/larsen.webp" alt="A rooster in a top hat playing guitar on stage"/>
        <p>Play all twelve original tracks in Larsen. Open Tour mode, pick a poster and take the band through three shows.</p>
        <a className="btn primary" href={projects.larsen.demo} target="_blank" rel="noreferrer">Play Larsen <ArrowUpRight size={17}/></a>
        <ol className="tours">{tours.map((tour,i) => <li key={tour.title}>
          <h3><span>0{i+1}</span>{tour.title}</h3>
          {tour.songs.map(song => <div key={song}>{song}
            {previews[song] && <audio aria-label={song} controls preload="none" src={previews[song]}/>}
          </div>)}
        </li>)}</ol>
      </>}
    </Modal>}
  </section>
}
