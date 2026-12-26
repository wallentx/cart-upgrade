# Cart Upgrade

[Open the live viewer](https://wallentx.github.io/cart-upgrade/) or open **ride-on.html** after building. WebGPU is preferred, with automatic WebGL 2 fallback. The badge beside the truck name shows the renderer. Add **?renderer=webgl** to test the fallback. The standalone file works offline. **ride-on.glb** contains the assembled vehicle with 62 named groups and standard glTF materials.

## Play the 24V concept

Open **Upgrade Garage** to rotate parts, compare listed prices and switch battery options. Click the arrow beside a part to open its seller listing. The subtotal excludes unpriced items, shipping, tax and extra hardware. Prices are snapshots, so verify the kit quantity and current price before ordering.

Choose **Play upgrade** for the 3 minute 12 second narrated conversion. **Back** returns to the garage and then to the original truck view. Pause to orbit or zoom, drag the timeline, or jump to one of ten chapters. Switch between the lithium pack and the twin 12V kit at any point. **Estimates** pauses playback and shows editable inputs, sources and unresolved compatibility checks. Close the film to restore the stock inspection view.

The narration uses prerecorded [Kokoro](https://huggingface.co/spaces/yakhyo/kokoro-onnx) audio. No live speech service is required. If autoplay is blocked, use the voice button. Download the selected transcript from the document icon. The MP3s, plain transcripts and WebVTT files are in **media/**. Crossfades honor reduced-motion settings.

Use **?garage=1** for the build sheet. For a presentation, append **?upgrade=1** to the viewer URL or **?upgrade=1&pack=13882** to start with the twin battery kit. The standalone HTML includes both options. **upgrade-parts.glb** is a separate 3D parts tray. Both batteries and chargers are shown as alternatives. The stock viewer's export button continues to save only the original truck.

### Evidence and limits

- [BCP's stock listing](https://bestchoiceproducts.com/products/12v-kids-ride-on-truck-car-w-parent-remote-control-spring-suspension) provides the 2.8 mph top speed, 12V 4.5 Ah pack, 8–12 hour normal charge time and 1–2 hour runtime. Braking is animated.
- [FY750 reference](https://www.magiccars.com/cdn/shop/files/24v-rs775-fy750-280w-motor-gearbox-upgrade-kit-for-power-wheels-ride-on-car-80088-magiccars-4.jpg) and [output face](https://www.magiccars.com/cdn/shop/files/24v-rs775-fy750-280w-motor-gearbox-upgrade-kit-for-power-wheels-ride-on-car-80088-magiccars-3.jpg) have conflicting length labels. The model uses a roughly 197 × 118 mm shell, an 18 mm bore and a 44.3 mm motor. Two assemblies are shown. Package count, carrier, axle and wheel interfaces are unverified.
- [HY2005RX reference](https://www.magiccars.com/cdn/shop/files/24v-40a-mainboard-receiver-for-kids-powered-ride-on-car-controller-control-box-96033-magiccars-2.jpg) distinguishes the 24V/40A and RM boards. Board dimensions and handset are illustrative. [Kit 25-192793](https://www.magiccars.com/products/complete-24v-ride-on-car-modification-kit-diy-wires-switch-remote-control-15834) advertises a remote and slow start but lacks verified motor current and steering specifications.
- The [lithium pack image](https://www.magiccars.com/cdn/shop/files/24-volt-12ah-kids-ride-on-cars-toys-replacement-battery-for-24volt-utvs-80042-magiccars-1.jpg) gives a 30 A BMS, 29.4V 2A charger and 8.5 × 4.2 × 4.5 inch case. The [13882 kit](https://www.magiccars.com/products/transform-your-ride-on-car-24v-battery-and-charger-upgrade-kit-for-power-wheels) gives a 6 × 6 × 3.75 inch envelope and five-hour charging guidance. The estimated tray-to-seat gap is 91 mm. Both cases exceed it before leads and restraints. The animation raises the seat for illustration only.
- **No verified conversion or safe operating speed is established.** The 30 A BMS and 40 A controller labels alone do not establish a mismatch or a match. Actual motor draw, battery surge duration, controller limits, retained 12V loads, fuse, steering, remote stop, structure and braking need independent verification. No pinout or fuse rating is provided. Animated leads, holder and auxiliary interface are conceptual.

### Scenario model

The example uses assumed 14,000 loaded motor RPM, 100:1 gearing, a 276 mm wheel, 0.105 Nm launch torque per motor, 70% gearbox efficiency, 32 kg total mass, and 0.04 rolling resistance. The torque is combined at the wheels. The speed limit is kinematic. The initial force model gives acceleration which tapers exponentially toward that speed. Battery time assumes 80% usable nominal energy and 150 W average draw. Charge time for the lithium option is an ideal lower bound before taper. The bundle requires a confirmed amp-hour input for runtime. These independent assumptions do not validate motor curves, current, traction or thermal limits.

## Inspect the truck

1. Drag to orbit. Pinch or scroll to zoom. Right-drag or use two fingers to pan.
2. Use **Model**, **Components**, or **Wireframe**. The 1, 2, and 3 keys switch views.
3. Click a part to highlight it. In Components, use the system filters or pick one item from **All parts**. Escape clears the selection.
4. Drag **Explode** to separate assemblies. **Cover angle** in Wireframe restores the low front view from the manual. The circular arrow resets the camera and assembly.
5. **Export GLB** saves a clean, assembled model even during an exploded or see-through inspection.

## Inspect the drive and wiring

- **Components → Drive → Rear drive** frames the underside. The carrier has two side braces, a crossbar, pivot mounts and bolted feet. Separate motor cans sit inboard of the two cases. Splined outputs face the wheels.
- **Components → Interior → Footwell** hides the seat and exposes the raised toe of the pedal, column sockets and steering tie rod.
- **Components → Power** shows the cable routes. Select a run to isolate its two ends or choose **Manual connections only**. The 17 modeled runs represent connections and bundles, not a count of individual conductors. The endpoints move with their parts in the exploded view.
- Select a device from **All parts** to see its attached leads. Reset restores the assembled view.

### Reference limits

**This is a visual wiring model. Do not use it as a pinout or service diagram.** Colors distinguish routes on screen. Cable lengths, colors, individual conductors and paths are estimates. The supplied manual shows the wheel-to-mount connection in step 6 and the battery plug in step 8. Those are the two connector assemblies in the manual filter. The rest of the electrical links are inferred, including the controller ports, motor wiring, steering actuator, media and lamp harness. No powered connection is assumed for the decorative rear frame lamps.

The [manufacturer’s product gallery](https://bestchoiceproducts.com/products/12v-kids-ride-on-truck-car-w-parent-remote-control-spring-suspension?variant=42477365264570) shows the right-side pedal, wheel angle and dashboard layout on a sibling color variant. The [Impact Battery reference](https://www.youtube.com/watch?v=IfCOA_ecn30) provided additional under-seat views. Neither establishes the exact revision or wiring of the pictured red truck. Rear drive dimensions are proportional estimates from assembly steps 1 and 2.

## Scope

The red body, black five-spoke wheels, slotted hood, door rails and cockpit follow the supplied screenshot. The front guard, grid, axle layout and seating follow the Best Choice Products 12V Ride-On manual, version 5, pages 1 and 6–14. The detached remote and wall charger are outside the vehicle assembly.

This is a visual reconstruction. Dimensions, hidden mounts, chassis crossmembers, controls, battery, wiring paths, drive internals and some finishes are approximations. Use measurements from the real vehicle for fabrication or electrical work. The model is about 1.11 m long, 0.74 m wide and 0.68 m high. It uses +Y up and +Z forward. The manual view draws visible depth and normal boundaries in white over the cover's red background.

## Develop

Use Node 22.18+ and npm. Dependencies are pinned in package-lock.json.

```sh
npm ci
npm run dev
```

The viewer binds to 127.0.0.1 on port 5173. Set PORT to choose a different port. Refresh after edits.

```sh
npm run build
npm test
```

The build type-checks the source and writes the web bundle in dist/, the offline viewer and both GLBs. The tests reload the GLB, compare dimensions and part names, check geometry and verify reversible separation. Run npm run export to regenerate both GLBs.

- src/model.ts contains the truck factory, dimensions, per-part explosion offsets and materials.
- src/drive.ts defines the rear drive, pedal and steering mounts. src/electrical.ts defines endpoint parts, cable paths and reference information.
- src/geometry.ts builds the shapes and combines fixed fittings by material inside each part.
- src/main.ts handles inspection, scene lighting, controls and selection.
- src/diagram.ts draws the hidden-line view. src/export.ts creates the binary glTF.

## Publishing

The Pages workflow builds and tests pushes and pull requests targeting main. Chrome checks the site at its project subpath, including the garage, battery options, narration, chapter jumps, wireframe and return navigation. Only a successful main build can publish dist/ via GitHub Pages. The workflow also supports a manual deployment from main.

Run **npm run build** before **npm test**. To run the Chrome test locally, serve the built site at **http://127.0.0.1:4173/cart-upgrade/** and run **npm run test:browser**. The workflow shows the staging commands.
