const STROKES = ['Power', 'Exhaust', 'Intake', 'Compression'];
const CRANK_RADIUS = 25;
const ROD_LENGTH = 75;

class EngineRenderer {
  showLabels = false;
  showFlow = false;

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
    metal.addColorStop(0, '#6c777c');
    metal.addColorStop(0.24, '#b0bec3');
    metal.addColorStop(0.43, '#f1eee2');
    metal.addColorStop(0.7, '#adb9bd');
    metal.addColorStop(1, '#566166');
    ctx.fillStyle = metal;
    ctx.fillRect(0, 0, 52, 22);
    ctx.fillStyle = '#f5eee0';
    ctx.fillRect(0, 0, 52, 1);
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

  draw(engine, slowMotion, pair, angle = engine.angle) {
    const { canvas, ctx, width, height } = this;
    if (!width || !height) return;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const pixelWidth = Math.round(width * ratio);
    const pixelHeight = Math.round(height * ratio);
    const active = engine.state === 'running';
    const unchanged = this.lastEngine === engine && this.lastAngle === angle &&
      this.lastActive === active && this.lastSlowMotion === slowMotion && this.lastPair === pair &&
      this.lastLabels === this.showLabels && this.lastFlow === this.showFlow &&
      this.lastWidth === width && this.lastHeight === height &&
      canvas.width === pixelWidth && canvas.height === pixelHeight;
    if (unchanged) return;

    this.lastEngine = engine;
    this.lastAngle = angle;
    this.lastActive = active;
    this.lastSlowMotion = slowMotion;
    this.lastPair = pair;
    this.lastLabels = this.showLabels;
    this.lastFlow = this.showFlow;
    this.lastWidth = width;
    this.lastHeight = height;
    if (canvas.width !== pixelWidth) canvas.width = pixelWidth;
    if (canvas.height !== pixelHeight) canvas.height = pixelHeight;

    const banked = Boolean(engine.config.banks);
    const spacing = 105;
    const compact = !banked && engine.cylinders.length > 4 && width < 480;
    const rows = compact ? 2 : 1;
    const columns = Math.ceil(engine.cylinders.length / rows);
    const stackedBanks = banked && width < 610;
    const designWidth = banked ? (stackedBanks ? 400 : 720) : spacing * columns + 30;
    const designHeight = banked ? (stackedBanks ? 500 : 338) : compact ? 430 : 238;
    const scale = Math.min(width / designWidth, height / designHeight, 1.45);

    ctx.setTransform(pixelWidth / width, 0, 0, pixelHeight / height, 0, 0);
    const light = ctx.createRadialGradient(width / 2, height * 0.46, 10,
      width / 2, height * 0.46, Math.max(width, height) * 0.62);
    light.addColorStop(0, '#49403b');
    light.addColorStop(0.55, '#302b2d');
    light.addColorStop(1, '#19171c');
    ctx.fillStyle = light;
    ctx.fillRect(0, 0, width, height);
    ctx.translate((width - designWidth * scale) / 2, (height - designHeight * scale) / 2);
    ctx.scale(scale, scale);

    if (banked) {
      this.drawBanked(engine, active, slowMotion, pair, stackedBanks);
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
    const count = Math.min(columns, engine.cylinders.length - offset);
    const start = 15 + spacing / 2 + (columns - count) * spacing / 2;
    const end = start + (count - 1) * spacing;
    this.rail(start - 38, y, end + 38, y, 16, '#49403b', '#8c7765');
    this.rail(start - 31, y - 130, end + 31, y - 130, 20, '#463632', '#806253');
    for (let column = 0; column < count; column++) {
      const cylinder = engine.cylinders[offset + column];
      const phase = engine.cyclePhase(cylinder, this.lastAngle);
      ctx.save();
      ctx.translate(start + column * spacing, y);
      this.drawCrank(phase);
      this.drawCylinder(cylinder, phase, active, slowMotion);
      ctx.restore();
    }
  }

  drawBanked(engine, active, slowMotion, selected, stacked) {
    const { ctx } = this;
    const { banks: [left, right], bankDegrees } = engine.config;
    selected = clamp(selected, 0, left.length - 1);
    const x = stacked ? 200 : 207;
    const y = stacked ? 208 : 234;
    const bankAngle = bankDegrees * Math.PI / 360;
    const first = engine.cylinders[left[selected] - 1];
    const second = engine.cylinders[right[selected] - 1];
    const phase = engine.cyclePhase(first, this.lastAngle);

    ctx.fillStyle = '#e7c9a6';
    ctx.textAlign = 'center';
    ctx.font = '700 17px system-ui, sans-serif';
    ctx.fillText(bankDegrees + '° front cutaway', x, stacked ? 31 : 36);

    ctx.save();
    ctx.translate(x, y);
    const cutawayScale = bankDegrees === 180 ? 1.02 : 1.2;
    ctx.scale(cutawayScale, cutawayScale);
    ctx.strokeStyle = '#685045';
    ctx.lineWidth = 2;
    ctx.setLineDash([3, 5]);
    ctx.beginPath();
    ctx.arc(0, 0, 89, -Math.PI / 2 - bankAngle, -Math.PI / 2 + bankAngle);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.rotate(-bankAngle);
    this.drawCrank(phase);
    this.drawCylinder(first, phase, active, slowMotion);
    ctx.rotate(2 * bankAngle);
    this.drawCylinder(second, engine.cyclePhase(second, this.lastAngle), active, slowMotion);
    ctx.restore();

    this.drawThrows(engine, left, right, bankAngle, selected, stacked ? 26 : 410, stacked ? 303 : 67, stacked);
  }

  drawThrows(engine, left, right, bankAngle, selected, x, y, stacked) {
    const { ctx } = this;
    const { crankName, crankNote, sharedPins } = engine.config;
    const step = stacked ? 84 : 69;
    const offset = (4 - left.length) * step / 2;
    ctx.textAlign = stacked ? 'center' : 'left';
    ctx.fillStyle = '#e7c9a6';
    ctx.font = '700 17px system-ui, sans-serif';
    ctx.fillText(crankName, stacked ? 200 : x + 10, y);
    const shaftY = y + 77;
    this.rail(x + offset + 12, shaftY, x + offset + 48 + step * (left.length - 1), shaftY, 16, '#514139', '#ac8b6c');

    for (let i = 0; i < left.length; i++) {
      const center = x + offset + 34 + i * step;
      const phase = engine.cyclePhase(engine.cylinders[left[i] - 1], this.lastAngle) + bankAngle;
      ctx.save();
      ctx.translate(center, shaftY);
      ctx.scale(0.76, 0.76);
      this.drawCrank(phase);
      this.circle(-CRANK_RADIUS * Math.sin(phase), -CRANK_RADIUS * Math.cos(phase), 7,
        i === selected ? '#efcb95' : '#9f8672', '#20191b');
      if (!sharedPins) {
        const second = engine.cyclePhase(engine.cylinders[right[i] - 1], this.lastAngle) - bankAngle;
        this.circle(-CRANK_RADIUS * Math.sin(second), -CRANK_RADIUS * Math.cos(second), 6,
          i === selected ? '#cba9a1' : '#897574', '#20191b');
      }
      ctx.restore();

      ctx.textAlign = 'center';
      ctx.font = '700 14px ui-monospace, monospace';
      ctx.fillStyle = i === selected ? '#efcb95' : '#c2afa5';
      ctx.fillText(left[i] + ' / ' + right[i], center, shaftY + 49);
      if (i === selected) {
        ctx.fillRect(center - 16, shaftY + 58, 32, 2);
      }
    }

    ctx.textAlign = stacked ? 'center' : 'left';
    ctx.fillStyle = '#c2afa5';
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillText(crankNote, stacked ? 200 : x + 10, shaftY + 84);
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
    this.circle(0, 0, 34, '#27262a', '#a38a72');
    this.circle(0, 0, 30, '#373339', '#696069');
    this.circle(0, 0, 25, '#2e2b30', '#4a454b');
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

    const bore = ctx.createLinearGradient(-30, 0, 30, 0);
    bore.addColorStop(0, '#101217');
    bore.addColorStop(0.22, '#34353a');
    bore.addColorStop(0.54, '#25262c');
    bore.addColorStop(1, '#121317');
    ctx.fillStyle = bore;
    ctx.fillRect(-30, -122, 60, 101);
    ctx.fillStyle = '#775d4f';
    ctx.fillRect(-34, -120, 4, 97);
    ctx.fillRect(30, -120, 4, 97);
    ctx.fillStyle = '#d5a88135';
    ctx.fillRect(-28, -120, 2, 97);
    ctx.fillRect(26, -120, 2, 97);
    ctx.strokeStyle = '#93796b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-30, -21);
    ctx.lineTo(-30, -122);
    ctx.lineTo(30, -122);
    ctx.lineTo(30, -21);
    ctx.stroke();

    const gas = ctx.createLinearGradient(0, -120, 0, pistonY - 10);
    gas.addColorStop(0, color);
    gas.addColorStop(1, color + '30');
    ctx.fillStyle = gas;
    ctx.globalAlpha = active ? 0.25 + flash * (slowMotion ? 0.22 : 0.09) : 0.06;
    ctx.fillRect(-28, -120, 56, pistonY + 110);
    ctx.globalAlpha = 1;

    // Cast ribs and polished liner edges frame the moving parts.
    for (const side of [-1, 1]) {
      ctx.fillStyle = '#39343a';
      ctx.fillRect(side * 34 - 3, -112, 6, 80);
      ctx.fillStyle = '#afa19a';
      for (let y = -109; y <= -39; y += 14) {
        ctx.fillRect(side * 35 - 3, y, 6, 1.2);
      }
    }
    if (this.showFlow && active && (stroke === 1 || stroke === 2)) {
      const x = stroke === 1 ? 17 : -17;
      const drift = (phase % Math.PI) / Math.PI;
      ctx.fillStyle = color;
      for (let i = 0; i < 5; i++) {
        const progress = (drift + i / 5) % 1;
        const travel = stroke === 1 ? 1 - progress : progress;
        const y = -114 + travel * Math.max(0, pistonY + 102);
        ctx.globalAlpha = 0.25 + Math.sin(progress * Math.PI) * 0.65;
        ctx.beginPath();
        ctx.arc(x + Math.sin(i * 2.4) * travel * 11, y, 1.4 + travel, 0, TAU);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    ctx.lineWidth = 11;
    ctx.strokeStyle = '#aeb4b4';
    ctx.beginPath();
    ctx.moveTo(pinX, pinY);
    ctx.lineTo(0, pistonY);
    ctx.stroke();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#596369';
    ctx.stroke();
    this.circle(pinX, pinY, 8, '#354143', '#a0acaa');
    ctx.drawImage(this.piston, -26, pistonY - 10, 52, 22);

    ctx.fillStyle = '#5f453a';
    ctx.beginPath();
    ctx.roundRect(-36, -135, 72, 13, 3);
    ctx.fill();
    ctx.fillStyle = '#b7926d';
    ctx.fillRect(-32, -134, 64, 1.5);
    this.circle(-27, -128, 2.5, '#362c2b', '#b48c6c');
    this.circle(27, -128, 2.5, '#362c2b', '#b48c6c');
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

    // Recessed spark-plug tip between the valves.
    ctx.fillStyle = '#d6d2c5';
    ctx.fillRect(-2, -124, 4, 7);
    ctx.fillStyle = '#978475';
    ctx.fillRect(-1, -117, 3, 2);
    if (this.showLabels) {
      ctx.font = '600 9px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#e7d7c3';
      ctx.fillText('Spark plug', 0, -106);
      ctx.fillText('Piston', 0, pistonY + 8);
      ctx.fillText('Crank', 0, 20);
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
