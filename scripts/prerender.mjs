import { readFile, writeFile } from 'node:fs/promises'
import { createElement } from 'react'
import { renderToString } from 'react-dom/server'
import { createServer } from 'vite'
import sharp from 'sharp'
import snapshot from '../src/data/github.json' with { type: 'json' }

const root = new URL('../dist/', import.meta.url)
const base = process.env.SITE_URL?.replace(/\/+$/, '')
const absolute = path => base ? new URL(path, base + '/').href : './' + path
const escape = text => String(text).replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
const template = await readFile(new URL('index.html', root), 'utf8')
const vite = await createServer({
  server: { middlewareMode: true, hmr: false, watch: null },
  appType: 'custom',
  optimizeDeps: { noDiscovery: true },
})

try {
  const { default: App } = await vite.ssrLoadModule('/src/App.tsx')
  const { projectInfo, projectPath } = await vite.ssrLoadModule('/src/ui.tsx')
  const pages = [null, ...snapshot.repos]
  const sitemap = []
  for (const repo of pages) {
    const name = repo?.name ?? ''
    if (repo && !/^[a-zA-Z0-9._-]+$/.test(name)) throw new Error('Invalid repository name')
    const info = repo && projectInfo(repo)
    const file = repo ? projectPath(name).slice(2) : 'index.html'
    const url = absolute(repo ? file : '')
    const title = info ? info.title + ' — TrixxLab' : 'TrixxLab — Indie games, creative tools & animation'
    const description = info ? info.summary : 'Play Larsen, try Quackstage for Godot and watch The Last Light. Explore creative projects and follow the latest TrixxLab releases on GitHub.'
    const image = absolute(repo ? 'partage-' + info.key + '.jpg' : 'partage.jpg?v=3')
    const sharing = [
      '<title>' + escape(title) + '</title>',
      '<meta name="description" content="' + escape(description) + '">',
      '<meta property="og:type" content="website">',
      '<meta property="og:locale" content="en_GB">',
      '<meta property="og:title" content="' + escape(title) + '">',
      '<meta property="og:description" content="' + escape(description) + '">',
      '<meta property="og:image" content="' + escape(image) + '">',
      '<meta name="twitter:image" content="' + escape(image) + '">',
      !repo && '<meta name="twitter:image:alt" content="A developer seen from behind works at three monitors beside a glowing blue wolf in the TrixxLab pixel art studio.">',
      '<meta property="og:image:width" content="1200">',
      '<meta property="og:image:height" content="630">',
      base && '<meta property="og:url" content="' + escape(url) + '">',
      base && '<link rel="canonical" href="' + escape(url) + '">',
    ].filter(Boolean).join('\n    ')
    const markup = renderToString(createElement(App, { initialProject: name }))
    const html = template
      .replace(/<title>[\s\S]*?(?=<meta name="twitter:card")/, () => sharing + '\n    ')
      .replace('<div id="root">', () => '<div id="root" data-project="' + escape(name) + '">')
      .replace('<!--app-->', () => markup)
    await writeFile(new URL(file, root), html)
    sitemap.push('<url><loc>' + escape(url) + '</loc></url>')
    if (info) {
      await sharp('public/' + info.cover).resize(1200, 630).jpeg({ quality: 92 }).toFile('dist/partage-' + info.key + '.jpg')
    }
  }
  if (base) await writeFile(new URL('sitemap.xml', root), '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + sitemap.join('\n') + '\n</urlset>\n')
  console.log('Generated ' + pages.length + ' HTML pages with social previews.')
} finally {
  await vite.close()
}
