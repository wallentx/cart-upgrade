import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'

export type V = [number, number, number]
export type P = [number, number]
export const pi = Math.PI,
  sides = [-1, 1] as const
export const at = (p: V) => new T.Vector3(...p)
export function finish(name: string, color: number, roughness: number, metalness = 0) {
  const m = new T.MeshStandardMaterial({ color, roughness, metalness })
  m.name = name
  return m
}

// Sketch a rounded polygon in its working plane, and bevel both faces.
export function panel(points: P[], depth: number, bevel = 0.025) {
  const shape = new T.Shape(points.map(([x, y]) => new T.Vector2(x, y)))
  shape.closePath()
  return new T.ExtrudeGeometry(shape, {
    depth: depth - 2 * bevel,
    bevelEnabled: bevel > 0,
    bevelSegments: 2,
    bevelThickness: bevel,
    bevelSize: bevel,
    steps: 1,
  }).translate(0, 0, bevel - depth / 2)
}

// A part owns a transform. Bake the fixed fittings into one indexed mesh per finish.
export class Part extends T.Group {
  batches = new Map<T.Material, T.BufferGeometry[]>()
  constructor(label: string, origin: V, spread: V, system: string) {
    super()
    this.name = label
    this.position.set(...origin)
    this.userData = { origin, spread, system }
  }
  put(mat: T.Material, geo: T.BufferGeometry, pos: V, rotation: V | T.Quaternion = [0, 0, 0]) {
    if (!this.batches.has(mat)) this.batches.set(mat, [])
    const q =
      rotation instanceof T.Quaternion ? rotation : new T.Quaternion().setFromEuler(new T.Euler(...rotation))
    geo.applyQuaternion(q).translate(...pos)
    this.batches.get(mat)!.push(geo.index ? geo.toNonIndexed() : geo)
  }
  box(mat: T.Material, size: V, pos: V, r = 0, rotation: V = [0, 0, 0]) {
    const g = r ? new RoundedBoxGeometry(...size, r > 0.1 ? 3 : 1, r) : new T.BoxGeometry(...size)
    this.put(mat, g, pos, rotation)
  }
  cyl(
    mat: T.Material,
    radius: number,
    depth: number,
    pos: V,
    axis: 'x' | 'y' | 'z' = 'z',
    n = 32,
    top = radius,
  ) {
    this.put(
      mat,
      new T.CylinderGeometry(top, radius, depth, n),
      pos,
      axis === 'x' ? [0, 0, -pi / 2] : axis === 'z' ? [pi / 2, 0, 0] : [0, 0, 0],
    )
  }
  ring(mat: T.Material, r: number, t: number, pos: V, axis: 'x' | 'y' | 'z' = 'z', n = 48) {
    this.put(
      mat,
      new T.TorusGeometry(r, t, 10, n),
      pos,
      axis === 'x' ? [0, pi / 2, 0] : axis === 'y' ? [pi / 2, 0, 0] : [0, 0, 0],
    )
  }
  span(mat: T.Material, a: V, b: V, w: number, d = w, r = 0) {
    const dir = at(b).sub(at(a)),
      length = dir.length()
    const g = r ? new RoundedBoxGeometry(w, length + r, d, 1, r) : new T.BoxGeometry(w, length, d)
    this.put(
      mat,
      g,
      at(a).lerp(at(b), 0.5).toArray(),
      new T.Quaternion().setFromUnitVectors(at([0, 1, 0]), dir.normalize()),
    )
  }
  tube(mat: T.Material, points: V[], r: number, segments = points.length * 4) {
    const curve = new T.CatmullRomCurve3(points.map(at), false, 'catmullrom', 0.32)
    this.put(mat, new T.TubeGeometry(curve, segments, r, 10), [0, 0, 0])
  }
  bake() {
    for (const [mat, geos] of this.batches) {
      const mesh = new T.Mesh(mergeVertices(mergeGeometries(geos), 0.00001), mat)
      mesh.name = this.name + ' · ' + mat.name
      mesh.castShadow = mesh.receiveShadow = true
      this.add(mesh)
    }
    this.batches.clear()
  }
}
