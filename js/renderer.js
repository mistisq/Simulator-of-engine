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
    metal.addColorStop(0, '#667674');
    metal.addColorStop(0.43, '#b3c2bb');
    metal.addColorStop(1, '#677774');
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

    const { banks } = engine.config;
    const stations = banks ? banks[0].length : engine.cylinders.length;
    const spacing = banks ? 230 : 105;
    const compact = banks ? width < spacing * stations + 30 : stations === 6 && width < 480;
    const rows = compact ? 2 : 1;
    const columns = stations / rows;
    const designWidth = spacing * columns + 30;
    const designHeight = compact ? (banks ? 338 : 430) : 238;
    const scale = Math.min(width / designWidth, height / designHeight, 1.35);

    ctx.setTransform(pixelWidth / width, 0, 0, pixelHeight / height, 0, 0);
    ctx.clearRect(0, 0, width, height);
    ctx.translate((width - designWidth * scale) / 2, (height - designHeight * scale) / 2);
    ctx.scale(scale, scale);

    for (let row = 0; row < rows; row++) {
      const y = banks ? (compact ? 125 + row * 161 : 152) : 175 + row * 212;
      this.drawRow(engine, row * columns, columns, spacing, y, active, slowMotion);
    }
  }

  drawRow(engine, offset, columns, spacing, y, active, slowMotion) {
    const { ctx } = this;
    const { banks } = engine.config;
    const start = 15 + spacing / 2;
    const end = start + (columns - 1) * spacing;
    ctx.strokeStyle = '#343d40';
    ctx.lineWidth = 16;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(start - 38, y);
    ctx.lineTo(end + 38, y);
    ctx.stroke();
    ctx.strokeStyle = '#667779';
    ctx.lineWidth = 2;
    ctx.stroke();

    for (let column = 0; column < columns; column++) {
      const station = offset + column;
      const number = banks ? banks[0][station] : station + 1;
      const cylinder = engine.cylinders[number - 1];
      const phase = engine.cyclePhase(cylinder);

      ctx.save();
      ctx.translate(start + column * spacing, y);
      if (banks) {
        ctx.scale(0.83, 0.83);
        ctx.rotate(-Math.PI / 4);
      }
      this.drawCrank(phase);
      this.drawCylinder(cylinder, phase, active, slowMotion);
      if (banks) {
        const other = engine.cylinders[banks[1][station] - 1];
        // Both connecting rods meet the same crankpin in this simplified projection.
        ctx.rotate(Math.PI / 2);
        this.drawCylinder(other, engine.cyclePhase(other), active, slowMotion);
      }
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
    this.circle(0, 0, 34, '#1e2527', '#465356');
    ctx.save();
    ctx.rotate(-phase);
    ctx.fillStyle = '#526266';
    ctx.fillRect(-9, -27, 18, 53);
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

    ctx.fillStyle = '#161c1e';
    ctx.fillRect(-30, -122, 60, 101);
    ctx.strokeStyle = '#607072';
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
    ctx.strokeStyle = '#859597';
    ctx.beginPath();
    ctx.moveTo(pinX, pinY);
    ctx.lineTo(0, pistonY);
    ctx.stroke();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#485658';
    ctx.stroke();
    this.circle(pinX, pinY, 8, '#354143', '#a0acaa');
    ctx.drawImage(this.piston, -26, pistonY - 10, 52, 22);

    ctx.fillStyle = '#263032';
    ctx.fillRect(-34, -134, 68, 12);
    ctx.fillStyle = color;
    ctx.fillRect(-16, -128, 32, 4);

    ctx.font = '700 14px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#e3ebe7';
    ctx.fillText(String(cylinder.number), 0, -144);
    if (slowMotion && active) {
      ctx.font = '600 11px system-ui, sans-serif';
      ctx.fillStyle = color;
      ctx.fillText(STROKES[stroke], 0, -160);
    }
  }
}
