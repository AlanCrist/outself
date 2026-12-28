import * as T from 'three';
import type { Casa as Regras, OrigemDaCasa, ProgressoDaCasa } from '../regras/casa';
import { ABAJUR, CASA, IMA, JANELA_DA_SALA, NA_CASA, PORTA_DE_ENTRADA, PORTA_DO_QUARTO, VASO } from '../regras/lugares';
import { brilho, Formas, halo, materialDoMundo, type Tinta } from './formas';
import { Ourico, Tartaruga, Teimoso } from './seres';

const PI = Math.PI;
const PAREDE = 0x7f9a8c, COZINHA = 0xd8b48a, RODAPE = 0xe3dccb, MADEIRA = 0x8a5a3a, ESCURA = 0x5a3826, PAPELAO = 0xc79a62;
const PONTOS: Record<OrigemDaCasa, readonly [number, number, number]> = { vaso: [VASO.x, VASO.y + 0.3, VASO.z + 0.1], abajur: [ABAJUR.x, ABAJUR.y + 0.35, ABAJUR.z + 0.1], ima: [IMA.x, IMA.y, IMA.z + 0.08] };

/** A sala, a cozinha e o corredor: a mesma casa acordado e no astral. */
export class Casa {
  readonly cena = new T.Scene();
  readonly tinta: Tinta = { value: 1 };
  readonly tartaruga = new Tartaruga();
  private ourico = new Ourico();
  private teimoso = new Teimoso();
  private luz = new T.PointLight(0xffb060, 0, 9, 1.6);
  private lampada = brilho(0xffc070, 1.4);
  private haloDaLuz = halo(0xffa850, 1.6, 0.6);
  private teto = new T.PointLight(0xe8f2ff, 0, 9, 1.4);
  private globo = brilho(0xe8f2ff, 1);
  private lua = new T.DirectionalLight(0xffffff, 1);
  private geral = new T.HemisphereLight(0xffffff, 0x000000, 1);
  private broto: T.Mesh;
  private seca: T.Mesh;
  /** No astral, o que ninguém usa se solta do lugar (D-34). */
  private soltos: { m: T.Mesh; y: number }[] = [];
  private farois: Record<OrigemDaCasa, T.Sprite>;
  private fresta: T.Sprite;
  private estrelas: T.Points;

