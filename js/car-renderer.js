class CarRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
  }

  draw(gearbox, brake) {
    const { canvas, ctx } = this;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.round(canvas.clientWidth * ratio);
    const height = Math.round(canvas.clientHeight * ratio);
    const braking = brake > 0;
    if (!width || !height) return;
    if (canvas.width === width && canvas.height === height &&
      this.distance === gearbox.distance && this.braking === braking) return;
    this.distance = gearbox.distance;
    this.braking = braking;

    if (canvas.width !== width) canvas.width = width;
    if (canvas.height !== height) canvas.height = height;
    const scale = Math.max(width / 720, height / 440);
    ctx.setTransform(scale, 0, 0, scale, (width - 720 * scale) / 2, (height - 440 * scale) / 2);
    const sky = ctx.createLinearGradient(0, 0, 0, 300);
    sky.addColorStop(0, '#172129');
    sky.addColorStop(1, '#48595b');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, 720, 300);

    const hills = (base, rise, color, rate) => {
      const offset = (gearbox.distance * rate) % 240;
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
    hills(246, 60, '#303d43', 0.6);
    hills(278, 44, '#273738', 1.6);
    ctx.fillStyle = '#283032';
    ctx.fillRect(0, 292, 720, 148);
    ctx.fillStyle = '#67706c';
    ctx.fillRect(0, 301, 720, 2);
    ctx.fillStyle = '#929487';
    const roadOffset = (gearbox.distance * 9) % 100;
    for (let x = -100 - roadOffset; x < 720; x += 100) ctx.fillRect(x, 361, 56, 4);

    // Keep the car centered as the road moves beneath it.
    const carScale = Math.min(1, width / scale / 360);
    ctx.translate(360, 326);
    ctx.scale(carScale, carScale);
    ctx.fillStyle = '#181e20';
    ctx.beginPath();
    ctx.ellipse(0, 4, 146, 11, 0, 0, TAU);
    ctx.fill();

    const paint = ctx.createLinearGradient(0, -97, 0, 0);
    paint.addColorStop(0, '#e1eeac');
    paint.addColorStop(0.62, '#93ae65');
    paint.addColorStop(1, '#506343');
    ctx.fillStyle = paint;
    ctx.beginPath();
    ctx.moveTo(-139, -24);
    ctx.lineTo(-144, -51);
    ctx.lineTo(-106, -64);
    ctx.quadraticCurveTo(-78, -100, -33, -101);
    ctx.lineTo(29, -101);
    ctx.quadraticCurveTo(53, -98, 79, -65);
    ctx.lineTo(124, -56);
    ctx.quadraticCurveTo(142, -50, 145, -37);
    ctx.lineTo(146, -22);
    ctx.lineTo(-139, -22);
    ctx.fill();

    ctx.fillStyle = '#31444d';
    ctx.beginPath();
    ctx.moveTo(-91, -65);
    ctx.quadraticCurveTo(-66, -93, -31, -94);
    ctx.lineTo(-13, -94);
    ctx.lineTo(-13, -65);
    ctx.moveTo(-5, -65);
    ctx.lineTo(-5, -94);
    ctx.lineTo(24, -94);
    ctx.quadraticCurveTo(48, -91, 68, -65);
    ctx.fill();

    ctx.fillStyle = braking ? '#ff8775' : '#9a514b';
    ctx.fillRect(-140, -48, 15, 7);
    ctx.fillStyle = '#f0e6bb';
    ctx.fillRect(127, -46, 13, 5);
    ctx.fillStyle = '#4c6040';
    ctx.fillRect(1, -58, 15, 3);

    for (const x of [-89, 92]) {
      ctx.save();
      ctx.translate(x, -20);
      ctx.rotate((gearbox.distance / WHEEL_RADIUS) % TAU);
      for (const [radius, color] of [[22, '#121619'], [15, '#657272'], [11, '#303a3e']]) {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(0, 0, radius, 0, TAU);
        ctx.fill();
      }
      ctx.fillStyle = '#a7afaa';
      for (let spoke = 0; spoke < 5; spoke++) {
        ctx.fillRect(-1, -12, 2, 10);
        ctx.rotate(TAU / 5);
      }
      ctx.restore();
    }
  }
}
