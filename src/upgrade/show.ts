import * as T from 'three'
import { createDriver, type Portrait } from '../driver/driver.ts'
import { layout, type Overview } from './overview.ts'
import { createRideOnModel } from '../model.ts'
import { Part, at, finish, pi, sides, type V } from '../geometry.ts'
import { createHardware } from './hardware.ts'
import { drive, smooth, seatLift, trayTop, type Pack, type scenario } from './scenario.ts'

function testTrack() {
  const ground = new T.Group()
  const asphalt = finish('Asphalt', 0x555d66, 0.95),
    verge = finish('Verge', 0xa0af77, 0.96)
  const white = finish('Markings', 0xe9e7db, 0.9),
    red = finish('Curbs', 0xb52b27, 0.86)
  const grass = finish('Grass', 0x779455, 0.86),
    steel = finish('Rail', 0xc4c7c5, 0.39, 0.5)
  const pavement = new Part('Ground', [0, 0, 0], [0, 0, 0], 'Studio')
  pavement.box(verge, [70, 0.1, 70], [0, -0.071, 0])
  pavement.box(asphalt, [2.66, 0.05, 60], [0, -0.031, 0])
  for (const s of sides) {
    pavement.box(white, [0.036, 0.005, 60], [s * 1.194, -0.003, 0])
    pavement.box(white, [0.02, 0.004, 60], [s * 1.13, -0.003, 0])
    pavement.box(steel, [0.07, 0.14, 60], [s * 2.05, 0.172, 0])
    pavement.box(steel, [0.08, 0.027, 60], [s * 2.05, 0.267, 0])
  }
  pavement.bake()
  ground.add(pavement)
  const base = new Part('Track', [0, 0, 0], [0, 0, 0], 'Studio')
  // Use a repeated four-metre section. Its displacement and the wheels share one distance.
  for (let i = 0; i < 4; i++) {
    base.box(white, [0.046, 0.003, 0.424], [0.841, -0.003, i])
    for (const s of sides) {
      for (let j = 0; j < 4; j++)
        base.box(j % 2 ? red : white, [0.212, 0.034, 0.25], [s * 1.35, 0.001, i + j * 0.25])
      base.box(steel, [0.056, 0.357, 0.064], [s * 2.085, 0.146, i])
      base.box(red, [0.017, 0.062, 0.125], [s * 2.005, 0.179, i])
      for (let k = 0; k < 4; k++) {
        const r = 0.25 + 0.21 * Math.sin(27 * i + k * 2 + s) ** 2
        base.put(k % 2 ? grass : verge, new T.DodecahedronGeometry(r), [
          s * (2.47 + k * 0.28),
          0.012,
          i + 0.2 * k,
        ])
      }
    }
  }
  base.bake()
  for (const mesh of base.children as T.Mesh[]) {
    mesh.castShadow = false
    mesh.receiveShadow = true
  }
  for (let j = -5; j <= 5; j++) {
    const tile = new T.Group()
    for (const mesh of base.children) {
      // The roadway itself is continuous. Only the repeating details move with the tiles.
      tile.add(mesh.clone())
    }
    tile.position.z = 4 * j
    ground.add(tile)
  }
  return ground
}

