# Simulator-of-engine

An interactive four-stroke engine simulator built with HTML5 Canvas, CSS, Vanilla JavaScript and Web Audio. It runs as static files with no dependencies or build step.

## Run

Open `index.html` in a modern browser. For GitHub Pages, choose **Settings → Pages → Deploy from a branch** and select `main` and `/ (root)` after merging.

1. Choose an engine and select **Start engine**. In **N** (neutral), the engine revs freely. Select **1** and raise the throttle to move, then upshift as speed increases. The Inline-3, Inline-4, Inline-6, and V8 use 5-, 6-, 7-, and 8-speed gearboxes respectively. They each have their own gear ratios, final drive, and shift timing. The clutch engages automatically after each shift. It waits to engage a lower gear if road speed would push the engine past its rev limit.
2. Use **Brake** to slow the car at the wheels, including in neutral or with the ignition off. Braking takes priority over throttle.
3. Select **Sound off** to enable synthesized audio. Sound starts muted.
4. Select **Car view** to switch between the engine cutaway and a side view of the moving car. Both views share the same controls. Each engine has its own illustrated car profile with animated wheels. The car moves with road speed, so revving in neutral leaves it stationary. A full-throttle launch can spin the driven tires when engine torque exceeds available grip. Smoke builds on the slipping axle only after its tires heat up.
5. Select **Slow motion** to run the simulation at 1/20 speed and see the stroke name above each cylinder in the cutaway. Browsers set to prefer reduced motion start in slow motion.

Changing engines stops the car, returns the gearbox to neutral, and resets the coolant temperature. The cutaway colors each cylinder's current stroke using the legend. The tachometer marks the selected engine's fuel-cut limit.

| Engine | Firing order | Fuel-cut RPM |
| --- | --- | ---: |
| Inline-3 | 1–2–3 | 6,600 |
| Inline-4 | 1–3–4–2 | 6,900 |
| Inline-6 | 1–5–3–6–2–4 | 7,200 |
| 90° cross-plane V8 | 1–8–7–2–6–5–4–3 | 6,500 |

The V8 front cutaway shows both banks at 90°. Select a crankpin to inspect its two cylinders while the crankshaft diagram shows all four throws a quarter turn apart. Its synthesized exhaust follows the firing sequence of each bank. The geometry and sound are illustrative.

Open **Engine tuning** to try Stock, Sport naturally aspirated, Turbocharged, or Supercharged. Adjust induction, target boost, or throttle response to make a custom tune. Turbo boost builds with RPM and throttle. Supercharger boost responds more quickly and uses some crankshaft power. These settings are simulation estimates.

Air drag uses an estimated drag coefficient and frontal area for each car. It rises with the square of road speed and is shown in newtons.

The animation follows your display refresh rate and smooths motion between physics steps. Actual FPS depends on your display, browser, and device.

Telemetry shows crankshaft torque after internal friction and before drivetrain load. Horsepower is derived from torque and shaft speed. Coolant starts at 22 °C, warms with combustion, and cools with airflow and after shutdown.

## Transmission setup

Choose RWD, FWD, or AWD to change which wheels are driven, how much force reaches the road, and how much power the drivetrain absorbs. Shorter gearing (a higher numerical ratio) increases wheel torque and reaches the rev limit at a lower road speed in the same gear. The gearbox readout shows that theoretical speed, which can differ from the speed the car can actually reach under drag.

Open **Transmission setup** to adjust final drive or edit the selected forward gear. Ratio edits stay with that engine for the current session. **Reset ratios** restores the current engine’s defaults.

## Tires and traction

The simulator estimates front and rear grip separately. Acceleration loads the rear axle and unloads the front. RWD sends torque to the rear, FWD sends it to the front, and AWD distributes it according to the adjustable front torque share. On a high-grip surface a launch can come away cleanly. With enough torque and low grip, both AWD axles can spin and smoke.

**Tires and traction** lets you change surface, tire width and compound (as presets), and traction control. Traction control reduces throttle and applies a modeled brake intervention on a spinning driven axle. Tire heat rises with slip speed and contact force. It cools toward the surface temperature, and smoke density follows accumulated heat and friction power. This is a simplified straight-line model.

## Source

- `js/engine.js` handles four-stroke timing, crankshaft dynamics, and coolant temperature.
- `js/tires.js` models per-axle grip, tire heat, and smoke emission.
- `js/gearbox.js` models gear ratios, clutch engagement, wheel braking, and road speed.
- `js/renderer.js` draws the cutaway and stroke indicators.
- `js/car-renderer.js` draws the car, road, wheels, and brake lights.
- `js/audio.js` generates starter and intake sounds and varies the exhaust pulses across firing cycles.
- `js/app.js` connects the controls, telemetry, and simulation loop.
