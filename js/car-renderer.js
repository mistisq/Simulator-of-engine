const WEATHER_SURFACES = PHYSICS_CONFIG.traction.weather;

// Headlight beam origins and lens outlines use the original body sprite pixels.
const CAR_SPRITES = {
  inline3: { x: -150, y: -139.17, width: 300, wheel: 27.2, rear: -106.52, front: 92.23, headlightPixel: [572, 154], headlightLens: 'M 508 127 Q 536 125 564 142 Q 575 148 579 155 Q 580 163 570 160 L 548 154 Q 525 143 508 127 Z', brakeLight: [-136, -76] },
  inline4: { x: -162.5, y: -109.47, width: 325, wheel: 24.89, rear: -97.95, front: 97.79, headlightPixel: [627, 116], headlightLens: 'M 574 103 Q 595 102 622 108 Q 630 110 632 119 Q 614 125 592 117 Q 580 112 574 103 Z', brakeLight: [-148, -65] },
  flat4: { x: -156, y: -109.02, width: 312, wheel: 24.74, rear: -105.51, front: 90.41, headlightPixel: [588, 122], headlightLens: 'M 533 103 Q 561 101 591 115 Q 597 121 593 127 Q 578 130 555 121 Q 542 115 533 103 Z', brakeLight: [-138, -67] },
  inline5: { x: -173.5, y: -109.61, width: 347, wheel: 25.38, rear: -97.49, front: 114.44, headlightPixel: [671, 123], headlightLens: 'M 623 112 Q 647 110 674 117 Q 678 121 674 126 Q 646 130 623 112 Z', brakeLight: [-161, -64] },
  v6: { x: -175, y: -103.03, width: 350, wheel: 25.59, rear: -102.61, front: 104.39, headlightPixel: [676, 110], headlightLens: 'M 632 100 Q 647 95 670 100 Q 678 101 681 112 Q 669 116 644 113 Q 637 110 632 100 Z', brakeLight: [-155, -59] },
  inline6: { x: -175, y: -105.09, width: 350, wheel: 28.18, rear: -102.75, front: 113.57, headlightPixel: [683, 109], headlightLens: 'M 633 97 Q 655 95 681 101 Q 689 102 689 109 Q 685 114 660 111 Q 644 107 633 97 Z', brakeLight: [-156, -62] },
  v8: { x: -180, y: -108.81, width: 360, wheel: 28.39, rear: -101.83, front: 114.1, headlightPixel: [700, 109], headlightLens: 'M 666 102 L 671 103 Q 673 107 679 107 L 705 108 L 702 111 L 679 110 Q 671 110 666 102 Z', brakeLight: [-169, -65] },
};

// Bounds relative to the headlight, with room for the feathered beam and road spill.
const HEADLIGHT_LAYER = { left: -12, top: -100, width: 280, height: 132 };

const NIGHT_RIM_COLORS = ['#535860', '#2c3037', '#171b20'];
const NIGHT_GOLD_RIM_COLORS = ['#817355', '#5c4c32', '#3b2c23'];
const DEFAULT_RIM_COLORS = ['#979da6', '#50555e', '#292d35'];

