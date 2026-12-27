import * as T from 'three';
import { CABECA, JANELA, MOVEIS, PORTA, QUARTO } from '../regras/lugares';
import { brilho, Formas, halo, materialDoMundo, type Tinta } from './formas';
import { corpoDormindo } from './pessoa';

const MADEIRA = 0x8a5a3a, ESCURA = 0x5a3826, PAREDE = 0x6f86a6, RODAPE = 0xd9d3c4;
export type Hora = 'noite' | 'astral' | 'manha';

/** O desenho que aparece na parede ao acordar (D-29): um traço por vez. */
class Desenho {
  readonly malha: T.Mesh;
  private tela = document.createElement('canvas');
  private textura: T.CanvasTexture;
  private feito = -1;
  constructor() {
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
    const linhas: { cor: string; l: number; p: [number, number][] }[] = [
      { cor: '#4a4038', l: 5, p: [[36, 330], [36, 440], [40, 400], [330, 404], [334, 446], [334, 372], [44, 366]] },
      { cor: '#4a4038', l: 5, p: Array.from({ length: 22 }, (_, i) => [84 + Math.cos(i * 0.3) * 24, 342 + Math.sin(i * 0.3) * 22]) },
      { cor: '#3a8293', l: 6, p: [[112, 362], [150, 334], [210, 338], [262, 350], [326, 366]] },
      { cor: '#2f7fd0', l: 7, p: Array.from({ length: 22 }, (_, i) => [262 + Math.cos(i * 0.3) * 24, 96 + Math.sin(i * 0.3) * 25]) },
      { cor: '#2f7fd0', l: 7, p: [[262, 122], [262, 214], [240, 288], [262, 214], [288, 286]] },
      { cor: '#2f7fd0', l: 7, p: [[218, 178], [262, 146], [308, 176]] },
      { cor: '#9fb2c8', l: 6, p: Array.from({ length: 30 }, (_, i) => { const t = i / 29; return [262 - t * 138, 160 + t * 180 + Math.sin(t * 9) * 22]; }) },
      { cor: '#e0a640', l: 5, p: [[60, 60], [150, 60], [150, 150], [60, 150], [60, 60], [105, 60], [105, 150]] },
    ];
    const total = linhas.reduce((s, l) => s + l.p.length, 0);
    let resta = quanto * total;
    c.lineCap = c.lineJoin = 'round';
    for (const { cor, l, p } of linhas) {
      if (resta <= 1) break;
      c.strokeStyle = cor; c.lineWidth = l; c.beginPath();
      p.slice(0, Math.ceil(resta)).forEach(([x, y], i) => (i ? c.lineTo(x + Math.sin(i * 7) * 1.5, y + Math.cos(i * 5) * 1.5) : c.moveTo(x, y)));
      c.stroke();
      resta -= p.length;
    }
    this.textura.needsUpdate = true;
  }
}

export class Quarto {
  readonly cena = new T.Scene();
  readonly tinta: Tinta = { value: 1 };
  readonly desenho = new Desenho();
  readonly dormindo: ReturnType<typeof corpoDormindo>;
  private abajur: T.PointLight;
  private lampada: T.MeshStandardMaterial;
  private monitor: T.MeshStandardMaterial;
  private luzTela: T.PointLight;
  private fora = new T.DirectionalLight(0xffffff, 1);
  private geral = new T.HemisphereLight(0xffffff, 0x000000, 1);
  private poste: T.MeshStandardMaterial;
  private estrelas: T.Points;
  private vulto = new T.Group();
  private cachorro: T.Mesh;
  private poeira: T.Points;
  private numeros: T.CanvasTexture;
  private relogio = document.createElement('canvas');
  private coberta: T.Mesh;
  private haloAbajur = halo(0xffa850, 1.25, 0.6);
  private haloPoste = halo(0xffc878, 2.6, 0.6);

