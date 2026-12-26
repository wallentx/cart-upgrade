import { comparisons, type Overview } from './overview.ts'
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
const chapterKeys = [
  chapters[0],
  [1, 'Your build'],
  [2, 'Why motors?'],
  [3, 'Why 24V?'],
  [4, 'Why a controller?'],
  [5, '12V systems'],
  ...chapters.slice(1),
] as const
export const filmChapters = chapterKeys.map(([source, label]) => {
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
  // Cues 1–5 compare parts on the assembled truck. Hold the workshop
  // animation at its first frame until the seat-removal narration starts.
  const overview: Overview | undefined =
    source >= 1 && source <= comparisons.length
      ? { kind: comparisons[source - 1], progress: elapsed / cue.seconds }
      : undefined
  const end = source === 0 ? 6 : (next?.source ?? sourceDuration)
  const animation = overview ? 6 : source + ((end - source) * elapsed) / cue.seconds
  return {
    index,
    copy,
    animation,
    overview,
    elapsed,
    cue,
    chapter: filmChapters.findLastIndex(([at]) => at <= t),
  }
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
