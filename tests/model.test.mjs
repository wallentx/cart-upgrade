import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Box3, Vector3, REVISION, Triangle, Ray } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { readFile } from 'node:fs/promises'
import { createRideOnModel } from '../src/model.ts'

const truck = createRideOnModel()
const bounds = (mesh) => new Box3().setFromObject(mesh, true)
const names = truck.parts.map((p) => p.name)

test('independent assemblies with finite geometry and a mobile draw budget', () => {
  assert.equal(REVISION, '188')
  assert.equal(new Set(names).size, truck.parts.length)
  assert.equal(truck.parts.length, 62)
  let calls = 0,
    triangles = 0
  for (const part of truck.parts) {
    assert.ok(part.name && part.userData.system && part.children.length)
    for (const mesh of part.children) {
      assert.ok(mesh.isMesh && mesh.name && mesh.material.name)
      const g = mesh.geometry
      for (const attr of Object.values(g.attributes)) assert.ok(attr.array.every(Number.isFinite))
      assert.ok(g.index.array.every((i) => i < g.attributes.position.count))
      calls++
      triangles += g.index.count / 3
    }
  }
  assert.ok(calls < 160 && triangles < 160000)
  console.log({ calls, triangles })
})

test('all four tires sit on the same ground plane, straddling the axles', () => {
  assert.equal(truck.wheels.length, 4)
  const corners = new Set()
  truck.root.updateMatrixWorld()
  for (const wheel of truck.wheels) {
    const { x, z } = wheel.position
    corners.add(Math.sign(x) + ',' + Math.sign(z))
    assert.ok(Math.abs(bounds(wheel).min.y) < 0.003)
  }
  assert.equal(corners.size, 4)
  const size = bounds(truck.root).getSize(new Vector3())
  assert.ok(size.z > size.x && size.x > size.y)
})

test('separation is reversible and does not accumulate drift', () => {
  const before = truck.parts.map((p) => p.position.clone())
  const rest = bounds(truck.root)
  truck.explode(1)
  const expanded = bounds(truck.root)
  assert.ok(expanded.containsBox(rest))
  assert.ok(expanded.max.x > rest.max.x + 0.14 && expanded.max.y > rest.max.y + 0.16)
  for (const value of [0.55, 0.33, 0.92, 0]) truck.explode(value)
  truck.parts.forEach((p, i) => assert.ok(p.position.equals(before[i])))
})

test('GLB reloads with the same parts, dimensions, and materials', async () => {
  const file = await readFile(new URL('../ride-on.glb', import.meta.url))
  const gltf = await new GLTFLoader().parseAsync(
    file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength),
    '',
  )
  const root = gltf.scene.children[0]
  assert.deepEqual(
    root.children.map((p) => p.userData.name ?? p.name),
    names,
  )
  const box = bounds(root),
    original = bounds(truck.root)
  assert.ok(box.max.distanceTo(original.max) < 0.00001 && box.min.distanceTo(original.min) < 0.00001)
  const materials = new Set()
  root.traverse((m) => {
    if (m.isMesh) materials.add(m.material.name)
  })
  assert.ok(materials.has('Candy red') && materials.has('Tread'))
})

function faces(part) {
  const triangles = []
  for (const { geometry: g, matrixWorld } of part.children) {
    const position = (i) =>
      new Vector3().fromBufferAttribute(g.attributes.position, g.index.getX(i)).applyMatrix4(matrixWorld)
    for (let i = 0; i < g.index.count; i += 3) {
      const tri = new Triangle(position(i), position(i + 1), position(i + 2))
      tri.bounds = new Box3().setFromPoints([tri.a, tri.b, tri.c])
      triangles.push(tri)
    }
  }
  return triangles
}

// Test actual triangle crossings. The axle runs inside a bore, so checking
// overlapping bounding boxes alone would flag the correctly mounted case.
function cross(a, b) {
  const ray = new Ray(),
    v = new Vector3()
  function segment(start, end, face) {
    ray.origin.copy(start)
    ray.direction.subVectors(end, start)
    return (
      ray.intersectTriangle(face.a, face.b, face.c, false, v) &&
      v.distanceToSquared(start) < end.distanceToSquared(start) - 1e-11
    )
  }
  const edge = (t, k) => segment(t.a, t.b, k) || segment(t.b, t.c, k) || segment(t.c, t.a, k)
  return a.some((t) => b.some((k) => k.bounds.intersectsBox(t.bounds) && (edge(t, k) || edge(k, t))))
}

