import * as THREE from 'three';

export function canvasTexture(w: number, h: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d')!, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** A texture whose canvas can be redrawn later (screens, logs). */
export class LiveCanvas {
  readonly canvas = document.createElement('canvas');
  readonly g: CanvasRenderingContext2D;
  readonly texture: THREE.CanvasTexture;
  constructor(w: number, h: number) {
    this.canvas.width = w;
    this.canvas.height = h;
    this.g = this.canvas.getContext('2d')!;
    this.texture = new THREE.CanvasTexture(this.canvas);
    this.texture.colorSpace = THREE.SRGBColorSpace;
  }
  update() { this.texture.needsUpdate = true; }
}

export const tileTexture = () => {
  const t = canvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#c3cbd2';
    g.lineWidth = 3;
    for (let i = 0; i <= w; i += 64) {
      g.beginPath(); g.moveTo(i, 0); g.lineTo(i, h); g.stroke();
      g.beginPath(); g.moveTo(0, i); g.lineTo(w, i); g.stroke();
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
};

export const rainTexture = () => {
  const t = canvasTexture(256, 512, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.strokeStyle = 'rgba(200,220,255,0.55)';
    g.lineWidth = 1.4;
    for (let i = 0; i < 220; i++) {
      const x = Math.random() * w, y = Math.random() * h, l = 14 + Math.random() * 30;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x - 3, y + l); g.stroke();
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
};

export const skyTexture = () =>
  canvasTexture(64, 256, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#22355a');
    gr.addColorStop(0.6, '#3a5072');
    gr.addColorStop(1, '#5e5f80');
    g.fillStyle = gr;
    g.fillRect(0, 0, w, h);
  });

/** Dial face for a pedestal gauge. */
export const dialTexture = (label: string, redFrom: number) =>
  canvasTexture(256, 256, (g, w) => {
    const c = w / 2;
    g.fillStyle = '#ece5d2';
    g.beginPath(); g.arc(c, c, c - 2, 0, Math.PI * 2); g.fill();
    const a0 = (140 * Math.PI) / 180, a1 = (400 * Math.PI) / 180;
    for (let i = 0; i <= 10; i++) {
      const a = a0 + ((a1 - a0) * i) / 10;
      g.strokeStyle = i / 10 >= redFrom ? '#c0392b' : '#2f2f2f';
      g.lineWidth = i % 5 === 0 ? 6 : 3;
      g.beginPath();
      g.moveTo(c + Math.cos(a) * (c - 14), c + Math.sin(a) * (c - 14));
      g.lineTo(c + Math.cos(a) * (c - 36), c + Math.sin(a) * (c - 36));
      g.stroke();
    }
    if (redFrom < 1) {
      g.strokeStyle = 'rgba(192,57,43,0.75)';
      g.lineWidth = 10;
      g.beginPath(); g.arc(c, c, c - 24, a0 + (a1 - a0) * redFrom, a1); g.stroke();
    }
    g.fillStyle = '#2f2f2f';
    g.font = 'bold 30px monospace';
    g.textAlign = 'center';
    g.fillText(label, c, c + 70);
  });

export const labelTexture = (text: string, bg: string, fg: string, w = 256, h = 64, font = 'bold 30px monospace') =>
  canvasTexture(w, h, (g) => {
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
    g.fillStyle = fg;
    g.font = font;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(text, w / 2, h / 2 + 2);
  });

export const numberTexture = (n: number) =>
  canvasTexture(64, 64, (g) => {
    g.clearRect(0, 0, 64, 64);
    g.fillStyle = 'rgba(6,18,26,0.85)';
    g.font = 'bold 34px Inter, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(String(n), 32, 34);
  });
