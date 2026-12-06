const CAR_DESIGNS = {
  inline3: {
    name: 'City hatchback', paint: ['#aec3ad', '#708e7a', '#475e54'],
    body: 'M-138 -28 L-143 -48 L-141 -69 L-116 -106 Q-110 -113 -81 -113 H3 Q25 -113 64 -75 L106 -67 Q132 -61 139 -44 L142 -28 Q135 -21 115 -20 H-125 Z',
    glass: 'M-127 -72 L-106 -103 H-56 V-72 Z M-48 -72 V-103 H1 Q19 -103 48 -72 Z',
    rear: -86, front: 86, tail: -135, nose: 121, door: -48, wheel: 21,
  },
  inline4: {
    name: 'Sport sedan', paint: ['#d6ca9b', '#a49164', '#66583e'],
    body: 'M-153 -28 L-158 -49 L-141 -62 L-114 -66 Q-78 -105 -38 -105 H24 Q55 -104 83 -70 L134 -62 Q152 -57 158 -42 L160 -27 L149 -21 H-141 Z',
    glass: 'M-98 -70 Q-70 -97 -38 -97 H-16 V-70 Z M-8 -70 V-97 H24 Q47 -96 69 -70 Z',
    rear: -98, front: 101, tail: -150, nose: 139, door: -17, wheel: 22,
  },
  inline6: {
    name: 'Grand tourer', paint: ['#a6b7cc', '#7688a5', '#505971'],
    body: 'M-163 -28 L-165 -47 L-149 -59 L-122 -64 Q-96 -94 -50 -101 Q-13 -105 15 -88 L49 -68 L138 -63 Q161 -58 167 -42 L169 -27 L157 -21 H-150 Z',
    glass: 'M-110 -68 Q-77 -94 -42 -96 L-51 -68 Z M-43 -68 L-33 -96 Q3 -97 35 -68 Z',
    rear: -106, front: 110, tail: -158, nose: 149, door: -42, wheel: 23,
  },
  v8: {
    name: 'Muscle coupe', paint: ['#e8b193', '#b77558', '#754838'],
    body: 'M-171 -28 L-173 -62 L-126 -65 L-91 -99 Q-81 -104 -55 -104 H-10 L45 -70 H85 L95 -77 H131 L149 -68 L169 -63 L176 -53 L178 -28 L164 -21 H-158 Z',
    glass: 'M-114 -71 L-87 -96 H-48 L-58 -71 Z M-49 -71 L-39 -96 H-11 L29 -71 Z',
    rear: -111, front: 113, tail: -169, nose: 156, door: -46, wheel: 24,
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

  draw(gearbox, brake, design, playbackRate) {
    const { canvas, ctx } = this;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.round(canvas.clientWidth * ratio);
    const height = Math.round(canvas.clientHeight * ratio);
    if (!width || !height) return;
    const braking = brake > 0;
    if (canvas.width === width && canvas.height === height &&
      this.distance === gearbox.distance && this.braking === braking &&
      this.design === design && this.playbackRate === playbackRate) return;
    this.distance = gearbox.distance;
    this.braking = braking;
    this.design = design;
    this.playbackRate = playbackRate;
    if (canvas.width !== width) canvas.width = width;
    if (canvas.height !== height) canvas.height = height;

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, width, height);
    const scale = Math.min(width / 600, height / 300, ratio * 1.65);
    const designWidth = width / scale;
    const designHeight = height / scale;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    const roadY = designHeight / 2 + 61;
    const travel = gearbox.distance * 9;
    const lead = Math.min(travel, gearbox.speed * 5.5, 86);
    this.drawRoad(designWidth, roadY, travel - lead);

    ctx.translate(designWidth / 2 - 43 + lead, roadY);
    this.drawCar(gearbox, design, braking, playbackRate);
  }

  drawRoad(width, y, travel) {
    const { ctx } = this;
    const road = ctx.createLinearGradient(0, y - 8, 0, y + 56);
    road.addColorStop(0, '#5941393b');
    road.addColorStop(0.25, '#1b1619bb');
    road.addColorStop(1, '#20191d00');
    ctx.fillStyle = road;
    ctx.fillRect(0, y - 8, width, 64);
    ctx.fillStyle = '#97765c90';
    ctx.fillRect(0, y, width, 1.4);
    ctx.fillStyle = '#98765b6c';
    for (let x = -(travel % 72); x < width; x += 72) {
      ctx.fillRect(x, y + 24, 31, 1.5);
      ctx.fillRect(x + 43, y - 11, 3, 6);
    }
  }

  drawCar(gearbox, design, braking, playbackRate) {
    const { ctx } = this;
    ctx.fillStyle = '#110e11a6';
    ctx.beginPath();
    ctx.ellipse(0, 0, (design.front - design.rear) / 2 + 45, 9, 0, 0, TAU);
    ctx.fill();

    const paint = ctx.createLinearGradient(0, -108, 0, -21);
    paint.addColorStop(0, design.paint[0]);
    paint.addColorStop(0.55, design.paint[1]);
    paint.addColorStop(1, design.paint[2]);
    ctx.fillStyle = paint;
    ctx.fill(design.body);
    ctx.strokeStyle = '#f2d4ac92';
    ctx.lineWidth = 1.5;
    ctx.stroke(design.body);

    ctx.save();
    ctx.clip(design.body);
    ctx.fillStyle = '#f6ddb330';
    ctx.fillRect(-180, -66, 360, 3);
    ctx.fillStyle = '#24191e55';
    ctx.fillRect(-180, -34, 360, 12);
    ctx.strokeStyle = '#3b2d327f';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(design.door, -70);
    ctx.lineTo(design.door - 4, -37);
    ctx.lineTo(design.front - 34, -37);
    ctx.stroke();
    ctx.restore();

    const glass = ctx.createLinearGradient(0, -100, 0, -69);
    glass.addColorStop(0, '#6e626a');
    glass.addColorStop(1, '#322b36');
    ctx.fillStyle = glass;
    ctx.fill(design.glass);
    ctx.strokeStyle = '#e6c6a28c';
    ctx.lineWidth = 1.2;
    ctx.stroke(design.glass);
    ctx.fillStyle = '#30272c';
    ctx.fillRect(design.door + 7, -60, 12, 2.5);

    const radius = design.wheel;
    const rotation = (gearbox.distance / WHEEL_RADIUS) % TAU;
    // Fade the spokes before frame-rate aliasing makes them look like they reverse.
    const blur = clamp((gearbox.speed * playbackRate - 4) / 8, 0, 1);
    for (const x of [design.rear, design.front]) {
      ctx.save();
      ctx.translate(x, -radius);
      this.drawWheel(radius, rotation, blur);
      ctx.restore();
    }

    ctx.fillStyle = braking ? '#ff9d87' : '#a56059';
    if (braking) {
      ctx.shadowColor = '#ff7664';
      ctx.shadowBlur = 10;
    }
    ctx.fillRect(design.tail, -54, 13, 5);
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#f6dba2';
    ctx.fillRect(design.nose, -47, 13, 4);
  }

  drawWheel(radius, rotation, blur) {
    const { ctx } = this;
    const disc = (fraction, color) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(0, 0, radius * fraction, 0, TAU);
      ctx.fill();
    };
    disc(1.05, '#ab8d74');
    disc(1, '#241d22');
    disc(0.79, '#51434a');
    disc(0.7, '#b7a08a');
    disc(0.6, '#4f4148');
    ctx.globalAlpha = blur * 0.67;
    disc(0.56, '#c5b19d');
    ctx.globalAlpha = 1 - blur;
    ctx.rotate(rotation);
    ctx.fillStyle = '#dbc4a9';
    for (let spoke = 0; spoke < 5; spoke++) {
      ctx.fillRect(-radius * 0.065, -radius * 0.58, radius * 0.13, radius * 0.54);
      ctx.rotate(TAU / 5);
    }
    ctx.globalAlpha = 1;
    disc(0.2, '#d1b89e');
    disc(0.08, '#55424a');
  }
}
