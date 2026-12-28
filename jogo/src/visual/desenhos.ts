import * as T from 'three';

interface Traco { cor: string; l: number; p: [number, number][] }
const roda = (x: number, y: number, r: number, cor: string, l = 7, ry = r): Traco => ({ cor, l, p: Array.from({ length: 22 }, (_, i) => [x + Math.cos(i * 0.3) * r, y + Math.sin(i * 0.3) * ry]) });
const linha = (cor: string, l: number, ...p: [number, number][]): Traco => ({ cor, l, p });
/** Riscos de lápis de cor, na ordem em que a mão os faz. */
export const TRACOS = {
  corpo: [
      { cor: '#4a4038', l: 5, p: [[36, 330], [36, 440], [40, 400], [330, 404], [334, 446], [334, 372], [44, 366]] },
      { cor: '#4a4038', l: 5, p: Array.from({ length: 22 }, (_, i) => [84 + Math.cos(i * 0.3) * 24, 342 + Math.sin(i * 0.3) * 22]) },
      { cor: '#3a8293', l: 6, p: [[112, 362], [150, 334], [210, 338], [262, 350], [326, 366]] },
      { cor: '#2f7fd0', l: 7, p: Array.from({ length: 22 }, (_, i) => [262 + Math.cos(i * 0.3) * 24, 96 + Math.sin(i * 0.3) * 25]) },
      { cor: '#2f7fd0', l: 7, p: [[262, 122], [262, 214], [240, 288], [262, 214], [288, 286]] },
      { cor: '#2f7fd0', l: 7, p: [[218, 178], [262, 146], [308, 176]] },
      { cor: '#9fb2c8', l: 6, p: Array.from({ length: 30 }, (_, i) => { const t = i / 29; return [262 - t * 138, 160 + t * 180 + Math.sin(t * 9) * 22]; }) },
      { cor: '#e0a640', l: 5, p: [[60, 60], [150, 60], [150, 150], [60, 150], [60, 60], [105, 60], [105, 150]] },
    ] as Traco[],
  // sem ter entendido nada, só dá para desenhar o susto
  vulto: [...Array.from({ length: 9 }, (_, i) => linha('#23222b', 15, [110 + i * 8, 420], [150 - i * 4 + (i % 2) * 40, 270], [120 + i * 16, 130 + (i % 3) * 14], [270 - i * 5, 240 + i * 8], [280 - i * 8, 425])), roda(168, 176, 9, '#e8c860', 8), roda(214, 176, 9, '#e8c860', 8)],
  garca: [roda(196, 260, 74, '#7a3fb0', 10), roda(196, 260, 60, '#b06ae0', 5), linha('#2a1838', 7, [196, 300], [196, 260], [203, 208]), linha('#d8423a', 9, [172, 334], [168, 440], [146, 452]), linha('#d8423a', 9, [218, 334], [222, 440], [246, 452]), linha('#e86a5a', 12, [196, 186], [222, 150], [200, 112], [180, 92]), roda(170, 82, 22, '#35a5a8', 9), linha('#f0a63c', 9, [150, 84], [70, 96], [150, 96]), linha('#58b86a', 9, [268, 240], [330, 200]), linha('#f0a63c', 9, [270, 262], [342, 256]), linha('#e8584f', 9, [266, 284], [330, 310])],
  caracol: [linha('#e58ab0', 16, [70, 390], [130, 402], [250, 402], [336, 396]), linha('#e58ab0', 14, [84, 384], [74, 320], [92, 292]), linha('#f2c84a', 8, [82, 290], [62, 236]), linha('#f2c84a', 8, [98, 290], [112, 238]), roda(60, 226, 9, '#4a4038', 6), roda(114, 228, 9, '#4a4038', 6), linha('#a8602f', 10, [146, 384], [140, 230], [160, 210], [296, 210], [314, 232], [310, 384], [146, 384]), { cor: '#f0b060', l: 8, p: Array.from({ length: 34 }, (_, i) => [228 + Math.cos(i * 0.42) * i * 1.7, 306 + Math.sin(i * 0.42) * i * 1.7]) }, linha('#8a8f98', 5, [180, 208], [168, 130], [226, 120], [236, 206]), linha('#8a8f98', 5, [240, 206], [262, 134], [308, 152], [286, 208])],
  gato: [roda(206, 310, 88, '#2f9c8c', 11, 66), linha('#f2d24a', 10, [288, 316], [318, 292], [326, 250], [350, 236]), linha('#d8423a', 8, [150, 254], [170, 206], [240, 206], [264, 254]), roda(126, 214, 48, '#f09a3c', 10, 42), linha('#f09a3c', 9, [90, 186], [84, 138], [116, 170]), linha('#f09a3c', 9, [138, 170], [168, 138], [164, 188]), roda(110, 208, 5, '#4a4038', 6), roda(142, 208, 5, '#4a4038', 6), linha('#e5709a', 7, [120, 228], [132, 228], [126, 236]), ...[150, 184, 232, 264].map((x) => linha('#f09a3c', 12, [x, 366], [x, 430])), linha('#f09a3c', 11, [270, 350], [330, 380], [346, 330])],
  mariposa: [linha('#2c6fd0', 10, [160, 160], [160, 350], [228, 350], [228, 160], [160, 160]), linha('#e0508a', 10, [158, 210], [90, 110], [34, 140], [52, 236], [158, 250]), linha('#e0508a', 10, [230, 210], [298, 110], [354, 140], [336, 236], [230, 250]), linha('#f0a63c', 9, [158, 264], [80, 300], [92, 364], [158, 322]), linha('#f0a63c', 9, [230, 264], [308, 300], [296, 364], [230, 322]), roda(84, 172, 14, '#1c2a5a', 7), roda(304, 172, 14, '#1c2a5a', 7), linha('#4fb8b0', 7, [176, 200], [212, 200]), linha('#4fb8b0', 7, [176, 224], [212, 224]), ...[172, 194, 216].map((x, i) => linha('#4fd08a', 6, [x, 352], [x - 10 + i * 8, 392], [x + 6, 420], [x - 4 + i * 6, 450]))],
  bicho: [roda(190, 330, 70, '#e08a3c', 11, 40), ...[140, 168, 214, 242].map((x) => linha('#e08a3c', 11, [x, 362], [x, 436])), roda(122, 250, 46, '#7a4fc0', 11), roda(114, 262, 28, '#d8a888', 6, 22), roda(106, 244, 5, '#4a4038', 6), roda(134, 244, 5, '#4a4038', 6), roda(74, 248, 11, '#f0a2c0', 7), roda(170, 246, 11, '#f0a2c0', 7), linha('#2f5fd0', 8, [250, 310], [276, 120]), linha('#d8326a', 11, [180, 150], [214, 96], [278, 74], [336, 104], [360, 160], [320, 146], [274, 160], [226, 142], [180, 150])],
  obstinado: [linha('#d8423a', 15, [90, 250], [270, 196], [318, 214]), linha('#3a3f52', 14, [92, 318], [310, 322]), linha('#8a8f98', 8, [96, 270], [270, 224]), linha('#3a3f52', 10, [314, 214], [320, 320]), roda(150, 212, 9, '#4a4038', 7), roda(182, 202, 9, '#4a4038', 7), linha('#5a3fa0', 11, [200, 200], [170, 130], [206, 96]), linha('#5a3fa0', 11, [250, 196], [276, 130], [236, 96]), linha('#2f7fd0', 8, [40, 84], [200, 92], [350, 74]), linha('#8a8f98', 6, [70, 372], [150, 366]), linha('#8a8f98', 6, [180, 384], [300, 376])],
} satisfies Record<string, Traco[]>;
export type NomeDoDesenho = keyof typeof TRACOS;

