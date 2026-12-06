const STROKES = [
  { name: 'Power', color: '#f6b95f' },
  { name: 'Exhaust', color: '#f38778' },
  { name: 'Intake', color: '#72cbe7' },
  { name: 'Compression', color: '#b49cf0' },
];

const CRANK_RADIUS = 25;
const ROD_LENGTH = 75;

class EngineRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.width = 0;
    this.height = 0;
    new ResizeObserver(([entry]) => {
      this.width = entry.contentRect.width;
      this.height = entry.contentRect.height;
    }).observe(canvas);
  }

  draw(engine) {
    const { canvas, ctx, width, height } = this;
    if (!width || !height) return;
    const ratio = window.devicePixelRatio || 1;
    const pixelWidth = Math.round(width * ratio);
    const pixelHeight = Math.round(height * ratio);
    if (canvas.width !== pixelWidth) canvas.width = pixelWidth;
    if (canvas.height !== pixelHeight) canvas.height = pixelHeight;

    const v8 = Boolean(engine.config.banks);
    const count = engine.cylinders.length;
    const compact = v8 ? width < 685 : count === 6 && width < 480;
    const spacing = v8 ? 246 : 105;
    const columns = (v8 ? 4 : count) / (compact ? 2 : 1);
    const designWidth = spacing * columns + 30;
    const designHeight = compact ? (v8 ? 338 : 430) : 238;
    const scale = Math.min(width / designWidth, height / designHeight, 1.35);

    ctx.setTransform(pixelWidth / width, 0, 0, pixelHeight / height, 0, 0);
    ctx.clearRect(0, 0, width, height);
    ctx.translate((width - designWidth * scale) / 2, (height - designHeight * scale) / 2);
    ctx.scale(scale, scale);

    const rows = compact ? 2 : 1;
    for (let row = 0; row < rows; row++) {
      const y = v8 ? (compact ? 125 + row * 161 : 152) : 175 + row * 212;
      this.drawRow(engine, row, y, columns, spacing, v8);
    }
  }

  drawRow(engine, row, y, columns, spacing, v8) {
    const { ctx } = this;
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
      const station = row * columns + column;
      const x = start + column * spacing;
      const number = v8 ? engine.config.banks[0][station] : station + 1;
      const cylinder = engine.cylinders[number - 1];
      const phase = engine.cyclePhase(cylinder);
      const bankAngle = v8 ? Math.PI / 4 : 0;

      ctx.save();
      ctx.translate(x, y);
      if (v8) ctx.scale(0.83, 0.83);
      ctx.save();
      ctx.rotate(-bankAngle);
      this.drawCrank(phase);
      this.drawCylinder(cylinder, phase, engine.state === 'running');
      ctx.restore();
      if (v8) {
        const otherNumber = engine.config.banks[1][station];
        const other = engine.cylinders[otherNumber - 1];
        ctx.rotate(bankAngle);
        this.drawCylinder(other, engine.cyclePhase(other), engine.state === 'running');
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

  drawCylinder(cylinder, phase, firing) {
    const { ctx } = this;
    const pinX = -CRANK_RADIUS * Math.sin(phase);
    const pinY = -CRANK_RADIUS * Math.cos(phase);
    const pistonY = pinY - Math.sqrt(ROD_LENGTH ** 2 - pinX ** 2);
    const stroke = STROKES[Math.floor(phase / Math.PI)];
    const bright = firing ? stroke.color : '#8a9a98';
    const flash = firing && phase < Math.PI / 2 ? cylinder.flash / IGNITION_FLASH_SECONDS : 0;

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

    ctx.fillStyle = bright;
    ctx.globalAlpha = firing ? 0.19 + flash * 0.60 : 0.05;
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

    const metal = ctx.createLinearGradient(-26, 0, 26, 0);
    metal.addColorStop(0, '#667674');
    metal.addColorStop(0.43, '#b3c2bb');
    metal.addColorStop(1, '#677774');
    ctx.fillStyle = metal;
    ctx.fillRect(-26, pistonY - 10, 52, 22);
    ctx.fillStyle = '#323d3d';
    ctx.fillRect(-26, pistonY - 6, 52, 2);
    ctx.fillRect(-26, pistonY - 1, 52, 2);
    this.circle(0, pistonY + 5, 3, '#344042', '#a4b4ae');

    ctx.fillStyle = '#263032';
    ctx.fillRect(-34, -134, 68, 12);
    ctx.fillStyle = flash > 0 ? '#fff1c9' : bright;
    ctx.fillRect(-16, -127, 32, 3);

    ctx.font = '700 14px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#e3ebe7';
    ctx.fillText(String(cylinder.number).padStart(2, '0'), 0, -145);
    ctx.font = '600 10px system-ui, sans-serif';
    ctx.fillStyle = bright;
    ctx.fillText(firing ? stroke.name.toUpperCase() : '—', 0, -161);
  }
}
