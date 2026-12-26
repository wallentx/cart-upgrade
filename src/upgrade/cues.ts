// Narration cue times are in playback seconds. Source is the original animation keyframe.
export const cues = [
  {
    start: 0,
    source: 0,
    seconds: 11,
    variants: [
      {
        id: 'stock',
        kicker: 'Factory baseline',
        title: 'Stock 12V run',
        text: 'Best Choice Products rates this 12V truck at 2.8 mph. Watch the wheels as the truck slows to a stop.',
        voice:
          'Best Choice Products rates this twelve volt truck at two point eight miles per hour. Watch the wheels as the truck slows to a stop.',
        seconds: 7.925,
      },
    ],
  },
  {
    start: 11,
    source: 6,
    seconds: 10,
    variants: [
      {
        id: 'seat',
        kicker: 'Access · 01',
        title: 'Lift the seat',
        text: 'Lifting the seat reveals the original battery, controller and wiring harness. Their positions are approximate.',
        voice:
          'Lifting the seat reveals the original battery, controller and wiring harness. Their positions are approximate.',
        seconds: 7.3,
      },
    ],
  },
  {
    start: 21,
    source: 9.4,
    seconds: 9,
    variants: [
      {
        id: 'isolate',
        kicker: 'Disconnect · 02',
        title: 'Isolate the 12V pack',
        text: 'Watch the red connector separate. The manual shows this plug, but the cable route is an estimate.',
        voice:
          'Watch the red connector separate. The manual shows this plug, but the cable route is an estimate.',
        seconds: 6.375,
      },
    ],
  },
  {
    start: 30,
    source: 13,
    seconds: 10,
    variants: [
      {
        id: 'remove',
        kicker: 'Removal · 03',
        title: 'Remove the stock battery',
        text: 'The original pack stores 54 watt-hours. Check the actual tray, restraint and space under the seat.',
        voice:
          'The original pack stores fifty four watt hours. Check the actual tray, restraint and space under the seat.',
        seconds: 6.9,
      },
    ],
  },
  {
    start: 40,
    source: 18,
    seconds: 9,
    variants: [
      {
        id: 'wheels',
        kicker: 'Rear drive · 04',
        title: 'Release the rear wheels',
        text: 'With the rear wheels out of the way, you can see both drive hubs. The motor leads separate from the harness.',
        voice:
          'With the rear wheels out of the way, you can see both drive hubs. The motor leads separate from the harness.',
        seconds: 6.375,
      },
    ],
  },
  {
    start: 49,
    source: 20.8,
    seconds: 9,
    variants: [
      {
        id: 'axle',
        kicker: 'Removal · 05',
        title: 'Withdraw the axle',
        text: 'The axle slides out. Both gearboxes leave the carrier, exposing the original mounting points.',
        voice:
          'The axle slides out. Both gearboxes leave the carrier, exposing the original mounting points.',
        seconds: 6.5,
      },
    ],
  },
  {
    start: 58,
    source: 26,
    seconds: 15,
    variants: [
      {
        id: 'motors',
        kicker: '80088 · Two required',
        title: 'RS775 × FY750',
        text: 'Each motor is advertised at 280 W and 25,000 RPM. The gearbox has four stages and an 18 mm bore. Verify the kit quantity.',
        voice:
          'Each motor is advertised at two hundred and eighty watts and twenty five thousand R P M. The gearbox has four stages and an eighteen millimeter bore. Verify the kit quantity.',
        seconds: 11.975,
      },
    ],
  },
  {
    start: 73,
    source: 30.5,
    seconds: 10,
    variants: [
      {
        id: 'fit',
        kicker: 'Trial fit · 06',
        title: 'Align the new drives',
        text: 'This is a trial fit. Check the axle diameter, wheel couplers, carrier and clearance around both motors.',
        voice:
          'This is a trial fit. Check the axle diameter, wheel couplers, carrier and clearance around both motors.',
        seconds: 7.15,
      },
    ],
  },
  {
    start: 83,
    source: 35,
    seconds: 9,
    variants: [
      {
        id: 'receiver',
        kicker: 'Removal · 07',
        title: 'Unplug the stock receiver',
        text: 'The original controller and its wiring lift away. We still need to check whether the new connectors match.',
        voice:
          'The original controller and its wiring lift away. We still need to check whether the new connectors match.',
        seconds: 6.525,
      },
    ],
  },
  {
    start: 92,
    source: 38,
    seconds: 12,
    variants: [
      {
        id: 'remote',
        kicker: '96033 · Receiver',
        title: 'HY2005RX-24V/40A',
        text: 'The RM version differs. Confirm remote pairing, soft start, emergency stop and steering voltage. This handset is illustrative.',
        voice:
          'The R M version differs. Confirm remote pairing, soft start, emergency stop, and steering voltage. This handset is illustrative.',
        seconds: 9.275,
      },
    ],
  },
  {
    start: 104,
    source: 41.5,
    seconds: 11,
    variants: [
      {
        id: 'board',
        kicker: 'Trial fit · 08',
        title: 'Position the receiver',
        text: 'The board lists 40 A as a maximum. Verify that it can handle both motors at startup and under sustained load.',
        voice:
          'The board lists forty amps as a maximum. Verify that it can handle both motors at startup and under sustained load.',
        seconds: 7.65,
      },
    ],
  },
  {
    start: 115,
    source: 44,
    seconds: 13,
    variants: [
      {
        id: 'lithium',
        kicker: '80042 · Option A',
        title: '24V lithium · 12 Ah',
        text: 'The seller shows a 29.4V, 2A charger and an Anderson-style plug. Verify the surge limit of the 30A battery management system.',
        voice:
          'The seller shows a twenty nine point four volt, two amp charger and an Anderson style plug. Verify the surge limit of the thirty amp battery management system.',
        seconds: 10.35,
      },
      {
        id: 'bundle',
        kicker: '13882 · Option B',
        title: 'Twin 12V battery kit',
        text: 'This kit includes two 12V batteries, a Power Wheels style plug and a charger. Capacity and chemistry are unconfirmed.',
        voice:
          'This kit includes two twelve volt batteries, a Power Wheels style plug and a charger. Capacity and chemistry are unconfirmed.',
        seconds: 8.425,
      },
    ],
  },
  {
    start: 128,
    source: 49,
    seconds: 16,
    variants: [
      {
        id: 'lithiumFit',
        kicker: 'Trial fit · 09',
        title: 'Check the battery bay',
        text: 'The 216 × 107 × 114 mm case exceeds the modeled seat gap by 23 mm before the handle or leads. Measure the real truck.',
        voice:
          'The case measures two hundred sixteen by one hundred seven by one hundred fourteen millimeters. It exceeds the modeled seat gap by twenty three millimeters, before the handle or leads. Measure the real truck.',
        seconds: 13.175,
      },
      {
        id: 'bundleFit',
        kicker: 'Trial fit · 09',
        title: 'Check the battery bay',
        text: 'The 152 × 152 × 95 mm pack exceeds the modeled seat gap by 4 mm before the leads. Measure the real truck.',
        voice:
          'The pack measures one hundred fifty two by one hundred fifty two by ninety five millimeters. It exceeds the modeled seat gap by four millimeters, before the leads. Measure the real truck.',
        seconds: 11.8,
      },
    ],
  },
  {
    start: 144,
    source: 53,
    seconds: 11,
    variants: [
      {
        id: 'fuse',
        kicker: 'Protection · 10',
        title: 'Protect the positive lead',
        text: 'The fuse holder is illustrative. Fuse selection depends on the actual wiring, connectors and verified current profile.',
        voice:
          'The fuse holder is illustrative. Fuse selection depends on the actual wiring, connectors and verified current profile.',
        seconds: 8.15,
      },
    ],
  },
  {
    start: 155,
    source: 56.4,
    seconds: 12,
    variants: [
      {
        id: 'aux',
        kicker: 'Control interface · 11',
        title: 'Keep the 12V loads separate',
        text: 'Steering, lights and audio need compatible supplies and controls. The diagram shows their roles, without specifying pin connections.',
        voice:
          'Steering, lights and audio need compatible supplies and controls. The diagram shows their roles, without specifying pin connections.',
        seconds: 9.175,
      },
    ],
  },
  {
    start: 167,
    source: 61,
    seconds: 11,
    variants: [
      {
        id: 'return',
        kicker: 'Assembly · 12',
        title: 'Return the axle, wheels and seat',
        text: 'The raised seat illustrates the clearance issue. Mounts, restraints, braking and the parent override still need verification.',
        voice:
          'The raised seat illustrates the clearance issue. Mounts, restraints, braking and the parent override still need verification.',
        seconds: 8.075,
      },
    ],
  },
  {
    start: 178,
    source: 66,
    seconds: 14,
    variants: [
      {
        id: 'drive',
        kicker: 'Simulation · Editable example',
        title: '24V concept run',
        text: 'Compare the simulation with the stock 2.8 mph. Torque and acceleration are launch estimates. Open Estimates to try different inputs.',
        voice:
          'Compare the simulation with the stock two point eight miles per hour. Torque and acceleration are launch estimates. Open Estimates to try different inputs.',
        seconds: 10.05,
      },
    ],
  },
]
