import * as THREE from 'three';

export interface MaterialTextureSet {
  karstColor: THREE.CanvasTexture;
  karstNormal: THREE.DataTexture;
  karstRoughness: THREE.CanvasTexture;
  trailColor: THREE.CanvasTexture;
  trailNormal: THREE.DataTexture;
  trailRoughness: THREE.CanvasTexture;
  grassColor: THREE.CanvasTexture;
  grassNormal: THREE.DataTexture;
  grassRoughness: THREE.CanvasTexture;
  woodColor: THREE.CanvasTexture;
  woodNormal: THREE.DataTexture;
  woodRoughness: THREE.CanvasTexture;
  plaqueMap: THREE.CanvasTexture;
  mapParchment: THREE.CanvasTexture;
  handStencilArt: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  studyFloorColor: THREE.CanvasTexture;
  barkColor: THREE.CanvasTexture;
  barkNormal: THREE.DataTexture;
  mistAlpha: THREE.CanvasTexture;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function hash2(x: number, y: number): number {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
}

function valueNoise(x: number, y: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const u = fx * fx * (3 - 2 * fx);
  const v = fy * fy * (3 - 2 * fy);
  const a = hash2(ix, iy);
  const b = hash2(ix + 1, iy);
  const c = hash2(ix, iy + 1);
  const d = hash2(ix + 1, iy + 1);
  return a * (1 - u) * (1 - v) + b * u * (1 - v) + c * (1 - u) * v + d * u * v;
}

function fbm(x: number, y: number, octaves = 4): number {
  let val = 0;
  let amp = 0.5;
  let freq = 1;
  for (let i = 0; i < octaves; i++) {
    val += amp * valueNoise(x * freq, y * freq);
    freq *= 2.02;
    amp *= 0.5;
  }
  return val;
}

/**
 * Converts a grayscale height canvas into a tileable tangent-space Normal Map
 * using Sobel finite differences (NoColorSpace / linear).
 */
function buildNormalFromHeightCanvas(
  heightCanvas: HTMLCanvasElement,
  strength: number,
  repeatX: number,
  repeatY: number,
  anisotropy: number,
): THREE.DataTexture {
  const w = heightCanvas.width;
  const h = heightCanvas.height;
  const ctx = heightCanvas.getContext('2d')!;
  const src = ctx.getImageData(0, 0, w, h).data;
  const out = new Uint8Array(w * h * 4);

  const sample = (x: number, y: number) => {
    const wx = ((x % w) + w) % w;
    const wy = ((y % h) + h) % h;
    return src[(wy * w + wx) * 4] / 255;
  };

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const tl = sample(x - 1, y - 1);
      const t = sample(x, y - 1);
      const tr = sample(x + 1, y - 1);
      const l = sample(x - 1, y);
      const r = sample(x + 1, y);
      const bl = sample(x - 1, y + 1);
      const b = sample(x, y + 1);
      const br = sample(x + 1, y + 1);

      const dx = (tr + 2 * r + br - (tl + 2 * l + bl)) * strength;
      const dy = (bl + 2 * b + br - (tl + 2 * t + tr)) * strength;
      const dz = 1.0;

      const invLen = 1 / Math.sqrt(dx * dx + dy * dy + dz * dz);
      const idx = (y * w + x) * 4;
      out[idx] = Math.round((-dx * invLen * 0.5 + 0.5) * 255);
      out[idx + 1] = Math.round((-dy * invLen * 0.5 + 0.5) * 255);
      out[idx + 2] = Math.round((dz * invLen * 0.5 + 0.5) * 255);
      out[idx + 3] = 255;
    }
  }

  const tex = new THREE.DataTexture(out, w, h, THREE.RGBAFormat);
  tex.colorSpace = THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = anisotropy;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

export class TextureManager {
  private textures: THREE.Texture[] = [];
  public readonly set: MaterialTextureSet;

  constructor(private anisotropy = 4) {
    const karstMaps = this.buildKarstPBR();
    const trailMaps = this.buildTrailPBR();
    const grassMaps = this.buildGrassPBR();
    const woodMaps = this.buildWoodPBR();
    const barkMaps = this.buildBarkPBR();

    this.set = {
      karstColor: karstMaps.color,
      karstNormal: karstMaps.normal,
      karstRoughness: karstMaps.roughness,
      trailColor: trailMaps.color,
      trailNormal: trailMaps.normal,
      trailRoughness: trailMaps.roughness,
      grassColor: grassMaps.color,
      grassNormal: grassMaps.normal,
      grassRoughness: grassMaps.roughness,
      woodColor: woodMaps.color,
      woodNormal: woodMaps.normal,
      woodRoughness: woodMaps.roughness,
      barkColor: barkMaps.color,
      barkNormal: barkMaps.normal,
      plaqueMap: this.buildGatePlaque(),
      mapParchment: this.buildMapParchment(),
      handStencilArt: this.buildHandStencilArt(),
      contactShadow: this.buildContactShadow(),
      studyFloorColor: this.buildStudyFloor(),
      mistAlpha: this.buildMistAlpha(),
    };
    this.setAnisotropy(anisotropy);
  }

