import type { Repo } from './github'

// Keep the showcase and the project viewer in the same order, even after a refresh.
const hues = new Map([
  ['furious-toaster', '#64f0d7'],
  ['larsen', '#ff9db7'],
  ['quackstage', '#ffdb78'],
  ['last-light-engine', '#9edbff'],
  ['sovereign-caldera-grove', '#7aefcf'],
  ['cad2glb', '#6ad8ff'],
  ['superaligned', '#c8a9ff'],
])

export function hueFor(name: string) {
  return hues.get(name.toLowerCase()) ?? 'var(--cyan)'
}

export function orderedProjects(repos: Repo[]) {
  const order = Array.from(hues.keys())
  function rank(repo: Repo) {
    const index = order.indexOf(repo.name.toLowerCase())
    return index < 0 ? order.length : index
  }
  return [...repos].sort((a, b) => rank(a) - rank(b) || b.pushedAt.localeCompare(a.pushedAt))
}

export const projects: Record<string, {
  title: string
  category: string
  summary: string
  detail: string
  tags: string[]
  demo?: string
  showcase?: string
  language?: string
  cover?: string
  coverAlt?: string
}> = {
  'furious-toaster': {
    title: 'Furious Toaster',
    category: 'Arcade racing',
    summary: 'Outrun the chicken police on doughnut wheels. Aim at a bakery and watch it fall apart, floor by floor.',
    detail: 'Race for coins to unlock cars, paint and perks. Listen to five original tracks in the garage jukebox. Open Showcase to inspect the 108 models generated in Blood. Android has adjustable touch controls. Flashing lights and fast movement are present. You can choose reduced effects before starting.',
    tags: ['Blood 0.0.30', 'WebAssembly', 'WebGL 2'],
    language: 'Blood',
    demo: 'https://trixxlab.github.io/furious-toaster/',
    showcase: 'https://trixxlab.github.io/furious-toaster/play.html?showcase=inspect&quality=device',
    cover: './img/furious-toaster.jpg',
    coverAlt: 'A turquoise toaster speeds past a collapsing bakery on Breakfast Coast.',
  },
  larsen: {
    title: 'Larsen',
    category: 'Rhythm game',
    summary: 'A rooster on vocals. You on lead guitar. Take twelve original metal tracks on tour.',
    detail: 'Play on a keyboard, gamepad or touchscreen. Import your own MP3s and fine-tune the notes in the chart editor. Shows use flashing lights. You can reduce them in Settings → Picture.',
    tags: ['Music', 'Browser', 'Windows'],
    demo: 'https://trixxlab.github.io/Larsen/?lang=en#play',
  },
  quackstage: {
    title: 'Quackstage',
    category: 'Godot plugin',
    summary: 'Review edits, test a level and roll back changes without leaving Godot.',
    detail: 'Connect a coding assistant to the Godot editor and approve sensitive changes. If a door stops opening, the Labo panel replays older builds to pinpoint the change that broke it.',
    tags: ['Godot 4', 'MCP', 'Testing'],
    demo: 'https://trixxlab.github.io/quackstage/',
  },
  'last-light-engine': {
    title: 'Last Light Engine',
    category: 'Animation',
    summary: 'A robot lighthouse keeper, a tiny castaway and the C++ renderer behind their story.',
    detail: 'In The Last Light, Ivo gives Lume a piece of his red scarf. Watch the three-minute film, then render a sample scene on your own CPU with the engine from the fourth cut.',
    tags: ['Short film', 'C++', '3D rendering'],
    demo: 'https://trixxlab-the-last-light.trixx811.chatgpt.site/',
  },
  cad2glb: {
    title: 'cad2glb',
    category: '3D tool',
    summary: 'Turn a 3D print file into a game prop with one command.',
    detail: 'Feed it an STL or 3MF mesh. It welds vertices, converts units to meters and generates UVs for textures. Then it checks the exported GLB against your game engine’s requirements.',
    tags: ['Python', 'CAD', 'glTF'],
  },
  'sovereign-caldera-grove': {
    title: 'Sovereign Caldera Grove',
    category: 'Procedural world',
    summary: 'Explore a volcanic island where hundreds of villagers go about their day.',
    detail: 'Fly over a hilltop citadel, watch sailboats in the harbor or bring a storm down on the lighthouse. This browser demo builds on Grove, a simulation by Vitaliu Mäkinen.',
    tags: ['Three.js', 'WebGL', 'Simulation'],
  },
  superaligned: {
    title: 'Superaligned',
    category: 'Developer tool',
    summary: 'Keep project decisions in one local memory shared by Claude Code, Codex and Cursor.',
    detail: 'Set a deployment window in Claude Code. When you ask Codex to run a database migration, it can check that rule first. Even after the rule changes, you can still look up the original decision.',
    tags: ['Rust', 'Local storage', 'Developer tools'],
  },
}