/** O desenho que aparece na parede ao acordar (D-29): um traço por vez. */
export class Desenho {
  readonly malha: T.Mesh;
  private tela = document.createElement('canvas');
  private textura: T.CanvasTexture;
  private feito = -1;
  constructor(private linhas: readonly Traco[]) {
    this.tela.width = 384; this.tela.height = 512;
    this.textura = new T.CanvasTexture(this.tela);
    this.textura.colorSpace = T.SRGBColorSpace;
    this.textura.anisotropy = 8;
    this.malha = new T.Mesh(new T.PlaneGeometry(0.42, 0.56), new T.MeshStandardMaterial({ map: this.textura, roughness: 1 }));
    this.malha.visible = false;
  }
  mostrar(quanto: number): void {
    this.malha.visible = quanto > 0;
    if (quanto === this.feito || !quanto) return;
    this.feito = quanto;
    const c = this.tela.getContext('2d')!;
    c.fillStyle = '#f3ecdb'; c.fillRect(0, 0, 384, 512);
    const total = this.linhas.reduce((s, l) => s + l.p.length, 0);
    let resta = quanto * total;
    c.lineCap = c.lineJoin = 'round';
    for (const { cor, l, p } of this.linhas) {
      if (resta <= 1) break;
      c.strokeStyle = cor; c.lineWidth = l; c.beginPath();
      p.slice(0, Math.ceil(resta)).forEach(([x, y], i) => (i ? c.lineTo(x + Math.sin(i * 7) * 1.5, y + Math.cos(i * 5) * 1.5) : c.moveTo(x, y)));
      c.stroke();
      resta -= p.length;
    }
    this.textura.needsUpdate = true;
  }
}

