# Simulator-of-engine

An interactive four-stroke Inline-4 simulator built with HTML5 Canvas, CSS, Vanilla JavaScript and Web Audio. It runs as static files with no dependencies or build step.

## Run

Open `index.html` in a modern browser. For GitHub Pages, choose **Settings → Pages → Deploy from a branch** and select `main` and `/ (root)` after merging.

1. Select **Start engine**. In **N** (neutral), the engine revs freely. Select **1** and raise the throttle to move, then select **2–5** as speed increases. The clutch engages automatically after each shift.
2. Increase **Brake load** to absorb torque at the crankshaft. A heavy load at low RPM can stall the engine. Reduce the load and start again.
3. Select **Sound off** to enable synthesized audio. Sound starts muted.

The cutaway labels each cylinder and colors its current stroke. The firing order is **1–3–4–2**, and the fuel cut starts at **6,900 RPM**. The telemetry shows crankshaft torque after internal friction and before brake or drivetrain load. Horsepower is derived from torque and shaft speed. Coolant starts at 22 °C, warms with combustion, and cools with airflow and after shutdown.

The simplified model uses slider-crank geometry, a representative torque curve, rotational inertia, idle control, a five-speed gearbox, and road resistance.

## Source

- `js/engine.js` handles four-stroke timing, crankshaft dynamics, and coolant temperature.
- `js/gearbox.js` models gear ratios, clutch engagement, and road speed.
- `js/renderer.js` draws the cutaway and stroke indicators.
- `js/audio.js` synthesizes exhaust sound from the firing frequency.
- `js/app.js` connects the controls, telemetry, and simulation loop.