  constructor() {
    const m = materialDoMundo(this.tinta), q = CASA, k = q.corredor, j = JANELA_DA_SALA, H = q.altura, d = q.divisa;
    const f = new Formas();
    const parede = (x0: number, x1: number, z0: number, z1: number, cor: number, y0 = 0, y1 = H) => f.caixa(x1 - x0, y1 - y0, z1 - z0, cor, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, { raio: 0 });
    // o vão da janela fica na parede do fundo da sala
    parede(q.x0 - 0.2, j.x0, q.z0 - 0.2, q.z0, PAREDE); parede(j.x1, d, q.z0 - 0.2, q.z0, PAREDE); parede(j.x0, j.x1, q.z0 - 0.2, q.z0, PAREDE, 0, j.y0); parede(j.x0, j.x1, q.z0 - 0.2, q.z0, PAREDE, j.y1);
    parede(d, q.x1 + 0.2, q.z0 - 0.2, q.z0, COZINHA); parede(q.x1, q.x1 + 0.2, q.z0, q.z1, COZINHA); parede(q.x0 - 0.2, q.x0, q.z0, q.z1, PAREDE);
    parede(q.x0 - 0.2, k.x0, q.z1, q.z1 + 0.2, PAREDE); parede(k.x1, d, q.z1, q.z1 + 0.2, PAREDE); parede(d, q.x1 + 0.2, q.z1, q.z1 + 0.2, COZINHA);
    parede(k.x0 - 0.2, k.x0, q.z1 + 0.2, k.z1, PAREDE); parede(k.x1, k.x1 + 0.2, q.z1 + 0.2, k.z1, PAREDE); parede(k.x0 - 0.2, k.x1 + 0.2, k.z1, k.z1 + 0.2, PAREDE);
    for (const [a, b] of [[q.z0, q.vao[0]], [q.vao[1], q.z1]] as const) { parede(d - 0.08, d, a, b, PAREDE); parede(d, d + 0.08, a, b, COZINHA); }
    parede(d - 0.08, d + 0.08, q.vao[0], q.vao[1], PAREDE, 2.25);
    parede(k.x0, k.x1, q.z1, q.z1 + 0.2, PAREDE, 2.35);
    parede(q.x0 - 0.2, q.x1 + 0.2, q.z0 - 0.2, k.z1 + 0.2, 0xb9bcc4, H, H + 0.2);
    // piso: tábuas na sala e no corredor, ladrilho na cozinha
    for (let i = 0; i < 16; i++) { const l = (d - q.x0) / 16; f.caixa(l - 0.008, 0.1, q.z1 - q.z0, [0x7a5038, 0x81563c, 0x734a34][(i * 7) % 3]!, q.x0 + (i + 0.5) * l, -0.05, (q.z0 + q.z1) / 2, { raio: 0.004 }); }
    for (let i = 0; i < 5; i++) f.caixa(0.39, 0.1, k.z1 - q.z1, i % 2 ? 0x7a5038 : 0x81563c, k.x0 + 0.2 + i * 0.4, -0.05, (q.z1 + k.z1) / 2, { raio: 0.004 });
    for (let i = 0; i < 8; i++) for (let n = 0; n < 13; n++) f.caixa(0.495, 0.1, 0.5, (i + n) % 2 ? 0xe6ded0 : 0x5f8f96, d + 0.25 + i * 0.5, -0.05, q.z0 + 0.25 + n * 0.508, { raio: 0.004 });
    for (const [x, z, l, p] of [[(q.x0 + d) / 2, q.z0 + 0.012, d - q.x0, 0.025], [q.x0 + 0.012, (q.z0 + q.z1) / 2, 0.025, q.z1 - q.z0], [k.x0 + 0.012, (q.z1 + k.z1) / 2, 0.025, k.z1 - q.z1], [k.x1 - 0.012, (q.z1 + k.z1) / 2, 0.025, k.z1 - q.z1]] as const) f.caixa(l, 0.1, p, RODAPE, x, 0.05, z);
    // janela e aparador
    const jx = (j.x0 + j.x1) / 2, jy = (j.y0 + j.y1) / 2, jl = j.x1 - j.x0, ja = j.y1 - j.y0;
    f.caixa(jl + 0.16, 0.08, 0.1, RODAPE, jx, j.y1 + 0.03, q.z0 + 0.03).caixa(jl + 0.2, 0.05, 0.16, RODAPE, jx, j.y0, q.z0 + 0.05).caixa(0.045, ja, 0.05, RODAPE, jx, jy, q.z0 - 0.08).caixa(jl, 0.04, 0.05, RODAPE, jx, jy + 0.2, q.z0 - 0.08);
    for (const x of [j.x0 - 0.03, j.x1 + 0.03]) f.caixa(0.08, ja, 0.1, RODAPE, x, jy, q.z0 + 0.03);
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) f.capsula(0.05, 1.95, i % 2 ? 0x4a6f8a : 0x557c98, jx + s * (jl / 2 + 0.1 + i * 0.07), 1.45, q.z0 + 0.13 + (i % 2) * 0.03);
    const a = NA_CASA.aparador;
    f.caixa(a.l, 0.05, a.p, MADEIRA, a.x, a.a - 0.025, a.z).caixa(a.l - 0.1, 0.3, a.p - 0.04, 0x9a6845, a.x, a.a - 0.2, a.z);
    for (const s of [-1, 1]) f.cilindro(0.025, 0.02, 0.46, ESCURA, a.x + s * (a.l / 2 - 0.1), 0.23, a.z + 0.12);
    // o vaso (origem do casco)
    f.cilindro(0.14, 0.1, 0.2, 0xc4623c, VASO.x, VASO.y + 0.1, VASO.z).cilindro(0.155, 0.15, 0.05, 0xd8764a, VASO.x, VASO.y + 0.205, VASO.z).cilindro(0.13, 0.13, 0.02, 0x5a4030, VASO.x, VASO.y + 0.222, VASO.z).cilindro(0.14, 0.13, 0.015, 0xb0532f, VASO.x, VASO.y + 0.008, VASO.z);
    // mesinha, com o abajur (origem da cabeça)
    const t = NA_CASA.mesinha;
    f.cilindro(0.27, 0.27, 0.035, MADEIRA, t.x, t.a - 0.018, t.z).cilindro(0.03, 0.03, t.a - 0.03, ESCURA, t.x, t.a / 2, t.z).cilindro(0.16, 0.18, 0.03, ESCURA, t.x, 0.015, t.z);
    f.cilindro(0.09, 0.1, 0.025, 0xc8973a, ABAJUR.x, ABAJUR.y + 0.012, ABAJUR.z).cilindro(0.016, 0.02, 0.3, 0xc8973a, ABAJUR.x, ABAJUR.y + 0.16, ABAJUR.z);
    // sofá, ainda no plástico
    const s = NA_CASA.sofa;
    f.caixa(s.l, 0.28, s.p, 0x5a6fa8, s.x, 0.26, s.z, { raio: 0.06 }).caixa(0.26, 0.55, s.p, 0x4f639a, s.x - s.l / 2 + 0.13, 0.55, s.z, { raio: 0.08 });
    for (const e of [-1, 1]) f.caixa(s.l, 0.42, 0.22, 0x4f639a, s.x, 0.36, s.z + e * (s.p / 2 - 0.11), { raio: 0.08 }).caixa(0.62, 0.14, s.p / 2 - 0.26, 0x6a80ba, s.x + 0.12, 0.46, s.z + e * 0.42, { raio: 0.05 });
    // as caixas da mudança, fechadas
    const c = NA_CASA.caixas;
    const caixote = (x: number, y: number, z: number, l: number, al: number, p: number, g: number) => f.caixa(l, al, p, PAPELAO, x, y + al / 2, z, { giro: [0, g, 0], raio: 0.012 }).caixa(0.07, al + 0.006, p + 0.006, 0xe8d8b0, x, y + al / 2, z, { giro: [0, g, 0], raio: 0 }).caixa(l * 0.4, 0.05, 0.006, ESCURA, x + Math.sin(g) * (p / 2 + 0.002), y + al * 0.6, z + Math.cos(g) * (p / 2 + 0.002), { giro: [0, g, 0], raio: 0 });
    caixote(c.x - 0.15, 0, c.z - 0.1, 0.72, 0.6, 0.72, 0.06); caixote(c.x + 0.3, 0, c.z + 0.32, 0.44, 0.42, 0.44, -0.2); caixote(c.x - 0.12, 0.6, c.z - 0.08, 0.6, 0.5, 0.56, -0.14);
    const c2 = NA_CASA.caixa; caixote(c2.x, 0, c2.z, 0.84, 0.56, 0.6, 0.04);
    // cozinha: balcão, pia, fogão e geladeira
    const b = NA_CASA.balcao;
    f.caixa(b.l, b.a - 0.12, b.p - 0.04, 0x3f7f86, b.x, b.a / 2, b.z).caixa(b.l + 0.03, 0.05, b.p + 0.02, 0xe9e4d8, b.x, b.a - 0.02, b.z).caixa(b.l, 0.1, b.p - 0.1, 0x25363a, b.x, 0.05, b.z);
    for (let i = 0; i < 5; i++) f.caixa(0.54, 0.62, 0.02, 0x4a9098, b.x - 1.2 + i * 0.6, 0.47, b.z + b.p / 2 - 0.01).caixa(0.2, 0.02, 0.03, 0xd8dce2, b.x - 1.2 + i * 0.6, 0.72, b.z + b.p / 2 + 0.01);
    for (const i of [0, 1, 2, 3]) f.caixa(0.7, 0.62, 0.3, 0x4a9098, b.x - 1.1 + i * 0.73, 1.95, q.z0 + 0.16);
    f.caixa(0.62, 0.03, 0.42, 0x9aa4ac, b.x, b.a + 0.008, b.z + 0.02).cilindro(0.016, 0.016, 0.26, 0xc8ced6, b.x, b.a + 0.14, b.z - 0.22).cilindro(0.014, 0.014, 0.18, 0xc8ced6, b.x, b.a + 0.27, b.z - 0.14, { giro: [PI / 2, 0, 0] });
    // louça de vários dias (origem do ouriço)
    for (let i = 0; i < 9; i++) f.cilindro(0.13 - (i % 3) * 0.012, 0.09, 0.02, [0xf4f0e6, 0x8ac4c8, 0xf0d9a0][i % 3]!, b.x + 0.12 + (i % 2) * 0.012, b.a + 0.03 + i * 0.021, b.z + 0.04);
    for (let i = 0; i < 4; i++) f.cilindro(0.045, 0.038, 0.09, [0xd9a13a, 0xc4634f, 0x5a62d0, 0xf4f0e6][i]!, b.x - 0.2 - (i % 2) * 0.12, b.a + 0.06 + Math.floor(i / 2) * 0.09, b.z + 0.05);
    for (let i = 0; i < 4; i++) f.cilindro(0.09, 0.09, 0.01, 0x25272e, b.x - 1.15 + (i % 2) * 0.26, b.a + 0.012, b.z - 0.12 + Math.floor(i / 2) * 0.26);
    const g = NA_CASA.geladeira, gz = g.z + g.p / 2;
    f.caixa(g.l, g.a, g.p, 0xe8ecef, g.x, g.a / 2, g.z, { raio: 0.05 }).caixa(g.l - 0.02, 0.012, 0.02, 0x9aa4ac, g.x, 0.72, gz + 0.004).caixa(0.03, 0.4, 0.04, 0xb8c0c8, g.x - 0.32, 1.25, gz + 0.03).caixa(0.03, 0.3, 0.04, 0xb8c0c8, g.x - 0.32, 0.5, gz + 0.03);
    // o ímã de tartaruga e o cardápio (origem do corpo)
    f.caixa(0.2, 0.28, 0.006, 0xf6e8c8, g.x, 1.26, gz + 0.006, { raio: 0, giro: [0, 0, 0.05] }).caixa(0.15, 0.05, 0.004, 0xd8423a, g.x, 1.33, gz + 0.012, { raio: 0, giro: [0, 0, 0.05] });
    f.esfera(0.042, 0x58b86a, IMA.x, IMA.y, gz + 0.016, { escala: [1.15, 1, 0.45] }).esfera(0.02, 0x86d88a, IMA.x + 0.055, IMA.y + 0.016, gz + 0.018, { escala: [1, 1, 0.6] });
    for (const [x, y] of [[-0.035, -0.036], [0.03, -0.036], [-0.045, 0.028], [0.03, 0.036]] as const) f.esfera(0.014, 0x86d88a, IMA.x + x, IMA.y + y, gz + 0.014, { escala: [1, 1, 0.6] });
    // mesa de quatro lugares, uma cadeira usada
    const e = NA_CASA.mesa;
    f.caixa(e.l, 0.045, e.p, 0xb8804f, e.x, e.a, e.z);
    for (const x of [-1, 1]) for (const z of [-1, 1]) f.cilindro(0.03, 0.025, e.a, MADEIRA, e.x + x * (e.l / 2 - 0.08), e.a / 2, e.z + z * (e.p / 2 - 0.08));
    f.caixa(0.36, 0.03, 0.36, 0xc4634f, e.x - 0.2, 0.46, e.z + 0.3).caixa(0.36, 0.42, 0.03, 0xc4634f, e.x - 0.2, 0.72, e.z + 0.5);
    // calendário parado em março
    f.caixa(0.02, 0.5, 0.36, 0xf4f0e6, q.x1 - 0.012, 1.55, -0.4).caixa(0.022, 0.2, 0.34, 0x58a0b8, q.x1 - 0.014, 1.69, -0.4);
    for (let i = 0; i < 20; i++) f.caixa(0.008, 0.022, 0.03, i < 11 ? 0xd8423a : 0x9aa4ac, q.x1 - 0.025, 1.52 - Math.floor(i / 5) * 0.045, -0.52 + (i % 5) * 0.06, { raio: 0 });
    // portas
    const porta = (x: number, z: number, giro: number) => { const o = { giro: [0, giro, 0] as [number, number, number] }, nx = Math.sin(giro), nz = Math.cos(giro); f.caixa(0.95, 2.1, 0.05, 0x9a6845, x, 1.05, z, o).caixa(0.71, 0.75, 0.02, MADEIRA, x + nx * 0.03, 1.55, z + nz * 0.03, o).caixa(0.71, 0.8, 0.02, MADEIRA, x + nx * 0.03, 0.58, z + nz * 0.03, o).esfera(0.035, 0xd8b45a, x + nx * 0.07 + nz * 0.36, 1, z + nz * 0.07 + nx * 0.36).caixa(1.14, 0.08, 0.07, RODAPE, x, 2.14, z, o); };
    porta(PORTA_DO_QUARTO.x, k.z1 - 0.02, PI);
    porta(q.x0 + 0.02, PORTA_DE_ENTRADA.z, PI / 2);
    for (let i = 0; i < 6; i++) f.caixa(0.2, 0.006, 0.12, i % 3 ? 0xf4f0e6 : 0xf0c8a0, q.x0 + 0.4 + (i % 3) * 0.12, 0.006 + i * 0.004, PORTA_DE_ENTRADA.z - 0.2 + i * 0.07, { raio: 0, giro: [0, i * 0.9, 0] });
    // o prego de um quadro que nunca foi pendurado, e o quadro no chão
    f.cilindro(0.006, 0.006, 0.05, 0x9aa4ac, q.x0 + 0.02, 1.7, -1.1, { giro: [0, 0, PI / 2] }).caixa(0.03, 0.6, 0.8, ESCURA, -1.6, 0.3, q.z1 - 0.09, { giro: [0, PI / 2, 0.14] }).caixa(0.02, 0.5, 0.7, 0x8fb0b8, -1.6, 0.3, q.z1 - 0.112, { giro: [0, PI / 2, 0.14] });
    // tapete, ainda enrolado
    f.cilindro(0.12, 0.12, 1.8, 0xb8574a, -3.9, 0.12, 2.36, { giro: [0, 0, PI / 2] }).cilindro(0.07, 0.07, 1.81, 0xe3c08a, -3.9, 0.12, 2.36, { giro: [0, 0, PI / 2] });
    this.cena.add(f.malha(m));

