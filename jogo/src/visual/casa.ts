import * as T from 'three';
import type { Casa as Regras, OrigemDaCasa, ProgressoDaCasa } from '../regras/casa';
import { ABAJUR, CASA, IMA, JANELA_DA_SALA, NA_CASA, PORTA_DE_ENTRADA, PORTA_DO_QUARTO, VASO } from '../regras/lugares';
import { brilho, Formas, halo, materialDoMundo, type Tinta } from './formas';
import { COURO, FOLHA, LOUCA, MADEIRA, METAL, PAREDE as REBOCO, PEDRA, TECIDO } from './materias';
import { acaso, assoalho, cadeiraDeCozinha, caixote, caneca, mesa, porta, sofa } from './pecas';
import { Ourico, Tartaruga, Teimoso } from './seres';

const PI = Math.PI;
const PAREDE = 0x7f9a8c, COZINHA = 0xd8b48a, RODAPE = 0xe3dccb, PAU = 0x8a5a3a, ESCURA = 0x5a3826;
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
    assoalho(f, q.x0, d, q.z0, q.z1); assoalho(f, k.x0, k.x1, q.z1, k.z1); f.de(COURO).caixa(q.x1 - d + 0.3, 0.06, q.z1 - q.z0, 0x2a2a30, (d + q.x1) / 2, -0.12, (q.z0 + q.z1) / 2, { raio: 0 });
    f.de(LOUCA); for (let i = 0; i < 8; i++) for (let n = 0; n < 13; n++) f.caixa(0.49, 0.1, 0.5, (i + n) % 2 ? 0xd8d0c0 : 0x4f7f88, d + 0.25 + i * 0.5, -0.05, q.z0 + 0.25 + n * 0.508, { raio: 0.006 });
    f.de(REBOCO);
    for (const [x, z, l, p] of [[(q.x0 + d) / 2, q.z0 + 0.012, d - q.x0, 0.025], [q.x0 + 0.012, (q.z0 + q.z1) / 2, 0.025, q.z1 - q.z0], [k.x0 + 0.012, (q.z1 + k.z1) / 2, 0.025, k.z1 - q.z1], [k.x1 - 0.012, (q.z1 + k.z1) / 2, 0.025, k.z1 - q.z1]] as const) f.caixa(l, 0.12, p, RODAPE, x, 0.06, z, { raio: 0.008 }).caixa(l, 0.07, p + 0.02, RODAPE, x, H - 0.035, z, { raio: 0.012 });
    // janela e aparador
    const jx = (j.x0 + j.x1) / 2, jy = (j.y0 + j.y1) / 2, jl = j.x1 - j.x0, ja = j.y1 - j.y0;
    f.caixa(jl + 0.16, 0.08, 0.1, RODAPE, jx, j.y1 + 0.03, q.z0 + 0.03).caixa(jl + 0.2, 0.05, 0.16, RODAPE, jx, j.y0, q.z0 + 0.05).caixa(0.045, ja, 0.05, RODAPE, jx, jy, q.z0 - 0.08).caixa(jl, 0.04, 0.05, RODAPE, jx, jy + 0.2, q.z0 - 0.08);
    for (const x of [j.x0 - 0.03, j.x1 + 0.03]) f.caixa(0.08, ja, 0.1, RODAPE, x, jy, q.z0 + 0.03);
    f.de(MADEIRA).capsula(0.016, jl + 1.1, ESCURA, jx, j.y1 + 0.2, q.z0 + 0.13, { giro: [0, 0, PI / 2] }); for (const s of [-1, 1]) f.esfera(0.035, ESCURA, jx + s * (jl / 2 + 0.57), j.y1 + 0.2, q.z0 + 0.13);
    f.de(TECIDO, 0.03); for (const s of [-1, 1]) for (let i = 0; i < 5; i++) f.membro([[jx + s * (jl / 2 + 0.06 + i * 0.085), j.y1 + 0.18, q.z0 + 0.13], [jx + s * (jl / 2 + 0.1 + i * 0.07), 1.2, q.z0 + 0.12 + (i % 2) * 0.03], [jx + s * (jl / 2 + 0.05 + i * 0.09), 0.42, q.z0 + 0.13 + (i % 2) * 0.04]], (t) => 0.042 + t * 0.018, i % 2 ? 0x4a6f8a : 0x557c98, 8);
    const a = NA_CASA.aparador;
    f.de(MADEIRA).caixa(a.l, 0.045, a.p, PAU, a.x, a.a - 0.022, a.z, { raio: 0.014 }).caixa(a.l - 0.08, 0.3, a.p - 0.04, 0x9a6845, a.x, a.a - 0.2, a.z, { raio: 0.01 });
    for (const s of [-1, 1]) f.caixa(a.l / 2 - 0.09, 0.23, 0.02, 0xa87450, a.x + s * (a.l / 4 - 0.02), a.a - 0.2, a.z + a.p / 2 - 0.015, { raio: 0.01 }).osso([a.x + s * (a.l / 2 - 0.1), a.a - 0.34, a.z + 0.1], [a.x + s * (a.l / 2 - 0.06), 0, a.z + 0.14], 0.026, 0.016, ESCURA).osso([a.x + s * (a.l / 2 - 0.1), a.a - 0.34, a.z - 0.1], [a.x + s * (a.l / 2 - 0.06), 0, a.z - 0.12], 0.026, 0.016, ESCURA);
    f.de(METAL); for (const s of [-1, 1]) f.esfera(0.018, 0xd8b45a, a.x + s * (a.l / 4 - 0.02), a.a - 0.2, a.z + a.p / 2 + 0.01);
    // o vaso (origem do casco), com as placas que lembram um casco
    f.de(PEDRA).cilindro(0.14, 0.1, 0.19, 0xc4623c, VASO.x, VASO.y + 0.11, VASO.z).cilindro(0.155, 0.15, 0.05, 0xd8764a, VASO.x, VASO.y + 0.2, VASO.z).cilindro(0.13, 0.13, 0.02, 0x5a4030, VASO.x, VASO.y + 0.218, VASO.z).cilindro(0.15, 0.14, 0.018, 0xb0532f, VASO.x, VASO.y + 0.009, VASO.z);
    for (let i = 0; i < 8; i++) { const g = (i / 8) * PI * 2; f.esfera(0.036, 0xd8764a, VASO.x + Math.sin(g) * 0.121, VASO.y + 0.115, VASO.z + Math.cos(g) * 0.121, { escala: [1.1, 1.2, 0.32], giro: [0, g, 0] }); }
    // mesinha, com o abajur (origem da cabeça)
    const t = NA_CASA.mesinha;
    f.de(MADEIRA).cilindro(0.27, 0.27, 0.032, PAU, t.x, t.a - 0.018, t.z).cilindro(0.24, 0.2, 0.03, ESCURA, t.x, t.a - 0.048, t.z).cilindro(0.028, 0.034, t.a - 0.06, ESCURA, t.x, t.a / 2, t.z).esfera(0.05, ESCURA, t.x, t.a * 0.5, t.z, { escala: [1, 0.8, 1] });
    for (let i = 0; i < 3; i++) { const g = i * 2.094; f.osso([t.x, 0.13, t.z], [t.x + Math.cos(g) * 0.2, 0.014, t.z + Math.sin(g) * 0.2], 0.026, 0.016, ESCURA); }
    f.de(METAL, 0.012).cilindro(0.09, 0.1, 0.025, 0xc8973a, ABAJUR.x, ABAJUR.y + 0.012, ABAJUR.z).esfera(0.045, 0xc8973a, ABAJUR.x, ABAJUR.y + 0.055, ABAJUR.z).osso([ABAJUR.x, ABAJUR.y + 0.05, ABAJUR.z], [ABAJUR.x, ABAJUR.y + 0.31, ABAJUR.z], 0.02, 0.013, 0xc8973a).esfera(0.028, 0xc8973a, ABAJUR.x, ABAJUR.y + 0.2, ABAJUR.z);
    f.de(METAL).capsula(0.004, 0.09, 0xf4f0e6, ABAJUR.x + 0.08, ABAJUR.y + 0.27, ABAJUR.z + 0.05).esfera(0.011, 0xd8584a, ABAJUR.x + 0.08, ABAJUR.y + 0.215, ABAJUR.z + 0.05);
    // sofá, ainda no plástico
    const s = NA_CASA.sofa;
    f.em(s.x, 0, s.z, [0, 0, 0], (g2) => sofa(g2, s.l, s.p, 0x4f639a, 0x6a80ba));
    // uma manta esquecida no braço, e uma almofada
    f.de(TECIDO, 0.03).caixa(0.4, 0.05, 0.34, 0xe0a640, s.x + 0.08, 0.68, s.z + s.p / 2 - 0.1, { raio: 0.024 }).caixa(0.38, 0.3, 0.045, 0xe0a640, s.x + 0.08, 0.54, s.z + s.p / 2 + 0.03, { raio: 0.02 }).de(TECIDO, 0.05).caixa(0.12, 0.34, 0.36, 0xc4634f, s.x - 0.08, 0.7, s.z - 0.5, { raio: 0.055, giro: [0.1, 0.3, 0.3] });
    // as caixas da mudança, fechadas
    const c = NA_CASA.caixas;
    const cx = (x: number, y: number, z: number, l: number, al: number, p: number, g: number, n: number) => f.em(x, y, z, [0, g, 0], (g2) => caixote(g2, l, al, p, n));
    cx(c.x - 0.15, 0, c.z - 0.1, 0.72, 0.6, 0.72, 0.06, 0); cx(c.x + 0.3, 0, c.z + 0.32, 0.44, 0.42, 0.44, -0.2, 1); cx(c.x - 0.12, 0.61, c.z - 0.08, 0.6, 0.5, 0.56, -0.14, 3);
    const c2 = NA_CASA.caixa; cx(c2.x, 0, c2.z, 0.84, 0.56, 0.6, 0.04, 1);
    // cozinha: balcão, pia, fogão e geladeira
    const b = NA_CASA.balcao;
    f.de(MADEIRA).caixa(b.l, b.a - 0.14, b.p - 0.04, 0x3f7f86, b.x, b.a / 2 + 0.02, b.z, { raio: 0.01 }).de(PEDRA).caixa(b.l + 0.03, 0.05, b.p + 0.03, 0xe9e4d8, b.x, b.a - 0.02, b.z, { raio: 0.014 }).de(COURO).caixa(b.l - 0.02, 0.1, b.p - 0.12, 0x25363a, b.x, 0.05, b.z);
    for (let i = 0; i < 5; i++) { const x = b.x - 1.2 + i * 0.6, z = b.z + b.p / 2; f.de(MADEIRA).caixa(0.56, 0.62, 0.025, 0x4a9098, x, 0.45, z - 0.012, { raio: 0.008 }).caixa(0.4, 0.44, 0.02, 0x5aa0a8, x, 0.45, z + 0.002, { raio: 0.009 }).de(METAL).tuboLiso([[x - 0.09, 0.71, z], [x - 0.08, 0.71, z + 0.035], [x + 0.08, 0.71, z + 0.035], [x + 0.09, 0.71, z]], 0.008, 0xd8dce2); }
    for (const i of [0, 1, 2, 3]) { const x = b.x - 1.1 + i * 0.73; f.de(MADEIRA).caixa(0.72, 0.64, 0.3, 0x3f7f86, x, 1.95, q.z0 + 0.16, { raio: 0.01 }); for (const e of [-1, 1]) f.caixa(0.34, 0.58, 0.022, 0x4a9098, x + e * 0.176, 1.95, q.z0 + 0.315, { raio: 0.008 }).caixa(0.22, 0.44, 0.016, 0x5aa0a8, x + e * 0.176, 1.95, q.z0 + 0.326, { raio: 0.007 }).de(METAL).esfera(0.014, 0xd8dce2, x + e * 0.04, 1.74, q.z0 + 0.342).de(MADEIRA); }
    // azulejos atrás da pia
    f.de(LOUCA); for (let i = 0; i < 20; i++) for (let n = 0; n < 4; n++) f.caixa(b.l / 20 - 0.006, 0.146, 0.012, (i * 3 + n * 7) % 11 === 0 ? 0x5fa0a8 : [0xf0ece0, 0xe8e2d2][(i + n) % 2]!, b.x - b.l / 2 + ((i + 0.5) * b.l) / 20, b.a + 0.09 + n * 0.152, q.z0 + 0.01, { raio: 0.004 });
    f.de(METAL).caixa(0.64, 0.02, 0.44, 0xb8c0c8, b.x, b.a + 0.008, b.z + 0.02, { raio: 0.008 }).caixa(0.54, 0.012, 0.34, 0x6a747c, b.x, b.a + 0.016, b.z + 0.02, { raio: 0.004 }).tuboLiso([[b.x, b.a, b.z - 0.22], [b.x, b.a + 0.26, b.z - 0.22], [b.x, b.a + 0.32, b.z - 0.13], [b.x, b.a + 0.24, b.z - 0.05]], 0.015, 0xd8dce2).cilindro(0.028, 0.032, 0.04, 0xb8c0c8, b.x, b.a + 0.02, b.z - 0.22); for (const e of [-1, 1]) f.cilindro(0.022, 0.022, 0.04, 0xb8c0c8, b.x + e * 0.1, b.a + 0.025, b.z - 0.22).caixa(0.07, 0.012, 0.016, 0xd8dce2, b.x + e * 0.1, b.a + 0.05, b.z - 0.22);
    // louça de vários dias (origem do ouriço)
    f.de(LOUCA); for (let i = 0; i < 9; i++) f.cilindro(0.13 - (i % 3) * 0.012, 0.08, 0.018, [0xf4f0e6, 0x8ac4c8, 0xf0d9a0][i % 3]!, b.x + 0.12 + (i % 2) * 0.012, b.a + 0.03 + i * 0.021, b.z + 0.04, { giro: [(acaso(i) - 0.5) * 0.09, 0, (acaso(i + 5) - 0.5) * 0.09] });
    for (let i = 0; i < 4; i++) f.em(b.x - 0.2 - (i % 2) * 0.12, b.a + 0.012 + Math.floor(i / 2) * 0.1, b.z + 0.05, [0, 2 + i, (i > 1 ? 0.1 : 0)], (g2) => caneca(g2, [0xd9a13a, 0xc4634f, 0x5a62d0, 0xf4f0e6][i]!, 0.044));
    f.de(METAL); for (let i = 0; i < 5; i++) f.osso([b.x + 0.1 + i * 0.02, b.a + 0.225, b.z - 0.03], [b.x + 0.2 + i * 0.035, b.a + 0.25 + i * 0.006, b.z + 0.13], 0.004, 0.004, 0xd8dfe8);
    f.de(METAL).caixa(0.58, 0.014, 0.54, 0x3a3f48, b.x - 1.02, b.a + 0.01, b.z + 0.01, { raio: 0.006 }); for (let i = 0; i < 4; i++) { const x = b.x - 1.15 + (i % 2) * 0.26, z = b.z - 0.12 + Math.floor(i / 2) * 0.26; f.cilindro(0.045, 0.05, 0.016, 0x16181e, x, b.a + 0.022, z).por(new T.TorusGeometry(0.082, 0.006, 6, 20), 0x16181e, x, b.a + 0.036, z, { giro: [PI / 2, 0, 0] }); for (const e of [0, PI / 2]) f.caixa(0.19, 0.008, 0.01, 0x16181e, x, b.a + 0.036, z, { giro: [0, e, 0], raio: 0.002 }); }
    // a chaleira, no fogão
    f.de(METAL, 0.02).esfera(0.1, 0xc4634f, b.x - 1.15, b.a + 0.12, b.z - 0.12, { escala: [1, 0.85, 1] }).osso([b.x - 1.07, b.a + 0.12, b.z - 0.12], [b.x - 0.99, b.a + 0.19, b.z - 0.12], 0.025, 0.012, 0xc4634f).esfera(0.02, 0x23252e, b.x - 1.15, b.a + 0.215, b.z - 0.12).de(COURO).por(new T.TorusGeometry(0.07, 0.01, 6, 18, PI), 0x23252e, b.x - 1.15, b.a + 0.19, b.z - 0.12);
    const g = NA_CASA.geladeira, gz = g.z + g.p / 2;
    f.de(LOUCA).caixa(g.l, g.a, g.p, 0xe8ecef, g.x, g.a / 2, g.z, { raio: 0.06 }).caixa(g.l - 0.03, g.a - 0.8, 0.03, 0xf2f5f7, g.x, 0.75 + (g.a - 0.8) / 2, gz - 0.008, { raio: 0.014 }).caixa(g.l - 0.03, 0.62, 0.03, 0xf2f5f7, g.x, 0.39, gz - 0.008, { raio: 0.014 }).de(METAL); for (const [y, h] of [[1.25, 0.4], [0.5, 0.3]] as const) f.tuboLiso([[g.x - 0.32, y - h / 2, gz], [g.x - 0.32, y - h / 2 + 0.03, gz + 0.045], [g.x - 0.32, y + h / 2 - 0.03, gz + 0.045], [g.x - 0.32, y + h / 2, gz]], 0.012, 0xb8c0c8);
    // o ímã de tartaruga e o cardápio (origem do corpo)
    f.de(REBOCO).caixa(0.2, 0.28, 0.006, 0xf6e8c8, g.x, 1.26, gz + 0.006, { raio: 0, giro: [0, 0, 0.05] }).caixa(0.15, 0.05, 0.004, 0xd8423a, g.x, 1.33, gz + 0.012, { raio: 0, giro: [0, 0, 0.05] });
    for (let i = 0; i < 6; i++) f.caixa(0.14 - (i % 3) * 0.02, 0.008, 0.004, 0x8a7a5a, g.x - 0.005, 1.285 - i * 0.022, gz + 0.012, { raio: 0, giro: [0, 0, 0.05] });
    f.de(LOUCA).esfera(0.042, 0x58b86a, IMA.x, IMA.y, gz + 0.016, { escala: [1.15, 1, 0.45] }).esfera(0.02, 0x86d88a, IMA.x + 0.055, IMA.y + 0.016, gz + 0.018, { escala: [1, 1, 0.6] });
    for (const [x, y] of [[-0.035, -0.036], [0.03, -0.036], [-0.045, 0.028], [0.03, 0.036]] as const) f.esfera(0.014, 0x86d88a, IMA.x + x, IMA.y + y, gz + 0.014, { escala: [1, 1, 0.6] });
    // mesa de quatro lugares, uma cadeira usada
    const e = NA_CASA.mesa;
    f.em(e.x, 0, e.z, [0, 0, 0], (g2) => { mesa(g2, e.l, e.p, e.a + 0.02, 0xb8804f, PAU, false); g2.em(0.3, e.a + 0.02, -0.12, [0, 0.7, 0], (g3) => caneca(g3, 0x5a62d0)); g2.de(REBOCO).caixa(0.21, 0.012, 0.28, 0xf4f0e6, -0.2, e.a + 0.027, 0.1, { raio: 0.003, giro: [0, 0.2, 0] }).caixa(0.12, 0.014, 0.02, 0xd8584a, -0.22, e.a + 0.027, 0.02, { raio: 0, giro: [0, 0.2, 0] }); });
    f.em(e.x - 0.2, 0, e.z + 0.3, [0, 0.12, 0], (g2) => cadeiraDeCozinha(g2, 0xc4634f, PAU));
    // calendário parado em março
    f.caixa(0.02, 0.5, 0.36, 0xf4f0e6, q.x1 - 0.012, 1.55, -0.4).caixa(0.022, 0.2, 0.34, 0x58a0b8, q.x1 - 0.014, 1.69, -0.4);
    for (let i = 0; i < 20; i++) f.caixa(0.008, 0.022, 0.03, i < 11 ? 0xd8423a : 0x9aa4ac, q.x1 - 0.025, 1.52 - Math.floor(i / 5) * 0.045, -0.52 + (i % 5) * 0.06, { raio: 0 });
    // portas
    const daPorta = (x: number, z: number, giro: number) => f.em(x, 0, z, [0, giro, 0], (g2) => porta(g2, 0x9a6845, PAU, RODAPE));
    daPorta(PORTA_DO_QUARTO.x, k.z1 - 0.02, PI);
    daPorta(q.x0 + 0.02, PORTA_DE_ENTRADA.z, PI / 2);
    // capacho e cartas
    f.de(TECIDO).caixa(0.5, 0.025, 0.85, 0x8a5a48, q.x0 + 0.38, 0.012, PORTA_DE_ENTRADA.z, { raio: 0.01 }).caixa(0.36, 0.028, 0.7, 0xa87058, q.x0 + 0.38, 0.012, PORTA_DE_ENTRADA.z, { raio: 0.01 }).de(REBOCO);
    for (let i = 0; i < 6; i++) f.caixa(0.2, 0.006, 0.12, i % 3 ? 0xf4f0e6 : 0xf0c8a0, q.x0 + 0.4 + (i % 3) * 0.12, 0.03 + i * 0.004, PORTA_DE_ENTRADA.z - 0.2 + i * 0.07, { raio: 0, giro: [0, i * 0.9, 0] });
    // o prego de um quadro que nunca foi pendurado, e o quadro no chão
    f.cilindro(0.006, 0.006, 0.05, 0x9aa4ac, q.x0 + 0.02, 1.7, -1.1, { giro: [0, 0, PI / 2] }).caixa(0.03, 0.6, 0.8, ESCURA, -1.6, 0.3, q.z1 - 0.09, { giro: [0, PI / 2, 0.14] }).caixa(0.02, 0.5, 0.7, 0x8fb0b8, -1.6, 0.3, q.z1 - 0.112, { giro: [0, PI / 2, 0.14] });
    // tapete, ainda enrolado
    f.de(TECIDO).cilindro(0.115, 0.115, 1.8, 0xb8574a, -3.9, 0.12, 2.36, { giro: [0, 0, PI / 2] }); for (let i = 0; i < 4; i++) f.por(new T.TorusGeometry(0.03 + i * 0.026, 0.011, 6, 24), i % 2 ? 0xe3c08a : 0xb8574a, -3, 0.12, 2.36, { giro: [0, PI / 2, 0] }); f.caixa(1.8, 0.022, 0.16, 0xb8574a, -3.9, 0.014, 2.24, { raio: 0.008 }).de(REBOCO); for (const x of [-4.4, -3.4]) f.por(new T.TorusGeometry(0.12, 0.008, 6, 26), 0xe8d8b0, x, 0.12, 2.36, { giro: [0, PI / 2, 0] });
    for (let i = 0; i < 18; i++) for (const x of [-4.81, -2.99]) f.de(TECIDO).osso([x, 0.02 + 0, 2.17 + i * 0.008], [x + Math.sign(x + 3.9) * 0.05, 0.008, 2.17 + i * 0.009], 0.004, 0.003, 0xe3c08a);
    this.cena.add(f.malha(m));

    // a planta: um galho seco ou um broto
    const broto = (cor: number, viva: boolean) => { const p = new Formas(); p.em(VASO.x, VASO.y + 0.215, VASO.z, [0, 0, 0], (g2) => { g2.de(FOLHA, 0.006); for (let i = 0; i < (viva ? 11 : 5); i++) { const a2 = i * 2.4, h2 = viva ? 0.24 - (i % 3) * 0.05 : 0.17 - i * 0.02, l2 = viva ? 0.05 + (i % 3) * 0.045 : 0.09; g2.membro([[0, -0.01, 0], [Math.cos(a2) * l2 * 0.4, h2 * 0.75, Math.sin(a2) * l2 * 0.4], [Math.cos(a2) * l2, viva ? h2 : h2 * 0.6, Math.sin(a2) * l2]], (t2) => (viva ? 0.007 + Math.sin(t2 * PI) * 0.018 : 0.007 - t2 * 0.004), i === 0 && !viva ? 0x6fae5a : i % 2 ? cor : new T.Color(cor).multiplyScalar(1.25).getHex(), 6); } }); return p.malha(m); };
    this.seca = broto(0x8a6a42, false); this.broto = broto(0x4fae5c, true);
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
    solto(3.1, 1.25, 1.4, (p) => caneca(p, 0xd9a13a, 0.045));
    solto(3.9, 1.5, 1.7, (p) => p.de(LOUCA).cilindro(0.13, 0.08, 0.02, 0x8ac4c8, 0, 0, 0).por(new T.TorusGeometry(0.128, 0.005, 6, 30), 0xf4f0e6, 0, 0.01, 0, { giro: [PI / 2, 0, 0] }));
    solto(-3.3, 1.5, 1.5, (p) => p.em(0, -0.15, 0, [0, 0, 0], (g2) => caixote(g2, 0.36, 0.3, 0.36, 1)));
    solto(-1.4, 1.9, -0.6, (p) => p.caixa(0.2, 0.006, 0.12, 0xf4f0e6, 0, 0, 0, { raio: 0 }));
    solto(-3.9, 1.7, 0.6, (p) => p.caixa(0.2, 0.006, 0.12, 0xf0c8a0, 0, 0, 0, { raio: 0 }));
    solto(3.6, 0.95, 2.1, (p) => p.em(0, -0.46, 0, [0, 0, 0], (g2) => cadeiraDeCozinha(g2, 0xc4634f, PAU)));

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
