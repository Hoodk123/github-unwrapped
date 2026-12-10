import type { FormEvent } from 'react'
import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowDownRight, ArrowUpRight, ChevronLeft, ChevronRight, Code2, GitCommitHorizontal, Github, Layers3, Sparkles, Star, X } from 'lucide-react'

const repos = [
  ['build-in-public', 'Small ideas, shipped loudly.', 'TypeScript', '#68d8c4', '248'],
  ['pixel-perfect-ui', 'Interfaces with a little more feeling.', 'CSS', '#8b83ff', '186'],
  ['tiny-automations', 'Let the boring stuff run itself.', 'Python', '#f0c46c', '94'],
  ['open-source-kit', 'Tools for people who build together.', 'JavaScript', '#f0a0c7', '72'],
  ['notes-from-the-terminal', 'A collection of useful discoveries.', 'Shell', '#a7b4c8', '41'],
]
const stories = [
  { eyebrow: 'THE YEAR, IN ONE NUMBER', number: '1,284', label: 'contributions', note: 'A little progress, repeated.', tone: 'lime' },
  { eyebrow: 'YOUR BUILDER ENERGY', number: '37', label: 'repositories', note: 'Ideas did not stay ideas.', tone: 'violet' },
  { eyebrow: 'THE LANGUAGE YOU SPOKE', number: '48%', label: 'TypeScript', note: 'You kept things strongly typed.', tone: 'blue' },
]