    // a planta: um galho seco ou um broto
    const planta = (cor: number, viva: boolean) => { const p = new Formas(); for (let i = 0; i < (viva ? 9 : 4); i++) { const g2 = i * 2.4, abre = viva ? 0.5 : 0.95; p.capsula(viva ? 0.022 : 0.009, 0.16, i === 0 && !viva ? 0x6fae5a : cor, VASO.x + Math.cos(g2) * 0.06, VASO.y + 0.32, VASO.z + Math.sin(g2) * 0.06, { giro: [Math.sin(g2) * abre, 0, -Math.cos(g2) * abre], escala: [1, 1, 0.5] }); } return p.malha(m); };
    this.seca = planta(0x8a6a42, false); this.broto = planta(0x4fae5c, true);
    this.cena.add(this.seca, this.broto);

    const cupula = new T.Mesh(new T.CylinderGeometry(0.1, 0.18, 0.2, 24, 1, true), this.lampada);
    this.lampada.side = T.DoubleSide;
    cupula.position.set(ABAJUR.x, ABAJUR.y + 0.39, ABAJUR.z);
    this.haloDaLuz.position.copy(cupula.position);
    this.luz.position.set(ABAJUR.x, ABAJUR.y + 0.6, ABAJUR.z + 0.22);
    this.luz.castShadow = true;
    this.luz.shadow.mapSize.set(512, 512);
    this.luz.shadow.bias = -0.004;
    this.luz.shadow.normalBias = 0.03;
    const bola = new T.Mesh(new T.SphereGeometry(0.14, 18, 12), this.globo);
    bola.position.set(3.2, H - 0.08, -0.7);
    this.teto.position.set(3.2, H - 0.45, -0.7);
    this.cena.add(cupula, this.haloDaLuz, this.luz, bola, this.teto);

