import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'
import { createRideOnModel } from './model.ts'

// Export a clean assembly regardless of the viewer's current diagnostic mode.
export async function exportTruck() {
  const { root } = createRideOnModel()
  return (await new GLTFExporter().parseAsync(root, { binary: true, trs: true })) as ArrayBuffer
}
