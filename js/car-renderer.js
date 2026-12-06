const CAR_DESIGNS = {
  inline3: {
    name: 'City hatchback', paint: ['#c2d4b8', '#7c9c81', '#445b50'], trim: '#d8ddbd',
    body: 'M-138 -28 L-143 -48 L-141 -69 L-116 -106 Q-110 -113 -81 -113 H3 Q25 -113 64 -75 L106 -67 Q132 -61 139 -44 L142 -28 Q135 -21 115 -20 H-125 Z',
    glass: 'M-127 -72 L-106 -103 H-56 V-72 Z M-48 -72 V-103 H1 Q19 -103 48 -72 Z',
    panels: 'M-127 -79 L-124 -63 L-124 -44 M-54 -72 L-56 -43 Q-42 -34 -13 -34 M41 -69 L39 -43 Q35 -33 18 -33 M-125 -61 Q-64 -58 58 -57',
    trimLine: 'M-52 -62 H-42 M14 -62 H24 M-35 -29 H42',
    lights: ['M118 -56 Q134 -54 136 -46 L121 -48 Z', 'M-139 -65 L-128 -62 L-130 -48 L-139 -49 Z'],
    rear: -86, front: 86, mirror: [41, -73, 12, 7], wheel: 21, spokes: 5,
  },
  inline4: {
    name: 'Sport sedan', paint: ['#e0d2a8', '#ac9769', '#695640'], trim: '#eddbac',
    body: 'M-153 -28 L-158 -49 L-141 -62 L-114 -66 Q-78 -105 -38 -105 H24 Q55 -104 83 -70 L134 -62 Q152 -57 158 -42 L160 -27 L149 -21 H-141 Z',
    glass: 'M-98 -70 Q-70 -97 -38 -97 H-16 V-70 Z M-8 -70 V-97 H24 Q47 -96 69 -70 Z',
    panels: 'M-92 -69 L-84 -58 L-77 -37 M-16 -69 L-19 -39 M61 -68 L59 -45 Q57 -36 47 -32 M-141 -58 Q-49 -56 70 -55',
    trimLine: 'M-53 -61 H-41 M24 -61 H36 M-61 -29 H64',
    lights: ['M135 -56 L151 -52 L155 -47 L136 -48 Z', 'M-152 -51 L-132 -53 L-135 -47 L-151 -44 Z'],
    rear: -98, front: 101, mirror: [61, -71, 13, 7], wheel: 22, spokes: 7,
  },
  inline6: {
    name: 'Grand tourer', paint: ['#b8c8d9', '#7d8faf', '#4c5872'], trim: '#c4ccdf',
    body: 'M-163 -28 L-165 -47 L-149 -59 L-122 -64 Q-96 -94 -50 -101 Q-13 -105 15 -88 L49 -68 L138 -63 Q161 -58 167 -42 L169 -27 L157 -21 H-150 Z',
    glass: 'M-110 -68 Q-77 -94 -42 -96 L-51 -68 Z M-43 -68 L-33 -96 Q3 -97 35 -68 Z',
    panels: 'M-38 -68 L-43 -53 L-38 -34 Q4 -30 55 -34 L64 -48 M-145 -54 Q-62 -46 69 -56 Q111 -65 147 -59',
    trimLine: 'M-25 -59 H-10 M61 -51 H76 M63 -47 H76 M-65 -28 H72',
    lights: ['M143 -57 Q158 -55 164 -47 Q152 -47 142 -51 Z', 'M-160 -48 L-135 -51 Q-131 -51 -133 -47 L-159 -43 Z'],
    rear: -106, front: 110, mirror: [27, -70, 14, 6], wheel: 23, spokes: 6,
  },
  v8: {
    name: 'Muscle coupe', paint: ['#eab08e', '#ab593d', '#623328'], trim: '#e8be94',
    body: 'M-188 -34 L-190 -44 L-184 -51 L-184 -66 L-192 -69 L-190 -74 L-155 -75 Q-120 -84 -99 -102 Q-83 -113 -52 -113 H-27 Q4 -112 29 -94 L61 -72 L94 -72 L110 -82 L145 -82 L158 -74 L174 -74 L185 -64 L185 -34 L172 -24 H-166 Q-181 -26 -188 -34 Z',
    glass: 'M-144 -77 Q-119 -85 -95 -103 Q-84 -108 -69 -108 L-55 -108 L-62 -77 Z M-51 -77 L-43 -108 H-27 Q1 -107 24 -89 L39 -77 Z',
    panels: 'M-60 -76 Q-65 -63 -63 -46 L-56 -32 Q-6 -28 49 -33 L66 -57 L58 -71 M-175 -68 Q-128 -68 -83 -64 Q-29 -58 68 -64 H163 M71 -68 L104 -73 L145 -73',
    trimLine: 'M-43 -62 H-26 M-61 -30 H67 M-142 -57 L-149 -55 M135 -58 H148',
    lights: ['M170 -65 Q184 -67 187 -57 Q186 -48 177 -49 Q170 -50 170 -57 Z', 'M-184 -63 H-174 V-51 H-184 Z'],
    fascia: 'M181 -65 L194 -62 L197 -57 V-39 L185 -35 L176 -40 L177 -54 Z',
    rear: -117, front: 119, mirror: [35, -77, 12, 7], wheel: 25, spokes: 5,
  },
};

