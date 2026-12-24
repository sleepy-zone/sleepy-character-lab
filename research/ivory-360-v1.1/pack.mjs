import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const path = name => new URL(name, import.meta.url)
const read = name => readFileSync(path(name), 'utf8')
const bounds = JSON.parse(read('bounds.json'))

// The two right-facing strips were captured in the reverse playback direction.
const order = 'f0 a1 a2 a3 a4 b1 b2 b3 b4 c3 c2 c1 d4 d3 d2 d1'.split(' ')
const frames = order.map(([key, i]) => ({ key, ...bounds[key][i] }))

function readImage(file, { w, h }) {
  const image = readFileSync(path('local/' + file))
  if (image.toString('ascii', 1, 4) !== 'PNG' ||
      image.readUInt32BE(16) !== w || image.readUInt32BE(20) !== h) {
    throw new Error(file + ' must be a ' + w + ' × ' + h + ' PNG for this calibration.')
  }
  return image.toString('base64')
}

const images = {}
for (const key of ['a', 'b', 'c', 'd', 'f']) {
  images[key] = readImage('strips/' + key + '.png', bounds[key][0])
}
const page = read('viewer.tpl')
  .replace('@@FRAMES@@', JSON.stringify(frames))
  .replace('@@IMAGES@@', JSON.stringify(images))
  .replace('@@REF@@', readImage('reference.png', bounds.f[0]))

const output = path('local/Ivory-360-v1.1.html')
if (process.argv.includes('--check')) {
  if (readFileSync(output, 'utf8') !== page) throw new Error('Archive and reconstructed HTML differ.')
  console.log('Verified 16 views and a byte-identical offline demo.')
} else {
  writeFileSync(output, page)
  console.log(fileURLToPath(output))
}
