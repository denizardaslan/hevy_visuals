// Keep the standalone preview independent of a web server and network access.
import './prepare.mjs'
import { build } from 'esbuild'
import { readFileSync, writeFileSync } from 'node:fs'
const recording = process.argv.includes('--short-demo') ? 'demo'
  : process.argv.includes('--recording') ? 'file' : null
const read = (path) => readFileSync('study/' + path, 'utf8')
const bundle = await build({
  entryPoints: ['study/player.js'],
  bundle: true,
  format: 'esm',
  minify: true,
  write: false,
  define: {
    SCULPT_ANATOMY: JSON.stringify(
      'data:application/octet-stream;base64,' +
        readFileSync('study/anatomy.bin').toString('base64'),
    ),
    SCULPT_GLINT: JSON.stringify(
      'data:image/webp;base64,' +
        readFileSync('study/glint.webp').toString('base64'),
    ),
    SCULPT_MORPHS: JSON.stringify(
      'data:application/octet-stream;base64,' +
        readFileSync('study/morphs.bin').toString('base64'),
    ),
    SCULPT_MESH: JSON.stringify(
      'data:application/octet-stream;base64,' +
        readFileSync('study/figure.bin').toString('base64'),
    ),
  },
})
const template = read('index.html')
const html = (recording ? template.replace('<html lang="en">', `<html lang="en" data-recording="${recording}">`) : template)
  .replace(/ *<link rel="(canonical|apple-touch-icon)"[^>]+>\n/g, '')
  .replace(
    /<link rel="stylesheet"[^>]+>/,
    () =>
      '<style>' +
      read('style.css').replace(
        'medal.webp',
        'data:image/webp;base64,' +
          readFileSync('study/medal.webp').toString('base64'),
      ) +
      '</style>',
  )
  .replace(
    /<script type="module" src="player.js"><\/script>/,
    () =>
      '<script type="module">' +
      bundle.outputFiles[0].text +
      '</script><!--' +
      read('vendor/LICENSE') +
      '-->',
  )
if (
  !html.includes('data:application/octet-stream;base64,') ||
  html.includes('src="player.js"')
)
  throw Error('Check the offline template')
const output = recording === 'demo' ? 'Sculpt-Short-Demo.html'
  : recording === 'file' ? 'Sculpt-Recording.html' : 'Sculpt.html'
writeFileSync(output, html)
