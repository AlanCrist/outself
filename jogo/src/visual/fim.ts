import * as T from 'three';
import type { Corpo as Fisico } from '../regras/movimento';
import { CAMA_FINAL, CENTRO, HORAS, PARADO, REUNIDOS, roda, SIMPLES, type Escolha, type UltimaNoite } from '../regras/fim';
import type { Importante, Plano } from '../regras/plano';
import type { Bicho as RegrasDoBicho } from '../regras/terceira';
import type { Tartaruga as RegrasDaTartaruga } from '../regras/casa';
import type { Ser } from '../regras/rua';
import { Andorinha, Espelho, Polvo } from './criaturas';
import { Formas } from './formas';
import { COURO, LOUCA, MADEIRA, METAL, PAREDE, PEDRA, TECIDO } from './materias';
import { abajur, abrigo, assoalho, cadeira, cama, caneca, casa, flor, gaveteiro, mesa, monitor, papeis, pedacoSolto, piquete, placas, planta, poste, sofa, tapeteRedondo, teclado, tufo } from './pecas';
import { corpoDormindo, Pessoa } from './pessoa';
import { criarMundo as dasOutras, Mundo } from './planos';
import { Bicho, criarSeres, Tartaruga } from './seres';

const PI = Math.PI;
const acaso = (i: number) => { const x = Math.sin(i * 91.7 + 1.3) * 43758.5; return x - Math.floor(x); };
const chega = (de: number, ate: number, v: number, dt: number) => de + (ate - de) * (1 - Math.exp(-dt * v));
interface Convidado { id: string; grupo: T.Group; mexe: (x: number, z: number, giro: number, dt: number) => void; pos: T.Vector3 }

/** As coisas que ficaram de lado, na origem. */
const COISAS: Record<Escolha, (f: Formas) => unknown> = {
  parar: (f) => { const AZUL = 0x4a4f86; f.de(TECIDO, 0.05).osso([0, 0.14, 0], [0, 0.52, 0], 0.13, 0.15, AZUL, { escala: [1.25, 1, 0.5] }).osso([-0.17, 0.52, 0], [-0.25, 0.18, -0.02], 0.062, 0.05, AZUL).osso([0.17, 0.52, 0], [0.25, 0.18, -0.02], 0.062, 0.05, AZUL).de(TECIDO); for (const d of [-1, 1]) f.caixa(0.09, 0.2, 0.02, 0x5c62a0, d * 0.06, 0.5, -0.082, { giro: [0, 0, d * 0.32], raio: 0.008 }); for (let i = 0; i < 4; i++) f.esfera(0.014, 0xd8b45a, 0, 0.18 + i * 0.09, -0.082); f.de(METAL).tuboLiso([[0, 0.62, 0], [0, 0.72, 0], [0.04, 0.76, 0], [0.05, 0.71, 0]], 0.008, 0xc8ced6); },
  tentar: (f) => { f.de(COURO).caixa(0.62, 0.44, 0.22, 0xa8603a, 0, 0.24, 0, { raio: 0.05 }); for (const d of [-0.18, 0.18]) f.caixa(0.045, 0.455, 0.235, 0x5a3018, d, 0.24, 0, { raio: 0.012 }); f.de(METAL).caixa(0.635, 0.025, 0.232, 0xd8b45a, 0, 0.29, 0, { raio: 0.008 }); for (const d of [-0.18, 0.18]) f.caixa(0.06, 0.05, 0.02, 0xf0cc6a, d, 0.29, -0.12, { raio: 0.006 }); f.de(COURO).por(new T.TorusGeometry(0.085, 0.018, 8, 20, PI), 0x5a3018, 0, 0.455, 0).de(PAREDE).caixa(0.1, 0.14, 0.008, 0xfff4e0, 0.06, 0.38, -0.125, { giro: [0, 0, 0.2], raio: 0.002 }); },
  reparar: (f) => f.de(COURO).caixa(0.2, 0.36, 0.028, 0x2c6fd0, 0, 0.3, 0, { giro: [-0.3, 0, 0], raio: 0.013 }).de(LOUCA).caixa(0.175, 0.31, 0.03, 0xa8f0e8, 0, 0.3, -0.004, { giro: [-0.3, 0, 0], raio: 0.006 }).cilindro(0.02, 0.02, 0.012, 0x23252e, -0.06, 0.445, -0.03, { giro: [PI / 2 - 0.3, 0, 0] }),
  cuidar: (f) => f.em(0, 0.01, 0, [0, 0, 0], (g) => planta(g, 0.15, 0.24, 0xc4623c, 0x4fae5c, 11, 0.3)),
};

