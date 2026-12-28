import * as T from 'three';
import type { Corpo as Fisico } from '../regras/movimento';
import { CAMA_FINAL, CENTRO, HORAS, PARADO, REUNIDOS, roda, SIMPLES, type Escolha, type UltimaNoite } from '../regras/fim';
import type { Importante, Plano } from '../regras/plano';
import type { Bicho as RegrasDoBicho } from '../regras/terceira';
import type { Tartaruga as RegrasDaTartaruga } from '../regras/casa';
import type { Ser } from '../regras/rua';
import { Andorinha, Espelho, Polvo } from './criaturas';
import { Formas } from './formas';
import { corpoDormindo, Pessoa } from './pessoa';
import { criarMundo as dasOutras, Mundo } from './planos';
import { Bicho, criarSeres, Tartaruga } from './seres';

const PI = Math.PI;
const acaso = (i: number) => { const x = Math.sin(i * 91.7 + 1.3) * 43758.5; return x - Math.floor(x); };
const chega = (de: number, ate: number, v: number, dt: number) => de + (ate - de) * (1 - Math.exp(-dt * v));
interface Convidado { id: string; grupo: T.Group; mexe: (x: number, z: number, giro: number, dt: number) => void; pos: T.Vector3 }

/** As coisas que ficaram de lado, na origem. */
const COISAS: Record<Escolha, (f: Formas) => unknown> = {
  parar: (f) => f.capsula(0.16, 0.42, 0x4a4f86, 0, 0.36, 0, { escala: [1.15, 1, 0.5] }).capsula(0.06, 0.42, 0x4a4f86, -0.22, 0.36, 0, { giro: [0, 0, -0.18] }).capsula(0.06, 0.42, 0x4a4f86, 0.22, 0.36, 0, { giro: [0, 0, 0.18] }).caixa(0.03, 0.5, 0.02, 0xd8b45a, 0, 0.36, -0.09),
  tentar: (f) => f.caixa(0.62, 0.44, 0.22, 0xa8603a, 0, 0.24, 0, { raio: 0.05 }).caixa(0.64, 0.05, 0.23, 0xd8b45a, 0, 0.3, 0).caixa(0.2, 0.04, 0.04, 0x5a3826, 0, 0.5, 0).caixa(0.1, 0.14, 0.01, 0xfff4e0, 0.2, 0.36, -0.13, { giro: [0, 0, 0.2] }),
  reparar: (f) => f.caixa(0.2, 0.36, 0.03, 0x2c6fd0, 0, 0.3, 0, { giro: [-0.3, 0, 0], raio: 0.02 }).caixa(0.17, 0.3, 0.032, 0xa8f0e8, 0, 0.3, -0.004, { giro: [-0.3, 0, 0], raio: 0.01 }),
  cuidar: (f) => { f.cilindro(0.17, 0.12, 0.24, 0xc4623c, 0, 0.13, 0); for (let i = 0; i < 9; i++) f.capsula(0.026, 0.24, 0x4fae5c, Math.cos(i * 2.4) * 0.08, 0.4, Math.sin(i * 2.4) * 0.08, { giro: [Math.sin(i * 2.4) * 0.5, 0, -Math.cos(i * 2.4) * 0.5], escala: [1, 1, 0.5] }); },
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
    const base = (f: Formas, q: { x: number; y: number; z: number; r: number }, cor: number, terra: number) => { const l = q.r * 1.8; f.caixa(l, 0.3, l, cor, q.x, q.y - 0.15, q.z, { raio: 0.03 }); for (let k = 0; k < 5; k++) f.caixa(l * (0.92 - k * 0.18), 0.6 + q.r * 0.1, l * (0.9 - k * 0.17), terra, q.x + (acaso(k) - 0.5) * 0.4, q.y - 0.55 - k * (0.5 + q.r * 0.1), q.z, { giro: [0, k * 0.3, 0], raio: 0.05 }); };
    this.por((f) => {
      const c = CENTRO, y = c.y, b = CAMA_FINAL;
      base(f, c, 0x81563c, 0x7a5a90);
      for (let i = 0; i < 13; i++) f.caixa(0.59, 0.02, 7.8, [0x7a5038, 0x8a5c40, 0x734a34][i % 3]!, c.x - 3.6 + i * 0.6, y, c.z, { raio: 0 });
      f.cilindro(1.3, 1.3, 0.03, 0xb8574a, 0.3, y + 0.01, 0.9).cilindro(1, 1, 0.035, 0xe3c08a, 0.3, y + 0.01, 0.9).cilindro(0.55, 0.55, 0.04, 0x3a7382, 0.3, y + 0.01, 0.9);
      f.caixa(2.25, 0.24, 1.45, 0x8a5a3a, b.x, y + 0.22, b.z).caixa(0.09, 1.05, 1.5, 0x8a5a3a, b.x - 1.1, y + 0.56, b.z, { raio: 0.04 }).caixa(2.1, 0.2, 1.4, 0xe8e3d8, b.x, y + 0.43, b.z, { raio: 0.07 }).caixa(0.44, 0.15, 0.86, 0xf4f0e6, b.x - 0.78, y + 0.6, b.z, { raio: 0.07 });
      f.caixa(0.5, 0.42, 0.45, 0x8a5a3a, -0.2, y + 0.32, -2.3).cilindro(0.03, 0.05, 0.22, 0x2f6f7f, -0.2, y + 0.65, -2.3);
      const [parar, tentar, reparar, cuidar] = HORAS as unknown as [typeof HORAS[0], typeof HORAS[0], typeof HORAS[0], typeof HORAS[0]];
      let q = parar; base(f, q, 0x5a7aa0, 0x5a6088);
      for (const [dx, dz, cor] of [[0, -1.7, 0xe0a640], [-1.9, 1.5, 0xd8584a], [1.9, 1.5, 0x58a878]] as const) f.caixa(1.5, 0.05, 0.7, 0xe0d0b0, q.x + dx, q.y + 0.76, q.z + dz).caixa(1.5, 0.75, 0.04, cor, q.x + dx, q.y + 0.38, q.z + dz - 0.33).caixa(0.6, 0.4, 0.05, 0x2b2d35, q.x + dx, q.y + 1.1, q.z + dz - 0.2);
      f.caixa(0.46, 0.06, 0.46, 0x3e4c63, q.x + 1.3, q.y + 0.46, q.z - 0.5).caixa(0.46, 0.55, 0.06, 0x3e4c63, q.x + 1.3, q.y + 0.78, q.z - 0.28).cilindro(0.03, 0.03, 0.46, 0x2a2a30, q.x + 1.3, q.y + 0.23, q.z - 0.5);
      q = tentar; base(f, q, 0x4a58b0, 0x5a4a80);
      f.caixa(2.6, 0.1, 1.2, 0xf0a63c, q.x, q.y + 2.5, q.z - 1.7).caixa(2.4, 2.1, 0.06, 0x6ac0d8, q.x, q.y + 1.3, q.z - 2.2).caixa(1.9, 0.08, 0.4, 0x5a62d0, q.x, q.y + 0.5, q.z - 1.75).caixa(1.7, 0.45, 0.06, 0x5a62d0, q.x, q.y + 0.25, q.z - 1.75); for (const d of [-1.2, 1.2]) f.cilindro(0.05, 0.05, 2.5, 0x3a3f8a, q.x + d, q.y + 1.25, q.z - 1.3);
      for (let i = 0; i < 4; i++) f.caixa(0.14, 0.02, 0.9, 0xf2d24a, q.x - 0.4, q.y + 0.01, q.z + 2.6 - i * 1.2, { raio: 0 });
      q = reparar; base(f, q, 0x6a5aa8, 0x6a4a80);
      for (let i = 0; i < 9; i++) if (i !== 4) f.caixa(0.13, 1, 0.05, 0xf4ead8, q.x - 2.4 + i * 0.6, q.y + 0.5, q.z - 2.4);
      f.caixa(5.2, 0.08, 0.05, 0xf4ead8, q.x, q.y + 0.72, q.z - 2.42).caixa(2.6, 2, 1, 0xe07a55, q.x + 1, q.y + 1, q.z - 3.4).por(new T.ConeGeometry(2.1, 1.2, 4), 0x5a3fa0, q.x + 1, q.y + 2.6, q.z - 3.4, { giro: [0, PI / 4, 0] }).cilindro(0.06, 0.09, 3.2, 0x4a3f8a, q.x - 2.3, q.y + 1.6, q.z + 1.6);
      q = cuidar; base(f, q, 0x9a6a4a, 0x7a5078);
      f.caixa(2.2, 0.9, 0.6, 0x4a8a98, q.x, q.y + 0.45, q.z - 1.9).caixa(2.3, 0.06, 0.7, 0xe4dece, q.x, q.y + 0.92, q.z - 1.9).caixa(0.8, 1.85, 0.75, 0xf0ece0, q.x - 1.9, q.y + 0.93, q.z - 2).caixa(0.95, 0.7, 2, 0xd8604a, q.x + 2.2, q.y + 0.35, q.z + 1.2, { raio: 0.1 }).caixa(0.6, 0.05, 0.5, 0x9a6845, q.x + 1.35, q.y + 0.5, q.z - 0.9).caixa(0.45, 0.48, 0.36, 0x7a5038, q.x + 1.35, q.y + 0.24, q.z - 0.9).cilindro(0.14, 0.18, 0.18, 0xffd890, q.x + 0.8, q.y + 1.3, q.z - 1.9).cilindro(0.02, 0.05, 0.3, 0x2f6f7f, q.x + 0.8, q.y + 1.08, q.z - 1.9);
      // flores que nasceram em cada pedaço
      for (const [n, k] of [c, ...HORAS].entries()) for (let i = 0; i < 12; i++) { const a = acaso(i + n * 17) * PI * 2, r = k.r * 0.84, x = k.x + Math.max(-r, Math.min(r, Math.sin(a) * r * 1.3)), z = k.z + Math.max(-r, Math.min(r, Math.cos(a) * r * 1.3)); f.cilindro(0.014, 0.014, 0.3, 0x4fae8c, x, k.y + 0.15, z).esfera(0.085, [0xf26a8a, 0xf2d24a, 0x6ad0f0, 0xb070e0, 0xf09a4a][i % 5]!, x, k.y + 0.32, z, { escala: [1, 0.6, 1] }); }
    });
    // pedras que ligam os pedaços, para quem quiser ver de perto
    this.por((f) => HORAS.forEach((h, n) => { for (let i = 1; i < 6; i++) { const k = i / 6; f.caixa(0.7, 0.16, 0.7, [0x8a94d0, 0xb08ad0, 0x7ab0d0][(i + n) % 3]!, h.x * k + (acaso(i + n * 9) - 0.5), CENTRO.y + (h.y - CENTRO.y) * k - 1.6 - acaso(i * 5 + n), h.z * k, { giro: [acaso(i) * 0.4, i, 0] }); } }), false);
    this.acesos((f) => { const q = HORAS[0]!; for (const [dx, dz] of [[0, -1.7], [-1.9, 1.5], [1.9, 1.5]] as const) f.caixa(0.52, 0.32, 0.01, 0xbfe0ff, q.x + dx, q.y + 1.1, q.z + dz - 0.17, { raio: 0 }); const r = HORAS[2]!; f.caixa(0.6, 0.6, 0.04, 0xffdf90, r.x + 0.5, r.y + 1.15, r.z - 2.88, { raio: 0 }).caixa(0.6, 0.6, 0.04, 0xffdf90, r.x + 1.6, r.y + 1.15, r.z - 2.88, { raio: 0 }); });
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