test('gearboxes, motors, steering and cable paths clear the frame and tub', () => {
  truck.root.updateMatrixWorld(true)
  const targets = ['Chassis', 'Body tub', 'Rear gearbox frame', 'Dashboard']
  const shells = targets.map((n) => faces(truck.root.getObjectByName(n)))
  for (const p of truck.parts) {
    const wired = Boolean(p.userData.circuit)
    if (!wired && !/^(Left|Right) (gearbox|rear motor)$|^Steering (column|wheel|actuator)$/.test(p.name))
      continue
    const triangles = faces(p)
    const boundsForPart = bounds(p)
    for (const [i, target] of targets.entries()) {
      if (wired && target === 'Dashboard') continue // control connectors mount on this panel
      const shell = shells[i].filter((f) => f.bounds.intersectsBox(boundsForPart))
      assert.ok(!cross(triangles, shell), p.name + ' intersects ' + target)
    }
  }
})

test('wheel outputs face outward and motor cans sit forward and inboard', () => {
  for (const [side, sign] of [
    ['Left', 1],
    ['Right', -1],
  ]) {
    const gear = truck.root.getObjectByName(side + ' gearbox'),
      motor = truck.root.getObjectByName(side + ' rear motor')
    const axle = truck.root.getObjectByName('Rear ' + side.toLowerCase() + ' wheel')
    assert.equal(gear.position.z, axle.position.z)
    assert.equal(gear.position.y, axle.position.y)
    assert.ok(gear.position.x * sign > motor.position.x * sign && motor.position.x * sign > 0)
    assert.ok(motor.position.z > gear.position.z)
    assert.ok(bounds(motor).getSize(new Vector3()).x > bounds(motor).getSize(new Vector3()).y)
  }
})

test('pedal ribs climb towards the nose, on the right of the driver', () => {
  const pedal = truck.root.getObjectByName('Foot pedal')
  assert.ok(pedal.position.x < 0)
  const v = pedal.children.find((m) => m.material.name === 'Recess').geometry.attributes.position
  const points = Array.from({ length: v.count }, (_, i) => new Vector3().fromBufferAttribute(v, i))
  const highest = (group) => Math.max(...group.map((p) => p.y))
  assert.ok(highest(points.filter((p) => p.z > 0.51)) > highest(points.filter((p) => p.z < 0.19)) + 0.12)
})

test('all 17 wire runs follow both endpoints when separated and return to rest', () => {
  assert.equal(truck.circuits.length, 17)
  assert.equal(truck.circuits.filter((c) => c.manualStep).length, 4)
  truck.explode(0)
  truck.root.updateMatrixWorld(true)
  const initial = new Map()
  for (const c of truck.circuits) {
    for (const [part, point] of [
      [c.from, c.start],
      [c.to, c.end],
    ]) {
      const target = new Vector3(...point).applyMatrix4(truck.root.matrixWorld)
      assert.ok(
        faces(part).some((tri) => tri.closestPointToPoint(target, new Vector3()).distanceTo(target) < 0.003),
        c.name + ' misses ' + part.name,
      )
    }
    for (const m of c.loom.children) initial.set(m, m.geometry.attributes.position.array.slice())
  }
  for (const amount of [1, 0.25, 0]) {
    truck.explode(amount)
    for (const c of truck.circuits)
      for (const m of c.loom.children) {
        const { position, uv } = m.geometry.attributes
        const ends = new Set()
        for (let i = 0; i < position.count; i++) {
          const u = uv.getX(i)
          if (u !== 0 && u !== 1) continue
          ends.add(u)
          const moved = new Vector3().fromArray(initial.get(m), i * 3)
          const p = u === 0 ? c.from : c.to
          moved.addScaledVector(new Vector3(...p.userData.spread), amount)
          assert.ok(moved.distanceTo(new Vector3().fromBufferAttribute(position, i)) < 1e-5, c.name)
        }
        assert.equal(ends.size, 2)
        if (amount === 0) assert.deepEqual(position.array, initial.get(m))
      }
  }
})