for (const design of Object.values(CAR_DESIGNS)) {
  design.body = new Path2D(design.body);
  design.glass = new Path2D(design.glass);
  design.panels = new Path2D(design.panels);
  design.trimLine = new Path2D(design.trimLine);
  design.lights = design.lights.map((path) => new Path2D(path));
  if (design.fascia) design.fascia = new Path2D(design.fascia);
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
    const roadY = designHeight / 2 + 55;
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
    ctx.fillStyle = '#2c282d';
    ctx.fillRect(0, roadY - 14, width, 5);
    ctx.fillStyle = '#ad88706b';
    ctx.fillRect(0, roadY - 14, width, 1);
    for (let x = -(travel * 0.83 % 96); x < width; x += 96) {
      ctx.fillStyle = '#46353a';
      ctx.fillRect(x + 21, roadY - 15, 3, 7);
      ctx.fillStyle = '#d9a779';
      ctx.fillRect(x + 21, roadY - 15, 3, 1.5);
    }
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
    ctx.fillStyle = '#694e48';
    ctx.fillRect(x + 7, y - 11, 1, 5);
    ctx.fillRect(x + 25, y - 11, 1, 5);
    ctx.fillRect(x + 14, y - 10, 5, 10);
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
    ctx.fillStyle = '#483b415f';
    ctx.fillRect(0, y + 52, width, 14);
    ctx.fillStyle = '#ba94754d';
    ctx.fillRect(0, y + 53, width, 1);
    ctx.fillStyle = '#c5a18b60';
    for (let x = -(travel % 86); x < width; x += 86) {
      ctx.fillRect(x, y + 37, 41, 2);
      ctx.fillRect(x + 51, y - 20, 2, 8);
    }
  }

  drawCar(gearbox, design, braking, playbackRate) {
    const { ctx } = this;
    const shadowWidth = (design.front - design.rear) / 2 + 47;
    ctx.save();
    ctx.scale(1, 0.077);
    const shadow = ctx.createRadialGradient(0, 0, 0, 0, 0, shadowWidth);
    shadow.addColorStop(0, '#120d13b8');
    shadow.addColorStop(0.75, '#150e16a0');
    shadow.addColorStop(1, '#150e1600');
    ctx.fillStyle = shadow;
    ctx.beginPath();
    ctx.arc(0, 0, shadowWidth, 0, TAU);
    ctx.fill();
    ctx.restore();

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
    const reflection = ctx.createLinearGradient(0, -79, 0, -37);
    reflection.addColorStop(0, '#fff0ce00');
    reflection.addColorStop(0.32, '#ffdfb33b');
    reflection.addColorStop(0.48, '#efc99211');
    reflection.addColorStop(1, '#251a2111');
    ctx.fillStyle = reflection;
    ctx.fillRect(-195, -79, 390, 45);
    ctx.fillStyle = '#24191e54';
    ctx.fillRect(-195, -34, 390, 12);
    ctx.strokeStyle = '#38262b98';
    ctx.lineWidth = 1.35;
    ctx.stroke(design.panels);
    ctx.strokeStyle = design.trim;
    ctx.lineWidth = 1.5;
    ctx.globalAlpha = 0.77;
    ctx.stroke(design.trimLine);
    ctx.restore();

    const glass = ctx.createLinearGradient(0, -100, 0, -69);
    glass.addColorStop(0, '#6e626a');
    glass.addColorStop(1, '#322b36');
    ctx.fillStyle = glass;
    ctx.fill(design.glass);
    ctx.strokeStyle = '#e6c6a28c';
    ctx.lineWidth = 1.2;
    ctx.stroke(design.glass);
    ctx.save();
    ctx.clip(design.glass);
    ctx.fillStyle = '#f6d2b61d';
    ctx.beginPath();
    ctx.moveTo(-148, -99);
    ctx.lineTo(23, -98);
    ctx.lineTo(106, -78);
    ctx.lineTo(-148, -87);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    if (design.fascia) this.drawFascia(design.fascia);
    this.drawMirror(design);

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
      this.drawWheel(radius, rotation, blur, design.spokes);
      ctx.restore();
    }

    const [headlamp, taillamp] = design.lights;
    ctx.fillStyle = braking ? '#ffa084' : '#b56764';
    if (braking) {
      ctx.shadowColor = '#ff7664';
      ctx.shadowBlur = 10;
    }
    ctx.fill(taillamp);
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#f6dba2';
    ctx.fill(headlamp);
    ctx.strokeStyle = '#30262a';
    ctx.lineWidth = 1;
    ctx.stroke(taillamp);
    ctx.stroke(headlamp);
  }

  drawFascia(fascia) {
    const { ctx } = this;
    ctx.fillStyle = '#252126';
    ctx.strokeStyle = '#d2ad8b';
    ctx.lineWidth = 1.5;
    ctx.fill(fascia);
    ctx.stroke(fascia);
    ctx.save();
    ctx.clip(fascia);
    ctx.fillStyle = '#9b7d6d';
    for (let y = -61; y <= -39; y += 4) ctx.fillRect(180, y, 16, 1);
    ctx.restore();
    ctx.strokeStyle = '#debe9c';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(164, -36);
    ctx.lineTo(189, -35);
    ctx.lineTo(197, -39);
    ctx.stroke();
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

  drawWheel(radius, rotation, blur, spokes) {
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
    disc(0.62, '#4f4148');
    disc(0.53, '#75646a');
    ctx.fillStyle = '#9c6052';
    ctx.fillRect(radius * 0.36, -radius * 0.15, radius * 0.15, radius * 0.3);
    ctx.globalAlpha = blur * 0.67;
    disc(0.56, '#c5b19d');
    ctx.globalAlpha = 1 - blur;
    ctx.rotate(rotation);
    ctx.fillStyle = '#dbc4a9';
    for (let spoke = 0; spoke < spokes; spoke++) {
      ctx.fillRect(-radius * 0.065, -radius * 0.58, radius * 0.13, radius * 0.54);
      ctx.rotate(TAU / spokes);
    }
    ctx.globalAlpha = 1;
    disc(0.23, '#d1b89e');
    ctx.fillStyle = '#665257';
    for (let lug = 0; lug < 5; lug++) {
      ctx.beginPath();
      ctx.arc(0, radius * 0.15, radius * 0.027, 0, TAU);
      ctx.fill();
      ctx.rotate(TAU / 5);
    }
    disc(0.08, '#55424a');
  }
}
