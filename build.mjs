import { build, context } from 'esbuild'
import { cp, copyFile, mkdir, readFile, writeFile } from 'node:fs/promises'
import { watch } from 'node:fs'
import { createHash } from 'node:crypto'

const serve = process.argv.includes('--serve')
const out = serve ? '.dev' : 'dist'
await mkdir(out, { recursive: true })
await copyFile('node_modules/three/LICENSE', out + '/three-LICENSE.txt')
const copyPage = () => copyFile('index.html', out + '/index.html')
await copyPage()
await cp('media', out + '/media', { recursive: true })
const options = {
  entryPoints: ['src/main.ts'],
  outfile: out + '/viewer.js',
  bundle: true,
  loader: { '.webp': 'dataurl' },
  minify: !serve,
  target: 'es2022',
  legalComments: 'eof',
}
if (serve) {
  const ctx = await context(options)
  await ctx.watch()
  watch('index.html', copyPage)
  const { port } = await ctx.serve({
    servedir: out,
    host: '127.0.0.1',
    port: Number(process.env.PORT || 5173),
  })
  console.log('http://127.0.0.1:' + port)
} else {
  await build(options)
  const [html, css, js] = await Promise.all(
    ['index.html', 'viewer.css', 'viewer.js'].map((name) => readFile(out + '/' + name, 'utf8')),
  )
  // A fresh page should not reuse the previous viewer from the browser cache.
  const version = createHash('sha256').update(js).update(css).digest('hex').slice(0, 12)
  const effects = await readFile(out + '/media/drive.wav')
  const soundVersion = createHash('sha256').update(effects).digest('hex').slice(0, 12)
  const hosted = html
    .replace(/viewer\.(js|css)"/g, 'viewer.$1?v=' + version + '"')
    .replace('media/drive.wav', 'media/drive.wav?v=' + soundVersion)
  await writeFile(out + '/index.html', hosted)
  // Embed Drive effects and both narration options in the offline viewer.
  let standalone = html.replace('media/drive.wav', 'data:audio/wav;base64,' + effects.toString('base64'))
  for (const file of html.match(/media\/upgrade-\d+\.(mp3|txt)/g) ?? []) {
    const mime = file.endsWith('.mp3') ? 'audio/mpeg' : 'text/plain;charset=utf-8'
    standalone = standalone.replace(
      file,
      'data:' + mime + ';base64,' + (await readFile(file)).toString('base64'),
    )
  }
  await writeFile(
    'ride-on.html',
    standalone
      .replace(/<link rel="stylesheet" href="viewer.css"\s*\/?>/, () => '<style>' + css + '</style>')
      .replace(
        '<script src="viewer.js"></script>',
        () => '<script>' + js.replaceAll('</script', '<\\/script') + '</script>',
      ),
  )
}
