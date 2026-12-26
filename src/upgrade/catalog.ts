import type { Pack } from './scenario.ts'
export const products = [
  {
    id: '80088',
    category: '01   /   Rear drive',
    title: 'RS775 × FY750',
    short: 'Twin motors',
    purpose: 'One motor drives each rear wheel. The gearbox trades speed for torque at the wheel.',
    specs: ['24V', '280 W each', '18 mm bore'],
    price: 8561, // Quoted for both drives together.
    note: 'The quoted price covers both drives. Enter a custom quote to compare two singles. Confirm axle and coupler fit before ordering.',
    url: 'https://www.magiccars.com/products/24v-rs775-fy750-280w-motor-gearbox-upgrade-kit-for-power-wheels-ride-on-car-80088',
  },
  {
    id: '96033',
    category: '02   /   Control',
    title: 'HY2005RX',
    short: 'Receiver',
    purpose: 'The controller regulates power to both motors in response to the pedal and the parent remote.',
    specs: ['24V', '40 A max', 'Remote unverified'],
    price: 7873,
    note: 'Receiver price only. The handset is illustrative. Verify pairing, current limits and steering voltage. The RM version differs.',
    url: 'https://www.magiccars.com/products/24v-40a-mainboard-receiver-for-kids-powered-ride-on-car-controller-control-box-96033',
  },
  {
    id: '80042',
    category: '03   /   Battery A',
    title: 'Lithium pack',
    short: '12 Ah lithium',
    purpose: 'One pack supplies the 24V motors and stores 288 Wh, compared with 54 Wh in the stock truck.',
    specs: ['24V', '288 Wh', '30 A BMS'],
    price: 20997,
    note: 'Includes a charger in the seller photo. The case exceeds the modeled seat gap by 23 mm. Check surge limits and clearance.',
    url: 'https://www.magiccars.com/products/24-volt-12ah-kids-ride-on-cars-toys-replacement-battery-for-24volt-utvs-80042',
  },
  {
    id: '13882',
    category: '04   /   Battery B',
    title: 'Twin 12V kit',
    short: 'Twin 12V kit',
    purpose: 'Two 12V blocks in series supply the same 24V the motors need, in a shorter package.',
    specs: ['24V', 'Charger', 'Ah unknown'],
    price: 31999,
    note: 'Two batteries and a charger. The pack exceeds the modeled seat gap by 4 mm. Verify capacity, chemistry and connectors.',
    url: 'https://www.magiccars.com/products/transform-your-ride-on-car-24v-battery-and-charger-upgrade-kit-for-power-wheels',
  },
] as const

export type BuildOrder = { kits: number; quote: number | null }
export function selection(pack: Pack, order: BuildOrder) {
  const [drive, control, lithium, twin] = products
  const battery = pack === lithium.id ? lithium : twin
  return [
    { name: drive.title, price: order.quote === null ? drive.price : order.kits * order.quote },
    { name: battery.short, price: battery.price },
    { name: control.title + ' receiver', price: control.price },
  ]
}
export function buildPrice(pack: Pack, kits = 1, quote: number | null = null) {
  return selection(pack, { kits, quote }).reduce((total, item) => total + item.price, 0)
}
export const dollars = (cents: number) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(cents / 100)
