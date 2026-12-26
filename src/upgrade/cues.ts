// Narration cue times are in playback seconds. Source is the original animation keyframe.
export const cues = [
  {
    start: 0,
    source: 0,
    seconds: 18,
    variants: [
      {
        id: 'baseline',
        kicker: 'Factory rating · SKY5510',
        title: 'Best Choice Products 12V Ride-On',
        text: 'The red SKY5510 is rated for 2.8 mph. Its stock 12V, 4.5 Ah battery stores 54 Wh of energy.',
        voice:
          "This is the Best Choice Products twelve volt ride-on truck, model S K Y five five one zero. It's rated for two point eight miles per hour. Its four and a half amp hour battery stores fifty four watt hours of energy.",
        seconds: 14.625,
      },
    ],
  },
  {
    start: 18,
    source: 1,
    seconds: 12,
    variants: [
      {
        id: 'overview',
        kicker: 'Your build · 24V conversion',
        title: 'Your selected upgrades',
        text: 'The goal is more speed and more torque at the rear wheels. Here’s how the parts you selected work together.',
        voice:
          "Here are the upgrade options you've selected. The goal is more speed and more torque at the rear wheels. Let's see how these parts work together.",
        seconds: 8.7,
      },
    ],
  },
  {
    start: 30,
    source: 2,
    seconds: 15,
    variants: [
      {
        id: 'driveChoice',
        kicker: 'Your build · 01 / 04',
        title: 'Why change the motors?',
        text: 'Each RS775 motor drives one rear wheel. Its gearbox trades motor speed for wheel torque. Gearing and load determine the result.',
        voice:
          'Each R S seven seven five motor drives one rear wheel. Its gearbox trades motor speed for torque at the wheel. How much speed and pulling power you gain depends on gearing and load.',
        seconds: 12.525,
      },
    ],
  },
  {
    start: 45,
    source: 3,
    seconds: 17,
    variants: [
      {
        id: 'lithiumOverview',
        kicker: 'Your build · 02 / 04',
        title: 'Why a 24V battery?',
        text: 'The new motors need 24V. Your 12 Ah lithium pack supplies that voltage and stores 288 Wh, over five times the stock energy.',
        voice:
          'The new motors run at twenty four volts, twice the stock voltage. Your lithium battery supplies those twenty four volts. It stores two hundred eighty eight watt hours, over five times the energy of the original pack.',
        seconds: 13.7,
      },
      {
        id: 'twinOverview',
        kicker: 'Your build · 02 / 04',
        title: 'Why two 12V batteries?',
        text: 'The new motors need 24V. Your kit pairs two 12V batteries in series so their voltages add up to 24V.',
        voice:
          'The new motors run at twenty four volts, twice the stock voltage. Your kit pairs two twelve volt batteries in series. That means their voltages add up, giving both motors a twenty four volt supply.',
        seconds: 12.85,
      },
    ],
  },
  {
    start: 62,
    source: 4,
    seconds: 15,
    variants: [
      {
        id: 'controlChoice',
        kicker: 'Your build · 03 / 04',
        title: 'Why a new controller?',
        text: 'The controller turns pedal and remote commands into power for both motors. It must handle 24V and the current both motors draw at startup.',
        voice:
          'The controller takes commands from the pedal and the parent remote, and regulates power to both motors. The replacement needs to handle twenty four volts and the current both motors draw at startup.',
        seconds: 11.775,
      },
    ],
  },
  {
    start: 77,
    source: 5,
    seconds: 13,
    variants: [
      {
        id: 'supportFilm',
        kicker: 'Supporting hardware · 04 / 04',
        title: 'What stays at 12V?',
        text: 'The fuse protects the wiring. A separate 12V supply keeps the original steering, lights and audio at their operating voltage.',
        voice:
          'The fuse protects the wiring. The steering, lights, and audio are twelve volt systems, so they need a separate twelve volt supply. Now let’s look at the swap.',
        seconds: 10.25,
      },
    ],
  },
  {
    start: 90,
    source: 6,
    seconds: 9,
    variants: [
      {
        id: 'seatFilm',
        kicker: 'Access · 01',
        title: 'Lift the seat',
        text: 'The seat lifts away to reveal the 12V battery, controller and wiring harness.',
        voice:
          'The seat lifts away to reveal the twelve volt battery, the controller, and the wiring harness.',
        seconds: 6.125,
      },
    ],
  },
  {
    start: 99,
    source: 9.4,
    seconds: 9,
    variants: [
      {
        id: 'isolateFilm',
        kicker: 'Disconnect · 02',
        title: 'Isolate the 12V pack',
        text: 'The red plug connects the battery to the controller. Separating it disconnects the stock power supply.',
        voice:
          'The red plug connects the battery to the controller. Separating it disconnects the stock power supply.',
        seconds: 6.45,
      },
    ],
  },
  {
    start: 108,
    source: 13,
    seconds: 10,
    variants: [
      {
        id: 'removeFilm',
        kicker: 'Removal · 03',
        title: 'Remove the stock battery',
        text: 'The original battery lifts out of the tray. The controller stays in place while we move to the rear axle.',
        voice:
          'The original battery lifts out of the tray. The controller stays in place while we move to the rear axle.',
        seconds: 6.7,
      },
    ],
  },
  {
    start: 118,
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
    start: 127,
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
    start: 136,
    source: 26,
    seconds: 13,
    variants: [
      {
        id: 'motorsFilm',
        kicker: 'Rear drive · Motor pair',
        title: 'RS775 × FY750',
        text: 'The RS775 motors are rated at 280 W each. The FY750 gearboxes reduce motor speed in four stages.',
        voice:
          'Each R S seven seven five motor is rated at two hundred eighty watts. The F Y seven fifty gearboxes reduce motor speed in four stages.',
        seconds: 10.45,
      },
    ],
  },
  {
    start: 149,
    source: 30.5,
    seconds: 10,
    variants: [
      {
        id: 'fitFilm',
        kicker: 'Rear drive · 06',
        title: 'Align the new drives',
        text: 'The two gearboxes line up with the rear axle. The motors face inward, and the output hubs face the wheels.',
        voice:
          'The two gearboxes line up with the rear axle. The motors face inward, and the output hubs face the wheels.',
        seconds: 6.95,
      },
    ],
  },
  {
    start: 159,
    source: 35,
    seconds: 10,
    variants: [
      {
        id: 'receiverFilm',
        kicker: 'Removal · 07',
        title: 'Unplug the stock receiver',
        text: 'Under the seat, the wiring harness separates from the stock controller. The board lifts out, making room for its replacement.',
        voice:
          'Under the seat, the wiring harness separates from the stock controller. The board lifts out, making room for its replacement.',
        seconds: 7.525,
      },
    ],
  },
  {
    start: 169,
    source: 38,
    seconds: 10,
    variants: [
      {
        id: 'remoteFilm',
        kicker: '96033 · Receiver',
        title: 'HY2005RX-24V/40A',
        text: 'The receiver reads commands from the pedal and the parent remote. It regulates power to the two drive motors.',
        voice:
          'The receiver reads commands from the pedal and the parent remote. It regulates power to the two drive motors.',
        seconds: 6.875,
      },
    ],
  },
  {
    start: 179,
    source: 41.5,
    seconds: 11,
    variants: [
      {
        id: 'boardFilm',
        kicker: 'Controller · 08',
        title: 'Position the receiver',
        text: 'The 24V controller moves into the bay beside the battery tray. Its two drive outputs serve the left and right motors.',
        voice:
          'The twenty four volt controller moves into the bay beside the battery tray. Its two drive outputs serve the left and right motors.',
        seconds: 8.175,
      },
    ],
  },
  {
    start: 190,
    source: 44,
    seconds: 13,
    variants: [
      {
        id: 'lithiumFilm',
        kicker: '80042 · Option A',
        title: '24V lithium · 12 Ah',
        text: 'The 12 Ah lithium pack stores 288 Wh. Its blue connector carries power to the truck, and a separate jack accepts the charger.',
        voice:
          'The twelve amp hour lithium pack stores two hundred eighty eight watt hours. Its blue connector carries power to the truck, and a separate jack accepts the charger.',
        seconds: 10.425,
      },
      {
        id: 'bundleFilm',
        kicker: '13882 · Option B',
        title: 'Twin 12V battery kit',
        text: 'Two 12V batteries share a single power connector. The kit includes a 24V charger for the pair.',
        voice:
          'Two twelve volt batteries share a single power connector. The kit includes a twenty four volt charger for the pair.',
        seconds: 7.6,
      },
    ],
  },
  {
    start: 203,
    source: 49,
    seconds: 15,
    variants: [
      {
        id: 'lithiumFitFilm',
        kicker: 'Trial fit · 09',
        title: 'Battery bay clearance',
        text: 'The lithium case measures 216 × 107 × 114 mm. In this model, it stands 23 mm taller than the original seat gap.',
        voice:
          'The lithium case measures two hundred sixteen by one hundred seven by one hundred fourteen millimeters. In this model, it stands twenty three millimeters taller than the original seat gap.',
        seconds: 11.75,
      },
      {
        id: 'bundleFitFilm',
        kicker: 'Trial fit · 09',
        title: 'Battery bay clearance',
        text: 'The twin pack measures 152 × 152 × 95 mm. In this model, it stands 4 mm taller than the original seat gap.',
        voice:
          'The twin pack measures one hundred fifty two by one hundred fifty two by ninety five millimeters. In this model, it stands four millimeters taller than the original seat gap.',
        seconds: 11.15,
      },
    ],
  },
  {
    start: 218,
    source: 53,
    seconds: 11,
    variants: [
      {
        id: 'fuseFilm',
        kicker: 'Protection · 10',
        title: 'Protect the positive lead',
        text: 'The inline fuse sits close to the positive battery terminal. Excessive current opens the fuse and interrupts power to the circuit.',
        voice:
          'The inline fuse sits close to the positive battery terminal. Excessive current opens the fuse and interrupts power to the circuit.',
        seconds: 8.525,
      },
    ],
  },
  {
    start: 229,
    source: 56.4,
    seconds: 10,
    variants: [
      {
        id: 'auxFilm',
        kicker: 'Control interface · 11',
        title: 'Keep the 12V loads separate',
        text: 'The blue paths lead to the drive motors. The green path marks the supply interface for the truck’s 12V accessories.',
        voice:
          'The blue paths lead to the drive motors. The green path marks the supply interface for the truck’s twelve volt accessories.',
        seconds: 7.575,
      },
    ],
  },
  {
    start: 239,
    source: 61,
    seconds: 11,
    variants: [
      {
        id: 'returnFilm',
        kicker: 'Assembly · 12',
        title: 'Return the axle, wheels and seat',
        text: 'The axle slides back through both gearboxes. The wheels return to the hubs, and the seat sits higher to clear the new battery.',
        voice:
          'The axle slides back through both gearboxes. The wheels return to the hubs, and the seat sits higher to clear the new battery.',
        seconds: 7.975,
      },
    ],
  },
  {
    start: 250,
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
