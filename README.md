# Simulator-of-engine

An interactive four-stroke engine simulator built with HTML5 Canvas, CSS, Vanilla JavaScript and Web Audio. It runs as static files with no dependencies or build step.

## Run

Open `index.html` directly in a modern browser. For GitHub Pages, choose **Settings → Pages → Deploy from a branch**, then select `main` and `/ (root)` after merging.

1. Pick an Inline-4, Inline-6 or V8 and select **Start engine**. Changing layouts resets the engine and turns ignition off.
2. Increase **Throttle** to build RPM. Add **Brake load** to absorb torque. A heavy load at low RPM can stall the engine. Reduce the load and start again.
3. Select **Sound off** to enable synthesized audio. The sound starts muted.

The cutaway labels each cylinder and colors its current stroke. The tachometer marks the configured rev limit. Torque is estimated at the crankshaft after internal friction and before brake load. Horsepower is derived from torque and shaft speed.

| Layout | Firing order | RPM limit |
| --- | --- | ---: |
| Inline-4 | 1–3–4–2 | 6,900 |
| Inline-6 | 1–5–3–6–2–4 | 7,200 |
| Cross-plane V8 (odd/even banks) | 1–8–7–2–6–5–4–3 | 6,500 |

The model uses slider-crank geometry, representative torque curves, rotational inertia, idle control and a fuel-cut limiter. It estimates behavior for learning and experimentation.

## Source

- `js/engine.js` handles the engine model and four-stroke timing.
- `js/renderer.js` draws the engine and stroke indicators.
- `js/audio.js` synthesizes exhaust sound from the firing frequency.
- `js/app.js` connects the controls, telemetry and simulation loop.
