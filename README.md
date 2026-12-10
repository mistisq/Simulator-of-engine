# Simulator-of-engine

An interactive four-stroke engine simulator built with HTML5 Canvas, CSS, Vanilla JavaScript and Web Audio. It runs as static files with no dependencies or build step.

## Run

For local playback with audio, run `python3 -m http.server 8000` and open `http://localhost:8000`. For GitHub Pages, choose **Settings → Pages → Deploy from a branch** and select `main` and `/ (root)` after merging.

1. Choose an engine and select **Start engine**. In **N** (neutral), the engine revs freely. Select **1** and raise the throttle to move, then upshift as speed increases. Gearboxes range from five to eight speeds, depending on the engine. They each have their own gear ratios, final drive, and shift timing. The clutch engages automatically after each shift by default. It waits to engage a lower gear if road speed would push the engine past its rev limit.
2. Use **Brake** to slow the car at the wheels, including in neutral or with the ignition off. Braking takes priority over throttle.
3. Select **Sound off** to enable recorded engine audio. Sound starts muted.
4. Select **Car view** to switch between the engine cutaway and a side view of the moving car. Both views share the same controls. Each engine has its own illustrated car profile with animated wheels. The car moves with road speed, so revving in neutral leaves it stationary. A full-throttle launch can spin the driven tires when engine torque exceeds available grip. Smoke builds on the slipping axle only after its tires heat up.
5. Select **Slow motion** to run the simulation at 1/20 speed and see the stroke name above each cylinder in the cutaway. Browsers set to prefer reduced motion start in slow motion.

Changing engines stops the car, returns the gearbox to neutral, and resets the coolant temperature. The cutaway colors each cylinder's current stroke using the legend. The tachometer marks the selected engine's fuel-cut limit.

| Engine | Firing order | Fuel-cut RPM |
| --- | --- | ---: |
| Inline-3 | 1–2–3 | 6,600 |
| Inline-4 | 1–3–4–2 | 6,900 |
| Flat-4 boxer | 1–3–2–4 | 7,000 |
| Inline-5 | 1–2–4–5–3 | 7,100 |
| Inline-6 | 1–5–3–6–2–4 | 7,200 |
| 60° V6 | 1–2–3–4–5–6 | 6,800 |
| 90° cross-plane V8 | 1–8–7–2–6–5–4–3 | 6,500 |

Choose a cylinder pair in the Flat-4, V6, or V8 front cutaway to inspect its pistons and crankpins. The boxer uses opposing cylinders, the 60° V6 uses split crankpins, and the 90° cross-plane V8 uses four shared throws a quarter turn apart. Each car has its own recorded startup clip and running loop. Playback pitch and tone follow simulated RPM and load.

Open **Engine tuning** to try Stock, Sport naturally aspirated, Turbocharged, or Supercharged. Adjust induction, target boost, or throttle response to make a custom tune. Turbo boost builds with RPM and throttle. Supercharger boost responds more quickly and uses some crankshaft power. These settings are simulation estimates.

Air drag uses an estimated drag coefficient and frontal area for each car. It rises with the square of road speed and is shown in newtons.

The animation follows your display refresh rate and smooths motion between physics steps. Actual FPS depends on your display, browser, and device.

Telemetry shows crankshaft torque after internal friction and before drivetrain load. Negative torque on overrun shows engine braking. Horsepower is derived from torque and shaft speed. Coolant starts at 22 °C, warms with combustion, and cools with airflow and after shutdown.

High coolant temperature temporarily reduces power. Sustained overheating builds internal heat stress, which causes permanent engine wear faster under load and at high RPM. Switching off stops heat-related wear while the engine cools. Restarting while it is still hot can resume wear, and cooling restores only the temporary power loss.

## Engine model

`PHYSICS_CONFIG` in `js/engine.js` collects engine curves and inertia, gear ratios and final drive, clutch behavior, rev limits, and thermal thresholds. Its `traction` settings cover drivetrain splits, differentials, surface grip and temperature, tire compounds, and smoke thresholds. The simulator caps each elapsed update at 0.05 seconds and runs moving physics in smaller fixed steps.

Each engine has its own torque curve and rotational inertia. Power rises with RPM, peaks before redline, and falls as high-RPM torque drops. Rapid throttle changes briefly affect torque before the intake catches up. The limiter cuts combustion at redline. Sustained high RPM under heavy throttle builds stress and gradually reduces **Engine health**. Sustained heat also reduces available power and can cause damage. Brief revs and normal driving leave health unchanged. A failed engine stops starting. Switching engines resets its condition.

