import * as T from 'three/webgpu'
import { mix, texture, uniform, vec4 } from 'three/tsl'
import type { createShow } from './show.ts'
import type { Overview } from './overview.ts'
import type { Pack } from './scenario.ts'

type Show = ReturnType<typeof createShow>

// Keep the last complete frame in GPU memory. Mix two opaque images directly
// so a browser clear or an uninitialized canvas cannot flash between shots.
export function createCompositor(renderer: T.WebGPURenderer, show: Show) {
  const size = new T.Vector2()
  const targets = [0, 1].map(
    () => new T.RenderTarget(1, 1, { type: T.HalfFloatType, samples: renderer.getPixelRatio() > 1 ? 0 : 2 }),
  )
  const weight = uniform(0)
  const material = new T.NodeMaterial()
  material.depthTest = material.depthWrite = false
  material.fragmentNode = vec4(
    mix(texture(targets[0].texture).rgb, texture(targets[1].texture).rgb, weight),
    1,
  )
  const quad = new T.QuadMesh(material)
  const preview = createPreview(show)
  let current = 0,
    transition = false,
    hasFrame = false

  return {
    reset() {
      transition = false
      hasFrame = false
    },
    draw(
      camera: T.PerspectiveCamera,
      overview: Overview | undefined,
      pack: Pack,
      startFade: boolean,
      blend: number,
    ) {
      renderer.getDrawingBufferSize(size)
      const scale = Math.min(1, Math.sqrt(2200000 / (size.x * size.y)))
      size.multiplyScalar(scale).floor()
      if (targets[0].width !== size.x || targets[0].height !== size.y) {
        for (const target of targets) target.setSize(size.x, size.y)
        hasFrame = false
        transition = false
      }
      if (startFade && hasFrame) {
        current = 1 - current
        transition = true
      }
      if (blend >= 1) transition = false
      const amount = transition ? blend : 1
      weight.value = current === 1 ? amount : 1 - amount
      try {
        preview(renderer, camera, overview, pack)
        renderer.setRenderTarget(targets[current])
        renderer.render(show.scene, camera)
      } finally {
        renderer.setRenderTarget(null)
      }
      quad.render(renderer)
      hasFrame = true
      return amount
    },
  }
}

// A second camera renders just the replacement, with independent turntable
// motion. The inset is part of the frame, so it participates in the dissolve.
function createPreview(show: Show) {
  const stage = new T.Scene()
  stage.background = new T.Color(0x1c2330)
  stage.environment = show.scene.environment
  stage.environmentIntensity = 1.34
  const key = new T.DirectionalLight(0xe8f4ff, 3.1)
  key.position.set(2, 4, 3)
  const rim = new T.DirectionalLight(0xff6c61, 3)
  rim.position.set(-3, 1, -2)
  const group = new T.Group()
  stage.add(key, rim, new T.HemisphereLight(0xffffff, 0x9490ab, 1), group)
  const eye = new T.PerspectiveCamera(26, 1, 0.01, 25)
  const target = new T.RenderTarget(1, 1, { type: T.HalfFloatType, samples: 2 })
  const panel = new T.Mesh(
    new T.PlaneGeometry(1, 1),
    new T.MeshBasicMaterial({
      map: target.texture,
      transparent: true,
      depthTest: false,
      depthWrite: false,
    }),
  )
  const insetUV = panel.geometry.getAttribute('uv')
  for (let i = 0; i < insetUV.count; i++) insetUV.setY(i, 1 - insetUV.getY(i))
  panel.renderOrder = 10000
  panel.frustumCulled = false
  show.scene.add(panel)
  const { gears, packs, chargers, board, remote, fuse, regulator } = show.hardware
  const bounds = new T.Box3(),
    radius = new T.Sphere()
  let previous = ''
  const rect = document.getElementById('part-window')!
  function arrange(kind: string, pack: Pack) {
    const pair =
      kind === 'motors'
        ? gears
        : kind === 'controller'
          ? [board, remote]
          : kind === 'battery'
            ? [packs[pack], chargers[pack]]
            : [fuse, regulator]
    group.clear()
    group.rotation.set(0, 0, 0)
    const gap = kind === 'motors' ? 0.046 : 0.024
    for (const [index, part] of pair.entries()) {
      const item = new T.Group()
      // Share geometry and finishes, never the animated installation transforms.
      for (const mesh of part.children) item.add(mesh.clone())
      item.scale.copy(part.scale)
      item.rotation.y = kind === 'motors' ? -1.48 : index ? -0.24 : 0.18
      const b = new T.Box3().setFromObject(item, true)
      item.position.set(index ? gap / 2 - b.min.x : -gap / 2 - b.max.x, -b.min.y, -(b.max.z + b.min.z) / 2)
      group.add(item)
    }
    const box = new T.Box3().setFromObject(group, true)
    const center = box.getCenter(new T.Vector3())
    for (const p of group.children) p.position.sub(center)
  }
  return (
    renderer: T.WebGPURenderer,
    camera: T.PerspectiveCamera,
    overview: Overview | undefined,
    pack: Pack,
  ) => {
    panel.visible = !!overview && overview.kind !== 'build'
    if (!overview || !panel.visible) return
    const { kind, progress } = overview
    if (previous !== kind + pack) {
      arrange(kind, pack)
      previous = kind + pack
    }
    const r = rect.getBoundingClientRect()
    if (!r.width || !r.height) {
      panel.visible = false
      return
    }
    const ratio = Math.min(2, renderer.getPixelRatio())
    target.setSize(Math.round(r.width * ratio), Math.round(r.height * ratio))
    group.rotation.y = -0.46 + 0.9 * progress
    eye.aspect = r.width / r.height
    const tilt = kind === 'controller' ? 1.1 : kind === 'motors' ? 0.38 : 0.58
    const sphere = bounds.setFromObject(group, true).getBoundingSphere(radius)
    const distance =
      (sphere.radius * 1.14) / Math.tan(T.MathUtils.degToRad(eye.fov / 2)) / Math.min(eye.aspect, 1.72)
    eye.position.set(0, Math.sin(tilt) * distance, Math.cos(tilt) * distance)
    eye.lookAt(0, 0, 0)
    eye.updateProjectionMatrix()
    renderer.setRenderTarget(target)
    renderer.render(stage, eye)
    // Convert CSS pixels into camera-space coordinates, respecting view offsets.
    const e = camera.projectionMatrix.elements
    const z = camera.near * 1.1
    const sx = (2 * z) / (e[0] * innerWidth),
      sy = (2 * z) / (e[5] * innerHeight)
    panel.scale.set(sx * r.width, sy * r.height, 1)
    panel.position.set(
      (r.left + r.width / 2 - innerWidth / 2) * sx + (z * e[8]) / e[0],
      (innerHeight / 2 - r.top - r.height / 2) * sy + (z * e[9]) / e[5],
      -z,
    )
    panel.position.applyQuaternion(camera.quaternion).add(camera.position)
    panel.quaternion.copy(camera.quaternion)
  }
}
