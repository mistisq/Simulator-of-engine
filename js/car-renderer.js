const CAR_DESIGNS = {
  inline3: {
    name: 'City hatchback', paint: ['#c2d4b8', '#7c9c81', '#445b50'], trim: '#d8ddbd',
    body: 'M-138 -28 L-143 -48 L-141 -69 L-116 -106 Q-110 -113 -81 -113 H3 Q25 -113 64 -75 L106 -67 Q132 -61 139 -44 L142 -28 Q135 -21 115 -20 H-125 Z',
    glass: 'M-127 -72 L-106 -103 H-56 V-72 Z M-48 -72 V-103 H1 Q19 -103 48 -72 Z',
    rear: -86, front: 86, tail: -135, nose: 121, door: -48, mirror: [41, -73, 12, 7], wheel: 21,
  },
  inline4: {
    name: 'Sport sedan', paint: ['#e0d2a8', '#ac9769', '#695640'], trim: '#eddbac',
    body: 'M-153 -28 L-158 -49 L-141 -62 L-114 -66 Q-78 -105 -38 -105 H24 Q55 -104 83 -70 L134 -62 Q152 -57 158 -42 L160 -27 L149 -21 H-141 Z',
    glass: 'M-98 -70 Q-70 -97 -38 -97 H-16 V-70 Z M-8 -70 V-97 H24 Q47 -96 69 -70 Z',
    rear: -98, front: 101, tail: -150, nose: 139, door: -17, mirror: [61, -71, 13, 7], wheel: 22,
  },
  inline6: {
    name: 'Grand tourer', paint: ['#b8c8d9', '#7d8faf', '#4c5872'], trim: '#c4ccdf',
    body: 'M-163 -28 L-165 -47 L-149 -59 L-122 -64 Q-96 -94 -50 -101 Q-13 -105 15 -88 L49 -68 L138 -63 Q161 -58 167 -42 L169 -27 L157 -21 H-150 Z',
    glass: 'M-110 -68 Q-77 -94 -42 -96 L-51 -68 Z M-43 -68 L-33 -96 Q3 -97 35 -68 Z',
    rear: -106, front: 110, tail: -158, nose: 149, door: -42, mirror: [27, -70, 14, 6], wheel: 23,
  },
  v8: {
    name: 'Muscle coupe', paint: ['#eeb093', '#bd704f', '#763e31'], trim: '#ebbe9a',
    body: 'M-171 -28 L-173 -62 L-126 -65 L-91 -99 Q-81 -104 -55 -104 H-10 L45 -70 H85 L95 -77 H131 L149 -68 L169 -63 L176 -53 L178 -28 L164 -21 H-158 Z',
    glass: 'M-114 -71 L-87 -96 H-48 L-58 -71 Z M-49 -71 L-39 -96 H-11 L29 -71 Z',
    rear: -111, front: 113, tail: -169, nose: 156, door: -46, mirror: [24, -73, 10, 7], wheel: 24,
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

  draw(gearbox, brake, design, playbackRate, now) {
    const { canvas, ctx } = this;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.round(canvas.clientWidth * ratio);
    const height = Math.round(canvas.clientHeight * ratio);
    if (!width || !height) return;
    const braking = brake > 0;
    const travel = gearbox.distance * 9;
    const targetLead = Math.min(travel, gearbox.speed * 4, 58);
    const dt = Math.min((now - (this.lastFrame ?? now)) / 1000, 0.05);
    this.lastFrame = now;
    const previousLead = this.gearbox === gearbox ? this.lead : targetLead;
    const easedLead = previousLead + (targetLead - previousLead) * (1 - Math.exp(-dt / 0.26));
    const lead = Math.abs(easedLead - targetLead) < 0.05 ? targetLead : easedLead;
    this.gearbox = gearbox;
    if (canvas.width === width && canvas.height === height &&
      this.distance === gearbox.distance && this.braking === braking &&
      this.design === design && this.playbackRate === playbackRate && this.lead === lead) return;
    this.distance = gearbox.distance;
    this.lead = lead;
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
    const cameraTravel = travel - lead;
    this.drawLandscape(designWidth, designHeight, roadY, cameraTravel);
    this.drawRoad(designWidth, designHeight, roadY, cameraTravel);

    ctx.translate(designWidth / 2 - 29 + lead, roadY);
    this.drawCar(gearbox, design, braking, playbackRate);
  }

  drawLandscape(width, height, roadY, travel) {
    const { ctx } = this;
    const horizon = roadY - 54;
    const sky = ctx.createLinearGradient(0, 0, 0, horizon);
    sky.addColorStop(0, '#2b2436');
    sky.addColorStop(0.6, '#624955');
    sky.addColorStop(1, '#a97465');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, width, height);

    const sunX = width * 0.72;
    const sunY = horizon - 123;
    const glow = ctx.createRadialGradient(sunX, sunY, 20, sunX, sunY, 112);
    glow.addColorStop(0, '#e4ab8150');
    glow.addColorStop(1, '#e4ab8100');
    ctx.fillStyle = glow;
    ctx.fillRect(sunX - 112, sunY - 112, 224, 224);
    ctx.fillStyle = '#dfb995';
    ctx.beginPath();
    ctx.arc(sunX, sunY, 27, 0, TAU);
    ctx.fill();

    for (const [position, y, length] of [[0.04, -150, 130], [0.29, -175, 73], [0.78, -169, 103], [0.54, -85, 113]]) {
      const x = width * position;
      const cloudY = horizon + y;
      const cloud = ctx.createLinearGradient(x, cloudY - 12, x, cloudY + 8);
      cloud.addColorStop(0, '#dbad9a00');
      cloud.addColorStop(0.65, '#e4b5a52b');
      cloud.addColorStop(1, '#e4b5a500');
      ctx.fillStyle = cloud;
      ctx.beginPath();
      ctx.moveTo(x, cloudY);
      ctx.bezierCurveTo(x + length * 0.30, cloudY + 4, x + length * 0.48, cloudY - 18, x + length, cloudY - 3);
      ctx.quadraticCurveTo(x + length * 0.68, cloudY + 10, x, cloudY);
      ctx.fill();
    }

    this.drawRidge(width, roadY - 48, travel * 0.07, 93, '#765567');
    this.drawRidge(width, roadY - 28, travel * 0.16 + 152, 60, '#524553');
    this.drawRidge(width, roadY - 11, travel * 0.31 + 68, 38, '#3d393b');
    this.drawTrees(width, roadY - 12, travel * 0.5);
    const cabinX = width * 0.19 - (travel * 0.33) % (width + 170);
    const cabinY = roadY - 16;
    this.drawCabin(cabinX < -75 ? cabinX + width + 170 : cabinX, cabinY);
  }

  drawCabin(x, y) {
    const { ctx } = this;
    ctx.fillStyle = '#443636';
    ctx.fillRect(x, y - 15, 34, 15);
    ctx.fillRect(x + 23, y - 26, 4, 9);
    ctx.fillStyle = '#594346';
    ctx.beginPath();
    ctx.moveTo(x - 4, y - 15);
    ctx.lineTo(x + 14, y - 28);
    ctx.lineTo(x + 38, y - 15);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#d9a375';
    ctx.fillRect(x + 5, y - 11, 5, 5);
    ctx.fillRect(x + 23, y - 11, 5, 5);
  }

  drawRidge(width, y, travel, rise, color) {
    const { ctx } = this;
    const period = 360;
    const start = -(travel % period) - period;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(start, y);
    for (let x = start; x < width; x += period) {
      ctx.bezierCurveTo(x + 54, y + 4, x + 94, y - rise * 1.25, x + 160, y - rise);
      ctx.bezierCurveTo(x + 237, y - rise * 0.92, x + 264, y + 7, x + period, y);
    }
    ctx.lineTo(width, y + 90);
    ctx.lineTo(start, y + 90);
    ctx.fill();
  }

  drawTrees(width, y, travel) {
    const { ctx } = this;
    const period = 280;
    const start = -(travel % period) - period;
    ctx.fillStyle = '#343633';
    for (let x = start; x < width; x += period) {
      for (const [offset, size] of [[12, 32], [38, 43], [59, 25], [171, 38], [202, 48]]) {
        const t = x + offset;
        ctx.fillRect(t - 1, y - size / 3, 2, size / 3);
        ctx.beginPath();
        ctx.moveTo(t, y - size);
        ctx.lineTo(t + size * 0.23, y - size * 0.29);
        ctx.lineTo(t - size * 0.23, y - size * 0.29);
        ctx.closePath();
        ctx.fill();
      }
    }
  }

  drawRoad(width, height, y, travel) {
    const { ctx } = this;
    const road = ctx.createLinearGradient(0, y - 10, 0, y + 72);
    road.addColorStop(0, '#564446');
    road.addColorStop(0.14, '#423539');
    road.addColorStop(1, '#2a2329');
    ctx.fillStyle = road;
    ctx.fillRect(0, y - 10, width, height - y + 10);
    ctx.fillStyle = '#b59077';
    ctx.fillRect(0, y - 9, width, 1.5);
    ctx.fillStyle = '#c5a18b60';
    for (let x = -(travel % 86); x < width; x += 86) {
      ctx.fillRect(x, y + 37, 41, 2);
      ctx.fillRect(x + 51, y - 20, 2, 8);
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
    ctx.strokeStyle = '#f2d4acaa';
    ctx.lineWidth = 1.5;
    ctx.stroke(design.body);

    ctx.save();
    ctx.clip(design.body);
    ctx.fillStyle = '#f6ddb330';
    ctx.fillRect(-180, -66, 360, 3);
    ctx.globalAlpha = 0.62;
    ctx.fillStyle = design.trim;
    ctx.fillRect(-180, -32, 360, 1.7);
    ctx.globalAlpha = 1;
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
    this.drawMirror(design);
    ctx.fillStyle = '#292328';
    ctx.fillRect(design.nose - 8, -38, 19, 4);
    ctx.fillStyle = '#b7a18d';
    ctx.fillRect(design.tail + 2, -28, 11, 2);

    const radius = design.wheel;
    const rotation = (gearbox.distance / WHEEL_RADIUS) % TAU;
    // Fade the spokes before frame-rate aliasing makes them look like they reverse.
    const blur = clamp((gearbox.speed * playbackRate - 3) / 6, 0, 1);
    for (const x of [design.rear, design.front]) {
      ctx.save();
      ctx.translate(x, -radius);
      ctx.beginPath();
      ctx.arc(0, 0, radius + 3, Math.PI, TAU);
      ctx.strokeStyle = '#2d2227';
      ctx.lineWidth = 3;
      ctx.stroke();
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

  drawMirror(design) {
    const { ctx } = this;
    const [x, y, width, height] = design.mirror;
    // The near-side mirror sits at the A-pillar, attached to the door by a short stalk.
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = '#30292d';
    ctx.beginPath();
    ctx.moveTo(-3, 0);
    ctx.lineTo(3, -1);
    ctx.lineTo(5, 8);
    ctx.lineTo(-5, 8);
    ctx.closePath();
    ctx.fill();

    const shell = ctx.createLinearGradient(0, -height, 0, 1);
    shell.addColorStop(0, design.paint[0]);
    shell.addColorStop(1, design.paint[2]);
    ctx.fillStyle = shell;
    ctx.strokeStyle = '#3e3033';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-width * 0.62, -height * 0.48);
    ctx.quadraticCurveTo(-width * 0.65, -height, 0, -height);
    ctx.quadraticCurveTo(width * 0.40, -height, width * 0.42, -height * 0.45);
    ctx.quadraticCurveTo(width * 0.40, 0, 0, 0);
    ctx.lineTo(-width * 0.50, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#dcc5a6';
    ctx.fillRect(-width * 0.45, -height * 0.72, width * 0.45, 1);
    ctx.restore();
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