  constructor() {
    const m = materialDoMundo(this.tinta);
    const q = QUARTO, j = JANELA, L = q.x1 - q.x0, P = q.z1 - q.z0, cz = (q.z0 + q.z1) / 2;
    const casa = new Formas();
    // paredes, com o vão da janela. As de fora são grossas para o sol e a lua só entrarem por ela.
    const zf = q.z0 - 0.1;
    casa.caixa(j.x0 - q.x0 + 0.2, q.altura, 0.2, PAREDE, (q.x0 - 0.2 + j.x0) / 2, q.altura / 2, zf, { raio: 0 })
      .caixa(q.x1 - j.x1 + 0.2, q.altura, 0.2, PAREDE, (q.x1 + 0.2 + j.x1) / 2, q.altura / 2, zf, { raio: 0 })
      .caixa(j.x1 - j.x0, j.y0, 0.2, PAREDE, (j.x0 + j.x1) / 2, j.y0 / 2, zf, { raio: 0 })
      .caixa(j.x1 - j.x0, q.altura - j.y1, 0.2, PAREDE, (j.x0 + j.x1) / 2, (q.altura + j.y1) / 2, zf, { raio: 0 })
      .caixa(0.2, q.altura, P, PAREDE, q.x0 - 0.1, q.altura / 2, cz, { raio: 0 })
      .caixa(0.2, q.altura, P, PAREDE, q.x1 + 0.1, q.altura / 2, cz, { raio: 0 })
      .caixa(L + 0.4, q.altura, 0.2, PAREDE, 0, q.altura / 2, q.z1 + 0.1, { raio: 0 })
      .caixa(L + 0.4, 0.2, P + 0.4, 0xb9bcc4, 0, q.altura + 0.1, cz, { raio: 0 });
    for (let i = 0; i < 16; i++) casa.caixa(L / 16 - 0.008, 0.1, P, [0x7a5038, 0x81563c, 0x734a34][(i * 7) % 3]!, q.x0 + (i + 0.5) * (L / 16), -0.05, cz, { raio: 0.004 });
    casa.caixa(L, 0.1, 0.025, RODAPE, 0, 0.05, q.z0 + 0.012).caixa(0.025, 0.1, P, RODAPE, q.x0 + 0.012, 0.05, cz).caixa(0.025, 0.1, P, RODAPE, q.x1 - 0.012, 0.05, cz).caixa(L, 0.1, 0.025, RODAPE, 0, 0.05, q.z1 - 0.012);
    // janela
    const jx = (j.x0 + j.x1) / 2, jy = (j.y0 + j.y1) / 2, jl = j.x1 - j.x0, ja = j.y1 - j.y0;
    casa.caixa(jl + 0.16, 0.08, 0.1, RODAPE, jx, j.y1 + 0.02, q.z0 + 0.03).caixa(jl + 0.24, 0.05, 0.2, RODAPE, jx, j.y0 - 0.01, q.z0 + 0.07);
    for (const x of [j.x0 - 0.03, j.x1 + 0.03]) casa.caixa(0.08, ja, 0.1, RODAPE, x, jy, q.z0 + 0.03);
    casa.caixa(0.045, ja, 0.05, RODAPE, jx, jy, q.z0 - 0.06).caixa(jl, 0.04, 0.05, RODAPE, jx, jy + 0.2, q.z0 - 0.06);
    casa.cilindro(0.016, 0.016, 2.5, ESCURA, jx, 2.56, q.z0 + 0.12, { giro: [0, 0, Math.PI / 2] });
    for (const d of [-1, 1]) for (let i = 0; i < 5; i++) casa.capsula(0.045, 2.05, i % 2 ? 0xb8574a : 0xc4634f, jx + d * (jl / 2 + 0.08 + i * 0.062), 1.42, q.z0 + 0.12 + (i % 2) * 0.03);
    // cama
    const c = MOVEIS.cama;
    casa.caixa(c.l, 0.24, c.p, MADEIRA, c.x, 0.22, c.z).caixa(0.09, 1.05, c.p + 0.08, MADEIRA, c.x - c.l / 2 + 0.03, 0.56, c.z, { raio: 0.04 }).caixa(0.07, 0.56, c.p + 0.06, MADEIRA, c.x + c.l / 2 - 0.02, 0.3, c.z, { raio: 0.03 })
      .caixa(c.l - 0.14, 0.2, c.p - 0.05, 0xe8e3d8, c.x, 0.43, c.z, { raio: 0.07 });
    for (const a of [-1, 1]) for (const b of [-1, 1]) casa.cilindro(0.04, 0.03, 0.12, ESCURA, c.x + a * (c.l / 2 - 0.1), 0.06, c.z + b * (c.p / 2 - 0.1));
    casa.caixa(0.44, 0.15, 0.86, 0xf4f0e6, c.x - 0.78, 0.6, c.z, { raio: 0.07 });
    // criado-mudo e abajur
    const k = MOVEIS.criado;
    casa.caixa(k.l, 0.42, k.p, MADEIRA, k.x, 0.32, k.z).caixa(k.l - 0.08, 0.15, 0.02, 0x9a6845, k.x, 0.41, k.z + k.p / 2).esfera(0.017, 0xd8b45a, k.x, 0.41, k.z + k.p / 2 + 0.02).caixa(k.l - 0.08, 0.15, 0.02, 0x9a6845, k.x, 0.24, k.z + k.p / 2).esfera(0.017, 0xd8b45a, k.x, 0.24, k.z + k.p / 2 + 0.02);
    casa.cilindro(0.07, 0.085, 0.025, 0x2f6f7f, k.x + 0.08, 0.545, k.z - 0.06).cilindro(0.028, 0.045, 0.2, 0x2f6f7f, k.x + 0.08, 0.65, k.z - 0.06);
    casa.caixa(0.17, 0.09, 0.08, 0x2a2a30, k.x - 0.12, 0.575, k.z + 0.08);
    // mesa, cadeira e monitor
    const e = MOVEIS.mesa;
    casa.caixa(e.l, 0.045, e.p, MADEIRA, e.x, 0.75, e.z).caixa(0.38, 0.58, e.p - 0.08, 0x7b4f34, e.x + 0.48, 0.42, e.z);
    for (const z of [-0.29, 0.29]) casa.cilindro(0.025, 0.02, 0.73, ESCURA, e.x - e.l / 2 + 0.07, 0.365, e.z + z);
    for (let i = 0; i < 3; i++) casa.caixa(0.32, 0.16, 0.02, 0x9a6845, e.x + 0.48, 0.22 + i * 0.19, e.z + 0.31).esfera(0.014, 0xd8b45a, e.x + 0.48, 0.22 + i * 0.19, e.z + 0.33);
    casa.caixa(0.2, 0.02, 0.15, 0x35373f, e.x - 0.12, 0.785, e.z - 0.12).cilindro(0.02, 0.025, 0.14, 0x35373f, e.x - 0.12, 0.85, e.z - 0.14).caixa(0.66, 0.44, 0.04, 0x35373f, e.x - 0.12, 1.11, e.z - 0.13)
      .caixa(0.42, 0.018, 0.14, 0xc9ccd2, e.x - 0.14, 0.783, e.z + 0.14).cilindro(0.04, 0.034, 0.09, 0xd9a13a, e.x + 0.42, 0.82, e.z + 0.05);
    for (let i = 0; i < 5; i++) casa.caixa(0.21, 0.012, 0.29, 0xf0ebdf, e.x + 0.5 + (i % 2) * 0.012, 0.78 + i * 0.012, e.z - 0.16, { giro: [0, 0.1 * ((i % 3) - 1), 0], raio: 0 });
    // o adesivo de macaco, na borda da tela (D-48)
    const ax = e.x + 0.175, ay = 0.93, az = e.z - 0.105;
    casa.esfera(0.03, 0x7a4a2c, ax, ay, az, { escala: [1, 1, 0.25] }).esfera(0.022, 0xf0c79a, ax, ay - 0.006, az + 0.004, { escala: [1, 0.85, 0.3] });
    for (const d of [-1, 1]) casa.esfera(0.013, 0x7a4a2c, ax + d * 0.032, ay + 0.004, az, { escala: [1, 1, 0.3] }).esfera(0.004, 0x1a1010, ax + d * 0.009, ay + 0.002, az + 0.011);
    // cadeira afastada
    casa.caixa(0.42, 0.05, 0.42, 0x3e4c63, 1.62, 0.46, -1.95, { giro: [0, 0.5, 0] });
    for (const a of [-1, 1]) for (const b of [-1, 1]) casa.cilindro(0.015, 0.015, 0.44, 0x2a2a30, 1.62 + a * 0.16 + b * 0.05, 0.22, -1.95 + b * 0.16 - a * 0.05);
    // armário
    const r = MOVEIS.armario;
    casa.caixa(r.l, r.a, r.p, MADEIRA, r.x, r.a / 2, r.z);
    for (const d of [-1, 1]) casa.caixa(0.03, r.a - 0.2, r.p / 2 - 0.05, 0x9a6845, r.x + r.l / 2, r.a / 2, r.z + d * r.p / 4).esfera(0.022, 0xd8b45a, r.x + r.l / 2 + 0.03, 1.02, r.z + d * 0.07);
    // estante, livros e planta
    const s = MOVEIS.estante;
    casa.caixa(s.l, 0.03, s.p, MADEIRA, s.x, s.a, s.z);
    for (const d of [-1, 1]) casa.caixa(s.l, s.a, 0.035, MADEIRA, s.x, s.a / 2, s.z + d * (s.p / 2 - 0.02));
    const lombadas = [0xc4634f, 0x3a8293, 0xd9a13a, 0x6a4f8a, 0x5f8a5a, 0xe0d6c0, 0x31507a];
    for (let n = 0; n < 4; n++) {
      const y = 0.08 + n * 0.42;
      casa.caixa(s.l, 0.028, s.p - 0.06, MADEIRA, s.x, y, s.z);
      if (n === 2) { casa.cilindro(0.08, 0.06, 0.13, 0xc4634f, s.x, y + 0.08, s.z + 0.42); for (let i = 0; i < 9; i++) casa.capsula(0.018, 0.13, 0x4f8a55, s.x + Math.cos(i * 2.4) * 0.06, y + 0.21, s.z + 0.42 + Math.sin(i * 2.4) * 0.06, { giro: [Math.sin(i * 2.4) * 0.6, 0, -Math.cos(i * 2.4) * 0.6] }); }
      let z = s.z - s.p / 2 + 0.07;
      for (let i = 0; z < s.z + (n === 2 ? 0.2 : 0.62); i++) { const w = 0.03 + ((i * 13 + n * 5) % 4) * 0.009, h = 0.2 + ((i * 7 + n * 3) % 5) * 0.022; casa.caixa(0.2, h, w, lombadas[(i * 5 + n * 3) % 7]!, s.x - 0.02, y + 0.014 + h / 2, z, { raio: 0.004 }); z += w + 0.004 + ((i + n) % 6 === 5 ? 0.09 : 0); }
    }
    // porta, gancho vazio e casaco
    const zp = q.z1 - 0.02;
    casa.caixa(PORTA.l, PORTA.a, 0.05, 0x9a6845, PORTA.x, PORTA.a / 2, zp).caixa(PORTA.l - 0.24, 0.75, 0.02, 0x8a5a3a, PORTA.x, 1.55, zp - 0.03).caixa(PORTA.l - 0.24, 0.8, 0.02, 0x8a5a3a, PORTA.x, 0.58, zp - 0.03).esfera(0.035, 0xd8b45a, PORTA.x - 0.38, 1, zp - 0.07);
    for (const d of [-1, 1]) casa.caixa(0.08, PORTA.a + 0.08, 0.07, RODAPE, PORTA.x + d * (PORTA.l / 2 + 0.04), PORTA.a / 2 + 0.04, zp);
    casa.caixa(PORTA.l + 0.16, 0.08, 0.07, RODAPE, PORTA.x, PORTA.a + 0.04, zp);
    casa.caixa(0.62, 0.09, 0.03, MADEIRA, 2.6, 1.62, zp);
    for (const x of [2.4, 2.6, 2.8]) casa.cilindro(0.01, 0.01, 0.09, 0xd8b45a, x, 1.6, zp - 0.05, { giro: [1.1, 0, 0] });
    casa.capsula(0.12, 0.5, 0x4a4f66, 2.8, 1.22, zp - 0.1, { escala: [1.1, 1, 0.55] });
    // tapete e quadros
    casa.cilindro(1.15, 1.15, 0.014, 0xb8574a, 0.45, 0.007, 0.55).cilindro(0.95, 0.95, 0.016, 0xe3c08a, 0.45, 0.008, 0.55).cilindro(0.86, 0.86, 0.018, 0x3a7382, 0.45, 0.009, 0.55).cilindro(0.38, 0.38, 0.02, 0xe3c08a, 0.45, 0.01, 0.55);
    casa.caixa(0.025, 0.62, 0.86, ESCURA, q.x0 + 0.015, 1.72, 0.35).caixa(0.02, 0.52, 0.76, 0x8fb0b8, q.x0 + 0.025, 1.72, 0.35).caixa(0.02, 0.2, 0.76, 0x5f8a5a, q.x0 + 0.03, 1.56, 0.35).esfera(0.07, 0xf0c25a, q.x0 + 0.03, 1.82, 0.2, { escala: [0.15, 1, 1] });
    // sapatos largados
    for (const [x, z, g] of [[1.12, 2.8, 0.4], [0.86, 2.92, -0.5]] as const) casa.capsula(0.045, 0.16, 0x1d1a1c, x, 0.045, z, { giro: [Math.PI / 2, 0, g], escala: [1, 1, 0.9] });
    this.cena.add(casa.malha(m));
    const bolsa = new Formas().caixa(0.44, 0.32, 0.13, 0x6b4128, 2.1, 0.17, 2.95, { giro: [0, 0.3, 0], raio: 0.04 }).caixa(0.16, 0.04, 0.03, 0x4a2c1a, 2.1, 0.35, 2.95, { giro: [0, 0.3, 0] }).malha(m);
    this.cena.add(bolsa);
    // coberta arrumada: some quando o corpo está na cama
    this.coberta = new Formas().caixa(1.5, 0.13, c.p + 0.03, 0x3a8293, c.x + 0.33, 0.53, c.z, { raio: 0.06 }).caixa(0.24, 0.14, c.p + 0.04, 0xe9e2d2, c.x - 0.36, 0.54, c.z, { raio: 0.06 }).malha(m);
    this.cena.add(this.coberta);

    this.lampada = brilho(0xffc070, 1.4);
    const cupula = new T.Mesh(new T.CylinderGeometry(0.075, 0.14, 0.17, 24, 1, true), this.lampada);
    this.lampada.side = T.DoubleSide;
    cupula.position.set(k.x + 0.08, 0.83, k.z - 0.06);
    this.haloAbajur.position.copy(cupula.position);
    this.cena.add(cupula, this.haloAbajur);
    this.abajur = new T.PointLight(0xffb060, 6, 7, 1.7);
    this.abajur.position.set(k.x + 0.12, 0.98, k.z + 0.06);
    this.abajur.castShadow = true;
    this.abajur.shadow.mapSize.set(512, 512);
    this.abajur.shadow.bias = -0.004;
    this.abajur.shadow.normalBias = 0.03;
    this.monitor = brilho(0x8fc0ff, 0.9);
    const tela = new T.Mesh(new T.PlaneGeometry(0.58, 0.33), this.monitor);
    tela.position.set(e.x - 0.12, 1.135, e.z - 0.107);
    this.luzTela = new T.PointLight(0x86b4ff, 0.9, 2.6, 1.8);
    this.luzTela.position.set(e.x - 0.12, 1.12, e.z + 0.25);
    this.cena.add(this.abajur, tela, this.luzTela);
    // relógio digital
    this.relogio.width = 128; this.relogio.height = 64;
    this.numeros = new T.CanvasTexture(this.relogio);
    const mostrador = new T.Mesh(new T.PlaneGeometry(0.14, 0.065), new T.MeshBasicMaterial({ map: this.numeros, toneMapped: false }));
    mostrador.position.set(k.x - 0.12, 0.578, k.z + 0.1215);
    this.cena.add(mostrador);

    this.desenho.malha.position.set(-1.35, 1.5, q.z0 + 0.008);
    this.desenho.malha.rotation.z = 0.03;
    this.cena.add(this.desenho.malha);

    this.dormindo = corpoDormindo(this.tinta);
    this.dormindo.grupo.position.set(CABECA.x, CABECA.y, CABECA.z);
    this.cena.add(this.dormindo.grupo);

    // rua, vista pela janela
    const rua = new Formas().caixa(60, 0.1, 40, 0x4d6a4a, 0, -0.35, -23, { raio: 0 }).caixa(60, 0.12, 5, 0x4a4d58, 0, -0.34, -8.6, { raio: 0 }).caixa(5.4, 3.2, 4, 0xc9826a, 2.4, 1.3, -16, { raio: 0.02 }).por(new T.ConeGeometry(4.6, 1.9, 4), 0x6a3a3a, 2.4, 3.8, -16, { giro: [0, Math.PI / 4, 0] }).caixa(4.6, 2.8, 4, 0x7f9a8a, -5, 1.1, -17, { raio: 0.02 }).por(new T.ConeGeometry(4, 1.7, 4), 0x3f4a5a, -5, 3.3, -17, { giro: [0, Math.PI / 4, 0] }).cilindro(0.06, 0.08, 4, 0x35373f, -0.9, 1.7, -10.9).caixa(0.5, 0.08, 0.12, 0x35373f, -0.7, 3.7, -10.9);
    for (let i = -8; i < 16; i++) if (i < 3 || i > 5) rua.caixa(0.1, 1, 0.05, 0xe3dccb, i * 0.42, 0.2, -11.6);
    for (const x of [1.15, 2.4]) rua.caixa(0.14, 1.25, 0.14, 0xe3dccb, x, 0.32, -11.6);
    this.cena.add(rua.malha(m, false));
    this.poste = brilho(0xffc878, 2);
    const globo = new T.Mesh(new T.SphereGeometry(0.16, 16, 12), this.poste);
    globo.position.set(-0.5, 3.62, -10.9);
    const acesa = new T.Mesh(new T.PlaneGeometry(0.8, 0.9), this.poste);
    acesa.position.set(3.6, 1.4, -13.98);
    this.haloPoste.position.copy(globo.position);
    this.cena.add(globo, acesa, this.haloPoste);
    this.cachorro = new Formas().capsula(0.15, 0.24, 0xc98a4a, 1.78, 0.08, -11.3, { giro: [0.45, 0, 0] }).esfera(0.135, 0xc98a4a, 1.78, 0.45, -11.18).capsula(0.055, 0.08, 0xe6c79a, 1.78, 0.41, -11.03, { giro: [Math.PI / 2, 0, 0] }).esfera(0.025, 0x1a1010, 1.78, 0.43, -10.93)
      .capsula(0.035, 0.09, 0x7a4a2c, 1.65, 0.5, -11.18, { giro: [0, 0, -0.4] }).capsula(0.035, 0.09, 0x7a4a2c, 1.91, 0.5, -11.18, { giro: [0, 0, 0.4] }).capsula(0.04, 0.24, 0xc98a4a, 1.7, -0.08, -11.08).capsula(0.04, 0.24, 0xc98a4a, 1.86, -0.08, -11.08).malha(materialDoMundo(this.tinta, { emissive: 0x3a2410, emissiveIntensity: 0.6 }), false);
    this.cena.add(this.cachorro);
    // o mesmo lugar, no astral: um vulto que ainda não se conhece (D-36)
    const sombra = new T.MeshBasicMaterial({ color: 0x04050a });
    this.vulto.add(new Formas().capsula(0.3, 0.5, 0, 0, 0.75, 0, { giro: [Math.PI / 2, 0, 0.5] }).esfera(0.27, 0, 0.12, 1.25, 0.35).capsula(0.07, 0.5, 0, -0.15, 0.3, 0.2).capsula(0.07, 0.5, 0, 0.2, 0.3, 0.25).capsula(0.07, 0.5, 0, -0.1, 0.3, -0.3).cilindro(0.02, 0.45, 0.22, 0, -0.35, 1.5, -0.5).malha(sombra, false));
    for (const d of [-1, 1]) { const o = new T.Mesh(new T.SphereGeometry(0.032, 10, 8), brilho(0xfff0c0, 4)); o.position.set(0.12 + d * 0.09, 1.29, 0.6); this.vulto.add(o); }
    this.vulto.position.set(1.78, -0.3, -11.3);
    this.cena.add(this.vulto);
    const ceu: T.Vector3[] = [];
    for (let i = 0; i < 700; i++) ceu.push(new T.Vector3((Math.random() - 0.5) * 2, Math.random() * 0.9 + 0.05, -Math.random()).normalize().multiplyScalar(80));
    this.estrelas = new T.Points(new T.BufferGeometry().setFromPoints(ceu), new T.PointsMaterial({ color: 0xffffff, size: 1.7, sizeAttenuation: false, fog: false }));
    this.cena.add(this.estrelas);
    const po: T.Vector3[] = [];
    for (let i = 0; i < 160; i++) po.push(new T.Vector3(q.x0 + Math.random() * L, Math.random() * 2.6, q.z0 + Math.random() * P));
    this.poeira = new T.Points(new T.BufferGeometry().setFromPoints(po), new T.PointsMaterial({ color: 0xffffff, size: 0.007, transparent: true, opacity: 0.28, depthWrite: false }));
    this.cena.add(this.poeira);

    this.fora.castShadow = true;
    this.fora.shadow.mapSize.set(1024, 1024);
    Object.assign(this.fora.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 1, far: 22 });
    this.fora.shadow.bias = -0.0006;
    this.fora.shadow.normalBias = 0.03;
    this.cena.add(this.fora, this.fora.target, this.geral);
  }

  /** Muda a luz e o que existe em cada momento. */
  preparar(h: Hora): void {
    const astral = h === 'astral', manha = h === 'manha';
    this.tinta.value = astral ? 0.06 : 1;
    this.cena.background = new T.Color(manha ? 0xbfdcf0 : astral ? 0x0a0d16 : 0x0b1230);
    this.cena.fog = manha ? null : new T.FogExp2(astral ? 0x0c101a : 0x0b1230, astral ? 0.045 : 0.02);
    this.fora.color.set(manha ? 0xffd9a0 : astral ? 0x7f9cc8 : 0x86a4f0);
    this.fora.intensity = manha ? 9 : astral ? 1.3 : 1.6;
    this.fora.position.set(manha ? 2.6 : 2.4, manha ? 4.6 : 5.2, -9);
    this.fora.target.position.set(manha ? 0 : -0.2, 0, manha ? 0.4 : 0);
    this.geral.color.set(manha ? 0xe8f0ff : astral ? 0x5f7396 : 0x5a72b8);
    this.geral.groundColor.set(manha ? 0xc9b8a4 : astral ? 0x181a22 : 0x3a2a30);
    this.geral.intensity = manha ? 2.7 : astral ? 1.5 : 1.25;
    this.abajur.intensity = h === 'noite' ? 6 : 0;
    this.abajur.visible = h === 'noite';
    this.haloAbajur.material.opacity = h === 'noite' ? 0.6 : 0;
    this.haloPoste.material.opacity = manha ? 0 : astral ? 0.14 : 0.6;
    this.lampada.emissiveIntensity = h === 'noite' ? 1.4 : 0;
    this.lampada.color.set(h === 'noite' ? 0 : manha ? 0xe8c890 : 0x3a3f4a);
    this.monitor.emissiveIntensity = h === 'noite' ? 0.9 : manha ? 0.25 : 0.03;
    this.luzTela.visible = h === 'noite';
    this.poste.emissiveIntensity = manha ? 0 : astral ? 0.35 : 2;
    this.poste.color.set(manha ? 0xe8e2d0 : 0);
    this.estrelas.visible = !manha;
    this.cachorro.visible = h === 'noite';
    this.vulto.visible = astral;
    this.dormindo.grupo.visible = astral;
    this.coberta.visible = !astral;
    const c = this.relogio.getContext('2d')!;
    c.fillStyle = '#050507'; c.fillRect(0, 0, 128, 64);
    c.fillStyle = astral ? '#8a93a6' : '#ff5a3c'; c.font = 'bold 42px monospace'; c.textAlign = 'center';
    c.fillText(manha ? '06:30' : astral ? '88:88' : '23:47', 64, 47);
    this.numeros.needsUpdate = true;
  }
  arrumada(sim: boolean): void { this.coberta.visible = sim; }
  /** Apaga o abajur aos poucos, ao deitar. */
  apagar(quanto: number): void { this.abajur.intensity = 6 * (1 - quanto); this.haloAbajur.material.opacity = 0.6 * (1 - quanto); this.lampada.emissiveIntensity = 1.4 * (1 - quanto); }
  atualizar(t: number, ritmo: number): void {
    this.dormindo.respirar(t, ritmo);
    this.poeira.position.set(Math.sin(t * 0.1) * 0.1, Math.sin(t * 0.17) * 0.06, Math.cos(t * 0.08) * 0.1);
    this.vulto.rotation.y = Math.sin(t * 0.5) * 0.12;
  }
}
