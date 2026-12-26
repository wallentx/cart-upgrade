import * as T from 'three'
import type { V } from '../geometry.ts'

export function randomSequence(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
}
type Shape = 'box' | 'pipe' | 'leaf' | 'rock' | 'tile' | 'ring' | 'grass'
const shapes = {
  box: new T.BoxGeometry(),
  pipe: new T.CylinderGeometry(0.5, 0.5, 1, 14),
  leaf: new T.DodecahedronGeometry(0.5),
  rock: new T.IcosahedronGeometry(0.5, 1),
  tile: new T.PlaneGeometry(),
  ring: new T.TorusGeometry(0.42, 0.08, 7, 28),
  grass: new T.ConeGeometry(0.5, 1, 4),
}
const lit = new T.MeshStandardMaterial({ roughness: 0.79 })
const glow = new T.MeshBasicMaterial({ toneMapped: false })
const dark = new T.MeshBasicMaterial({ color: 0x171824, transparent: true, depthWrite: false, opacity: 0.42 })
function contactMap() {
  const s = 64,
    rgba = new Uint8Array(s * s * 4)
  for (let i = 0; i < s * s; i++) {
    const r = Math.hypot(((i % s) + 0.5) / s - 0.5, (Math.floor(i / s) + 0.5) / s - 0.5)
    rgba.set([255, 255, 255, 255 * Math.pow(Math.max(0, 1 - 4 * r * r), 2)], 4 * i)
  }
  const map = new T.DataTexture(rgba, s, s)
  map.magFilter = T.LinearFilter
  map.needsUpdate = true
  return map
}
dark.map = contactMap()
type Item = { matrix: T.Matrix4; color: number }
const up = new T.Vector3(0, 1, 0)
export class Kit {
  private batches = new Map<string, { shape: Shape; mat: T.Material; items: Item[] }>()
  private basis = new T.Matrix4()
  place(x = 0, z = 0, angle = 0) {
    this.basis.makeRotationY(angle).setPosition(x, 0, z)
    return this
  }
  add(
    shape: Shape,
    color: number,
    pos: V,
    size: V,
    rotation: V | T.Quaternion = [0, 0, 0],
    mat: T.Material = lit,
  ) {
    const key = shape + mat.id
    if (!this.batches.has(key)) this.batches.set(key, { shape, mat, items: [] })
    const q =
      rotation instanceof T.Quaternion ? rotation : new T.Quaternion().setFromEuler(new T.Euler(...rotation))
    this.batches
      .get(key)!
      .items.push({
        matrix: new T.Matrix4()
          .compose(new T.Vector3(...pos), q, new T.Vector3(...size))
          .premultiply(this.basis),
        color,
      })
  }
  box(c: number, x: number, y: number, z: number, w: number, h: number, d: number, rot: V = [0, 0, 0]) {
    this.add('box', c, [x, y, z], [w, h, d], rot)
  }
  light(c: number, x: number, y: number, z: number, w: number, h: number, d: number) {
    this.add('box', c, [x, y, z], [w, h, d], [0, 0, 0], glow)
  }
  shade(x: number, z: number, w: number, d: number, y = 0.008) {
    this.add('tile', 0xffffff, [x, y, z], [w, d, 1], [-Math.PI / 2, 0, 0], dark)
  }
  branch(c: number, start: V, end: V, width: number) {
    const a = new T.Vector3(...start),
      b = new T.Vector3(...end),
      v = b.clone().sub(a)
    this.add(
      'pipe',
      c,
      a.lerp(b, 0.5).toArray(),
      [width, v.length() + 0.015, width],
      new T.Quaternion().setFromUnitVectors(up, v.normalize()),
    )
  }
  finish(name: string) {
    const group = new T.Group()
    group.name = name
    for (const { shape, mat, items } of this.batches.values()) {
      const mesh = new T.InstancedMesh(shapes[shape], mat, items.length)
      items.forEach(({ matrix, color }, i) => {
        mesh.setMatrixAt(i, matrix)
        mesh.setColorAt(i, new T.Color(color))
      })
      mesh.name = name + ' ' + shape
      mesh.castShadow = mesh.receiveShadow = mat === lit
      group.add(mesh)
    }
    this.batches.clear()
    return group
  }
}