const CAR_DESIGNS = {
  inline3: {
    name: 'City hatchback', paint: ['#a9b0b8', '#666c75', '#353942'], trim: '#c3c9d0',
    body: 'M-138 -28 L-143 -48 L-141 -69 L-116 -106 Q-110 -113 -81 -113 H3 Q25 -113 64 -75 L106 -67 Q132 -61 139 -44 L142 -28 Q135 -21 115 -20 H-125 Z',
    glass: 'M-127 -72 L-106 -103 H-56 V-72 Z M-48 -72 V-103 H1 Q19 -103 48 -72 Z',
    panels: 'M-127 -79 L-124 -63 L-124 -44 M-54 -72 L-56 -43 Q-42 -34 -13 -34 M41 -69 L39 -43 Q35 -33 18 -33 M-125 -61 Q-64 -58 58 -57',
    trimLine: 'M-52 -62 H-42 M14 -62 H24 M-35 -29 H42',
    lights: ['M118 -56 Q134 -54 136 -46 L121 -48 Z', 'M-139 -65 L-128 -62 L-130 -48 L-139 -49 Z'],
    rear: -86, front: 86, mirror: [41, -73, 12, 7], wheel: 21, spokes: 5,
  },
  inline4: {
    name: 'Sport sedan', paint: ['#5696ec', '#225cb9', '#142950'], trim: '#83b4fb',
    body: 'M-153 -28 L-158 -49 L-141 -62 L-114 -66 Q-78 -105 -38 -105 H24 Q55 -104 83 -70 L134 -62 Q152 -57 158 -42 L160 -27 L149 -21 H-141 Z',
    glass: 'M-98 -70 Q-70 -97 -38 -97 H-16 V-70 Z M-8 -70 V-97 H24 Q47 -96 69 -70 Z',
    panels: 'M-92 -69 L-84 -58 L-77 -37 M-16 -69 L-19 -39 M61 -68 L59 -45 Q57 -36 47 -32 M-141 -58 Q-49 -56 70 -55',
    trimLine: 'M-53 -61 H-41 M24 -61 H36 M-61 -29 H64',
    exteriorTrim: 'M-153 -70 L-121 -70 L-123 -66 L-151 -65 Z M-141 -67 H-137 L-137 -59 L-142 -59 Z M-129 -67 H-125 L-125 -61 L-130 -61 Z',
    lights: ['M135 -56 L151 -52 L155 -47 L136 -48 Z', 'M-152 -51 L-132 -53 L-135 -47 L-151 -44 Z'],
    rear: -98, front: 101, mirror: [61, -71, 13, 7], wheel: 22, spokes: 7,
  },
  flat4: {
    name: 'Rally hatchback', paint: ['#ffffff', '#eceff2', '#adb6c1'], trim: '#fffcf5', rim: ['#efd393', '#ad8947', '#695033'],
    body: 'M-149 -33 Q-154 -43 -151 -61 L-151 -76 L-141 -80 L-119 -104 Q-111 -111 -86 -111 H-10 Q16 -111 48 -87 L70 -70 L125 -64 Q145 -60 150 -48 L152 -34 L140 -27 H-136 Z',
    glass: 'M-130 -77 L-112 -102 H-57 V-77 Z M-49 -77 V-102 H-11 Q13 -102 45 -77 Z',
    panels: 'M-136 -73 Q-60 -66 66 -66 M-56 -76 L-59 -47 L-47 -37 M44 -77 L43 -43 L25 -35',
    trimLine: 'M-50 -69 H-39 M7 -69 H18 M-58 -31 H57 M-115 -107 H-38',
    livery: [
      ['#bf2d43', 'M-154 -69 L-111 -65 L-38 -53 L56 -56 L43 -50 L-45 -47 L-117 -57 L-154 -55 Z M-148 -47 L-104 -40 L-62 -33 L60 -36 L43 -30 L-66 -27 L-113 -34 L-148 -38 Z'],
      ['#c49d54', 'M-150 -72 L-110 -68 L-38 -56 L61 -59 L56 -57 L-38 -54 L-111 -66 L-150 -70 Z'],
    ],
    exteriorTrim: 'M-145 -99 Q-133 -103 -119 -103 L-123 -98 L-139 -94 L-145 -92 Z',
    lights: ['M130 -60 L144 -57 L148 -51 L133 -52 Z', 'M-148 -76 L-137 -72 L-138 -59 L-149 -61 Z'],
    rear: -92, front: 94, mirror: [39, -78, 12, 6], wheel: 23, spokes: 5,
  },
  inline5: {
    name: 'Sport wagon', paint: ['#75cfaa', '#248566', '#123d35'], trim: '#9edcc4',
    body: 'M-166 -31 Q-172 -43 -167 -67 L-162 -80 L-144 -103 Q-139 -111 -108 -111 H-23 Q10 -110 41 -90 L68 -71 L139 -62 Q160 -58 167 -46 L171 -32 L158 -24 H-153 Z',
    glass: 'M-151 -78 L-134 -103 H-94 V-76 Z M-86 -76 V-103 H-49 V-76 Z M-41 -76 V-103 H-22 Q8 -102 42 -76 Z',
    panels: 'M-146 -69 Q-75 -65 82 -65 M-91 -76 L-96 -51 L-82 -36 M-45 -76 L-49 -38 M45 -76 L50 -45 L39 -33',
    trimLine: 'M-82 -68 H-73 M-25 -68 H-14 M-69 -29 H61',
    exteriorTrim: 'M-125 -109 Q-123 -117 -113 -117 H-38 Q-28 -117 -25 -111 L-30 -111 Q-32 -114 -38 -114 H-112 Q-118 -114 -120 -109 Z',
    lights: ['M142 -60 Q155 -57 163 -51 L146 -51 Z', 'M-165 -73 L-154 -70 L-154 -56 L-166 -55 Z'],
    rear: -103, front: 107, mirror: [37, -77, 13, 7], wheel: 23, spokes: 7,
  },
  inline6: {
    name: 'Grand tourer', paint: ['#ae91d4', '#7451a0', '#33254d'], trim: '#c7a9e8',
    body: 'M-163 -28 L-165 -47 L-149 -59 L-122 -64 Q-96 -94 -50 -101 Q-13 -105 15 -88 L49 -68 L138 -63 Q161 -58 167 -42 L169 -27 L157 -21 H-150 Z',
    glass: 'M-110 -68 Q-77 -94 -42 -96 L-51 -68 Z M-43 -68 L-33 -96 Q3 -97 35 -68 Z',
    panels: 'M-38 -68 L-43 -53 L-38 -34 Q4 -30 55 -34 L64 -48 M-145 -54 Q-62 -46 69 -56 Q111 -65 147 -59',
    trimLine: 'M-25 -59 H-10 M61 -51 H76 M63 -47 H76 M-65 -28 H72',
    livery: [['#383240', 'M49 -68 L137 -64 Q158 -61 164 -52 L148 -55 L63 -62 Z']],
    lights: ['M143 -57 Q158 -55 164 -47 Q152 -47 142 -51 Z', 'M-160 -48 L-135 -51 Q-131 -51 -133 -47 L-159 -43 Z'],
    rear: -106, front: 110, mirror: [27, -70, 14, 6], wheel: 23, spokes: 6,
  },
  v6: {
    name: 'Touring coupe', paint: ['#688fcf', '#2c52a1', '#182747'], trim: '#9abcea',
    body: 'M-176 -43 L-172 -63 L-128 -70 Q-102 -91 -77 -101 Q-59 -111 -34 -111 H-6 Q30 -111 67 -76 L140 -68 Q168 -64 177 -54 L183 -39 L176 -27 L159 -22 H-149 L-170 -27 Z',
    glass: 'M-120 -72 Q-96 -92 -65 -99 L-55 -102 L-57 -73 Z M-47 -73 L-44 -102 H-9 Q14 -102 46 -73 Z',
    panels: 'M-54 -75 Q-57 -66 -56 -46 L-43 -34 H46 L58 -53 L52 -74 M-155 -59 Q-115 -59 -74 -63 Q-2 -54 69 -64 L144 -56',
    trimLine: 'M-35 -64 H-22 M-66 -29 H63 M128 -53 H148',
    livery: [['#f0f2f5', 'M-49 -112 H-32 L-16 -103 H-49 Z M74 -76 L119 -71 L145 -66 L137 -63 L83 -69 Z']],
    exteriorTrim: 'M-173 -79 L-128 -80 L-130 -76 L-171 -75 Z M-161 -77 H-157 L-153 -65 L-158 -64 Z M-141 -77 H-137 L-133 -68 L-138 -67 Z',
    lights: ['M152 -57 L170 -51 L172 -47 L151 -50 Z', 'M-168 -54 Q-155 -59 -144 -56 L-149 -51 L-170 -49 Z'],
    rear: -108, front: 111, mirror: [40, -74, 13, 6], wheel: 24, spokes: 8,
  },
  v8: {
    name: 'V8 fastback', paint: ['#63676e', '#30333a', '#14151a'], trim: '#92969d',
    body: 'M-182 -48 L-179 -61 L-150 -67 C-125 -70 -105 -87 -79 -98 Q-54 -111 -19 -109 C16 -108 41 -93 66 -72 L137 -68 Q168 -65 181 -55 L184 -43 L180 -27 L165 -22 L147 -25 H-149 L-175 -28 Z',
    glass: 'M-132 -71 C-101 -79 -86 -94 -57 -100 L-49 -101 L-53 -73 Z M-44 -73 L-40 -102 C-8 -103 14 -94 37 -80 L49 -72 Z',
    panels: 'M-52 -73 Q-56 -59 -55 -46 Q-53 -37 -43 -34 H38 Q51 -35 57 -46 L62 -66 M-161 -61 Q-117 -61 -78 -63 Q-4 -56 67 -63 Q114 -65 151 -55',
    trimLine: 'M-35 -65 H-25 M-66 -28 H70 M87 -60 L137 -55',
    livery: [['#a63547', 'M-55 -110 H-39 L-24 -102 H-50 Z M95 -72 L119 -68 L158 -56 L148 -54 L110 -63 Z']],
    exteriorTrim: 'M-182 -63 L-152 -69 L-154 -65 L-180 -60 Z M89 -67 L95 -74 Q105 -78 120 -76 L126 -69 L123 -65 Z',
    lights: ['M144 -56 Q158 -56 172 -49 L170 -45 Q153 -48 144 -52 Z', 'M-175 -53 Q-166 -56 -151 -55 L-155 -50 L-175 -49 Z'],
    rear: -112, front: 112, mirror: [42, -74, 12, 6], wheel: 24, spokes: 6,
  },
};

