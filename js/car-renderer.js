const CAR_DESIGNS = {
  inline3: {
    name: 'City hatchback', colors: ['#adf0e0', '#4eab9d', '#28635f'],
    body: 'M-125 -24 L-134 -43 L-134 -65 L-108 -100 Q-101 -109 -73 -109 H8 Q31 -109 65 -72 L103 -64 Q125 -58 129 -42 L131 -24 Z',
    glass: 'M-121 -69 L-99 -99 H-53 V-69 Z M-45 -69 V-99 H5 Q23 -99 49 -69 Z',
    rear: -82, front: 82, tail: -130, nose: 111, rim: 13,
  },
  inline4: {
    name: 'Sport sedan', colors: ['#e6efb2', '#a1b975', '#556849'],
    body: 'M-145 -24 L-151 -51 L-112 -63 Q-78 -101 -36 -101 H22 Q52 -99 81 -66 L129 -57 Q149 -51 153 -37 L155 -24 Z',
    glass: 'M-94 -67 Q-68 -94 -35 -94 H-13 V-67 Z M-5 -67 V-94 H20 Q44 -94 67 -67 Z',
    rear: -94, front: 99, tail: -146, nose: 135, rim: 15,
  },
  inline6: {
    name: 'Grand tourer', colors: ['#d4e7ff', '#7d9dcb', '#425781'],
    body: 'M-155 -24 L-156 -47 L-121 -60 Q-96 -86 -53 -95 Q-15 -101 12 -85 L46 -66 L133 -61 Q157 -56 164 -41 L165 -24 Z',
    glass: 'M-107 -65 Q-72 -91 -34 -91 L-39 -65 Z M-31 -65 L-26 -91 Q2 -92 32 -65 Z',
    rear: -101, front: 109, tail: -152, nose: 146, rim: 16,
  },
  v8: {
    name: 'Muscle coupe', colors: ['#ffd0ab', '#c97c56', '#7b4239'],
    body: 'M-164 -24 L-166 -58 L-122 -62 L-86 -94 Q-78 -98 -53 -98 H-9 L45 -64 L88 -64 L97 -70 H135 L150 -62 L164 -60 L172 -51 L174 -24 Z',
    glass: 'M-110 -67 L-82 -91 H-43 L-54 -67 Z M-46 -67 L-35 -91 H-12 L27 -67 Z',
    rear: -106, front: 110, tail: -163, nose: 150, rim: 15,
  },
};

for (const design of Object.values(CAR_DESIGNS)) {
  design.body = new Path2D(design.body);
  design.glass = new Path2D(design.glass);
}

class CarRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
  }

  draw(gearbox, brake, design) {
    const { canvas, ctx } = this;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.round(canvas.clientWidth * ratio);
    const height = Math.round(canvas.clientHeight * ratio);
    const braking = brake > 0;
    if (!width || !height) return;
    if (canvas.width === width && canvas.height === height &&
      this.distance === gearbox.distance && this.braking === braking && this.design === design) return;
    this.distance = gearbox.distance;
    this.braking = braking;
    this.design = design;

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

    ctx.translate(360 - 44 * carScale + lead, 326);
    ctx.scale(carScale, carScale);
    ctx.fillStyle = '#181e20';
    ctx.beginPath();
    ctx.ellipse((design.front + design.rear) / 2, 4, (design.front - design.rear) / 2 + 45, 11, 0, 0, TAU);
    ctx.fill();

    const paint = ctx.createLinearGradient(0, -105, 0, -22);
    paint.addColorStop(0, design.colors[0]);
    paint.addColorStop(0.56, design.colors[1]);
    paint.addColorStop(1, design.colors[2]);
    ctx.fillStyle = paint;
    ctx.fill(design.body);
    ctx.save();
    ctx.clip(design.body);
    ctx.fillStyle = 'rgb(255 255 255 / 16%)';
    ctx.fillRect(-174, -60, 350, 2);
    ctx.fillStyle = 'rgb(15 22 26 / 41%)';
    ctx.fillRect(-174, -30, 350, 7);
    ctx.restore();

    const glass = ctx.createLinearGradient(0, -99, 0, -64);
    glass.addColorStop(0, '#947c87');
    glass.addColorStop(1, '#362c3c');
    ctx.fillStyle = glass;
    ctx.fill(design.glass);
    ctx.strokeStyle = 'rgb(233 242 236 / 28%)';
    ctx.lineWidth = 1;
    ctx.stroke(design.glass);

    ctx.fillStyle = braking ? '#ff7f70' : '#a6534f';
    if (braking) {
      ctx.shadowColor = '#ff7664';
      ctx.shadowBlur = 11;
    }
    ctx.fillRect(design.tail, -48, 15, 6);
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#f5efcc';
    ctx.fillRect(design.nose, -46, 14, 4);
    ctx.fillStyle = 'rgb(21 29 32 / 65%)';
    ctx.fillRect(-17, -54, 14, 3);

    for (const x of [design.rear, design.front]) {
      ctx.save();
      ctx.translate(x, -20);
      ctx.rotate((gearbox.distance / WHEEL_RADIUS) % TAU);
      for (const [radius, color] of [[22, '#121619'], [design.rim, '#657272'], [11, '#303a3e']]) {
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
