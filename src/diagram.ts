import {
  type Node,
  Color,
  DepthTexture,
  MeshNormalMaterial,
  NearestFilter,
  NodeMaterial,
  QuadMesh,
  RenderTarget,
  Vector2,
  type WebGPURenderer,
  type Scene,
  type PerspectiveCamera,
} from 'three/webgpu'
import { uv, texture, uniform, smoothstep, max, min, mix, vec2, vec3, vec4 } from 'three/tsl'

// TSL compiles these visible-surface tests to WGSL or GLSL for the active backend.
export function createDiagram(renderer: WebGPURenderer) {
  const buffer = new RenderTarget(1, 1, {
    depthTexture: new DepthTexture(1, 1),
    minFilter: NearestFilter,
    magFilter: NearestFilter,
  })
  const normals = new MeshNormalMaterial()
  const near = uniform(0.055),
    far = uniform(30),
    pixel = uniform(new Vector2())
  const center = uv()
  const normalAt = (p: Node<'vec2'>) => texture(buffer.texture, p).xyz
  const depthAt = (p: Node<'vec2'>) => {
    const z = texture(buffer.depthTexture!, p).x
    return near.mul(far).div(far.sub(z.mul(far.sub(near))))
  }
  const n = normalAt(center),
    z = depthAt(center)
  function edge(delta: Node<'vec2'>) {
    const a = center.add(delta),
      b = center.sub(delta)
    const dz = depthAt(a).add(depthAt(b)).sub(z.mul(2)).abs()
    const dn = normalAt(a).add(normalAt(b)).sub(n.mul(2)).length()
    return max(smoothstep(0.0005, 0.002, dz.div(min(z, 3))), smoothstep(0.095, 0.34, dn))
  }
  const line = max(edge(vec2(pixel.x, 0)), edge(vec2(0, pixel.y)))
  const shader = new NodeMaterial()
  shader.fragmentNode = vec4(mix(uniform(new Color(0x961b1e)), vec3(1), line), 1)
  shader.depthTest = shader.depthWrite = shader.toneMapped = false
  const quad = new QuadMesh(shader)
  const size = new Vector2()
  return (scene: Scene, camera: PerspectiveCamera) => {
    renderer.getDrawingBufferSize(size)
    buffer.setSize(size.x, size.y)
    pixel.value.set(1 / size.x, 1 / size.y)
    near.value = camera.near
    far.value = camera.far
    const old = scene.overrideMaterial
    scene.overrideMaterial = normals
    renderer.setRenderTarget(buffer)
    try {
      renderer.render(scene, camera)
    } finally {
      renderer.setRenderTarget(null)
      scene.overrideMaterial = old
    }
    quad.render(renderer)
  }
}
