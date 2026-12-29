import { build } from 'vite'
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { extname } from 'node:path'

const result = await build({
  logLevel: 'error',
  build: {
    write: false,
    modulePreload: false,
    rollupOptions: { output: { inlineDynamicImports: true } },
  },
})
const assets = result.output
let js = assets.find((a) => a.type === 'chunk').code
let css = assets.find((a) => a.fileName.endsWith('.css')).source
const types = {
  '.glb': 'model/gltf-binary',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
  '.svg': 'image/svg+xml',
  '.txt': 'text/plain',
}
let html = readFileSync('index.html', 'utf8').replace(
  /<link rel="preload"[^>]+>/,
  '',
)
for (const name of readdirSync('public')) {
  const uri =
    'data:' +
    types[extname(name)] +
    ';base64,' +
    readFileSync('public/' + name).toString('base64')
  if (name === 'swell.png') {
    css =
      ':root{--cover:url(' +
      uri +
      ')}\n' +
      css.replaceAll('url(/swell.png)', 'var(--cover)')
  } else {
    css = css.replaceAll('/' + name, uri)
    html = html.replaceAll('/' + name, uri)
    js = js.replaceAll('/' + name, uri)
  }
  if (name.endsWith('LICENSE.txt'))
    html = html.replace(
      '</head>',
      () => '<link rel="license" href="' + uri + '"></head>',
    )
}
html = html
  .replace('</head>', () => '<style>' + css + '</style></head>')
  .replace(
    /<script[^>]*src="\/src\/main.tsx"[^>]*><\/script>/,
    () =>
      '<script type="module">' +
      js.replace(/<\/script/gi, '<\\/script') +
      '</script>',
  )
writeFileSync('Breakline.html', html)
console.log('Wrote standalone Breakline.html', html.length)
