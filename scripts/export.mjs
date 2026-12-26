import { writeFile, copyFile, mkdir } from 'node:fs/promises'
import { exportTruck } from '../src/export.ts'
// The exporter uses the asynchronous FileReader API even for untextured GLBs.
globalThis.FileReader ??= class {
  async readAsArrayBuffer(blob) {
    this.result = await blob.arrayBuffer()
    this.onloadend?.()
  }
}
const data = await exportTruck()
await writeFile('ride-on.glb', new Uint8Array(data))
console.log('ride-on.glb', data.byteLength, 'bytes')

const { createUpgradeKit } = await import('../src/upgrade/hardware.ts')
const { GLTFExporter } = await import('three/addons/exporters/GLTFExporter.js')
const kit = await new GLTFExporter().parseAsync(createUpgradeKit(), { binary: true, trs: true })
await writeFile('upgrade-parts.glb', new Uint8Array(kit))
console.log('upgrade-parts.glb', kit.byteLength, 'bytes')

await mkdir('dist', { recursive: true })
for (const name of ['ride-on.glb', 'upgrade-parts.glb']) await copyFile(name, 'dist/' + name)
