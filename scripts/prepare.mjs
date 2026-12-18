import { mkdirSync, copyFileSync } from 'node:fs'
mkdirSync('study/vendor', { recursive: true })
for (const file of [
  'build/three.module.min.js',
  'build/three.core.min.js',
  'LICENSE',
]) {
  copyFileSync(
    'node_modules/three/' + file,
    'study/vendor/' + file.split('/').pop(),
  )
}