export default function App() {
  const [username, setUsername] = useState('')
  const [story, setStory] = useState(0)
  const [reposOpen, setReposOpen] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const move = (step: number) => setStory((n) => (n + step + stories.length) % stories.length)
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (username.trim()) setSubmitted(true)
  }

  return <main className="shell">
    <div className="ambient ambient-a" /><div className="ambient ambient-b" /><div className="ambient ambient-c" /><div className="grain" /><div className="dotfield" />
    <header className="topbar">
      <a className="brand" href="/"><span className="brand-mark"><Github size={18}/></span>github<span className="brand-light">unwrapped</span><sup>’26</sup></a>
      <div className="top-actions"><span className="edition"><i/> THE DEVELOPER EDITION</span><a className="project-link" href="https://github.com/Hoodk123/github-unwrapped" target="_blank" rel="noreferrer"><Github size={15}/> VIEW PROJECT <ArrowUpRight size={13}/></a></div>
    </header>

    <section className="hero">
      <motion.div className="hero-copy" initial={{opacity:0,y:22}} animate={{opacity:1,y:0}} transition={{duration:.8}}>
        <div className="eyebrow"><Sparkles size={13}/> YOUR CODE HAD A YEAR</div>
        <h1>Your year.<br/><span>Unwrapped.</span></h1>
        <p className="lede">The commits, the late-night builds, the projects that made it out of your head. This is your GitHub story.</p>
        <form className="search" onSubmit={submit}>
          <Github size={19}/><span className="at">@</span>
          <input value={username} onChange={e=>{setUsername(e.target.value);setSubmitted(false)}} placeholder="your-github-username" aria-label="GitHub username" spellCheck={false}/>
          {username && <button className="clear" type="button" onClick={()=>setUsername('')} aria-label="Clear username"><X size={14}/></button>}
          <button className="unwrap" type="submit">Unwrap <ArrowUpRight size={16}/></button>
        </form>
        <div className="form-meta"><span><i/> PUBLIC PROFILE</span><span>NO PASSWORD. NO DRAMA.</span></div>
        {submitted && <p className="note">Username captured. Live GitHub data is the next milestone.</p>}
      </motion.div>

      <motion.div className="stage" initial={{opacity:0,scale:.94,y:18}} animate={{opacity:1,scale:1,y:0}} transition={{duration:1,delay:.12}}>
        <div className="orbit orbit-one"/><div className="orbit orbit-two"/>
        <span className="stage-label stage-label-top"><b>FIG. 01</b> A YEAR OF MAKING THINGS</span>
        <motion.div className="feature-card" animate={{y:[0,-8,0],rotate:[-1.5,-.5,-1.5]}} transition={{duration:7,repeat:Infinity,ease:'easeInOut'}}>
          <div className="card-top"><span>GH / 2026 RECAP</span><b>001 — 026</b></div>
          <div className="card-art"><div className="halo"/><div className="art-ring ring-a"/><div className="art-ring ring-b"/><div className="mascot"><Github size={88} strokeWidth={1.2}/></div><span className="spark spark-a">✳</span><span className="spark spark-b">✳</span><span className="coordinates">00° 26' / BUILD MODE</span></div>
          <div className="card-bottom"><strong>THE<br/><em>BUILDER</em></strong><span>GITHUB<br/>UNWRAPPED<br/>2026</span></div><div className="edge-label">YOUR YEAR IN CODE</div>
        </motion.div>
        <motion.div className="float-stat commits" animate={{y:[0,-7,0],rotate:[2,0,2]}} transition={{duration:5.5,repeat:Infinity}}><span className="stat-icon"><GitCommitHorizontal size={16}/></span><span><small>CONTRIBUTIONS</small><b>1,284</b></span><ArrowUpRight className="stat-arrow" size={16}/></motion.div>
        <motion.div className="float-stat stars" animate={{y:[0,7,0],rotate:[-2,0,-2]}} transition={{duration:6,repeat:Infinity}}><span className="stat-icon purple"><Star size={16}/></span><span><small>STARS EARNED</small><b>642</b></span><ArrowUpRight className="stat-arrow" size={16}/></motion.div>
        <div className="chip language"><Code2 size={14}/> TYPESCRIPT <b>48%</b></div><div className="chip top-repos"><Layers3 size={14}/> TOP 5 REPOS <b>↗</b></div>
        <span className="stage-label stage-label-bottom">LESS DASHBOARD. MORE YOU.</span>
      </motion.div>
    </section>

    <section className="preview">
      <div className="preview-heading"><span>01 / THE PREVIEW</span><b>A FEW THINGS YOU DID.</b></div>
      <div className="preview-grid">
        <AnimatePresence mode="wait"><motion.article key={story} className={'story-card '+stories[story].tone} initial={{opacity:0,y:15,rotateX:7}} animate={{opacity:1,y:0,rotateX:0}} exit={{opacity:0,y:-10}} transition={{duration:.35}}>
          <small>{stories[story].eyebrow}</small><strong>{stories[story].number}</strong><b>{stories[story].label}</b><p>{stories[story].note}</p><span className="story-count">0{story+1} / 03</span>
        </motion.article></AnimatePresence>
        <div className="story-nav"><small>MOVE THROUGH THE STORY</small><div><button onClick={()=>move(-1)} aria-label="Previous story"><ChevronLeft size={18}/></button><button onClick={()=>move(1)} aria-label="Next story"><ChevronRight size={18}/></button></div></div>
        <button className="repo-teaser" onClick={()=>setReposOpen(v=>!v)}><span className="teaser-top">YOUR PINNED ENERGY <ArrowDownRight size={17}/></span><strong>Top 5<br/><em>repositories.</em></strong><span className="teaser-bottom">{reposOpen?'CLOSE COLLECTION':'OPEN COLLECTION'} ↗</span></button>
      </div>
      <AnimatePresence>{reposOpen && <motion.div className="repo-drawer" initial={{opacity:0,height:0}} animate={{opacity:1,height:'auto'}} exit={{opacity:0,height:0}}>
        <div className="drawer-head"><span>THE REPOSITORY LINEUP</span><span>01 — 05</span></div>
        {repos.map((r,i)=><div className="repo-row" key={r[0]}><span className="repo-num">0{i+1}</span><span className="repo-name"><b>{r[0]}</b><small>{r[1]}</small></span><span className="repo-language"><i style={{background:r[3]}}/>{r[2]}</span><span className="repo-stars"><Star size={13}/>{r[4]}</span></div>)}
        <p className="disclaimer">Design fixtures only. Live repository rankings and metrics will come from GitHub.</p>
      </motion.div>}</AnimatePresence>
    </section>
    <footer><span>GITHUB UNWRAPPED <b>© 2026</b></span><span>MADE OF COMMITS, CURIOSITY & COFFEE.</span><span>NOT AN OFFICIAL GITHUB PRODUCT <b>✳</b></span></footer>
  </main>
}
