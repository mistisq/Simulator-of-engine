// Source rectangles and wheel centers are in sprite-sheet pixels.
const CAR_DESIGNS = {
  inline3: { name: 'City hatchback', source: [110, 80, 672, 322], length: 272, wheels: [[219, 342, 43], [668, 342, 43]], tail: [151, 227] },
  inline4: { name: 'Sport sedan', source: [907, 125, 822, 276], length: 321, wheels: [[1090, 331, 50], [1590, 331, 50]], tail: [948, 237] },
  inline6: { name: 'Grand tourer', source: [27, 540, 849, 269], length: 329, wheels: [[223, 739, 54], [726, 739, 54]], tail: [73, 653] },
  v8: { name: 'Muscle coupe', source: [894, 540, 862, 268], length: 337, wheels: [[1102, 740, 42], [1600, 740, 42]], tail: [952, 694] },
};

class CarRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.sprites = new Image();
    this.sprites.src = 'assets/car-sprites.webp';
  }

  draw(gearbox, brake, design) {
    const { canvas, ctx } = this;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.round(canvas.clientWidth * ratio);
    const height = Math.round(canvas.clientHeight * ratio);
    const braking = brake > 0;
    if (!width || !height) return;
    const spritesReady = this.sprites.naturalWidth > 0;
    if (canvas.width === width && canvas.height === height &&
      this.distance === gearbox.distance && this.braking === braking && this.design === design && this.spritesReady === spritesReady) return;
    this.distance = gearbox.distance;
    this.braking = braking;
    this.design = design;
    this.spritesReady = spritesReady;

    if (canvas.width !== width) canvas.width = width;
    if (canvas.height !== height) canvas.height = height;
    const scale = Math.max(width / 720, height / 440);
    ctx.setTransform(scale, 0, 0, scale, (width - 720 * scale) / 2, (height - 440 * scale) / 2);
    const carScale = Math.min(1, width / scale / 430);
    const travel = gearbox.distance * 9;
    // Once the car pulls ahead, a following camera keeps it in frame.
    const lead = Math.min(travel, gearbox.speed * 6, 88 * carScale);
    const cameraTravel = travel - lead;
    const sky = ctx.createLinearGradient(0, 0, 0, 300);
    sky.addColorStop(0, '#312338');
    sky.addColorStop(0.55, '#87566a');
    sky.addColorStop(1, '#e1a174');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, 720, 300);

    const glow = ctx.createRadialGradient(452, 153, 11, 452, 153, 88);
    glow.addColorStop(0, '#ffda9c77');
    glow.addColorStop(1, '#ffba7600');
    ctx.fillStyle = glow;
    ctx.fillRect(364, 65, 176, 176);
    ctx.fillStyle = '#ffdba3';
    ctx.beginPath();
    ctx.arc(452, 153, 30, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = '#ffddb532';
    ctx.lineWidth = 2;
    for (const [x, y, w] of [[94, 100, 159], [222, 170, 131], [498, 90, 143], [547, 184, 109]]) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + w, y);
      ctx.stroke();
    }

    const hills = (base, rise, color, rate) => {
      const offset = (cameraTravel * rate / 9) % 240;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(-240, base);
      for (let x = -240 - offset; x < 960; x += 240) {
        ctx.quadraticCurveTo(x + 120, base - rise * 2, x + 240, base);
      }
      ctx.lineTo(960, 320);
      ctx.lineTo(-240, 320);
      ctx.fill();
    };
    hills(239, 46, '#795368', 0.38);
    hills(262, 44, '#554256', 0.8);
    hills(290, 33, '#3c3b3e', 1.6);
    const treeOffset = (cameraTravel * 0.6) % 240;
    ctx.fillStyle = '#323433';
    for (let x = -60 - treeOffset; x < 760; x += 60) {
      const height = [27, 46, 34, 55][Math.round((x + 60 + treeOffset) / 60) % 4];
      ctx.beginPath();
      ctx.moveTo(x, 293 - height);
      ctx.lineTo(x + 13, 290);
      ctx.lineTo(x - 13, 290);
      ctx.fill();
    }
    ctx.fillStyle = '#383033';
    ctx.fillRect(0, 292, 720, 148);
    ctx.fillStyle = '#836c63';
    ctx.fillRect(0, 301, 720, 2);
    ctx.fillStyle = '#b79a78';
    const roadOffset = cameraTravel % 100;
    for (let x = -100 - roadOffset; x < 720; x += 100) ctx.fillRect(x, 361, 56, 4);

    if (!spritesReady) return;
    ctx.translate(360 - 44 * carScale + lead, 326);
    ctx.scale(carScale, carScale);
    this.drawCar(gearbox, design, braking);
  }

  drawCar(gearbox, design, braking) {
    const { ctx, sprites } = this;
    const [sx, sy, sourceWidth, sourceHeight] = design.source;
    const scale = design.length / sourceWidth;
    const imageScaleX = sprites.naturalWidth / 1774;
    const imageScaleY = sprites.naturalHeight / 887;
    const left = -design.length / 2;
    const top = -sourceHeight * scale;
    ctx.fillStyle = '#191517a8';
    ctx.beginPath();
    ctx.ellipse(0, 2, design.length * 0.49, 10, 0, 0, TAU);
    ctx.fill();
    ctx.drawImage(sprites, sx * imageScaleX, sy * imageScaleY, sourceWidth * imageScaleX, sourceHeight * imageScaleY,
      left, top, design.length, sourceHeight * scale);

    for (const [x, y, radius] of design.wheels) {
      const rim = radius * scale;
      ctx.save();
      ctx.translate(left + (x - sx) * scale, top + (y - sy) * scale);
      ctx.beginPath();
      ctx.arc(0, 0, rim - 0.35, 0, TAU);
      ctx.clip();
      ctx.rotate((gearbox.distance / WHEEL_RADIUS) % TAU);
      ctx.drawImage(sprites, (x - radius) * imageScaleX, (y - radius) * imageScaleY,
        2 * radius * imageScaleX, 2 * radius * imageScaleY, -rim, -rim, 2 * rim, 2 * rim);
      ctx.restore();
    }

    if (braking) {
      const [x, y] = design.tail;
      const lampX = left + (x - sx) * scale;
      const lampY = top + (y - sy) * scale;
      const light = ctx.createRadialGradient(lampX, lampY, 1, lampX, lampY, 15);
      light.addColorStop(0, '#ff674cbb');
      light.addColorStop(1, '#ff4c3100');
      ctx.fillStyle = light;
      ctx.fillRect(lampX - 15, lampY - 15, 30, 30);
    }
  }
}