for (const design of Object.values(CAR_DESIGNS)) {
  design.body = new Path2D(design.body);
  design.glass = new Path2D(design.glass);
  design.panels = new Path2D(design.panels);
  design.trimLine = new Path2D(design.trimLine);
  design.livery = (design.livery ?? []).map(([color, path]) => [color, new Path2D(path)]);
  if (design.exteriorTrim) design.exteriorTrim = new Path2D(design.exteriorTrim);
  design.lights = design.lights.map((path) => new Path2D(path));
}

class CarRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.bodies = new WeakMap();
    this.nightBodies = new WeakMap();
    this.nightEffects = new WeakMap();
    this.timeOfDay = 'sunset';
    this.weather = 'clear';
    this.landscape = new Image();
    this.litLandscapes = new Map();
    this.landscape.addEventListener('load', () => { this.distance = undefined; }, { once: true });
    this.landscape.src = 'assets/alpine-landscape.webp';
    this.sprites = new WeakMap();
    for (const [engine, sprite] of Object.entries(CAR_SPRITES)) {
      const image = new Image();
      image.addEventListener('load', () => {
        const scale = sprite.width / image.naturalWidth;
        const [x, y] = sprite.headlightPixel;
        const headlight = [sprite.x + x * scale, sprite.y + y * scale];
        this.sprites.set(CAR_DESIGNS[engine], {
          ...sprite, image, headlight, lens: new Path2D(sprite.headlightLens),
        });
        this.distance = undefined;
      }, { once: true });
      image.src = 'assets/cars/' + engine + '.webp';
    }
  }

  draw(gearbox, brake, design, playbackRate, frameRemainder = 0) {
    const { canvas, ctx } = this;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.round(canvas.clientWidth * ratio);
    const height = Math.round(canvas.clientHeight * ratio);
    if (!width || !height) return;
    const braking = brake > 0;
    const distance = gearbox.distance + gearbox.speed * frameRemainder;
    const smokeClock = gearbox.front.left.smoke.length || gearbox.front.right.smoke.length ||
      gearbox.rear.left.smoke.length || gearbox.rear.right.smoke.length
      ? gearbox.time + frameRemainder : null;
    if (canvas.width === width && canvas.height === height &&
      this.distance === distance && this.braking === braking &&
      this.design === design && this.playbackRate === playbackRate &&
      this.smokeClock === smokeClock && this.lastTimeOfDay === this.timeOfDay &&
      this.lastWeather === this.weather && this.weather === 'clear' && playbackRate < 1) return;
    this.lastTimeOfDay = this.timeOfDay;
    this.lastWeather = this.weather;
    this.distance = distance;
    this.smokeClock = smokeClock;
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
    // A freely rolling tire moves one drawn circumference each revolution.
    const sprite = this.sprites.get(design);
    const geometry = sprite ?? design;
    const unitsPerMeter = geometry.wheel / WHEEL_RADIUS;
    const travel = distance * unitsPerMeter;
    this.drawLandscape(designWidth, designHeight, roadY, travel);
    this.drawRoad(designWidth, designHeight, roadY, travel, unitsPerMeter);
    this.drawLighting(designWidth, designHeight, roadY);
    const weatherTime = performance.now() / 1000 * playbackRate;
    this.drawRoadWeather(designWidth, roadY, travel, weatherTime);
    this.drawPrecipitation(designWidth, designHeight, weatherTime, false);

    ctx.save();
    ctx.translate(designWidth / 2, roadY);
    const night = this.timeOfDay === 'night';
    const lights = night && sprite ? this.nightLightLayers(sprite) : null;
    this.drawWheelSpray(geometry, gearbox.speed, weatherTime);
    this.drawCar(distance, gearbox, design, sprite, braking, playbackRate, frameRemainder, night);
    if (lights) {
      const { left, top, width, height } = HEADLIGHT_LAYER;
      // The bumper used to hide the beam's origin when it was drawn behind the car.
      ctx.drawImage(lights.beam, sprite.headlight[0] + left, top, width, height);
      ctx.drawImage(braking ? lights.brake : lights.lamps, -200, -110, 400, 110);
    }
    if (smokeClock !== null) {
      for (const axle of ['rear', 'front']) {
        this.drawSmoke(geometry[axle] + 4, gearbox[axle].right.smoke, smokeClock, distance, unitsPerMeter, -8);
        this.drawSmoke(geometry[axle], gearbox[axle].left.smoke, smokeClock, distance, unitsPerMeter, 0);
      }
    }
    ctx.restore();
    this.drawPrecipitation(designWidth, designHeight, weatherTime, true);
    if (playbackRate === 1) this.drawWind(designWidth, roadY, weatherTime, travel);
  }

  skyLayer(width, height, roadY) {
    if (this.sky?.width === width && this.sky.height === height) return this.sky.canvas;
    const canvas = document.createElement('canvas');
    const scale = Math.min(1, 1024 / Math.max(width, height));
    canvas.width = Math.ceil(width * scale);
    canvas.height = Math.ceil(height * scale);
    const ctx = canvas.getContext('2d');
    ctx.scale(canvas.width / width, canvas.height / height);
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

    this.sky = { canvas, width, height };
    return canvas;
  }

  drawLandscape(width, height, roadY, travel) {
    const { ctx } = this;
    if (this.landscape.naturalWidth) {
      this.drawPanorama(this.litLandscape(), width, roadY - 9, travel * 0.16);
    } else {
      ctx.drawImage(this.skyLayer(width, height, roadY), 0, 0, width, height);
      this.drawRidge(width, roadY - 28, travel * 0.16, 60, '#524553');
      this.drawTrees(width, roadY - 12, travel * 0.5);
    }
    ctx.fillStyle = '#535653';
    ctx.fillRect(0, roadY - 14, width, 5);
    ctx.fillStyle = '#d7c6a68c';
    ctx.fillRect(0, roadY - 14, width, 1);
    for (let x = -(travel * 0.83 % 96); x < width; x += 96) {
      ctx.fillStyle = '#515753';
      ctx.fillRect(x + 21, roadY - 15, 3, 7);
      ctx.fillStyle = '#d9a779';
      ctx.fillRect(x + 21, roadY - 15, 3, 1.5);
    }
  }

  litLandscape() {
    if (this.timeOfDay === 'sunset') return this.landscape;
    const cached = this.litLandscapes.get(this.timeOfDay);
    if (cached) return cached;

    // Grade the whole panorama once so every scrolling tile shares the same light.
    const night = this.timeOfDay === 'night';
    const canvas = document.createElement('canvas');
    canvas.width = this.landscape.naturalWidth;
    canvas.height = this.landscape.naturalHeight;
    const ctx = canvas.getContext('2d');
    ctx.filter = night
      ? 'grayscale(0.85) brightness(0.30) contrast(1.12)'
      : 'saturate(0.70) brightness(1.12)';
    ctx.drawImage(this.landscape, 0, 0);
    ctx.filter = 'none';

    const light = ctx.createLinearGradient(0, 0, 0, canvas.height);
    if (night) {
      light.addColorStop(0, '#081630de');
      light.addColorStop(0.42, '#25395470');
      light.addColorStop(1, '#12233765');
    } else {
      light.addColorStop(0, '#a7d2f1b0');
      light.addColorStop(0.40, '#cfe6f370');
      light.addColorStop(0.66, '#d9edf41c');
      light.addColorStop(1, '#d9edf400');
    }
    ctx.fillStyle = light;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    this.litLandscapes.set(this.timeOfDay, canvas);
    return canvas;
  }

  drawPanorama(image, width, height, travel) {
    const { ctx } = this;
    const tileWidth = Math.max(width, height * (image.naturalWidth ?? image.width) / (image.naturalHeight ?? image.height));
    const period = tileWidth * 2;
    const offset = travel % period;
    for (let tile = 0, x = -offset; x < width; tile++, x += tileWidth) {
      if (x + tileWidth <= 0) continue;
      ctx.save();
      ctx.translate(tile % 2 ? x + tileWidth : x, 0);
      if (tile % 2) ctx.scale(-1, 1);
      ctx.drawImage(image, 0, 0, tileWidth, height);
      ctx.restore();
    }
  }

  drawLighting(width, height, roadY) {
    const { ctx } = this;
    const night = this.timeOfDay === 'night';
    if (!this.landscape.naturalWidth && this.timeOfDay !== 'sunset') {
      ctx.fillStyle = night ? '#101e39a8' : '#cde8fa61';
      ctx.fillRect(0, 0, width, roadY - 9);
    }

    if (night) {
      ctx.fillStyle = '#14243b50';
      ctx.fillRect(0, roadY - 9, width, height - roadY + 9);
    }
    if (this.weather === 'clear') return;
    const snow = this.weather === 'snow';
    const haze = ctx.createLinearGradient(0, roadY * 0.4, 0, roadY);
    haze.addColorStop(0, '#dbe5ec00');
    haze.addColorStop(1, snow ? '#e6eff570' : '#afc6d633');
    ctx.fillStyle = haze;
    ctx.fillRect(0, 0, width, roadY - 9);

    const road = ctx.createLinearGradient(0, roadY - 10, 0, roadY + 66);
    road.addColorStop(0, snow ? '#e5edf5bb' : '#98b4c45c');
    road.addColorStop(0.42, snow ? '#a6bac530' : '#536e7b38');
    road.addColorStop(1, snow ? '#e4edf27d' : '#16293574');
    ctx.fillStyle = road;
    ctx.fillRect(0, roadY - 10, width, height - roadY + 10);
  }

  drawRoadWeather(width, roadY, travel, time) {
    const { ctx } = this;
    if (this.weather === 'snow') {
      // Uneven banks stay anchored to the road as it scrolls.
      const period = 74;
      for (let x = -(travel % period) - period; x < width; x += period) {
        ctx.fillStyle = '#b9c5cd';
        ctx.beginPath();
        ctx.moveTo(x, roadY - 9);
        ctx.bezierCurveTo(x + 20, roadY - 20, x + 49, roadY - 11, x + period, roadY - 9);
        ctx.lineTo(x + period, roadY - 6);
        ctx.lineTo(x, roadY - 6);
        ctx.fill();
        ctx.fillStyle = '#e4edf0a8';
        ctx.fillRect(x + 14, roadY - 12, 32, 1);
        ctx.fillStyle = '#cfdae29c';
        ctx.beginPath();
        ctx.ellipse(x + 29, roadY + 59, 38, 3.6, 0, 0, TAU);
        ctx.fill();
      }
      return;
    }
    if (this.weather !== 'rain') return;

    const period = 210;
    for (let x = -(travel % period) - period; x < width; x += period) {
      ctx.fillStyle = '#9fb5c239';
      ctx.beginPath();
      ctx.ellipse(x + 55, roadY + 24, 45, 3.5, 0, 0, TAU);
      ctx.ellipse(x + 148, roadY + 48, 32, 2.5, 0, 0, TAU);
      ctx.fill();
      for (let i = 0; i < 5; i++) {
        const age = (time * (1.7 + i * 0.12) + i * 0.31) % 1;
        ctx.globalAlpha = (1 - age) * 0.62;
        ctx.strokeStyle = '#cbdce3';
        ctx.lineWidth = 0.7;
        ctx.beginPath();
        ctx.ellipse(x + 24 + i * 39, roadY + 14 + (i * 19) % 41, 0.7 + age * 5, 0.4 + age * 1.5, 0, 0, TAU);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
  }

  drawWheelSpray(geometry, speed, time) {
    if (this.weather === 'clear' || speed < 0.5) return;
    const { ctx } = this;
    const snow = this.weather === 'snow';
    const strength = clamp(speed / 22, 0, 1);
    ctx.fillStyle = snow ? '#e7eef2' : '#bad0dc';
    for (const axle of [geometry.rear, geometry.front]) {
      for (let i = 0; i < 16; i++) {
        const age = (time * (2.4 + i % 4 * 0.34) + i * 0.618) % 1;
        const x = axle - 3 - age * (8 + strength * (50 + i % 5 * 7));
        const y = -1 - Math.sin(age * Math.PI) * strength * (4 + i % 7 * 2);
        ctx.globalAlpha = (1 - age) * strength * (snow ? 0.52 : 0.42);
        ctx.beginPath();
        ctx.ellipse(x, y, 0.7 + age * (snow ? 2.2 : 3.2), 0.45 + age * 0.65, 0, 0, TAU);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }

  drawPrecipitation(width, height, time, near) {
    if (this.weather === 'clear') return;
    const { ctx } = this;
    const snow = this.weather === 'snow';
    const margin = 20;
    const count = near ? 28 : 65;
    ctx.beginPath();
    for (let i = 0; i < count; i++) {
      const seed = i + (near ? 89 : 0);
      const wind = snow ? (near ? 19 : 10) : -(near ? 63 : 33);
      const fall = snow ? (near ? 30 : 15) + seed % 9 : (near ? 380 : 236) + seed % 67;
      const span = width + margin * 2;
      const drift = snow ? Math.sin(time * 0.9 + seed * 2) * (near ? 10 : 5) : 0;
      const x = ((seed * 137.3 + time * wind) % span + span) % span - margin + drift;
      const y = (seed * 83.9 + time * fall) % (height + margin * 2) - margin;
      if (snow) {
        const radius = (near ? 1.45 : 0.65) + seed % 4 * 0.23;
        ctx.moveTo(x + radius, y);
        ctx.arc(x, y, radius, 0, TAU);
      } else {
        const length = (near ? 12 : 6) + seed % 6;
        ctx.moveTo(x, y);
        ctx.lineTo(x - length * 0.17, y + length);
      }
    }
    if (snow) {
      ctx.fillStyle = near ? '#fffaf0d9' : '#eff6f685';
      ctx.fill();
    } else {
      ctx.lineWidth = near ? 1.2 : 0.7;
      ctx.strokeStyle = near ? '#d8e8ee92' : '#d8e8ee55';
      ctx.stroke();
    }
  }

  drawWind(width, roadY, time, travel) {
    const { ctx } = this;
    const span = width + 32;
    ctx.fillStyle = this.weather === 'snow' ? '#f5f5e4' : '#e8d8aa';
    for (let i = 0; i < 24; i++) {
      const speed = 13 + i % 7 * 5;
      const offset = (time * speed + travel * 0.45 + i * 103.73) % span;
      const y = roadY - 12 - (i * 31.37 % 74) + Math.sin(time * 1.7 + i) * 6;
      ctx.globalAlpha = (0.5 + 0.5 * Math.sin(time * 0.8 + i)) * 0.36;
      ctx.fillRect(width + 16 - offset, y, 1.3 + i % 4 * 0.7, 0.8);
    }
    ctx.globalAlpha = 1;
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

  drawRoad(width, height, y, travel, unitsPerMeter) {
    const { ctx } = this;
    const road = ctx.createLinearGradient(0, y - 10, 0, y + 72);
    road.addColorStop(0, '#5c5c58');
    road.addColorStop(0.14, '#414343');
    road.addColorStop(1, '#25292b');
    ctx.fillStyle = road;
    ctx.fillRect(0, y - 10, width, height - y + 10);
    ctx.fillStyle = '#d1c7ab';
    ctx.fillRect(0, y - 9, width, 1.5);
    ctx.fillStyle = '#6c6e6835';
    ctx.fillRect(0, y + 52, width, 14);
    ctx.fillStyle = '#c7c4ae40';
    ctx.fillRect(0, y + 53, width, 1);
    ctx.fillStyle = '#e4d9bb81';
    const spacing = 8 * unitsPerMeter;
    for (let x = -(travel % spacing); x < width; x += spacing) {
      ctx.fillRect(x, y + 37, 3 * unitsPerMeter, 2);
      ctx.fillRect(x + 4 * unitsPerMeter, y - 20, 2, 8);
    }
  }

  smokeLayer() {
    if (this.smokeSprite) return this.smokeSprite;
    const sprite = document.createElement('canvas');
    sprite.width = sprite.height = 96;
    const ctx = sprite.getContext('2d');
    const haze = ctx.createRadialGradient(48, 48, 0, 48, 48, 48);
    haze.addColorStop(0, '#eee1d7d9');
    haze.addColorStop(0.52, '#e4d4cb70');
    haze.addColorStop(1, '#e4d4cb00');
    ctx.fillStyle = haze;
    ctx.fillRect(0, 0, 96, 96);
    this.smokeSprite = sprite;
    return sprite;
  }

  drawSmoke(axle, particles, time, distance, unitsPerMeter, depth) {
    const { ctx } = this;
    if (!particles.length) return;
    const sprite = this.smokeLayer();
    for (const puff of particles) {
      const age = time - puff.time;
      if (age <= 0 || age >= TIRE_SMOKE.lifetime) continue;
      const fade = Math.min(age / 0.08, 1) * (1 - age / TIRE_SMOKE.lifetime);
      const x = axle - 8 + (puff.distance - distance) * unitsPerMeter - age * (26 + (puff.index % 3) * 10);
      const y = depth - 5 - age * (20 + (puff.index % 4) * 12);
      const radius = 10 + age * 32;
      ctx.globalAlpha = fade * (0.28 + puff.density * 0.62);
      ctx.drawImage(sprite, x - radius, y - radius, radius * 2, radius * 2);
    }
    ctx.globalAlpha = 1;
  }

  nightLightLayers(sprite) {
    const cached = this.nightEffects.get(sprite);
    if (cached) return cached;
    const beam = document.createElement('canvas');
    const { left, top, width, height } = HEADLIGHT_LAYER;
    beam.width = width * 2;
    beam.height = height * 2;
    const beamContext = beam.getContext('2d');
    beamContext.setTransform(2, 0, 0, 2, -2 * (sprite.headlight[0] + left), -2 * top);
    this.drawHeadlightBeam(sprite, beamContext);

    const lampLayer = braking => {
      const canvas = document.createElement('canvas');
      canvas.width = 800;
      canvas.height = 220;
      const ctx = canvas.getContext('2d');
      ctx.setTransform(2, 0, 0, 2, 400, 220);
      this.drawNightLamps(sprite, braking, ctx);
      return canvas;
    };
    const layers = { beam, lamps: lampLayer(false), brake: lampLayer(true) };
    this.nightEffects.set(sprite, layers);
    return layers;
  }

  nightBody(image) {
    const cached = this.nightBodies.get(image);
    if (cached) return cached;
    const canvas = document.createElement('canvas');
    canvas.width = image.naturalWidth ?? image.width;
    canvas.height = image.naturalHeight ?? image.height;
    const ctx = canvas.getContext('2d');
    ctx.filter = 'brightness(0.53) saturate(0.76)';
    ctx.drawImage(image, 0, 0);
    this.nightBodies.set(image, canvas);
    return canvas;
  }

  drawHeadlightBeam(sprite, ctx) {
    const [x, y] = sprite.headlight;
    // Most of the light lands on the road, with only a faint beam visible in the air.
    ctx.save();
    ctx.translate(x + 146, 10);
    ctx.scale(108, 16);
    const spill = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    spill.addColorStop(0, '#fff0c84d');
    spill.addColorStop(0.37, '#fff0c830');
    spill.addColorStop(1, '#fff0c800');
    ctx.fillStyle = spill;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();

    const beam = ctx.createLinearGradient(x, 0, x + 220, 0);
    beam.addColorStop(0, '#fff4db73');
    beam.addColorStop(0.10, '#fff0d149');
    beam.addColorStop(0.42, '#fff0c82e');
    beam.addColorStop(1, '#fff0c800');
    ctx.save();
    // Blur once on the cached layer to soften the upper cutoff and lower edge.
    ctx.filter = 'blur(5px)';
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(x - 1, y - 1.5);
    ctx.quadraticCurveTo(x + 75, y + 9, x + 220, -6);
    ctx.lineTo(x + 220, 18);
    ctx.quadraticCurveTo(x + 77, y + 21, x - 1, y + 2.5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    const bloom = ctx.createRadialGradient(x, y, 0, x, y, 10);
    bloom.addColorStop(0, '#fff5e2a6');
    bloom.addColorStop(0.35, '#fff5e24d');
    bloom.addColorStop(1, '#fff5e200');
    ctx.fillStyle = bloom;
    ctx.fillRect(x - 10, y - 10, 20, 20);
  }

  drawNightLamps(sprite, braking, ctx) {
    // Relight the lens artwork itself. Clipping keeps bright pixels off the hood.
    ctx.save();
    ctx.translate(sprite.x, sprite.y);
    const scale = sprite.width / sprite.image.naturalWidth;
    ctx.scale(scale, scale);
    ctx.clip(sprite.lens);
    ctx.drawImage(sprite.image, 0, 0);
    const [headX, headY] = sprite.headlightPixel;
    const lensLight = ctx.createRadialGradient(headX, headY, 0, headX, headY, 34);
    lensLight.addColorStop(0, '#fffdf4f5');
    lensLight.addColorStop(0.24, '#fff9e9cc');
    lensLight.addColorStop(0.62, '#fff4db55');
    lensLight.addColorStop(1, '#fff4db00');
    ctx.fillStyle = lensLight;
    ctx.fill(sprite.lens);
    ctx.restore();

    const [x, y] = sprite.brakeLight;
    const size = braking ? 14 : 9;
    const glow = ctx.createRadialGradient(x, y, 0, x, y, size);
    glow.addColorStop(0, braking ? '#ff473ecc' : '#ff473e70');
    glow.addColorStop(1, '#0000');
    ctx.fillStyle = glow;
    ctx.fillRect(x - size, y - size, size * 2, size * 2);
    ctx.fillStyle = braking ? '#ffae98' : '#f46659';
    ctx.beginPath();
    ctx.ellipse(x, y, 4, 1.5, 0.08, 0, TAU);
    ctx.fill();
  }

  drawCar(distance, gearbox, design, sprite, braking, playbackRate, frameRemainder, night) {
    const { ctx } = this;
    const geometry = sprite ?? design;
    const shadowWidth = (geometry.front - geometry.rear) / 2 + 47;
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

    if (!sprite) {
      const body = this.bodyLayer(design);
      ctx.drawImage(night ? this.nightBody(body) : body, -200, -120, 400, 110);
    }

    const radius = geometry.wheel;
    for (const axle of ['rear', 'front']) {
      const { slip, spinDistance } = gearbox[axle].left;
      const rotation = ((distance + spinDistance + slip * frameRemainder) / WHEEL_RADIUS) % TAU;
      const wheelSpeed = gearbox.speed + slip;
      // Fade the spokes before frame-rate aliasing makes them look like they reverse.
      const blur = clamp((wheelSpeed * playbackRate - 3) / 6, 0, 1);
      ctx.save();
      ctx.translate(geometry[axle], -radius);
      if (!sprite) this.drawWheelArch(radius);
      this.drawWheel(radius, rotation, blur, design.spokes, design.rim, night);
      ctx.restore();
    }

    if (sprite) {
      ctx.drawImage(night ? this.nightBody(sprite.image) : sprite.image, sprite.x, sprite.y, sprite.width,
        sprite.width * sprite.image.naturalHeight / sprite.image.naturalWidth);
      if (braking && !night) {
        const [x, y] = sprite.brakeLight;
        const glow = ctx.createRadialGradient(x, y, 0, x, y, 10);
        glow.addColorStop(0, '#ff796294');
        glow.addColorStop(1, '#ff492900');
        ctx.fillStyle = glow;
        ctx.fillRect(x - 10, y - 10, 20, 20);
      }
      return;
    }

    this.drawLights(design, braking);
  }

  drawWheelArch(radius) {
    const { ctx } = this;
    ctx.beginPath();
    ctx.arc(0, 0, radius + 3, Math.PI, TAU);
    ctx.strokeStyle = '#261d22';
    ctx.lineWidth = 4.5;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, radius + 4.6, Math.PI * 1.11, Math.PI * 1.88);
    ctx.strokeStyle = '#d1c4bd27';
    ctx.lineWidth = 1.25;
    ctx.stroke();
  }

  drawLights(design, braking) {
    const { ctx } = this;
    const [headlamp, taillamp] = design.lights;
    ctx.fillStyle = braking ? '#ffa084' : '#b56764';
    if (braking) {
      ctx.shadowColor = '#ff7664';
      ctx.shadowBlur = 10;
    }
    ctx.fill(taillamp);
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#c9d4de';
    ctx.fill(headlamp);
    ctx.strokeStyle = '#30262a';
    ctx.lineWidth = 1;
    ctx.stroke(taillamp);
    ctx.stroke(headlamp);
    ctx.save();
    ctx.clip(headlamp);
    const lens = ctx.createLinearGradient(0, -62, 0, -42);
    lens.addColorStop(0, '#fff7e4');
    lens.addColorStop(0.48, '#adb9c8');
    lens.addColorStop(0.53, '#454c59');
    lens.addColorStop(0.68, '#e6eef4');
    lens.addColorStop(1, '#7e8896');
    ctx.fillStyle = lens;
    ctx.fill(headlamp);
    ctx.restore();
  }

  bodyLayer(design) {
    const cached = this.bodies.get(design);
    if (cached) return cached;
    const canvas = document.createElement('canvas');
    canvas.width = 800;
    canvas.height = 220;
    const ctx = canvas.getContext('2d');
    ctx.setTransform(2, 0, 0, 2, 400, 240);
    const paint = ctx.createLinearGradient(0, -108, 0, -21);
    paint.addColorStop(0, design.paint[0]);
    paint.addColorStop(0.55, design.paint[1]);
    paint.addColorStop(1, design.paint[2]);
    ctx.fillStyle = paint;
    ctx.fill(design.body);
    ctx.strokeStyle = '#e6e2e448';
    ctx.lineWidth = 1.3;
    ctx.stroke(design.body);

    if (design.exteriorTrim) {
      ctx.fillStyle = '#26252c';
      ctx.fill(design.exteriorTrim);
      ctx.strokeStyle = '#a5a4ac80';
      ctx.lineWidth = 0.7;
      ctx.stroke(design.exteriorTrim);
    }
    ctx.save();
    ctx.clip(design.body);
    for (const [color, path] of design.livery) {
      ctx.fillStyle = color;
      ctx.fill(path);
    }
    const reflection = ctx.createLinearGradient(0, -79, 0, -37);
    reflection.addColorStop(0, '#fff0ce00');
    reflection.addColorStop(0.26, '#e1e9ff2d');
    reflection.addColorStop(0.46, '#bed2f213');
    reflection.addColorStop(0.70, '#5a3e4a1a');
    reflection.addColorStop(1, '#251a2111');
    ctx.fillStyle = reflection;
    ctx.fillRect(-195, -79, 390, 45);
    ctx.fillStyle = '#24191e54';
    ctx.fillRect(-195, -34, 390, 12);
    ctx.fillStyle = '#1718209c';
    ctx.fillRect(-195, -27, 390, 6);
    ctx.strokeStyle = '#38262b98';
    ctx.lineWidth = 1.35;
    ctx.stroke(design.panels);
    ctx.strokeStyle = design.trim;
    ctx.lineWidth = 1.5;
    ctx.globalAlpha = 0.77;
    ctx.stroke(design.trimLine);
    ctx.restore();

    const glass = ctx.createLinearGradient(0, -100, 0, -69);
    glass.addColorStop(0, '#555961');
    glass.addColorStop(1, '#191e29');
    ctx.fillStyle = glass;
    ctx.fill(design.glass);
    ctx.strokeStyle = '#bec5d247';
    ctx.lineWidth = 1.2;
    ctx.stroke(design.glass);
    ctx.save();
    ctx.clip(design.glass);
    ctx.fillStyle = '#dce8ff1c';
    ctx.beginPath();
    ctx.moveTo(-148, -99);
    ctx.lineTo(23, -98);
    ctx.lineTo(106, -78);
    ctx.lineTo(-148, -87);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    this.drawMirror(ctx, design);

    this.bodies.set(design, canvas);
    return canvas;
  }

  drawMirror(ctx, design) {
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

  drawWheel(radius, rotation, blur, spokes, rimColors = DEFAULT_RIM_COLORS, night = false) {
    const { ctx } = this;
    const disc = (fraction, color) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(0, 0, radius * fraction, 0, TAU);
      ctx.fill();
    };
    if (night) rimColors = rimColors === DEFAULT_RIM_COLORS ? NIGHT_RIM_COLORS : NIGHT_GOLD_RIM_COLORS;
    disc(1.02, night ? '#141419' : '#242329');
    disc(0.98, night ? '#0a0a0e' : '#121217');
    disc(0.9, night ? '#141419' : '#24242b');
    disc(0.79, night ? '#191a20' : '#303139');
    const rim = ctx.createLinearGradient(0, -radius, 0, radius);
    rim.addColorStop(0, rimColors[0]);
    rim.addColorStop(0.52, rimColors[1]);
    rim.addColorStop(1, rimColors[2]);
    disc(0.72, rim);
    disc(0.62, night ? '#141619' : '#262830');
    disc(0.53, night ? '#2c2e33' : '#52545b');
    ctx.fillStyle = night ? '#4e3430' : '#9c6052';
    ctx.fillRect(radius * 0.36, -radius * 0.15, radius * 0.15, radius * 0.3);
    ctx.globalAlpha = blur * 0.67;
    disc(0.56, rimColors[0]);
    ctx.globalAlpha = 1 - blur;
    ctx.rotate(rotation);
    ctx.fillStyle = rimColors[0];
    for (let spoke = 0; spoke < spokes; spoke++) {
      ctx.beginPath();
      ctx.moveTo(-radius * 0.045, -radius * 0.64);
      ctx.lineTo(radius * 0.055, -radius * 0.64);
      ctx.lineTo(radius * 0.10, -radius * 0.18);
      ctx.lineTo(-radius * 0.055, -radius * 0.18);
      ctx.closePath();
      ctx.fill();
      ctx.rotate(TAU / spokes);
    }
    ctx.globalAlpha = 1;
    disc(0.23, rimColors[0]);
    ctx.fillStyle = night ? '#352e32' : '#665257';
    for (let lug = 0; lug < 5; lug++) {
      ctx.beginPath();
      ctx.arc(0, radius * 0.15, radius * 0.027, 0, TAU);
      ctx.fill();
      ctx.rotate(TAU / 5);
    }
    disc(0.08, night ? '#2c242a' : '#55424a');
  }
}