  private register<T extends THREE.Texture>(
    tex: T,
    isColor: boolean,
    repeatX = 1,
    repeatY = 1,
  ): T {
    tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    tex.anisotropy = this.anisotropy;
    tex.needsUpdate = true;
    this.textures.push(tex);
    return tex;
  }

  public setAnisotropy(anisotropy: number): void {
    this.anisotropy = Math.max(1, anisotropy);
    for (const tex of this.textures) {
      tex.anisotropy = this.anisotropy;
      tex.needsUpdate = true;
    }
  }

  private buildKarstPBR() {
    const size = 256;
    const [cColor, ctxC] = makeCanvas(size, size);
    const [cHeight, ctxH] = makeCanvas(size, size);
    const [cRough, ctxR] = makeCanvas(size, size);

    const imgC = ctxC.createImageData(size, size);
    const imgH = ctxH.createImageData(size, size);
    const imgR = ctxR.createImageData(size, size);

    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const u = x / size;
        const v = y / size;

        // Horizontal sedimentary bedding + vertical tropical rain dissolution flutes
        const strata = fbm(u * 4, v * 18, 4);
        const flutes = fbm(u * 20, v * 3.2, 4);
        const micro = fbm(u * 36, v * 36, 3);
        const mossMask = Math.max(0, fbm(u * 7 + 4.1, v * 7 + 1.7, 3) - 0.56) * 2.3;

        const hVal = Math.max(0, Math.min(1, strata * 0.45 + flutes * 0.38 + micro * 0.17));
        const crack = flutes < 0.32 ? (0.32 - flutes) * 2.2 : 0;

        // Natural Maros weathered limestone palette (warm pale gray-cream + dark mineral streaks + mossy patches)
        let r = 132 + (hVal - 0.5) * 68 - crack * 58;
        let g = 125 + (hVal - 0.5) * 64 - crack * 52;
        let b = 110 + (hVal - 0.5) * 54 - crack * 44;

        // Subtle warm iron-oxide mineral staining
        if (strata > 0.6) {
          r += 14;
          g += 6;
        }
        // Tropical lichen/moss tinting in damp flutes
        if (mossMask > 0) {
          const m = Math.min(0.65, mossMask);
          r = r * (1 - m) + 64 * m;
          g = g * (1 - m) + 86 * m;
          b = b * (1 - m) + 48 * m;
        }

        const idx = (y * size + x) * 4;
        imgC.data[idx] = Math.max(20, Math.min(240, r));
        imgC.data[idx + 1] = Math.max(20, Math.min(235, g));
        imgC.data[idx + 2] = Math.max(18, Math.min(220, b));
        imgC.data[idx + 3] = 255;

        const hg = Math.round(Math.max(0, Math.min(255, (hVal - crack * 0.45) * 255)));
        imgH.data[idx] = hg;
        imgH.data[idx + 1] = hg;
        imgH.data[idx + 2] = hg;
        imgH.data[idx + 3] = 255;

        // Roughness: crevices and moss rougher (230..250), exposed crystalline calcite faces slightly smoother (165..205)
        const rough = Math.round(Math.max(150, Math.min(250, 195 + crack * 55 - (hVal - 0.5) * 40 + mossMask * 35)));
        imgR.data[idx] = rough;
        imgR.data[idx + 1] = rough;
        imgR.data[idx + 2] = rough;
        imgR.data[idx + 3] = 255;
      }
    }

    ctxC.putImageData(imgC, 0, 0);
    ctxH.putImageData(imgH, 0, 0);
    ctxR.putImageData(imgR, 0, 0);

    const color = this.register(new THREE.CanvasTexture(cColor), true, 2, 2);
    const roughness = this.register(new THREE.CanvasTexture(cRough), false, 2, 2);
    const normal = buildNormalFromHeightCanvas(cHeight, 3.2, 2, 2, this.anisotropy);
    this.textures.push(normal);

    return { color, normal, roughness };
  }

  private buildTrailPBR() {
    const size = 256;
    const [cColor, ctxC] = makeCanvas(size, size);
    const [cHeight, ctxH] = makeCanvas(size, size);
    const [cRough, ctxR] = makeCanvas(size, size);

    ctxC.fillStyle = '#8b7458';
    ctxC.fillRect(0, 0, size, size);
    ctxH.fillStyle = '#707070';
    ctxH.fillRect(0, 0, size, size);
    ctxR.fillStyle = '#dcdcdc';
    ctxR.fillRect(0, 0, size, size);

    // Compacted earth & scattered limestone gravel pebbles
    for (let i = 0; i < 1900; i++) {
      const x = hash2(i, 1) * size;
      const y = hash2(i, 2) * size;
      const rx = 1.5 + hash2(i, 3) * 4.5;
      const ry = 1.2 + hash2(i, 5) * 3.5;
      const rot = hash2(i, 7) * Math.PI;
      const pick = hash2(i, 4);

      ctxC.save();
      ctxC.translate(x, y);
      ctxC.rotate(rot);
      ctxC.fillStyle =
        pick > 0.72
          ? 'rgba(176, 159, 132, 0.7)'
          : pick > 0.4
            ? 'rgba(116, 98, 74, 0.55)'
            : 'rgba(72, 60, 44, 0.48)';
      ctxC.beginPath();
      ctxC.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctxC.fill();
      ctxC.restore();

      const h = Math.round(95 + pick * 145);
      ctxH.fillStyle = `rgb(${h},${h},${h})`;
      ctxH.beginPath();
      ctxH.arc(x, y, rx * 0.85, 0, Math.PI * 2);
      ctxH.fill();

      const rg = pick > 0.72 ? 175 : 230;
      ctxR.fillStyle = `rgb(${rg},${rg},${rg})`;
      ctxR.beginPath();
      ctxR.arc(x, y, rx * 0.85, 0, Math.PI * 2);
      ctxR.fill();
    }

    const color = this.register(new THREE.CanvasTexture(cColor), true, 4, 24);
    const roughness = this.register(new THREE.CanvasTexture(cRough), false, 4, 24);
    const normal = buildNormalFromHeightCanvas(cHeight, 2.4, 4, 24, this.anisotropy);
    this.textures.push(normal);

    return { color, normal, roughness };
  }

  private buildGrassPBR() {
    const size = 256;
    const [cColor, ctxC] = makeCanvas(size, size);
    const [cHeight, ctxH] = makeCanvas(size, size);
    const [cRough, ctxR] = makeCanvas(size, size);

    const imgC = ctxC.createImageData(size, size);
    const imgH = ctxH.createImageData(size, size);
    const imgR = ctxR.createImageData(size, size);

    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const u = x / size;
        const v = y / size;
        const patch = fbm(u * 6, v * 6, 3);
        const blades = fbm(u * 28, v * 28, 3);
        const soil = Math.max(0, 0.42 - patch) * 2.2;

        let r = 46 + blades * 34 + soil * 42;
        let g = 74 + blades * 44 - soil * 12;
        let b = 32 + blades * 20;

        const idx = (y * size + x) * 4;
        imgC.data[idx] = Math.min(255, r);
        imgC.data[idx + 1] = Math.min(255, g);
        imgC.data[idx + 2] = Math.min(255, b);
        imgC.data[idx + 3] = 255;

        const hv = Math.round(blades * 200 + patch * 55);
        imgH.data[idx] = hv;
        imgH.data[idx + 1] = hv;
        imgH.data[idx + 2] = hv;
        imgH.data[idx + 3] = 255;

        const rv = Math.round(215 + soil * 30 - blades * 20);
        imgR.data[idx] = rv;
        imgR.data[idx + 1] = rv;
        imgR.data[idx + 2] = rv;
        imgR.data[idx + 3] = 255;
      }
    }

    ctxC.putImageData(imgC, 0, 0);
    ctxH.putImageData(imgH, 0, 0);
    ctxR.putImageData(imgR, 0, 0);

    const color = this.register(new THREE.CanvasTexture(cColor), true, 46, 46);
    const roughness = this.register(new THREE.CanvasTexture(cRough), false, 46, 46);
    const normal = buildNormalFromHeightCanvas(cHeight, 1.8, 46, 46, this.anisotropy);
    this.textures.push(normal);

    return { color, normal, roughness };
  }

  private buildWoodPBR() {
    const size = 256;
    const [cColor, ctxC] = makeCanvas(size, size);
    const [cHeight, ctxH] = makeCanvas(size, size);
    const [cRough, ctxR] = makeCanvas(size, size);

    for (let x = 0; x < size; x += 2) {
      const grain = Math.sin(x * 0.28) * 12 + (hash2(x, 8) - 0.5) * 16;
      const r = Math.min(255, Math.max(35, 96 + grain));
      const g = Math.min(255, Math.max(24, 63 + grain * 0.7));
      const b = Math.min(255, Math.max(16, 37 + grain * 0.4));
      ctxC.fillStyle = `rgb(${r | 0},${g | 0},${b | 0})`;
      ctxC.fillRect(x, 0, 2, size);

      const hv = Math.round(128 + grain * 2.5);
      ctxH.fillStyle = `rgb(${hv},${hv},${hv})`;
      ctxH.fillRect(x, 0, 2, size);

      const rv = Math.round(190 - grain * 1.4);
      ctxR.fillStyle = `rgb(${rv},${rv},${rv})`;
      ctxR.fillRect(x, 0, 2, size);
    }

    // Plank seams
    for (let px = 0; px < size; px += 64) {
      ctxC.fillStyle = 'rgba(20, 13, 7, 0.6)';
      ctxC.fillRect(px, 0, 2, size);
      ctxH.fillStyle = 'rgb(30,30,30)';
      ctxH.fillRect(px, 0, 2, size);
      ctxR.fillStyle = 'rgb(245,245,245)';
      ctxR.fillRect(px, 0, 2, size);
    }

    const color = this.register(new THREE.CanvasTexture(cColor), true, 2, 2);
    const roughness = this.register(new THREE.CanvasTexture(cRough), false, 2, 2);
    const normal = buildNormalFromHeightCanvas(cHeight, 2.0, 2, 2, this.anisotropy);
    this.textures.push(normal);

    return { color, normal, roughness };
  }

  private buildBarkPBR() {
    const size = 256;
    const [cColor, ctxC] = makeCanvas(size, size);
    const [cHeight, ctxH] = makeCanvas(size, size);

    const imgC = ctxC.createImageData(size, size);
    const imgH = ctxH.createImageData(size, size);

    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const u = x / size;
        const v = y / size;
        const ridges = fbm(u * 22, v * 4.5, 4);
        const moss = Math.max(0, fbm(u * 8 + 2, v * 8, 3) - 0.62) * 2.1;

        let r = 68 + ridges * 46;
        let g = 51 + ridges * 34 + moss * 32;
        let b = 36 + ridges * 22;

        const idx = (y * size + x) * 4;
        imgC.data[idx] = Math.min(255, r);
        imgC.data[idx + 1] = Math.min(255, g);
        imgC.data[idx + 2] = Math.min(255, b);
        imgC.data[idx + 3] = 255;

        const hv = Math.round(ridges * 255);
        imgH.data[idx] = hv;
        imgH.data[idx + 1] = hv;
        imgH.data[idx + 2] = hv;
        imgH.data[idx + 3] = 255;
      }
    }
    ctxC.putImageData(imgC, 0, 0);
    ctxH.putImageData(imgH, 0, 0);

    const color = this.register(new THREE.CanvasTexture(cColor), true, 2, 3);
    const normal = buildNormalFromHeightCanvas(cHeight, 2.8, 2, 3, this.anisotropy);
    this.textures.push(normal);
    return { color, normal };
  }

  private buildGatePlaque(): THREE.CanvasTexture {
    const [c, ctx] = makeCanvas(512, 192);
    ctx.fillStyle = '#2e261d';
    ctx.fillRect(0, 0, 512, 192);
    ctx.strokeStyle = '#c89b4b';
    ctx.lineWidth = 6;
    ctx.strokeRect(10, 10, 492, 172);
    ctx.strokeStyle = 'rgba(200,155,75,0.45)';
    ctx.lineWidth = 2;
    ctx.strokeRect(20, 20, 472, 152);

    ctx.fillStyle = '#e7c67b';
    ctx.textAlign = 'center';
    ctx.font = 'bold 28px Georgia, serif';
    ctx.fillText('TAMAN PRASEJARAH', 256, 72);
    ctx.font = 'bold 38px Georgia, serif';
    ctx.fillText('LEANG-LEANG', 256, 122);
    ctx.fillStyle = '#cbb795';
    ctx.font = '16px sans-serif';
    ctx.fillText('KABUPATEN MAROS · SULAWESI SELATAN', 256, 156);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.anisotropy = this.anisotropy;
    tex.needsUpdate = true;
    this.textures.push(tex);
    return tex;
  }

  private buildMapParchment(): THREE.CanvasTexture {
    const [c, ctx] = makeCanvas(256, 256);
    ctx.fillStyle = '#dfd0ad';
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = 'rgba(116, 86, 48, 0.55)';
    ctx.lineWidth = 1.6;
    for (let r = 18; r <= 78; r += 15) {
      ctx.beginPath();
      ctx.ellipse(90, 95, r, r * 0.72, 0.3, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(178, 165, r * 0.75, r * 0.55, -0.4, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.strokeStyle = '#9c3b28';
    ctx.lineWidth = 3;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.moveTo(45, 220);
    ctx.quadraticCurveTo(115, 165, 132, 118);
    ctx.quadraticCurveTo(148, 76, 195, 42);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#3a2b1c';
    ctx.font = 'bold 16px Georgia, serif';
    ctx.fillText('PETA KARST MAROS', 44, 30);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = this.anisotropy;
    tex.needsUpdate = true;
    this.textures.push(tex);
    return tex;
  }

  private buildHandStencilArt(): THREE.CanvasTexture {
    const [c, ctx] = makeCanvas(256, 256);
    ctx.fillStyle = '#9c8a72';
    ctx.fillRect(0, 0, 256, 256);
    const grad = ctx.createRadialGradient(128, 128, 18, 128, 128, 96);
    grad.addColorStop(0, 'rgba(138, 42, 27, 0.92)');
    grad.addColorStop(0.65, 'rgba(126, 46, 30, 0.65)');
    grad.addColorStop(1, 'rgba(156, 138, 114, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);

    ctx.fillStyle = '#b9a68b';
    ctx.beginPath();
    ctx.ellipse(128, 152, 28, 34, 0, 0, Math.PI * 2);
    ctx.fill();
    const fingers = [
      { x: 92, y: 122, w: 12, h: 42, rot: -0.55 },
      { x: 108, y: 88, w: 11, h: 52, rot: -0.15 },
      { x: 126, y: 78, w: 12, h: 58, rot: 0.02 },
      { x: 145, y: 88, w: 11, h: 52, rot: 0.16 },
      { x: 162, y: 108, w: 10, h: 42, rot: 0.34 },
    ];
    for (const f of fingers) {
      ctx.save();
      ctx.translate(f.x, f.y);
      ctx.rotate(f.rot);
      ctx.beginPath();
      ctx.roundRect(-f.w / 2, -f.h / 2, f.w, f.h, 5);
      ctx.fill();
      ctx.restore();
    }

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = this.anisotropy;
    tex.needsUpdate = true;
    this.textures.push(tex);
    return tex;
  }

  private buildContactShadow(): THREE.CanvasTexture {
    const [c, ctx] = makeCanvas(128, 128);
    const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 60);
    grad.addColorStop(0, 'rgba(10, 9, 7, 0.68)');
    grad.addColorStop(0.5, 'rgba(10, 9, 7, 0.28)');
    grad.addColorStop(1, 'rgba(10, 9, 7, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    this.textures.push(tex);
    return tex;
  }

  private buildStudyFloor(): THREE.CanvasTexture {
    const [c, ctx] = makeCanvas(256, 256);
    ctx.fillStyle = '#47301e';
    ctx.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 32) {
      ctx.fillStyle = y % 64 === 0 ? '#503723' : '#442e1d';
      ctx.fillRect(0, y, 256, 30);
      ctx.fillStyle = 'rgba(20, 12, 7, 0.45)';
      ctx.fillRect(0, y + 30, 256, 2);
    }
    return this.register(new THREE.CanvasTexture(c), true, 4, 4);
  }

  private buildMistAlpha(): THREE.CanvasTexture {
    const [c, ctx] = makeCanvas(128, 128);
    const img = ctx.createImageData(128, 128);
    for (let y = 0; y < 128; y++) {
      for (let x = 0; x < 128; x++) {
        const dx = (x - 64) / 60;
        const dy = (y - 64) / 60;
        const dist = Math.sqrt(dx * dx + dy * dy);
        const radial = Math.max(0, 1 - dist);
        const wisp = 0.65 + 0.35 * fbm((x / 128) * 5, (y / 128) * 5, 3);
        const alpha = Math.pow(radial, 1.8) * wisp;
        const idx = (y * 128 + x) * 4;
        img.data[idx] = 240;
        img.data[idx + 1] = 244;
        img.data[idx + 2] = 246;
        img.data[idx + 3] = Math.round(Math.min(1, alpha) * 255);
      }
    }
    ctx.putImageData(img, 0, 0);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    this.textures.push(tex);
    return tex;
  }

  public dispose(): void {
    for (const tex of this.textures) {
      tex.dispose();
    }
    this.textures = [];
  }
}
