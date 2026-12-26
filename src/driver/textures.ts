import { SRGBColorSpace, TextureLoader } from 'three'
import face from './head.webp'
import shirt from './shirt.webp'
import sleeve from './cotton.webp'

// Only UV-ready texture maps are bundled. No source portrait or external image requests.
export async function loadDriverTextures() {
  const loader = new TextureLoader()
  const maps = await Promise.all(
    [face, shirt, sleeve].map(async (url) => {
      const texture = await loader.loadAsync(url)
      texture.colorSpace = SRGBColorSpace
      texture.anisotropy = 4
      return texture
    }),
  )
  return { face: maps[0], shirt: maps[1], sleeve: maps[2] }
}
