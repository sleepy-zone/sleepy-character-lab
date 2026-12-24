import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

// This experiment uses a white studio background. Recheck cut lines if lighting changes.
const results = {}
for (const key of ['a', 'b', 'c', 'd', 'f']) {
  const file = fileURLToPath(new URL('local/strips/' + key + '.png', import.meta.url))
  const size = execFileSync('ffprobe', [
    '-v', 'error', '-of', 'csv=p=0', '-show_entries', 'stream=width,height', file
  ], { encoding: 'utf8' })
  const [w, h] = size.trim().split(',').map(Number)
  const pixels = execFileSync('ffmpeg', [
    '-loglevel', 'error', '-i', file, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'
  ], { maxBuffer: w * h * 3 + 1024 })
  const ink = (x, y) => 255 - pixels[(y * w + x) * 3 + 2]
  const count = key === 'f' ? 1 : 5
  const columns = new Uint32Array(w)
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) if (ink(x, y) > 18) columns[x]++
  }
  const edges = [0]
  for (let i = 1; i < count; i++) {
    let best = Infinity
    let cut
    for (let dx = -Math.floor(w / 13); dx < w / 13; dx++) {
      const x = Math.round(i * w / count + dx)
      let cost = Math.abs(dx) / 1000
      for (let z = -8; z <= 8; z++) cost += columns[x + z]
      if (cost < best) {
        best = cost
        cut = x
      }
    }
    edges.push(cut)
  }
  edges.push(w)

  results[key] = edges.slice(0, count).map((l, i) => {
    const r = edges[i + 1]
    let top = h
    let bottom = 0
    for (let y = 0; y < h; y++) {
      let n = 0
      for (let x = l; x < r; x++) if (ink(x, y) > 30) n++
      if (n > 4) {
        top = Math.min(top, y)
        bottom = y
      }
    }
    // Sample the head, torso, skirt and legs. Give the skirt twice the weight.
    function center(fraction) {
      const y = Math.round(top + fraction * (bottom - top))
      let sum = 0
      let n = 0
      for (let x = l; x < r; x++) {
        if (ink(x, y) > 26) {
          sum += x
          n++
        }
      }
      if (!n) throw new Error('Empty sample row in ' + key + i)
      return Math.round(sum / n)
    }
    const mid = Math.round((center(.1) + center(.36) + 2 * center(.53) + center(.63)) / 5)
    return { w, h, l, r, top, bottom, mid }
  })
}
process.stdout.write(JSON.stringify(results, null, 1) + '\n')
