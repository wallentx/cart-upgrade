import { type Pack } from './scenario.ts'
import { selection, type BuildOrder, buildPrice, dollars } from './catalog.ts'

export const comparisons = ['build', 'motors', 'battery', 'controller', 'support'] as const
export type Comparison = (typeof comparisons)[number]
export type Overview = { kind: Comparison; progress: number }
export function comparisonCopy(kind: Comparison, pack: Pack) {
  const lithium = pack === '80042'
  switch (kind) {
    case 'build':
      return ['Stock truck', 'Your build', 'Selected parts']
    case 'motors':
      return ['Stock rear drives', 'RS775 × FY750', 'Two 24V motors · 280 W each']
    case 'battery':
      return [
        '12V battery',
        lithium ? '24V lithium pack' : 'Twin 12V kit',
        lithium ? '12 Ah · 288 Wh' : 'Two 12V batteries · 24V total',
      ]
    case 'controller':
      return ['Stock controller', 'HY2005RX', '24V receiver · Parent remote']
    case 'support':
      return ['Retained 12V systems', 'Circuit protection', 'DC fuse · 12V interface']
  }
}

// Reserve space for the replacement and keep the vehicle clear of the transport.
export function layout(w: number, h: number) {
  const stacked = w < 720 && h > w
  const short = h <= 525
  const top = short ? 105 : stacked ? Math.min(201, h * 0.272) : Math.min(188, h * 0.29)
  const bottom = short ? 82 : stacked ? 98 : 122
  const gap = stacked ? 10 : Math.max(20, w * 0.025)
  const available = h - top - bottom
  const panelWidth = stacked ? Math.min(w - 32, 410) : Math.min(410, w * 0.328)
  const panelHeight = stacked ? Math.min(212, available * 0.44) : Math.min(330, available * 0.88)
  const left = stacked ? (w - panelWidth) / 2 : w - panelWidth - w * 0.045
  const truckHeight = stacked ? available - panelHeight - gap : available
  return {
    stacked,
    panel: {
      width: panelWidth,
      height: panelHeight,
      left,
      top: stacked ? h - bottom - panelHeight : top + (available - panelHeight) / 2,
    },
    vehicle: {
      width: stacked ? w - 24 : left - gap * 2,
      height: truckHeight,
      x: stacked ? w / 2 : left / 2,
      y: top + truckHeight / 2,
    },
  }
}

export function buildCard(element: HTMLElement) {
  let key = ''
  return (overview: Overview | undefined, pack: Pack, order: BuildOrder) => {
    if (!overview) {
      element.hidden = true
      key = ''
      return
    }
    const { kind } = overview
    const current = [kind, pack, order.kits, order.quote, innerWidth, innerHeight].join('/')
    if (current === key) return
    key = current
    const { panel, vehicle } = layout(innerWidth, innerHeight)
    const [stock, title, detail] = comparisonCopy(kind, pack)
    element.hidden = false
    element.dataset.kind = kind
    const badge = element.querySelector<HTMLElement>('.stock-name')!
    badge.hidden = kind === 'build'
    badge.textContent = stock
    badge.style.left = vehicle.x + 'px'
    badge.style.top = vehicle.y + vehicle.height / 2 - 22 + 'px'
    const box = element.querySelector<HTMLElement>('.replacement')!
    for (const [property, v] of Object.entries(panel)) box.style.setProperty(property, v + 'px')
    const list = element.querySelector<HTMLElement>('.selected-list')!
    list.replaceChildren()
    if (kind === 'build') {
      const items = selection(pack, order)
      for (const item of [
        ...items,
        { name: 'Parts subtotal', price: buildPrice(pack, order.kits, order.quote) },
      ]) {
        const row = document.createElement('div')
        const name = document.createElement('span')
        name.textContent = item.name
        const price = document.createElement('b')
        price.textContent = dollars(item.price)
        row.append(name, price)
        list.append(row)
      }
    }
    element.querySelector('.replacement h3')!.textContent = title
    element.querySelector('.replacement small')!.textContent =
      kind === 'support' ? 'Supporting parts' : kind === 'build' ? 'Upgrade Garage' : 'Selected upgrade'
    element.querySelector('.replacement .part-detail')!.textContent = detail
  }
}
