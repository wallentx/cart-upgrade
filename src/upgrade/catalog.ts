import type { Pack } from './scenario.ts'
export const products = [
  {
    id: '80088',
    category: '01   /   Rear drive',
    title: 'RS775 × FY750',
    short: 'Twin motors',
    specs: ['24V', '280 W each', '18 mm bore'],
    price: null as number | null,
    note: 'Two matching drives required. Confirm kit quantity, housing, axle and coupler fit. Adjust the kit count to match the seller’s package.',
    url: 'https://www.magiccars.com/products/24v-rs775-fy750-280w-motor-gearbox-upgrade-kit-for-power-wheels-ride-on-car-80088',
  },
  {
    id: '96033',
    category: '02   /   Control',
    title: 'HY2005RX',
    short: 'Receiver',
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
    specs: ['24V', 'Charger', 'Ah unknown'],
    price: 31999,
    note: 'Two batteries and a charger. The pack exceeds the modeled seat gap by 4 mm. Verify capacity, chemistry and connectors.',
    url: 'https://www.magiccars.com/products/transform-your-ride-on-car-24v-battery-and-charger-upgrade-kit-for-power-wheels',
  },
] as const

export function buildPrice(pack: Pack, kits: number, quote: number | null = null) {
  let total = 0,
    missing = 0
  for (const item of products) {
    if (item.id === '13882' || item.id === '80042') {
      if (pack !== item.id) continue
    }
    const amount = item.id === '80088' ? (quote ?? item.price) : item.price
    if (amount === null) {
      missing++
      continue
    }
    total += amount * (item.id === '80088' ? kits : 1)
  }
  return { total, missing }
}
export const dollars = (cents: number) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(cents / 100)