/** A última noite: todos os lugares em volta da cama, inteiros e em cor (S-31). */
export class MundoDeTodos extends Mundo {
  private dorme = corpoDormindo({ value: 1 });
  private eu = new Pessoa('trabalho', { value: 0.7 });
  private ecos: { id: Escolha; pessoa: Pessoa; luz: T.Sprite }[] = [];
  private coisas = new Map<Escolha, T.Group>();
  private convidados: Convidado[] = [];
  private espelho = new Espelho();
  private aurora: T.Mesh;
  private clarao: T.Sprite;
  private giro = 0;
  constructor(private p: UltimaNoite) {
    super(p, 0x20265c, 0.0085);
    this.estrelas(1700, true);
    this.geral.color.set(0xc0ccff); this.geral.groundColor.set(0x5a4a80); this.geral.intensity = 2.5;
    this.sol.color.set(0xffe2c0); this.sol.intensity = 2.1;
    const base = (f: Formas, q: { x: number; y: number; z: number; r: number }, cor: number, terra: number) => f.em(q.x, q.y, q.z, [0, 0, 0], (g) => pedacoSolto(g, q.r * 1.8, cor, terra, q.x + 20)), face = (f: Formas, q: { x: number; y: number; z: number; r: number }, l: number, cores: readonly number[]) => placas(f, q.x - q.r * 0.9, q.x + q.r * 0.9, q.z - q.r * 0.9, q.z + q.r * 0.9, l, cores, q.y, 0.14, 0.014);
    this.por((f) => {
      const c = CENTRO, y = c.y, b = CAMA_FINAL, k = c.r * 0.9;
      base(f, c, 0x81563c, 0x7a5a90); assoalho(f, c.x - k, c.x + k, c.z - k, c.z + k, 0.3, y); f.em(0.3, y, 0.9, [0, 0, 0], (g) => tapeteRedondo(g, 1.3, [0x3a7382, 0xe3c08a, 0xb8574a, 0xe3c08a, 0xb8574a]));
      f.em(b.x, y + 0.01, b.z, [0, 0, 0], (g) => cama(g, 2.25, 1.5)); f.em(-0.2, y, -2.3, [0, 0, 0], (g) => { gaveteiro(g, 0.5, 0.54, 0.45, 0x8a5a3a, 0xd8b45a, 2); g.em(0, 0.555, 0, [0, 0, 0], (h) => abajur(h, 0.4, 0x2f6f7f, 0xffd890)); });
      const [parar, tentar, reparar, cuidar] = HORAS as unknown as [typeof HORAS[0], typeof HORAS[0], typeof HORAS[0], typeof HORAS[0]];
      let q = parar; base(f, q, 0x5a7aa0, 0x5a6088); f.de(TECIDO); face(f, q, 0.75, [0x5a7aa0, 0x668ab0]);
      for (const [dx, dz, cor] of [[0, -1.7, 0xe0a640], [-1.9, 1.5, 0xd8584a], [1.9, 1.5, 0x58a878]] as const) f.em(q.x + dx, q.y, q.z + dz, [0, 0, 0], (g) => { mesa(g, 1.5, 0.7, 0.785, 0xe0d0b0, cor); g.em(0, 0.785, -0.2, [0, 0, 0], (h) => monitor(h, 0.6, 0.4)); g.em(0, 0.785, 0.12, [0, 0, 0], (h) => teclado(h)); g.em(0.5, 0.785, 0.1, [0, dx, 0], (h) => caneca(h, cor)); g.em(-0.52, 0.785, 0, [0, 0, 0], (h) => papeis(h, 7, 1)); });
      f.em(q.x + 1.3, q.y, q.z - 0.5, [0, 0.2, 0], (g) => cadeira(g, 0x3e4c63));
      q = tentar; base(f, q, 0x4a58b0, 0x5a4a80); f.de(PEDRA); face(f, q, 1.1, [0x4a58b0, 0x4450a4, 0x5262ba]);
      f.em(q.x, q.y, q.z - 1.45, [0, -PI / 2, 0], (g) => { g.em(0, 0, 0, [0, PI, 0], (h) => abrigo(h, 0x6ac0d8, 0xf0a63c, 0x3a3f8a)); });
      f.de(PAREDE); for (let i = 0; i < 4; i++) f.caixa(0.14, 0.014, 0.9, 0xf2d24a, q.x - 0.4, q.y + 0.005, q.z + 2.6 - i * 1.0, { raio: 0.004 });
      q = reparar; base(f, q, 0x6a5aa8, 0x6a4a80); f.de(PEDRA); face(f, q, 0.9, [0x7a6ab8, 0x6e5eac, 0x8676c0]);
      for (let i = 0; i < 9; i++) if (i !== 4) f.em(q.x - 2.4 + i * 0.6, q.y, q.z - 2.4, [0, 0, 0], (g) => piquete(g, 0.95, 0xf4ead8)); f.de(MADEIRA); for (const h of [0.3, 0.72]) f.caixa(5.2, 0.08, 0.04, 0xe4d8c4, q.x, q.y + h, q.z - 2.44, { raio: 0.01 });
      f.em(q.x + 1, q.y - 0.1, q.z - 3.6, [0, 0, 0], (g) => casa(g, { l: 3, a: 2.5, p: 1.5, parede: 0xe07a55, telhado: 0x5a3fa0, semente: 3, acesas: [true, true], alto: 1.2 })); f.em(q.x - 2.3, q.y, q.z + 1.6, [0, 0, 0], (g) => poste(g, 3.2, 0x4a3f8a, 0.5)); for (let i = 0; i < 12; i++) f.em(q.x - 2.5 + i * 0.46, q.y, q.z - 2.25, [0, i, 0], (g) => (i % 3 ? tufo(g, 0.22, i) : flor(g, 0.3, 0.08, [0xf26a8a, 0xf2d24a, 0x6ad0f0, 0xb070e0][i % 4]!, i)));
      q = cuidar; base(f, q, 0x9a6a4a, 0x7a5078); assoalho(f, q.x - q.r * 0.9, q.x + q.r * 0.9, q.z - q.r * 0.9, q.z + q.r * 0.9, 0.3, q.y, [0x9a6a4a, 0xa87552, 0x8e6042]);
      f.de(MADEIRA).caixa(2.2, 0.8, 0.56, 0x3f7f86, q.x, q.y + 0.48, q.z - 1.9, { raio: 0.012 }).de(COURO).caixa(2.16, 0.1, 0.5, 0x25363a, q.x, q.y + 0.05, q.z - 1.9).de(PEDRA).caixa(2.3, 0.06, 0.7, 0xe4dece, q.x, q.y + 0.92, q.z - 1.9, { raio: 0.016 }); for (let i = 0; i < 4; i++) f.de(MADEIRA).caixa(0.5, 0.68, 0.024, 0x4a9098, q.x - 0.81 + i * 0.54, q.y + 0.5, q.z - 1.612, { raio: 0.008 }).caixa(0.36, 0.52, 0.02, 0x5aa0a8, q.x - 0.81 + i * 0.54, q.y + 0.5, q.z - 1.6, { raio: 0.008 }).de(METAL).esfera(0.018, 0xd8dce2, q.x - 0.81 + i * 0.54 + (i % 2 ? -0.21 : 0.21), q.y + 0.7, q.z - 1.585);
      f.de(LOUCA); for (let i = 0; i < 6; i++) f.cilindro(0.13, 0.08, 0.018, i % 2 ? 0x8ac4c8 : 0xf4f0e6, q.x - 0.3, q.y + 0.965 + i * 0.021, q.z - 1.9); f.caixa(0.8, 1.85, 0.72, 0xf0ece0, q.x - 1.9, q.y + 0.93, q.z - 2, { raio: 0.06 }).caixa(0.76, 1.1, 0.03, 0xf8f4ea, q.x - 1.9, q.y + 1.25, q.z - 1.64, { raio: 0.014 }).caixa(0.76, 0.6, 0.03, 0xf8f4ea, q.x - 1.9, q.y + 0.37, q.z - 1.64, { raio: 0.014 }).de(METAL); for (const [h, l] of [[1.15, 0.4], [0.5, 0.26]] as const) f.osso([q.x - 1.62, q.y + h - l / 2, q.z - 1.59], [q.x - 1.62, q.y + h + l / 2, q.z - 1.59], 0.013, 0.013, 0xb8c0c8);
      f.em(q.x + 2.2, q.y, q.z + 1.2, [0, PI, 0], (g) => sofa(g, 0.95, 2.05, 0xc04f3c, 0xe07058)); f.em(q.x + 1.35, q.y, q.z - 0.9, [0, 0, 0], (g) => gaveteiro(g, 0.58, 0.5, 0.48, 0x7a5038, 0xd8b45a, 2)); f.em(q.x + 0.8, q.y + 0.95, q.z - 1.9, [0, 0, 0], (g) => abajur(g, 0.46, 0x2f6f7f, 0xffd890));
      // flores que nasceram em cada pedaço
      for (const [n, p2] of [c, ...HORAS].entries()) for (let i = 0; i < 14; i++) { const a = acaso(i + n * 17) * PI * 2, r = p2.r * 0.84, x = p2.x + Math.max(-r, Math.min(r, Math.sin(a) * r * 1.3)), z = p2.z + Math.max(-r, Math.min(r, Math.cos(a) * r * 1.3)); f.em(x, p2.y, z, [0, i, 0], (g) => (i > 11 ? tufo(g, 0.24, i + n) : flor(g, 0.26 + acaso(i + n) * 0.12, 0.085, [0xf26a8a, 0xf2d24a, 0x6ad0f0, 0xb070e0, 0xf09a4a][i % 5]!, i + n * 9))); }
    });
    // pedras que ligam os pedaços, para quem quiser ver de perto
    this.por((f) => HORAS.forEach((h, n) => { for (let i = 1; i < 6; i++) { const k = i / 6; f.de(PEDRA, 0.04).caixa(0.7, 0.16, 0.7, [0x8a94d0, 0xb08ad0, 0x7ab0d0][(i + n) % 3]!, h.x * k + (acaso(i + n * 9) - 0.5), CENTRO.y + (h.y - CENTRO.y) * k - 1.6 - acaso(i * 5 + n), h.z * k, { giro: [acaso(i) * 0.4, i, 0], raio: 0.05 }); } }), false);
    this.acesos((f) => { const q = HORAS[0]!; for (const [dx, dz] of [[0, -1.7], [-1.9, 1.5], [1.9, 1.5]] as const) f.caixa(0.53, 0.33, 0.006, 0xbfe0ff, q.x + dx, q.y + 1.15, q.z + dz - 0.18, { raio: 0 }); });
    this.luz(0xffc070, 2.6, 0.6, -0.2, CENTRO.y + 0.95, -2.3); this.luz(0xffb060, 3, 0.6, HORAS[2]!.x - 2.3, HORAS[2]!.y + 3.2, HORAS[2]!.z + 1.6); this.luz(0xffd890, 2, 0.6, HORAS[3]!.x + 0.8, HORAS[3]!.y + 1.35, HORAS[3]!.z - 1.9);
    this.clarao = this.luz(0xffe8c8, 7, 0.2, CAMA_FINAL.x, CENTRO.y + 1, CAMA_FINAL.z);
    // a aurora: uma fita larga, com as cores de tudo
    const fita = new T.PlaneGeometry(150, 30, 60, 10), cores = new Float32Array(fita.getAttribute('position').count * 3), cor = new T.Color(), pos = fita.getAttribute('position');
    for (let i = 0; i < pos.count; i++) { const u = pos.getX(i) / 150 + 0.5, k = pos.getY(i) / 30 + 0.5; cor.setHSL(0.42 + u * 0.5, 0.75, 0.2 * Math.max(0, Math.sin(u * PI)) ** 1.8 * Math.sin(k ** 0.6 * PI) ** 1.5).toArray(cores, i * 3); pos.setZ(i, Math.sin(u * 9) * 9 - 70 + Math.abs(u - 0.5) * 60); pos.setY(i, pos.getY(i) + 34 + Math.sin(u * 7) * 5); }
    fita.setAttribute('color', new T.BufferAttribute(cores, 3));
    this.aurora = new T.Mesh(fita, new T.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, fog: false }));
    this.dorme.grupo.position.set(CAMA_FINAL.x - 0.72, CAMA_FINAL.y + 0.78, CAMA_FINAL.z);
    this.cena.add(this.aurora, this.dorme.grupo, this.eu.grupo, this.espelho.grupo);
    for (const h of HORAS) {
      const pessoa = new Pessoa('trabalho', { value: 0.35 }), g = new T.Group(), f = new Formas();
      COISAS[h.id](f); g.add(f.malha(this.dePe)); g.position.set(h.x + 1.3, h.y + (h.id === 'tentar' ? 0 : 0.52), h.z - (h.id === 'cuidar' ? 0.9 : 0.5));
      this.cena.add(pessoa.grupo, g); this.coisas.set(h.id, g);
      this.ecos.push({ id: h.id, pessoa, luz: this.luz(0xffd8a0, 3.4, 0, h.x, h.y + 1.2, h.z - 0.7) });
    }
    this.convidar();
  }
  /** Todos os que se entendeu, cada um no seu lugar. Os oito simples já vêm com as regras. */
  private convidar(): void {
    const seres = criarSeres(), bicho = new Bicho(), casco = new Tartaruga(), polvo = new Polvo(), ave = new Andorinha();
    const inteiro = (x: number, z: number, giro: number) => ({ x, y: 0, z, giro, andando: 0, foge: 0, abre: 1, ativo: true, inteiro: true, entendido: true, entendimento: 1, desde: 9, fechado: 0, quieto: 0, treme: 0, partes: new Set([1, 2, 3]), parte: () => 1 });
    const mexe: Record<string, (x: number, z: number, g: number, dt: number) => void> = {
      bicho: (x, z, g, dt) => bicho.mover(inteiro(x, z, g) as unknown as RegrasDoBicho, { x, z }, dt),
      tartaruga: (x, z, g, dt) => casco.mover(inteiro(x, z, g) as unknown as RegrasDaTartaruga, { regou: true, apagou: true }, 0.5, dt),
      polvo: (x, z, g, dt) => polvo.mover(inteiro(x, z, g) as unknown as Importante, 0, 0, dt),
      andorinha: (x, z, g, dt) => ave.mover(inteiro(x, z, g) as unknown as Importante, false, dt),
    };
    for (const id of Object.keys(seres) as (keyof typeof seres)[]) mexe[id] = (x, z, g, dt) => seres[id].atualizar(inteiro(x, z, g) as unknown as Ser, dt);
    const grupos: Record<string, T.Group> = { bicho: bicho.grupo, tartaruga: casco.grupo, polvo: polvo.grupo, andorinha: ave.grupo, ...Object.fromEntries(Object.entries(seres).map(([k, s]) => [k, s.grupo])) };
    for (const id of this.p.convidados) { const g = grupos[id]; if (!g || SIMPLES.includes(id as never)) continue; const fora = new T.Group(); fora.add(g); this.cena.add(fora); this.convidados.push({ id, grupo: fora, mexe: mexe[id]!, pos: new T.Vector3(...REUNIDOS[id]!) }); }
  }
  protected viver(corpo: Fisico, t: number, dt: number): void {
    const { p } = this, calmo = p.desperto;
    // o lugar inteiro já tem cor: as manchas só respiram
    [CENTRO, ...HORAS].forEach((c, i) => this.mancha(i, c.x, c.z, 13 + Math.sin(t * 0.4 + i) * 0.6, 1));
    this.mancha(5, corpo.x, corpo.z, 5, 0.8); this.mancha(6, 0, -14, 16, 1); this.mancha(7, 0, -28, 12, 0.9);
    const v = Math.hypot(corpo.vx, corpo.vz); if (v > 0.2) this.giro = Math.atan2(-corpo.vx, -corpo.vz);
    this.dorme.respirar(t, calmo > 5.5 ? 1 : 1.5);
    (this.aurora.material as T.MeshBasicMaterial).opacity = 0.75 + Math.sin(t * 0.3) * 0.2; this.aurora.position.x = Math.sin(t * 0.05) * 6;
    // ele repete o gesto, larga, olha o que chegou às mãos, e se deita
    const deitou = calmo > 5.5;
    this.eu.grupo.visible = !deitou;
    this.eu.atualizar(PARADO.x, PARADO.z, calmo > 3.4 ? -PI / 2 - 0.2 : PI, 0, dt, PARADO.y);
    if (!p.escolha) this.eu.repetir('teclado', t); else if (calmo < 3.6) this.eu.olharPara(Math.min(1, calmo * 1.2));
    this.clarao.material.opacity = chega(this.clarao.material.opacity, deitou ? 0.6 : 0.2, 0.9, dt);
    HORAS.forEach((h, i) => {
      const { pessoa, luz } = this.ecos[i]!, viu = p.vistas.has(h.id);
      pessoa.grupo.visible = !deitou;
      pessoa.atualizar(h.x, h.z - 0.9, h.id === 'reparar' ? -PI / 2 : 0, h.id === 'reparar' ? 1.1 : 0, dt, h.y);
      if (h.id === 'parar') pessoa.repetir('teclado', t); else if (h.id === 'cuidar') pessoa.repetir('prato', t * 0.5); else if (h.id === 'tentar') pessoa.olharPara(1.4);
      luz.material.opacity = chega(luz.material.opacity, viu ? 0.16 : 0.42 + Math.sin(t * 1.6 + i) * 0.12, 2, dt);
      const g = this.coisas.get(h.id)!, naMao = p.leva === h.id, posta = p.escolha === h.id;
      const alvo = posta ? new T.Vector3(PARADO.x, PARADO.y + 0.62, PARADO.z + 0.5) : naMao ? new T.Vector3(corpo.x - Math.sin(this.giro) * 0.6, corpo.y + 0.72 + Math.sin(t * 2) * 0.04, corpo.z - Math.cos(this.giro) * 0.6) : new T.Vector3(h.x + 1.3, h.y + (h.id === 'tentar' ? 0 : 0.52), h.z - (h.id === 'cuidar' ? 0.9 : 0.5));
      if (posta && calmo > 5.2) alvo.set(0.5, CENTRO.y, -2.4);
      g.position.lerp(alvo, 1 - Math.exp(-dt * (naMao ? 12 : 4)));
    });
    const n = p.convidados.length;
    for (const c of this.convidados) {
      if (p.escolha) { const r = roda(p.convidados.indexOf(c.id), n); c.pos.lerp(new T.Vector3(r.x, CENTRO.y + 0.1, r.z), 1 - Math.exp(-dt * 0.45)); }
      c.grupo.position.y = c.pos.y + Math.sin(t * 0.9 + c.pos.x) * 0.07;
      const olha = p.escolha ? { x: 0, z: 0 } : corpo;
      c.mexe(c.pos.x, c.pos.z, Math.atan2(c.pos.x - olha.x, c.pos.z - olha.z), dt);
    }
    // o que é feito dos outros fica atrás da cama, sem olhar para ninguém em especial
    const e = { x: -1.7, y: CENTRO.y, z: -5.6, giro: PI, parte: () => 1 } as unknown as Importante;
    this.espelho.grupo.visible = calmo > 6; this.espelho.mover(e, 4, 0, dt); this.espelho.grupo.position.y += Math.max(0, 1 - (calmo - 6) / 3) * 3;
  }
}

export const criarMundo = (p: Plano): Mundo => (p.nome === 'todos' ? new MundoDeTodos(p as UltimaNoite) : dasOutras(p));
