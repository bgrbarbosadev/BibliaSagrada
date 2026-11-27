// Recomprime as músicas da cópia em dist/ (os originais em public/ não mudam).
import { execFileSync } from 'node:child_process'
import { readdirSync, renameSync } from 'node:fs'
import ffmpeg from 'ffmpeg-static'

for (const file of readdirSync('dist/music').filter(f => f.endsWith('.mp3'))) {
  const source = `dist/music/${file}`
  const output = `${source}.tmp.mp3`
  execFileSync(ffmpeg, ['-y', '-loglevel', 'error', '-i', source, '-map', '0:a', '-c:a', 'aac', '-b:a', '64k', '-movflags', '+faststart', '-f', 'mp4', output])
  renameSync(output, source)
}