    // o que se solta no astral
    const solto = (x: number, y: number, z: number, monta: (p: Formas) => void) => { const p = new Formas(); monta(p); const n = p.malha(m); n.position.set(x, y, z); this.cena.add(n); this.soltos.push({ m: n, y }); };
    solto(3.1, 1.25, 1.4, (p) => p.cilindro(0.045, 0.038, 0.09, 0xd9a13a, 0, 0, 0));
    solto(3.9, 1.5, 1.7, (p) => p.cilindro(0.13, 0.08, 0.02, 0x8ac4c8, 0, 0, 0));
    solto(-3.3, 1.5, 1.5, (p) => p.caixa(0.36, 0.3, 0.36, PAPELAO, 0, 0, 0).caixa(0.06, 0.306, 0.366, 0xe8d8b0, 0, 0, 0, { raio: 0 }));
    solto(-1.4, 1.9, -0.6, (p) => p.caixa(0.2, 0.006, 0.12, 0xf4f0e6, 0, 0, 0, { raio: 0 }));
    solto(-3.9, 1.7, 0.6, (p) => p.caixa(0.2, 0.006, 0.12, 0xf0c8a0, 0, 0, 0, { raio: 0 }));
    solto(3.6, 0.95, 2.1, (p) => p.caixa(0.36, 0.03, 0.36, 0xc4634f, 0, 0, 0).caixa(0.36, 0.42, 0.03, 0xc4634f, 0, 0.26, 0.17));

