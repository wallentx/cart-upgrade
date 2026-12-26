import * as T from 'three'
import type { Ride } from './driving.ts'
import { elevation, track, wheelbase } from './terrain.ts'
import { surface } from './plan.ts'

// A pair of short-lived, batched trails. The line from the previous contact
// patch to the next follows actual motion even with the rear wheels locked.
export function createSkids(scene: T.Scene, camera: T.Camera) {
  // A soft alpha falloff keeps the dust translucent at the edges.
  const size = 32
  const pixels = new Uint8Array(size * size * 4)
  for (let i = 0; i < size * size; i++) {
    const x = ((i % size) + 0.5) / size - 0.5,
      z = (Math.floor(i / size) + 0.5) / size - 0.5
    const alpha = Math.max(0, 1 - 4 * (x * x + z * z)) ** 2
    pixels.set([255, 255, 255, 255 * alpha], i * 4)
  }
  const soft = new T.DataTexture(pixels, size, size)
  soft.magFilter = soft.minFilter = T.LinearFilter
  soft.needsUpdate = true
  const marks = new T.InstancedMesh(
    new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({ transparent: true, opacity: 0.3, depthWrite: false }),
    144,
  )
  const dust = new T.InstancedMesh(
    new T.PlaneGeometry(1, 1),
    new T.MeshBasicMaterial({ transparent: true, map: soft, opacity: 0.27, depthWrite: false }),
    40,
  )
  marks.name = 'Plastic tire scuffs'
  dust.name = 'Tire dust'
  for (const mesh of [marks, dust]) {
    mesh.visible = mesh.frustumCulled = false
    scene.add(mesh)
  }

  const wheel = new T.Vector3(),
    scale = new T.Vector3(),
    matrix = new T.Matrix4(),
    color = new T.Color()
  const previous = [new T.Vector3(), new T.Vector3()]
  const tracks = Array.from({ length: marks.count }, () => ({ life: 0, width: 0, pose: new T.Matrix4() }))
  const particles = Array.from({ length: dust.count }, () => ({
    life: 0,
    size: 0,
    origin: new T.Vector3(),
    velocity: new T.Vector3(),
  }))
  let mark = 0,
    puff = 0,
    reset = -1,
    active = false

  function trace(from: T.Vector3, to: T.Vector3, strength: number) {
    const dx = to.x - from.x,
      dz = to.z - from.z
    const distance = Math.hypot(dx, dz)
    // Subdivide a long frame so the patches follow the grade and curb.
    const steps = Math.min(16, Math.ceil(distance / 0.18))
    const yaw = Math.atan2(dx, dz)
    let y = from.y
    for (let j = 1; j <= steps; j++) {
      const x = from.x + (dx * (j - 0.5)) / steps,
        z = from.z + (dz * (j - 0.5)) / steps
      const grass = surface(x, z).includes('yard')
      const height = elevation(from.x + (dx * j) / steps, from.z + (dz * j) / steps)
      const spot = tracks[mark]
      spot.life = 1
      spot.width = 0.042 + 0.042 * strength
      // Local X spans the tread and local Z follows the slope of this segment.
      spot.pose.set(
        Math.cos(yaw),
        0,
        dx / steps,
        x,
        0,
        1,
        height - y,
        (height + y) / 2 + 0.005,
        -Math.sin(yaw),
        0,
        dz / steps,
        z,
        0,
        0,
        0,
        1,
      )
      marks.setColorAt(mark, color.setHex(grass ? 0x76542f : 0x9e9c94))
      mark = (mark + 1) % tracks.length
      if (strength > 0.52) {
        const particle = particles[puff]
        particle.life = 1
        particle.size = 0.14 + 0.14 * strength
        particle.origin.set(x, height + 0.035, z)
        const spray = Math.sin(17 * puff) * 0.64
        particle.velocity.set(Math.cos(yaw) * spray, 0.27 + 0.25 * strength, -Math.sin(yaw) * spray)
        dust.setColorAt(puff, color.setHex(grass ? 0xc5a36b : 0xc0bbb0))
        puff = (puff + 1) % particles.length
      }
      y = height
    }
    active = true
  }

  return function update(car: Ride, dt: number, force: boolean) {
    const clear = force || car.resetCount !== reset
    if (clear) {
      reset = car.resetCount
      marks.instanceMatrix.array.fill(0)
      dust.instanceMatrix.array.fill(0)
      for (const spot of tracks) spot.life = 0
      for (const particle of particles) particle.life = 0
      marks.visible = dust.visible = active = false
    }
    if (!clear && dt <= 0) return active
    const sin = Math.sin(car.yaw),
      cos = Math.cos(car.yaw)
    for (let i = 0; i < 2; i++) {
      const side = (i - 0.5) * track
      wheel.set(car.x - (sin * wheelbase) / 2 + cos * side, 0, car.z - (cos * wheelbase) / 2 - sin * side)
      wheel.y = elevation(wheel.x, wheel.z)
      const prior = previous[i]
      if (!clear && car.skid > 0.08 && prior.distanceTo(wheel) < 0.5 + dt * 20) {
        if (prior.distanceToSquared(wheel) < 0.038 ** 2) continue
        trace(prior, wheel, car.skid)
      }
      prior.copy(wheel)
    }
    if (!active) return false
    let scuffed = false,
      airborne = false
    for (const [i, spot] of tracks.entries()) {
      if (spot.life <= 0) continue
      spot.life = Math.max(0, spot.life - dt / 2)
      const width = spot.width * spot.life
      matrix.copy(spot.pose)
      matrix.elements[0] *= width
      matrix.elements[2] *= width
      marks.setMatrixAt(i, matrix)
      if (width > 0) scuffed = true
    }
    for (const [i, particle] of particles.entries()) {
      if (particle.life <= 0) continue
      particle.life = Math.max(0, particle.life - dt / 0.55)
      const age = 1 - particle.life
      wheel.copy(particle.origin).addScaledVector(particle.velocity, age * 0.55)
      const size = particle.size * Math.sqrt(particle.life)
      dust.setMatrixAt(i, matrix.compose(wheel, camera.quaternion, scale.setScalar(size)))
      if (size > 0) airborne = true
    }
    marks.visible = scuffed
    dust.visible = airborne
    for (const mesh of [marks, dust])
      if (mesh.visible) {
        mesh.instanceMatrix.needsUpdate = true
        if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
      }
    active = scuffed || airborne
    return active
  }
}
