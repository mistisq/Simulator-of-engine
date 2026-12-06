const STROKES = ['Power', 'Exhaust', 'Intake', 'Compression'];
const CRANK_RADIUS = 25;
const ROD_LENGTH = 75;

class EngineRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.width = 0;
    this.height = 0;
    const theme = getComputedStyle(canvas);
    this.strokeColors = STROKES.map((name) => theme.getPropertyValue('--' + name.toLowerCase()).trim());
    this.piston = this.createPiston();
    new ResizeObserver(([entry]) => {
      this.width = entry.contentRect.width;
      this.height = entry.contentRect.height;
    }).observe(canvas);
  }

  createPiston() {
    // Rasterize the shared piston once instead of rebuilding its gradient for each cylinder.
    const piston = document.createElement('canvas');
    piston.width = 156;
    piston.height = 66;
    const ctx = piston.getContext('2d');
    ctx.scale(3, 3);
    const metal = ctx.createLinearGradient(0, 0, 52, 0);
    metal.addColorStop(0, '#8d7868');
    metal.addColorStop(0.43, '#dfc8a8');
    metal.addColorStop(1, '#79695b');
    ctx.fillStyle = metal;
    ctx.fillRect(0, 0, 52, 22);
    ctx.fillStyle = '#323d3d';
    ctx.fillRect(0, 4, 52, 2);
    ctx.fillRect(0, 9, 52, 2);
    ctx.beginPath();
    ctx.arc(26, 15, 3, 0, TAU);
    ctx.fillStyle = '#344042';
    ctx.fill();
    ctx.strokeStyle = '#a4b4ae';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    return piston;
  }

  draw(engine, slowMotion) {
    const { canvas, ctx, width, height } = this;
    if (!width || !height) return;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const pixelWidth = Math.round(width * ratio);
    const pixelHeight = Math.round(height * ratio);
    const active = engine.state === 'running';
    const unchanged = this.lastEngine === engine && this.lastAngle === engine.angle &&
      this.lastActive === active && this.lastSlowMotion === slowMotion &&
      this.lastWidth === width && this.lastHeight === height &&
      canvas.width === pixelWidth && canvas.height === pixelHeight;
    if (unchanged) return;

    this.lastEngine = engine;
    this.lastAngle = engine.angle;
    this.lastActive = active;
    this.lastSlowMotion = slowMotion;
    this.lastWidth = width;
    this.lastHeight = height;
    if (canvas.width !== pixelWidth) canvas.width = pixelWidth;
    if (canvas.height !== pixelHeight) canvas.height = pixelHeight;

    const v8 = Boolean(engine.config.banks);
    const spacing = 105;
    const compact = engine.cylinders.length === 6 && width < 480;
    const rows = compact ? 2 : 1;
    const columns = engine.cylinders.length / rows;
    const designWidth = v8 ? 585 : spacing * columns + 30;
    const designHeight = v8 ? 335 : compact ? 430 : 238;
    const scale = Math.min(width / designWidth, height / designHeight, 1.45);

    ctx.setTransform(pixelWidth / width, 0, 0, pixelHeight / height, 0, 0);
    ctx.clearRect(0, 0, width, height);
    ctx.translate((width - designWidth * scale) / 2, (height - designHeight * scale) / 2);
    ctx.scale(scale, scale);

    if (v8) {
      this.drawV8(engine, active, slowMotion);
      return;
    }
    for (let row = 0; row < rows; row++) {
      this.drawInline(engine, row * columns, columns, spacing, 175 + row * 212, active, slowMotion);
    }
  }

  rail(x1, y1, x2, y2, width, base, highlight) {
    const { ctx } = this;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.strokeStyle = base;
    ctx.lineWidth = width;
    ctx.stroke();
    ctx.strokeStyle = highlight;
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  drawInline(engine, offset, columns, spacing, y, active, slowMotion) {
    const { ctx } = this;
    const start = 15 + spacing / 2;
    const end = start + (columns - 1) * spacing;
    this.rail(start - 38, y, end + 38, y, 16, '#49403b', '#8c7765');
    this.rail(start - 31, y - 130, end + 31, y - 130, 20, '#463632', '#806253');
    for (let column = 0; column < columns; column++) {
      const cylinder = engine.cylinders[offset + column];
      const phase = engine.cyclePhase(cylinder);
      ctx.save();
      ctx.translate(start + column * spacing, y);
      this.drawCrank(phase);
      this.drawCylinder(cylinder, phase, active, slowMotion);
      ctx.restore();
    }
  }

  drawV8(engine, active, slowMotion) {
    const { ctx } = this;
    const [left, right] = engine.config.banks;
    const startX = 154;
    const startY = 289;
    const run = 96;
    const rise = -47;
    const endX = startX + 3 * run;
    const endY = startY + 3 * rise;
    const bankAngle = Math.PI / 4;

    // Offset each shared crankpin along the projected length of the same crankshaft.
    this.rail(startX - 48, startY + 23, endX + 53, endY - 26, 21, '#54443b', '#ab8b6d');
    this.rail(startX - 78, startY - 76, endX - 78, endY - 76, 29, '#584039', '#966e56');
    this.rail(startX + 78, startY - 76, endX + 78, endY - 76, 29, '#584039', '#966e56');

    for (let station = left.length - 1; station >= 0; station--) {
      const first = engine.cylinders[left[station] - 1];
      const second = engine.cylinders[right[station] - 1];
      const phase = engine.cyclePhase(first);
      ctx.save();
      ctx.translate(startX + station * run, startY + station * rise);
      ctx.scale(0.84, 0.82);
      ctx.rotate(-bankAngle);
      this.drawCrank(phase);
      this.drawCylinder(first, phase, active, slowMotion);
      ctx.rotate(2 * bankAngle);
      this.drawCylinder(second, engine.cyclePhase(second), active, slowMotion);
      ctx.restore();
    }
  }

  circle(x, y, radius, fill, stroke) {
    const { ctx } = this;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, TAU);
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  drawCrank(phase) {
    const { ctx } = this;
    this.circle(0, 0, 34, '#2e2826', '#69584c');
    ctx.save();
    ctx.rotate(-phase);
    ctx.fillStyle = '#766454';
    ctx.fillRect(-8, -27, 16, 49);
    this.circle(0, 17, 13, '#574840', '#9b806d');
    this.circle(0, 0, 7, '#222a2b', '#a2b1ae');
    ctx.restore();
  }

  drawCylinder(cylinder, phase, active, slowMotion) {
    const { ctx } = this;
    const pinX = -CRANK_RADIUS * Math.sin(phase);
    const pinY = -CRANK_RADIUS * Math.cos(phase);
    const pistonY = pinY - Math.sqrt(ROD_LENGTH ** 2 - pinX ** 2);
    const stroke = Math.min(3, Math.floor(phase / Math.PI));
    const color = active ? this.strokeColors[stroke] : '#808c89';
    const flash = active && phase < Math.PI / 2 ? cylinder.flash / IGNITION_FLASH_SECONDS : 0;

    ctx.fillStyle = '#211d1d';
    ctx.fillRect(-30, -122, 60, 101);
    ctx.strokeStyle = '#93796b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-30, -21);
    ctx.lineTo(-30, -122);
    ctx.lineTo(30, -122);
    ctx.lineTo(30, -21);
    ctx.stroke();

    ctx.fillStyle = color;
    ctx.globalAlpha = active ? 0.14 + flash * (slowMotion ? 0.15 : 0.04) : 0.05;
    ctx.fillRect(-28, -120, 56, pistonY + 110);
    ctx.globalAlpha = 1;

    ctx.lineWidth = 11;
    ctx.strokeStyle = '#b2a08a';
    ctx.beginPath();
    ctx.moveTo(pinX, pinY);
    ctx.lineTo(0, pistonY);
    ctx.stroke();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#706154';
    ctx.stroke();
    this.circle(pinX, pinY, 8, '#354143', '#a0acaa');
    ctx.drawImage(this.piston, -26, pistonY - 10, 52, 22);

    ctx.fillStyle = '#4b3730';
    ctx.fillRect(-34, -134, 68, 12);
    ctx.fillStyle = color;
    ctx.fillRect(-16, -128, 32, 4);

    // Intake and exhaust valves lift during their respective strokes.
    for (const valve of [1, 2]) {
      const lift = active && stroke === valve ? 5 * Math.sin(phase % Math.PI) : 0;
      const x = valve === 1 ? 17 : -17;
      ctx.fillStyle = this.strokeColors[valve];
      ctx.fillRect(x - 1, -123, 2, 5 + lift);
      ctx.fillRect(x - 5, -118 + lift, 10, 2);
    }

    ctx.font = '700 14px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#f3e5d5';
    ctx.fillText(String(cylinder.number), 0, -144);
    if (slowMotion && active) {
      ctx.font = '600 11px system-ui, sans-serif';
      ctx.fillStyle = color;
      ctx.fillText(STROKES[stroke], 0, -160);
    }
  }
}