    this.farois = Object.fromEntries(Object.entries(PONTOS).map(([id, p]) => { const h = halo(0xb48aff, 1.3, 0); h.position.set(...p); h.material.depthTest = false; this.cena.add(h); return [id, h]; })) as Record<OrigemDaCasa, T.Sprite>;
    this.fresta = halo(0x9fdcff, 2.4, 0.5);
    this.fresta.position.set(PORTA_DO_QUARTO.x - 0.4, 1.1, k.z1 - 0.2);
    const ceu: T.Vector3[] = [];
    for (let i = 0; i < 260; i++) { const x = Math.sin(i * 91.7) * 43758.5, y = Math.sin(i * 47.3) * 24634.6; ceu.push(new T.Vector3((x - Math.floor(x) - 0.5) * 2, (y - Math.floor(y)) * 0.8 + 0.02, -0.9).normalize().multiplyScalar(80)); }
    this.estrelas = new T.Points(new T.BufferGeometry().setFromPoints(ceu), new T.PointsMaterial({ color: 0xffffff, size: 1.7, sizeAttenuation: false, fog: false }));
    this.lua.castShadow = true;
    this.lua.shadow.mapSize.set(1024, 1024);
    Object.assign(this.lua.shadow.camera, { left: -8, right: 8, top: 7, bottom: -7, near: 1, far: 26 });
    this.lua.shadow.bias = -0.0006;
    this.lua.shadow.normalBias = 0.03;
    this.lua.position.set(-1.4, 5, -11);
    this.lua.target.position.set(-2.7, 0, 0);
    this.cena.add(this.fresta, this.estrelas, this.lua, this.lua.target, this.geral, this.ourico.grupo, this.tartaruga.grupo, this.teimoso.grupo);
  }

  preparar(astral: boolean, daCasa: ProgressoDaCasa, dia = false): void {
    this.cena.background = new T.Color(astral ? 0x0a0d16 : 0x0b1230);
    this.cena.fog = new T.FogExp2(astral ? 0x0c101a : 0x0b1230, astral ? 0.05 : 0.015);
    this.tinta.value = astral ? 0.14 : 0.85;
    this.lua.color.set(astral ? 0x7f9cc8 : 0x86a4f0);
    this.lua.intensity = astral ? 2.6 : 1.6;
    this.geral.color.set(astral ? 0x6d84b4 : 0x7086c0);
    this.geral.groundColor.set(astral ? 0x1c202c : 0x4a3a3a);
    this.geral.intensity = astral ? 1.5 : 1.5;
    // no astral, a lua já faz as sombras: a do abajur, em seis direções, custa quadros
    this.luz.castShadow = !astral;
    this.teto.intensity = astral ? 0 : 9;
    this.globo.emissiveIntensity = astral ? 0 : 1.6;
    this.globo.color.set(astral ? 0x5a6474 : 0);
    for (const s of this.soltos) s.m.visible = astral;
    this.ourico.grupo.visible = this.tartaruga.grupo.visible = this.fresta.visible = astral;
    this.teimoso.grupo.visible = false;
    if (astral) this.cena.add(this.tartaruga.grupo);
    this.cuidar(dia ? { ...daCasa, apagou: true } : daCasa, astral);
    this.estrelas.visible = !dia;
    if (!dia) return;
    // sábado de manhã: o sol entra pela janela da sala
    this.cena.background = new T.Color(0xbfdcf0);
    this.cena.fog = null;
    this.tinta.value = 1;
    this.lua.color.set(0xffd9a0); this.lua.intensity = 9;
    this.geral.color.set(0xe8f0ff); this.geral.groundColor.set(0xc9b8a4); this.geral.intensity = 2.7;
    this.teto.intensity = 0; this.globo.emissiveIntensity = 0; this.globo.color.set(0xe8ecf0);
  }
  /** O que se cuidou aparece na hora. */
  cuidar(c: ProgressoDaCasa, astral: boolean): void {
    this.broto.visible = !!c.regou; this.seca.visible = !c.regou;
    const acesa = c.apagou ? 0 : 1;
    this.luz.intensity = acesa * (astral ? 3.2 : 8);
    this.luz.visible = !!acesa;
    this.lampada.emissiveIntensity = acesa * (astral ? 0.9 : 1.4);
    this.lampada.color.set(acesa ? 0 : 0x6a6458);
    // sem o abajur, a lua basta para achar o caminho
    if (astral) this.geral.intensity = acesa ? 1.6 : 2.3;
    this.haloDaLuz.material.opacity = acesa * (astral ? 0.35 : 0.6);
  }
  atualizar(r: Regras | undefined, jogador: { x: number; z: number }, noCordao: T.Vector3, falando: boolean, dt: number, t: number): void {
    if (!r) return;
    this.tinta.value += (r.cor - this.tinta.value) * (1 - Math.exp(-dt * 1.2));
    this.ourico.mover(r.ourico, dt);
    this.tartaruga.mover(r.tartaruga, r.guardado, 0, dt);
    this.teimoso.agarrar(r.obstinado, r.obstinado.firme, noCordao, jogador, falando, dt);
    this.soltos.forEach(({ m, y }, i) => { m.position.y = y + Math.sin(t * 0.7 + i * 1.9) * 0.08; m.rotation.set(Math.sin(t * 0.3 + i) * 0.25, t * 0.12 + i, Math.cos(t * 0.27 + i * 2) * 0.2); });
    // o lugar de cada parte de que já se teve pista brilha, até ser visto
    for (const id of Object.keys(this.farois) as OrigemDaCasa[]) {
      const alvo = r.tartaruga.sabidas.has(id) && !r.tartaruga.partes.has(id) ? (r.vistos.has(id) ? 0.25 : 0.65) + Math.sin(t * 2.4) * 0.15 : 0;
      const o = this.farois[id].material; o.opacity += (alvo - o.opacity) * (1 - Math.exp(-dt * 3));
    }
    this.fresta.material.opacity = r.tartaruga.inteiro ? 0.75 + Math.sin(t * 2) * 0.2 : 0.4;
  }
}