export function createShow(environment: T.Texture | null, contact: T.CanvasTexture, portrait?: Portrait) {
  const scene = new T.Scene()
  scene.environment = environment
  scene.environmentIntensity = 0.81
  const key = new T.DirectionalLight(0xfff5e3, 2.25)
  key.position.set(2, 5, 3)
  const rim = new T.DirectionalLight(0xe2eeff, 1.22)
  rim.position.set(-3, 2, -3)
  scene.add(key, rim, new T.HemisphereLight(0xffffff, 0xbfb7b3, 0.94))
  const camera = new T.PerspectiveCamera(29, 1, 0.008, 45)
  const truck = createRideOnModel(),
    hardware = createHardware(),
    track = testTrack()
  const driver = createDriver(truck, portrait)
  scene.add(truck.root, driver.root, track, ...hardware.items)
  const { board, gears, packs, chargers, remote, fuse, regulator } = hardware
  const focus = new T.Vector3()
  const stock = new Map(truck.parts.map((p) => [p.name, p]))
  const get = (n: string) => stock.get(n)!
  const base = new Map<T.Mesh, T.Material>()
  const ghost = new T.MeshStandardMaterial({
    color: 0x85a3bc,
    transparent: true,
    opacity: 0.056,
    depthWrite: false,
  })
  const marked = finish('Stock removal', 0xf3a63b, 0.39)
  const stockTint = new T.MeshStandardMaterial({
    name: 'Stock highlight',
    color: 0xff8517,
    emissive: 0x782600,
    roughness: 0.35,
  })
  const cutaway = new T.MeshStandardMaterial({
    color: 0x66829b,
    transparent: true,
    opacity: 0.115,
    depthWrite: false,
  })
  const studio = new T.Color(0xdde4ef)
  const plug = get('Battery connector'),
    seat = get('Driver seat'),
    battery = get('12V battery'),
    controller = get('Controller')
  const bracket = get('Rear gearbox frame')
  const rear = truck.wheels.filter((w) => w.name.startsWith('Rear'))
  const oldDrive = truck.parts.filter((p) => / (gearbox|rear motor)$/.test(p.name))
  const shadows = new T.Group()
  for (const p of truck.parts) {
    for (const mesh of p.children as T.Mesh[]) base.set(mesh, mesh.material as T.Material)
  }
  for (const wheel of [null, ...truck.wheels]) {
    const m = new T.Mesh(
      new T.PlaneGeometry(wheel ? 0.26 : 1.23, wheel ? 0.33 : 1.67),
      new T.MeshBasicMaterial({
        map: contact,
        transparent: true,
        opacity: wheel ? 0.85 : 0.62,
        depthWrite: false,
      }),
    )
    m.rotation.x = -pi / 2
    m.position.set(wheel ? wheel.position.x * 0.096 : 0, 0.001, wheel ? wheel.position.z * 0.1 : 0)
    shadows.add(m)
  }
  scene.add(shadows)
  const roadSky = new T.Color(0xdce7ec)
  // The animated paths stand for system connections, never controller pins.
  const links: Array<{ mesh: T.Mesh; at: number; pack?: Pack }> = []
  function line(name: string, color: number, start: number, points: V[], pack?: Pack) {
    const path = new T.CatmullRomCurve3(points.map(at), false, 'catmullrom', 0.39)
    const mesh = new T.Mesh(new T.TubeGeometry(path, 48, 0.0032, 8), finish(name, color, 0.5))
    mesh.name = name
    scene.add(mesh)
    links.push({ mesh, at: start, pack })
  }
  line(
    'Pack to protection · lithium',
    0xe33229,
    54.9,
    [
      [0.166, 0.222, -0.125],
      [0.182, 0.235, -0.092],
      [0.163, 0.232, -0.083],
    ],
    '80042',
  )
  line(
    'Pack to protection · kit',
    0xe33229,
    54.9,
    [
      [0.024, 0.254, -0.081],
      [0.063, 0.245, -0.066],
      [0.097, 0.232, -0.083],
    ],
    '13882',
  )
  line(
    'Protected supply',
    0xdb291b,
    55.4,
    [
      [0.099, 0.232, -0.083],
      [0.02, 0.237, -0.068],
      [-0.069, 0.24, -0.083],
      [-0.113, 0.224, -0.148],
    ],
    '80042',
  )
  line(
    'Protected supply · kit',
    0xdb291b,
    55.4,
    [
      [0.162, 0.232, -0.083],
      [0.135, 0.244, -0.047],
      [-0.067, 0.243, -0.066],
      [-0.113, 0.224, -0.148],
    ],
    '13882',
  )
  for (const sign of sides)
    line('Motor run ' + sign, 0x1d76d6, 58, [
      [-0.114, 0.201, -0.19 + sign * 0.009],
      [-0.115, 0.196, -0.252],
      [sign * 0.06, 0.194, -0.274],
      [sign * 0.078, 0.151, -0.212],
    ])
  line('12V interface', 0x06977c, 58.8, [
    [-0.115, 0.199, -0.176],
    [-0.104, 0.203, -0.121],
    [-0.119, 0.194, -0.087],
  ])
  const studioShadows = sides.map(() => {
    const mesh = new T.Mesh(
      new T.PlaneGeometry(1, 1),
      new T.MeshBasicMaterial({ map: contact, transparent: true, opacity: 0.24, depthWrite: false }),
    )
    mesh.rotation.x = -pi / 2
    scene.add(mesh)
    return mesh
  })
  const bolt = finish('Connector', 0xed3d28, 0.34)
  const halves = sides.map((s) => {
    const p = new Part('Disconnect', [0, 0, 0], [0, 0, 0], 'Demo')
    p.box(bolt, [0.184, 0.182, 0.244], [0, 0, 0], 0.018)
    p.box(bolt, [0.103, 0.047, 0.128], [0, 0.108, 0], 0.01)
    p.box(finish('Plug insert', 0x24272e, 0.45), [0.103, 0.093, 0.018], [-s * 0.097, 0, 0])
    p.bake()
    p.scale.setScalar(0.1)
    scene.add(p)
    return p
  })
  const axle = new T.Mesh(
    new T.CylinderGeometry(0.0063, 0.0063, 0.59, 24),
    finish('Axle', 0xb7bbc4, 0.31, 0.68),
  )
  axle.rotation.z = pi / 2
  scene.add(axle)
  function renderAt(
    t: number,
    pack: Pack,
    calc: ReturnType<typeof scenario>,
    width: number,
    height: number,
    motion = drive(t, calc),
    overview?: Overview,
  ) {
    const a = (start: number, end: number) => smooth(t, start, end)
    const driving = t < 6 || t >= 66
    const driveBay = t >= 18 && t < 35
    const showcase = (t >= 26 && t < 30.5) || (t >= 38 && t < 41.5) || (t >= 44 && t < 49)
    const packMesh = packs[pack],
      charger = chargers[pack]
    const elevated = seatLift(pack)
    const seatOut = a(6.8, 9.2) - a(62.6, 65)
    const remove = a(13.5, 16.8)
    const replace = a(49, 52.8)
    track.visible = shadows.visible = driver.root.visible = driving
    if (driving) driver.pose(0, motion.metres, motion.speed, t >= 66 ? elevated * truck.root.scale.y : 0)
    key.intensity = driving ? 1.78 : 2.25
    scene.background = driving ? roadSky : studio
    track.position.z = -(motion.metres % 4)
    truck.root.visible = !showcase
    const wheelOffset = a(18.5, 20.3) - a(61, 63.1)
    const gearOut = a(22.5, 25.6)
    const oldBoard = a(35.4, 37.8)
    const unplug = a(9.7, 11)
    for (const l of links) {
      l.mesh.visible = (!l.pack || l.pack === pack) && t >= l.at
      const g = l.mesh.geometry
      g.setDrawRange(0, Math.floor(a(l.at, l.at + 0.95) * 48) * 48)
    }
    for (const p of truck.parts) {
      p.visible = true
      p.position.fromArray(p.userData.origin)
      let solid = driving || t >= 64.8
      let hot = false
      if (p === seat) {
        p.position.y += seatOut * 4.4 + a(62.5, 65) * elevated
        p.position.x += seatOut * 3.9
        p.visible = seatOut < 0.995
        solid = true
      }
      if (p.name === 'Quilted backrest') p.position.y += a(62.5, 65) * elevated
      if (p === plug) p.visible = t < 9.4
      if (p === battery) {
        p.position.y += remove * 3.44
        p.position.x -= remove * 1.37
        p.visible = remove < 1
        solid = !driveBay
        hot = t >= 12.2 && t < 13.5
      }
      if (p === controller) {
        p.position.y += oldBoard * 2.88
        p.position.x += oldBoard * 2.27
        p.visible = oldBoard < 1
        solid = !driveBay
        hot = t >= 35 && t < 35.7
      }
      if (p.userData.circuit) {
        const n = p.name,
          motor = n.includes('motor leads')
        const main = n.startsWith('Battery') || n === 'Controller power cable'
        const detached = main ? a(10.6, 12.2) : motor ? a(19.7, 21.4) : a(35.1, 36.2)
        p.visible = detached < 1
        solid = driving || (main && !driveBay) || (motor && driveBay) || (!driveBay && !main && t >= 35)
        p.position.y += detached * (motor ? -1 : 1)
        p.position.z += detached * 0.57
      }
      if (oldDrive.includes(p)) {
        const s = Math.sign(p.position.x)
        solid = true
        hot = t >= 21.6 && t < 22.7
        p.position.x += s * gearOut * 2.27
        p.position.y -= gearOut * 1.62
        p.visible = gearOut < 1
      }
      if (p === bracket) solid = driveBay || driving || t > 61
      if (truck.wheels.includes(p)) {
        p.rotation.x = motion.metres / 0.13786
        if (rear.includes(p)) {
          p.position.x += Math.sign(p.position.x) * wheelOffset * 3.68
          p.visible = wheelOffset < 0.999
          solid = solid || driveBay || t > 61
        }
      }
      if (t > 60 && t < 64.8 && p.userData.system === 'Shell') solid = t >= 63.1
      if (p.name === 'Charge port and speed switch') solid = !driveBay
      if (overview) {
        solid = overview.kind === 'build'
        hot =
          overview.kind === 'motors'
            ? oldDrive.includes(p)
            : overview.kind === 'battery'
              ? p === battery
              : overview.kind === 'controller'
                ? p === controller
                : overview.kind === 'support' &&
                  ['Steering actuator', 'Media player', 'Right headlight', 'Left headlight'].includes(p.name)
      }
      for (const mesh of p.children as T.Mesh[]) {
        const m = base.get(mesh)!
        mesh.visible = !(p.name === 'Chassis' && m.name === 'Axle steel' && t >= 18 && t < 63)
        mesh.material = hot ? (overview ? stockTint : marked) : solid ? m : overview ? cutaway : ghost
      }
    }
    axle.visible = t >= 18 && t < 63
    axle.position.set(0.78 * (a(20.8, 22.6) - a(60, 61.8)), 0.138, -0.353)
    if (t > 22.6 && t < 60) axle.visible = false
    halves.forEach((p, i) => {
      const s = sides[i]
      p.visible = t >= 9.4 && t < 12.7
      p.position.set(
        0.064 + s * (0.009 + 0.039 * unplug),
        0.24 + 0.045 * unplug + 0.179 * a(11.4, 12.7),
        -0.117,
      )
    })
    for (const part of hardware.items) {
      part.visible = false
      part.rotation.set(0, 0, 0)
    }
    if (t >= 26)
      gears.forEach((p, i) => {
        const s = sides[i]
        p.visible = !showcase || t < 30.5
        if (t < 30.5) {
          p.position.set(s * 0.148 + 0.047, 0, -0.009)
          p.rotation.y = -1.04 - 0.95 * a(26, 30.5)
        } else {
          const slide = 1 - a(30.5, 34.4)
          p.position.set(s * (0.195 + slide * 0.179), 0.138 - slide * 0.102, -0.353)
          p.rotation.z = s * slide * 0.29
        }
      })
    if (t >= 38) {
      board.visible = !showcase || t < 41.5
      if (t < 41.5) {
        board.position.set(-0.068, 0, 0)
        board.rotation.y = 0.24 - 0.66 * a(38, 41.5)
        remote.visible = true
        remote.position.set(0.085, 0, 0)
        remote.rotation.y = -0.24
      } else {
        const enter = 1 - a(41.5, 43.9)
        board.position.set(-0.155 - enter * 0.111, trayTop + enter * 0.175, -0.182)
      }
    }
    if (t >= 44) {
      packMesh.visible = true
      if (t < 49) {
        packMesh.position.set(-0.064, 0, 0)
        packMesh.rotation.y = -0.29 + 0.65 * a(44, 49)
        charger.visible = true
        charger.position.set(0.141, 0.012, 0)
      } else {
        packMesh.position.set(0.024, trayTop + 0.245 * (1 - replace), -0.197 + 0.05 * (1 - replace))
      }
    }
    if (t >= 53) {
      regulator.visible = fuse.visible = true
      regulator.position.set(-0.139, 0.17 + 0.102 * (1 - a(55, 57.8)), -0.087)
      fuse.position.set(0.129, 0.224 + 0.105 * (1 - a(53.2, 55.8)), -0.083)
    }
    studioShadows.forEach((shadow, i) => {
      shadow.visible = showcase
      if (!showcase) return
      const item = t < 31 ? gears[i] : t < 42 ? [board, remote][i] : [packMesh, charger][i]
      shadow.position.copy(item.position)
      shadow.position.y = t < 31 ? -0.068 : -0.006
      const w = t < 31 ? 0.315 : t < 42 ? 0.217 : i === 0 ? 0.33 : 0.199
      shadow.scale.set(w, w * 0.71, 1)
    })
    // One lens and target per shot, with aspect-aware space for transport and copy.
    let target: V = [0, 0.296, 0],
      direction: V = [0.79, 0.42, 1],
      span = 1.43,
      tall = 0.98
    if (overview) {
      const pan = (overview.progress - 0.5) * 0.54
      if (overview.kind === 'build') {
        target = [0, 0.3, 0]
        direction = [0.92 + pan, 0.52, 1]
        span = 1.49
        tall = 1.12
      } else if (overview.kind === 'motors') {
        target = [0, 0.19, -0.28]
        direction = [0.38 + pan, -0.8, -1]
        span = 1.2
        tall = 1.046
      } else if (overview.kind === 'support') {
        target = [0, 0.294, 0.19]
        direction = [1, 0.5, 0.74 + pan]
        span = 1.45
        tall = 1.05
      } else {
        target = [overview.kind === 'battery' ? 0 : 0.083, 0.22, -0.191]
        direction = [0.34 + pan, 1, 0.26]
        span = 1.09
        tall = 0.982
      }
    } else if (driving) {
      const yaw = t < 6 ? 0.21 + 1.06 * a(0, 6) : 1.31 - 1.02 * a(66, 78)
      direction = [Math.sin(yaw), 0.42 + 0.09 * Math.sin(yaw * 3), Math.cos(yaw)]
      target = [0, t < 6 ? 0.585 : 0.618, 0]
      span = 1.61
      tall = 1.62
    } else if (t < 18) {
      const zoom = a(7.65, 9.55) - a(11.3, 13.1)
      target = [0.061 * zoom, 0.294 + 0.041 * a(12, 16), -0.16 + 0.043 * zoom]
      direction = [-0.5 + 0.6 * a(6, 17), 1, 0.46]
      span = 0.84 - 0.511 * zoom
      tall = 0.687 - 0.386 * zoom
    } else if (t < 26 || (t >= 30.5 && t < 35)) {
      target = [0, 0.129, -0.335]
      direction = [0.26 - 0.4 * a(18, 26), -1, 0.29]
      span = 1.11
      tall = 0.638
    } else if (t < 30.5) {
      target = [0, 0, 0]
      direction = [0.065, 0.625, 1]
      span = 0.64
      tall = 0.324
    } else if (t < 38 || (t >= 41.5 && t < 44)) {
      target = [t < 38 ? 0.113 : -0.105, 0.232, -0.174]
      direction = [-0.135, 1, 0.44]
      span = 0.521
      tall = 0.48
    } else if (t < 41.5) {
      target = [0, 0.02, 0]
      direction = [0.18, 1, 0.58]
      span = 0.405
      tall = 0.233
    } else if (t < 49) {
      target = [0, 0.065, 0]
      direction = [0.39 - 0.52 * a(44, 49), 0.594, 1]
      span = 0.534
      tall = 0.323
    } else if (t < 61) {
      const k = a(52.6, 54.7)
      target = [0.01, 0.266, -0.163 + 0.035 * k]
      direction = [0.29 - 0.62 * a(49, 60), 1, 0.49]
      span = 0.63 - 0.12 * k
      tall = 0.563 - 0.117 * k
    } else {
      const k = a(61, 65.8)
      target = [0, 0.302, -0.143 * (1 - k)]
      direction = [0.8, 0.93 - 0.57 * k, 0.47 + 0.54 * k]
      span = 1.39
      tall = 1.1
    }
    const aspect = width / height
    const top = height <= 525 ? 96 : width < 590 ? 185 : 167
    const bottom = driving ? (height <= 525 ? 114 : 188) : height <= 525 ? 84 : 122
    const room = Math.max(0.33, 1 - (top + bottom) / height)
    const box = overview ? layout(width, height).vehicle : null
    const vertical = box
      ? Math.max((span * height) / box.width, (tall * height) / box.height)
      : Math.max(span / (0.944 * aspect), tall / room)
    const distance = vertical / (2 * Math.tan(T.MathUtils.degToRad(camera.fov / 2)))
    camera.aspect = aspect
    camera.setViewOffset(
      width,
      height,
      box ? width / 2 - box.x : 0,
      box ? height / 2 - box.y : (bottom - top) / 2,
      width,
      height,
    )
    camera.position.copy(at(direction).normalize().multiplyScalar(distance)).add(at(target))
    focus.set(...target)
    camera.lookAt(focus)
    camera.updateMatrixWorld()
    return motion
  }
  return { scene, camera, renderAt, hardware, truck, driver, target: focus }
}
