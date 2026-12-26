import { test } from 'node:test'
import assert from 'node:assert/strict'
import { PerspectiveCamera, Vector3 } from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { createRideOnModel } from '../src/model.ts'
import { createWorkshop } from '../src/world/workshop.ts'
import { fitDistance, workshopDolly, workshopFov } from '../src/world/workshopCamera.ts'

function viewer(width, height) {
  const aspect = width / height
  const camera = new PerspectiveCamera(workshopFov(aspect), aspect, 0.055, 30)
  const orbit = new OrbitControls(camera)
  const constrain = workshopDolly(camera, orbit.target)
  orbit.addEventListener('change', constrain)
  orbit.target.set(0, 0.29, 0)
  camera.position
    .set(0.72, 0.24, 1)
    .setLength(fitDistance(width, height, camera.fov, 0))
    .add(orbit.target)
  orbit.update()
  return { camera, orbit }
}

test('zoom moves the eye away from the truck without scaling the room, clipping the floor or changing the lens', () => {
  const bay = createWorkshop(),
    truck = createRideOnModel()
  const roomScale = bay.room.scale.clone(),
    truckScale = truck.root.scale.clone()
  for (const [width, height] of [
    [390, 844],
    [1280, 850],
    [844, 390],
  ]) {
    const { camera, orbit } = viewer(width, height)
    const start = orbit.getDistance(),
      target = orbit.target.clone()
    const projection = camera.projectionMatrix.clone()
    const direction = camera.getWorldDirection(new Vector3())
    assert.ok(start > 1.4 && start < 2)
    const read = () => {
      bay.update(camera, false)
      camera.updateMatrixWorld()
      assert.ok(orbit.target.equals(target))
      assert.ok(bay.room.scale.equals(roomScale) && truck.root.scale.equals(truckScale))
      assert.ok(camera.projectionMatrix.equals(projection))
      assert.ok(direction.distanceTo(camera.getWorldDirection(new Vector3())) < 1e-6)
      // An equal length at the truck and farther down the same ray on the
      // workbench must have distinct perspective changes during a dolly.
      const span = (depth) => {
        const point = target.clone().addScaledVector(direction, depth)
        const endpoint = point.clone().add(new Vector3(0.25, 0, 0).applyQuaternion(camera.quaternion))
        return endpoint.project(camera).x - point.project(camera).x
      }
      return [span(0), span(2)]
    }
    const [truckNear, benchNear] = read()
    orbit.dollyOut(0.8)
    assert.ok(Math.abs(orbit.getDistance() - start * 1.25) < 1e-6)
    orbit.dollyOut(0.1)
    const [truckFar, benchFar] = read()
    assert.ok(orbit.getDistance() > 3.2 && camera.position.z < 2.75)
    assert.ok(truckFar / truckNear < benchFar / benchNear && benchFar < benchNear)
    const far = orbit.getDistance()
    orbit.dollyIn(0.8)
    assert.ok(Math.abs(orbit.getDistance() - far * 0.8) < 1e-6)
  }
})

test('orbiting at maximum distance clears the fittings and restores the requested distance on return', () => {
  const { camera, orbit } = viewer(390, 844)
  orbit.dollyOut(0.1)
  const original = camera.position.clone()
  for (let i = 0; i < 120; i++) {
    orbit.rotateLeft(Math.PI / 60)
    const { x, y, z } = camera.position
    assert.ok(x >= -1.79 && x <= 2.04 && z >= -1.67 && z <= 2.7 && y < 2.7)
    assert.ok(x + z >= -3)
  }
  assert.ok(camera.position.distanceTo(original) < 1e-6)
})
