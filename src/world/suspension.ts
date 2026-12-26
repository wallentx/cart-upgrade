import { Group, Mesh, MeshBasicMaterial, PlaneGeometry, Quaternion, type Texture } from 'three'
import type { createRideOnModel } from '../model.ts'
import { elevation, tireRadius, wheelPlane } from './terrain.ts'
import type { Ride } from './driving.ts'

type Truck = ReturnType<typeof createRideOnModel>

// Car carries horizontal motion. The body leans about the axle height, and
// each wheel moves relative to that sprung frame to stay on its own surface.
export function createSuspension(car: Group, body: Group, truck: Truck, contact: Texture) {
  const inverse = new Quaternion()
  const scale = truck.root.scale
  const pads = [null, ...truck.wheels].map((wheel) => {
    const geometry = wheel ? new PlaneGeometry(0.27, 0.32, 6, 6) : new PlaneGeometry(1.36, 1.77, 16, 20)
    geometry.rotateX(-Math.PI / 2)
    if (wheel) geometry.translate(wheel.position.x * scale.x, 0, wheel.position.z * scale.z)
    const pad = new Mesh(
      geometry,
      new MeshBasicMaterial({
        map: contact,
        transparent: true,
        depthWrite: false,
        opacity: wheel ? 0.82 : 0.68,
      }),
    )
    car.add(pad)
    return geometry.getAttribute('position')
  })
  return function settle(c: Ride) {
    const ground = wheelPlane(c.x, c.z, c.yaw, c.steer)
    car.position.set(c.x, ground.y, c.z)
    car.rotation.y = c.yaw
    body.rotation.set(ground.pitch + c.pitch, 0, ground.roll + c.roll)
    body.position.set(0, -tireRadius, 0).applyQuaternion(body.quaternion)
    body.position.y += tireRadius + c.heave + 0.003
    inverse.copy(body.quaternion).invert()
    for (const wheel of truck.wheels) {
      const [x, y, z] = wheel.userData.origin
      const support = z > 0 ? (x > 0 ? ground.fl : ground.fr) : x > 0 ? ground.rl : ground.rr
      wheel.position
        .set(x * scale.x, y * scale.y + support - ground.y + 0.003, z * scale.z)
        .sub(body.position)
        .applyQuaternion(inverse)
        .divide(scale)
      wheel.rotation.set((z > 0 ? c.travel : c.rearTravel) / tireRadius, z > 0 ? c.steer : 0, 0, 'YXZ')
    }

    // Project the contact shadows onto the pavement and grass separately
    // so a high tire doesn't pull the street-side shadow off the ground.
    const sin = Math.sin(c.yaw),
      cos = Math.cos(c.yaw)
    for (const positions of pads) {
      for (let i = 0; i < positions.count; i++) {
        const x = positions.getX(i),
          z = positions.getZ(i)
        const y = elevation(c.x + x * cos + z * sin, c.z + z * cos - x * sin)
        positions.setY(i, y - ground.y + 0.005)
      }
      positions.needsUpdate = true
    }
    return ground
  }
}
