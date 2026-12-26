import { cues } from './cues.ts'
import {
  baseline,
  chapters,
  drive,
  duration as sourceDuration,
  type Pack,
  type scenario,
} from './scenario.ts'

const last = cues[cues.length - 1]
export const filmDuration = last.start + last.seconds
export const filmChapters = chapters.map(([source, label]) => {
  const cue = cues.find((c) => c.source === source)
  if (!cue) throw new Error('Missing narration for ' + label)
  return [cue.start, label] as const
})

// The film clock follows the recorded voice. Map each caption independently
// onto the original authored keyframes so cue lengths need not be uniform.
export function frame(seconds: number, pack: Pack) {
  const t = Math.max(0, Math.min(seconds, filmDuration))
  const index = cues.findLastIndex((c) => c.start <= t)
  const cue = cues[index],
    next = cues[index + 1]
  const copy = cue.variants[pack === '13882' ? cue.variants.length - 1 : 0]
  const elapsed = t - cue.start
  const source = cue.source
  const end = next?.source ?? sourceDuration
  const animation = source + ((end - source) * elapsed) / cue.seconds
  return { index, copy, animation, elapsed, cue, chapter: filmChapters.findLastIndex(([at]) => at <= t) }
}

// Longer opening narration extends the cruise, without slowing the truck.
export function filmDrive(t: number, calc: ReturnType<typeof scenario>) {
  if (t < cues[0].seconds) {
    const speed = baseline.mph * 0.44704
    const braking = Math.max(0, t - (cues[0].seconds - 2))
    return { speed: speed * (1 - braking / 2), metres: speed * (t - (braking * braking) / 4) }
  }
  if (t < last.start) return { speed: 0, metres: 0 }
  return drive(last.source + t - last.start, calc)
}