## Transmission setup

Choose RWD, FWD, or AWD to change which wheels are driven, how much force reaches the road, and how much power the drivetrain absorbs. Shorter gearing (a higher numerical ratio) increases wheel torque and reaches the rev limit at a lower road speed in the same gear. The gearbox readout shows that theoretical speed, which can differ from the speed the car can actually reach under drag.

Open **Transmission setup** to adjust final drive or edit the selected forward gear. Ratio edits stay with that engine for the current session. **Reset ratios** restores the current engine’s defaults. Choose **Manual pedal** to use the clutch slider. At 100% the engine is disconnected. Releasing the pedal toward 0% engages it. Dropping the clutch at low engine speed can stall it. The clutch readout shows engagement and the speed difference across the clutch in RPM.

## Tires and traction

Each tire has its own grip, slip, and temperature. Weight moves between axles under acceleration and braking and across the car while steering. Cornering and acceleration share available grip. **Road surface** includes dry, cold, dusty, smooth, and wet asphalt. The tire presets vary compound, width, and thermal mass.

An open differential sends equal torque to both wheels on an axle. A limited-slip differential can bias torque toward the tire with more grip and resist a difference in wheel speed. Enable **Wet strip under the left tires** to compare them on a mixed surface. AWD has an adjustable front torque share.

**Traction control** reduces throttle and applies a modeled brake intervention to spinning driven wheels. **Stability control (ESP)** counteracts excess yaw and adds a braking cost. Use **Steering** while moving and watch the signed **Yaw rate** in telemetry. **Center** straightens the wheels so yaw can settle. Smoke builds only where a driven tire is spinning and hot enough. Car view remains a side view of a simplified flat-road model.

## Source

- `js/engine.js` handles four-stroke timing, crankshaft dynamics, and coolant temperature.
- `js/tires.js` models combined grip, slip, tire heat, and smoke emission per tire.
- `js/differential.js` splits torque across each axle.
- `js/chassis.js` models steering, lateral slip, yaw, and stability control.
- `js/gearbox.js` models gear ratios, clutch engagement, wheel braking, and road speed.
- `js/renderer.js` draws the cutaway and stroke indicators.
- `js/car-renderer.js` draws the car, road, wheels, and brake lights.
- `js/audio.js` plays the recorded startup and running sounds.
- `js/app.js` connects the controls, telemetry, and simulation loop.


## Engine recording credits

The bundled MP3s are excerpts of real recordings. They were trimmed, filtered, level-matched, and encoded for the browser. Running clips were crossfaded at the loop join. The Flat-4, Inline-5, and V6 use substitute real ignition clips. Audio loads from the same site as the game.

| Car | Recordings | License |
| --- | --- | --- |
| Inline-3 | [Starting car engine (Volkswagen three-cylinder)](https://freesound.org/people/rodrigocswm/sounds/584878/) by rodrigocswm | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |
| Inline-4 | [Chevrolet Lacetti 1.4 start and stop](https://freesound.org/people/AlexanderChe/sounds/362944/) by AlexanderChe | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |
| Flat-4 | [Parked car ignition](https://freesound.org/people/Khensi/sounds/708649/) by Khensi and [1961 Volkswagen Beetle flat-four idle](https://freesound.org/people/klankbeeld/sounds/544344/) by klankbeeld | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) and [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), respectively |
| Inline-5 | [Volvo V50 ignition](https://freesound.org/people/Guran89/sounds/459367/) by Guran89 and [Volvo 850 T5 engine](https://commons.wikimedia.org/wiki/File:5_cylinder_engine_sound.ogg) by Jonas Tittmann | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) and [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/), respectively |
| Inline-6 | [Inline Six.wav](https://freesound.org/people/dudebrobrodude/sounds/466715/) by dudebrobrodude. The Jeep recording begins just after ignition and supplies both the startup sound and the running loop. | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |
| V6 | [Car engine ignition](https://freesound.org/people/Dan_AudioFile/sounds/592406/) by Dan_AudioFile and [Nissan VQ35HR engine](https://commons.wikimedia.org/wiki/File:NISSAN_VQ35HR_engine.ogg) by TTTNIS | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) and public domain, respectively |
| V8 | [Dodge RAM 1500 V8 starting and idling](https://freesound.org/people/sketchy.dog/sounds/760153/) by sketchy.dog | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
