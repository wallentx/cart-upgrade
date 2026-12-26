import { MathUtils, Vector3, type PerspectiveCamera } from 'three'
import { doors } from './plan.ts'

// Frame the truck across the shorter screen dimension. A fixed vertical
// lens on a phone used to put the initial eye beyond the garage door.
const halfAngle = Math.tan(MathUtils.degToRad(47 / 2))
export function workshopFov(aspect: number) {
  return MathUtils.radToDeg(2 * Math.atan(halfAngle / Math.min(1, aspect)))
}

export function fitDistance(width: number, height: number, fov: number, amount: number) {
  const portrait = width < 801 && height > width
  const fraction = portrait
    ? Math.max(0.35, (height - 300) / height)
    : height < 520
      ? 0.62
      : Math.min(0.741, Math.max(0.58, 1 - 206 / height))
  const spread = 1 + amount * 0.46
  return (
    (Math.max((1.392 * height) / (width * 0.92), 1.02 / fraction) * spread) /
    (2 * Math.tan(MathUtils.degToRad(fov / 2)))
  )
}

// Inspection shots were composed with a 43 degree vertical field of view.
export function inspectionDistance(distance: number, fov: number) {
  return (distance * Math.tan(MathUtils.degToRad(43 / 2))) / Math.tan(MathUtils.degToRad(fov / 2))
}

// Free space between the washer and shelves, workbench and doors, and
// inspection pit and overhead tracks. Leave room for the camera near plane.
const min = new Vector3(-1.78, -3.35, -1.66)
const max = new Vector3(doors.width / 2 - 0.96, 2.68, doors.depth / 2 - 0.36)
const axis = ['x', 'y', 'z'] as const

// Keep the requested radius when orbiting past a fixture. Both pointer
// gestures and the toolbar dolly the same perspective camera on its view ray.
export function workshopDolly(camera: PerspectiveCamera, target: Vector3) {
  const offset = new Vector3()
  let requested = 0,
    last = 0
  return function constrain() {
    offset.subVectors(camera.position, target)
    const radius = offset.length()
    if (Math.abs(radius - last) > 1e-6) requested = radius
    offset.normalize()
    let limit = Infinity
    for (const k of axis) {
      if (!offset[k]) continue
      const edge = offset[k] > 0 ? max[k] : min[k]
      limit = Math.min(limit, (edge - target[k]) / offset[k])
    }
    // The rolling tool chest projects beyond the end of the bench.
    if (offset.x + offset.z < 0)
      limit = Math.min(limit, (-2.99 - target.x - target.z) / (offset.x + offset.z))
    last = Math.min(requested, limit)
    camera.position.copy(target).addScaledVector(offset, last)
  }
}
