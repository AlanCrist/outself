import * as T from 'three';
import type { NomeDoSer, Ser } from '../regras/rua';
import type { Bicho as Regras } from '../regras/terceira';
import type { Ourico as RegrasDoOurico, ProgressoDaCasa, Tartaruga as RegrasDaTartaruga } from '../regras/casa';
import { Formas, halo, materialDoSer, type Tinta } from './formas';
import { COURO, FOLHA, LOUCA, METAL, OLHO, PAREDE, PEDRA, PELE, PELO, PENA, TECIDO } from './materias';

const PI = Math.PI, { sin, cos, abs } = Math;
type Monta = (f: Formas) => void;

/** Cada ser tem três partes, que ganham cor uma por vez. De frente para -z. */
export abstract class Corpo {
  readonly grupo = new T.Group();
  protected dentro = new T.Group();
  protected tempo = { value: 0 };
  protected tintas: Tinta[] = [{ value: 0 }, { value: 0 }, { value: 0 }];
  private materiais = this.tintas.map((t) => materialDoSer(t, this.tempo));
  private olhos: { m: T.MeshBasicMaterial; cor: T.Color }[] = [];
  private brilhos: T.Sprite[] = [];
  protected cadencia = 0;

  constructor() { this.grupo.add(this.dentro); }
  protected parte(i: number, pai: T.Object3D, x: number, y: number, z: number, monta: Monta): T.Group {
    const g = new T.Group();
    g.position.set(x, y, z);
    const f = new Formas();
    monta(f);
    const m = f.malha(this.materiais[i]!);
    m.receiveShadow = false;
    g.add(m);
    pai.add(g);
    return g;
  }
  /** Na sombra, só os olhos brilham. Entendidos, viram olhos comuns: `iris` dá a cor em volta da pupila. */
  protected olho(pai: T.Object3D, x: number, y: number, z: number, r: number, iris?: number): void {
    const bola = (raio: number, cor: number, px: number, py: number, pz: number) => { const m = new T.MeshBasicMaterial({ color: 0xfff0c0 }), o = new T.Mesh(new T.SphereGeometry(raio, 16, 12), m); o.position.set(px, py, pz); pai.add(o); this.olhos.push({ m, cor: new T.Color(cor) }); };
    if (iris !== undefined) bola(r * 1.42, iris, x, y, z + r * 0.72);
    bola(r, 0x140e10, x, y, z);
    bola(r * 0.27, 0xffffff, x + r * 0.34, y + r * 0.42, z - r * 0.78);
    const h = halo(0xffe2a0, r * 11, 0.4);
    h.position.set(x, y, z - r * 1.5);
    pai.add(h);
    this.brilhos.push(h);
  }
  protected pintar(cores: readonly number[], olhar: number, dt: number): void {
    this.tempo.value += dt;
    cores.forEach((c, i) => { this.tintas[i]!.value += (c - this.tintas[i]!.value) * (1 - Math.exp(-dt * 6)); });
    this.olhos.forEach(({ m, cor }) => m.color.set(0xfff0c0).lerp(cor, olhar));
    this.brilhos.forEach((h) => { h.material.opacity = 0.4 * (1 - olhar); });
  }
  atualizar(s: Ser, dt: number): void {
    this.pintar([s.parte(0), s.parte(1), s.parte(2)], s.entendido ? Math.min(1, s.desde) : 0, dt);
    this.cadencia += s.andando * dt;
    this.grupo.position.set(s.x, 0, s.z);
    this.grupo.rotation.y = s.giro;
    this.mexer(s, this.tempo.value);
  }
  protected abstract mexer(s: Ser, t: number): void;
}

const LISTRA = [0xf4ead8, 0xd8423a];
class Garca extends Corpo {
  private pernas: T.Group[] = [];
  private pescoco: T.Group;
  private ponteiro: T.Group;
  constructor() {
    super();
    const y = 1.75, f0 = { giro: [PI / 2, 0, 0] as [number, number, number] };
    this.parte(0, this.dentro, 0, y, 0, (f) => {
      f.de(LOUCA).cilindro(0.53, 0.55, 0.24, 0x7a3fb0, 0, 0, 0.01, f0).cilindro(0.42, 0.5, 0.07, 0x5f2f92, 0, 0, 0.15, f0).por(new T.TorusGeometry(0.505, 0.055, 14, 48), 0xb06ae0, 0, 0, -0.12).por(new T.TorusGeometry(0.455, 0.014, 8, 48), 0xf0c850, 0, 0, -0.15);
      f.de(PAREDE).cilindro(0.47, 0.47, 0.03, 0xf8efd8, 0, 0, -0.14, f0);
      for (let i = 0; i < 12; i++) { const a = (i / 12) * PI * 2; f.caixa(0.03, i % 3 ? 0.05 : 0.1, 0.02, 0x3a2350, sin(a) * 0.4, cos(a) * 0.4, -0.16, { giro: [0, 0, -a] }); }
      for (let i = 0; i < 60; i++) if (i % 5) { const a = (i / 60) * PI * 2; f.caixa(0.007, 0.022, 0.012, 0x7a6a8a, sin(a) * 0.425, cos(a) * 0.425, -0.154, { giro: [0, 0, -a], raio: 0 }); }
      // 18h02: de frente para -z, a direita de quem olha é -x
      f.de(METAL).caixa(0.045, 0.27, 0.02, 0x2a1838, 0, -0.12, -0.17).cilindro(0.04, 0.04, 0.05, 0xd8423a, 0, 0, -0.17, f0);
      // as campainhas do despertador, e o martelo
      for (const d of [-1, 1]) f.esfera(0.13, 0xe0b040, d * 0.3, 0.52, 0.03, { escala: [1, 0.72, 1], giro: [0, 0, -d * 0.5] }).cilindro(0.016, 0.016, 0.14, 0x8a6a2a, d * 0.27, 0.46, 0.03, { giro: [0, 0, -d * 0.5] });
      // penas da cauda, em leque
      for (let i = 0; i < 7; i++) {
        const c = [0xe8584f, 0xf0a63c, 0xf2d24a, 0x58b86a, 0x3aa0c8, 0x5a62d0, 0xa35ac8][i]!, a = (i - 3) * 0.36, giro: [number, number, number] = [0.35, 0, -a], em = (r: number, z = 0): [number, number, number] => [sin(a) * r, 0.1 + cos(a) * r, 0.2 + z];
        f.de(PENA, 0.02).esfera(0.105, c, ...em(0.78, 0.06), { giro, escala: [0.85, 2.3, 0.22] }).osso(em(0.42), em(0.7, 0.04), 0.03, 0.045, c);
        f.de(PENA).esfera(0.045, 0xf8efd8, ...em(0.86, 0.045), { giro, escala: [1, 1.5, 0.45] }).esfera(0.026, 0x2a1838, ...em(0.87, 0.03), { giro, escala: [1, 1.4, 0.5] });
      }
      // uma gola de penas onde o pescoço nasce
      f.de(PENA, 0.03); for (let i = 0; i < 9; i++) { const a = (i / 9) * PI * 2; f.esfera(0.07, i % 2 ? 0xe86a5a : 0xf08a70, sin(a) * 0.1, 0.5, 0.02 + cos(a) * 0.1, { escala: [1, 0.9, 1] }); }
    });
    this.ponteiro = this.parte(0, this.dentro, 0, y, -0.175, (f) => { f.de(METAL).caixa(0.028, 0.38, 0.015, 0x2a1838, 0, 0.17, 0).esfera(0.026, 0x2a1838, 0, 0.27, 0, { escala: [1.2, 1.2, 0.4] }); });
    this.ponteiro.rotation.z = 0.2;
    for (const d of [-1, 1]) this.pernas.push(this.parte(1, this.dentro, d * 0.2, 1.3, 0, (f) => {
      f.de(TECIDO, 0.012); for (let i = 0; i < 16; i++) { const g = 0.047 - i * 0.0008 + (i === 8 || i === 7 ? 0.014 : 0); f.osso([0, 0.01 - i * 0.075, 0], [0, -0.065 - i * 0.075, 0], g, g, LISTRA[(i >> 1) % 2]!); }
      f.esfera(0.085, 0x7a3fb0, 0, 0.0, 0);
      f.de(PELE, 0.02).esfera(0.055, 0xd8423a, 0, -1.235, 0); for (const a of [-0.55, 0, 0.55, PI]) { const l = a === PI ? 0.13 : 0.25; f.osso([0, -1.24, 0], [sin(a) * l * 0.5, -1.225, -cos(a) * l * 0.5], 0.03, 0.026, 0xd8423a).osso([sin(a) * l * 0.5, -1.225, -cos(a) * l * 0.5], [sin(a) * l, -1.268, -cos(a) * l], 0.028, 0.012, 0xb8302a); }
    }));
    this.pescoco = this.parte(2, this.dentro, 0, y + 0.48, 0.02, (f) => {
      f.de(PENA, 0.03).membro([[0, -0.03, 0], [0, 0.25, 0.17], [0, 0.5, 0.07], [0, 0.72, -0.12]], (t) => 0.095 - t * 0.028, (t) => [0xe86a5a, 0xec7a64][Math.floor(t * 9) % 2]!, 18)
        .esfera(0.165, 0x35a5a8, 0, 0.82, -0.17, { escala: [0.9, 0.92, 1.12] }).esfera(0.09, 0x35a5a8, 0, 0.78, -0.3, { escala: [0.8, 0.7, 1] });
      for (const d of [-1, 1]) f.esfera(0.055, 0xf8efd8, d * 0.105, 0.85, -0.235, { escala: [0.7, 1.15, 1.1], k: 0.012 }).osso([d * 0.06, 0.935, -0.29], [d * 0.13, 0.925, -0.2], 0.02, 0.016, 0x2a7a88, { k: 0.01 });
      f.de(COURO, 0.012).osso([0, 0.8, -0.33], [0, 0.775, -0.92], 0.062, 0.008, 0xf0a63c).osso([0, 0.755, -0.33], [0, 0.755, -0.84], 0.045, 0.006, 0xd8802a).esfera(0.012, 0x7a3a1a, 0.035, 0.825, -0.42, { tinge: true }).esfera(0.012, 0x7a3a1a, -0.035, 0.825, -0.42, { tinge: true });
      f.de(PENA, 0.012); for (let i = 0; i < 4; i++) f.membro([[0, 0.93 - i * 0.04, -0.1 + i * 0.03], [0, 1.0 - i * 0.05, 0.08 + i * 0.02], [0, 0.96 - i * 0.075, 0.27 + i * 0.01]], (t) => 0.024 - t * 0.014, i % 2 ? 0x2a7ab0 : 0x2a5a9a, 6);
    });
    for (const d of [-1, 1]) this.olho(this.pescoco, d * 0.128, 0.86, -0.27, 0.032);
  }
  protected mexer(s: Ser, t: number): void {
    const a = Math.min(1, s.andando);
    this.pernas.forEach((p, i) => { p.rotation.x = Math.sin(this.cadencia * 3 + i * PI) * 0.4 * a; });
    this.dentro.position.y = Math.abs(Math.sin(this.cadencia * 3)) * 0.05 * a;
    // o blefe: abaixa o pescoço na direção de quem olha
    this.pescoco.rotation.x = (s.quieto > 0 ? -0.75 : 0) * Math.min(1, s.quieto * 4) + Math.sin(t * 0.9) * 0.05;
    // na sombra, o ponteiro treme sem sair do lugar; entendido, volta a andar
    this.ponteiro.rotation.z = s.entendido ? t * 0.8 : 0.2 + (Math.floor(t * 2) % 2) * 0.05;
  }
}

class Caracol extends Corpo {
  private antenas: T.Group[] = [];
  private frente: T.Group;
  private concha: T.Group;
  constructor() {
    super();
    this.frente = this.parte(1, this.dentro, 0, 0, 0, (f) => {
      f.de(PELE, 0.09).membro([[0, 0.19, 0.02], [0, 0.17, 0.45], [0, 0.1, 0.8], [0, 0.05, 1.02]], (t) => 0.25 - t * 0.2, 0xe58ab0, 10).osso([-0.1, 0.17, -0.55], [-0.1, 0.17, 0.2], 0.19, 0.2, 0xe58ab0).osso([0.1, 0.17, -0.55], [0.1, 0.17, 0.2], 0.19, 0.2, 0xe58ab0)
        .membro([[0, 0.22, -0.5], [0, 0.42, -0.74], [0, 0.66, -0.84], [0, 0.82, -0.86]], (t) => 0.22 - sin(t * PI) * 0.035, 0xf0a2c0, 8).esfera(0.235, 0xf0a2c0, 0, 0.82, -0.88, { escala: [1.05, 0.95, 1] });
      for (const d of [-1, 1]) f.esfera(0.1, 0xf4aac6, d * 0.12, 0.75, -0.99, { k: 0.04 }).esfera(0.06, 0xf07aa0, d * 0.165, 0.775, -1.015, { tinge: true });
      // a boca, em sorriso cansado
      for (let i = 0; i < 6; i++) { const a = (i - 2.5) * 0.34; f.osso([sin(a) * 0.12, 0.7 - cos(a) * 0.03, -1.08 + abs(a) * 0.05], [sin(a + 0.34) * 0.12, 0.7 - cos(a + 0.34) * 0.03, -1.08 + abs(a + 0.34) * 0.05], 0.013, 0.013, 0x8a3a5a, { tira: true, k: 0.008 }); }
      // a saia ondulada, em volta do pé
      for (let i = 0; i < 26; i++) { const t = i / 25, z = -0.72 + t * 1.55; for (const d of [-1, 1]) f.esfera(0.058, 0xd8709c, d * (0.29 - Math.max(0, t - 0.6) * 0.5), 0.045 + sin(i * 1.9) * 0.012, z, { escala: [1.1, 0.7, 0.9], k: 0.03 }); }
      f.k0(0.012); for (let i = 0; i < 16; i++) f.esfera(0.028 + (i % 3) * 0.008, 0xf8c0d4, (i % 2 ? 1 : -1) * (0.24 + (i % 4) * 0.012), 0.24 - (i % 5) * 0.022, -0.6 + i * 0.075);
    });
    for (const d of [-1, 1]) {
      const a = this.parte(0, this.dentro, d * 0.12, 0.95, -0.86, (f) => {
        // a pálpebra pesada, cortada em cima do olho
        f.de(PELE, 0.006).esfera(0.1, 0xf0a2c0, 0, 0.47, 0.004).caixa(0.3, 0.2, 0.3, 0xe58ab0, 0, 0.375, -0.02, { giro: [0.42, 0, 0], tira: true, raio: 0.01 }).esfera(0.086, 0xfff4e0, 0, 0.46, 0);
        f.de(PELE, 0.02).membro([[0, -0.03, 0], [d * 0.012, 0.16, 0.012], [0, 0.385, 0]], (t) => 0.046 - t * 0.014, (t) => (Math.floor(t * 8) % 2 ? 0xf2c84a : 0xe8b030), 8);
      });
      a.rotation.z = -d * 0.28;
      this.olho(a, 0, 0.45, -0.075, 0.036);
      this.antenas.push(a);
    }
    this.concha = this.parte(2, this.dentro, 0, 0.88, 0.22, (f) => {
      f.de(COURO, 0.05).caixa(1.02, 0.86, 0.96, 0xa8602f, 0, -0.03, 0, { raio: 0.2 }).esfera(0.4, 0xa8602f, 0, -0.12, 0.2, { escala: [1.32, 0.95, 0.85] }).caixa(1.02, 0.16, 0.94, 0x9a5628, 0, -0.42, 0, { raio: 0.07 });
      f.de(COURO, 0.03).caixa(1.09, 0.2, 1.06, 0xc87a3c, 0, 0.36, -0.01, { raio: 0.09 }).caixa(1.07, 0.5, 0.1, 0xc87a3c, 0, 0.18, -0.52, { raio: 0.045 }).osso([-0.46, -0.06, -0.53], [0.46, -0.06, -0.53], 0.05, 0.05, 0xc87a3c);
      // a costura da aba
      f.de(TECIDO); for (let i = 0; i < 17; i++) f.caixa(0.034, 0.012, 0.012, 0xf6d8a0, -0.44 + i * 0.055, -0.055, -0.582).caixa(0.012, 0.012, 0.034, 0xf6d8a0, 0.548, 0.275, -0.44 + i * 0.055).caixa(0.012, 0.012, 0.034, 0xf6d8a0, -0.548, 0.275, -0.44 + i * 0.055);
      for (const d of [-1, 1]) f.de(COURO).caixa(0.12, 0.76, 0.035, 0x5a3018, d * 0.27, 0.04, -0.578, { raio: 0.014 }).de(METAL).caixa(0.17, 0.13, 0.03, 0xf0c850, d * 0.27, -0.05, -0.602, { raio: 0.012 }).caixa(0.1, 0.06, 0.034, 0x5a3018, d * 0.27, -0.05, -0.605, { raio: 0.008 }).cilindro(0.011, 0.011, 0.1, 0xffe08a, d * 0.27, -0.05, -0.625, { giro: [0, 0, PI / 2] });
      f.de(COURO, 0.02).por(new T.TorusGeometry(0.17, 0.04, 8, 20, PI), 0x5a3018, 0, 0.47, 0); for (const d of [-1, 1]) f.esfera(0.055, 0x5a3018, d * 0.17, 0.46, 0);
      // a espiral da concha, em relevo nos lados da bolsa
      f.de(COURO, 0.02); for (const d of [-1, 1]) for (let i = 0; i < 46; i++) { const em = (j: number): [number, number, number] => { const a = j * 0.33, r = 0.03 + j * 0.0072; return [d * (0.535 + 0.035 * (1 - j / 46)), sin(a) * r - 0.04, cos(a) * r]; }; f.osso(em(i), em(i + 1), 0.022 + i * 0.0006, 0.0226 + i * 0.0006, i % 6 < 3 ? 0xf0c890 : 0xe0a860); }
      // papéis que não couberam
      f.de(PAREDE); for (let i = 0; i < 11; i++) { const giro: [number, number, number] = [0.12 * (i % 3 - 1), 0.2 * (i % 2), 0.22 * ((i * 5) % 4 - 1.5)], x = (i % 4) * 0.17 - 0.27, y = 0.62 + (i % 3) * 0.07, z = 0.26 - i * 0.045; f.caixa(0.42, 0.56, 0.01, i % 3 ? 0xf6f0de : 0xbfe0e8, x, y, z, { giro, raio: 0.004 }); const v = new T.Vector3(); for (let k = 0; k < 5; k++) { v.set(-0.02 - (k % 2) * 0.03, 0.22 - k * 0.05, -0.008).applyEuler(new T.Euler(...giro)); f.caixa(k ? 0.32 - (k % 2) * 0.06 : 0.2, k ? 0.012 : 0.026, 0.004, k ? 0x9aa0b0 : 0xd8584a, x + v.x, y + v.y, z + v.z, { giro, raio: 0 }); } }
    });
  }
  protected mexer(s: Ser, t: number): void {
    const k = s.fechado;
    this.frente.position.z = k * 0.55;
    this.frente.scale.set(1 - k * 0.25, 1 - k * 0.6, 1 - k * 0.35 + Math.sin(this.cadencia * 14) * 0.03);
    this.concha.position.y = 0.88 - k * 0.38 + Math.sin(t * 1.3) * 0.015;
    this.concha.rotation.z = Math.sin(t * 30) * 0.02 * k;
    this.antenas.forEach((a, i) => { a.position.set((i ? 1 : -1) * 0.12, 0.95 - k * 0.5, -0.86 + k * 0.85); a.scale.setScalar(1 - k * 0.95); a.rotation.x = Math.sin(t * 1.1 + i) * 0.14; });
  }
}

class Gato extends Corpo {
  private patas: T.Group[] = [];
  private cabeca: T.Group;
  private rabo: T.Group;
  private vapor: T.Sprite[] = [];
  constructor() {
    super();
    const VERDE = 0x2f9c8c, OURO = 0xf0c445, RUBRO = 0xd8423a, LARANJA = 0xf0953a, ESCURO = 0xc05c22, CREME = 0xfff0da;
    // o bule: louça pintada, com bico, alça e tampa (estudo da D-82)
    this.parte(0, this.dentro, 0, 0.62, 0, (f) => {
      f.de(LOUCA, 0.028).esfera(0.38, VERDE, 0, 0, 0, { escala: [0.97, 0.82, 1.06] }).cilindro(0.2, 0.22, 0.06, VERDE, 0, -0.27, 0.02).cilindro(0.2, 0.21, 0.05, OURO, 0, 0.275, 0.03, { k: 0.016 }).esfera(0.175, VERDE, 0, 0.295, 0.03, { escala: [1, 0.44, 1], k: 0.008 }).cilindro(0.03, 0.034, 0.03, OURO, 0, 0.36, 0.03, { k: 0.01 }).esfera(0.05, RUBRO, 0, 0.395, 0.03, { k: 0.01 })
        .membro([[0.27, -0.07, 0], [0.45, -0.04, 0], [0.55, 0.12, 0], [0.62, 0.28, 0], [0.7, 0.33, 0]], (t) => 0.092 - t * 0.052, OURO, 16).esfera(0.034, 0x5a2a12, 0.725, 0.345, 0, { escala: [1, 0.8, 0.8], tira: true, k: 0.008 })
        .membro([[-0.29, 0.17, 0], [-0.45, 0.23, 0], [-0.56, 0.1, 0], [-0.5, -0.09, 0], [-0.33, -0.13, 0]], (t) => 0.034 + sin(t * PI) * 0.006, RUBRO, 16);
      f.k0(0.003); for (let i = 0; i < 18; i++) { const a = (i / 18) * PI * 2; if (abs(cos(a)) < 0.25) continue; f.esfera(0.03, i % 2 ? CREME : OURO, sin(a) * 0.36, -0.02, cos(a) * 0.392); }
      // flores pintadas na louça
      for (const [a, y] of [[0.7, 0.13], [-0.7, 0.13], [2.4, 0.13], [-2.4, 0.13]] as const) for (let i = 0; i < 6; i++) { const w = i * 1.257, r = i < 5 ? 0.036 : 0, R = cos(y / 0.33) * 0.375; f.esfera(i < 5 ? 0.026 : 0.022, i < 5 ? RUBRO : OURO, sin(a + (cos(w) * r) / R) * R * 0.98, y + sin(w) * r, cos(a + (cos(w) * r) / R) * R * 1.07, { tinge: true }); }
    });
    for (const [x, z] of [[-0.2, -0.24], [0.2, -0.24], [-0.2, 0.26], [0.2, 0.26]] as const) this.patas.push(this.parte(1, this.dentro, x, 0.42, z, (f) => {
      f.de(PELO, 0.03).osso([0, 0.05, 0], [0, -0.32, 0], 0.1, 0.064, LARANJA).esfera(0.08, CREME, 0, -0.365, -0.035, { escala: [1, 0.68, 1.28] });
      for (const t of [-1, 0, 1]) f.esfera(0.031, CREME, t * 0.043, -0.372, -0.115 + abs(t) * 0.016, { k: 0.008 });
      for (const y of [-0.1, -0.19]) f.caixa(0.3, 0.034, 0.3, ESCURO, 0, y, 0, { tinge: true, raio: 0.01 });
    }));
    this.rabo = this.parte(1, this.dentro, 0, 0.68, 0.4, (f) => { f.de(PELO, 0.012).membro([[0, -0.03, -0.05], [0, 0.03, 0.18], [0.03, 0.24, 0.34], [0.02, 0.5, 0.36], [-0.04, 0.68, 0.24], [-0.05, 0.66, 0.12]], (t) => 0.062 + t * 0.02 - Math.max(0, t - 0.86) * 0.2, (t) => (t > 0.82 ? CREME : Math.floor(t * 13) % 3 === 1 ? ESCURO : LARANJA), 36); });
    this.cabeca = this.parte(2, this.dentro, 0, 0.98, -0.42, (f) => {
      f.de(PELO, 0.035).osso([0, -0.2, 0.15], [0, -0.06, 0.06], 0.14, 0.13, LARANJA).esfera(0.255, LARANJA, 0, 0.02, -0.02, { escala: [1, 0.87, 0.84] });
      for (const d of [-1, 1]) {
        f.esfera(0.11, LARANJA, d * 0.15, -0.05, -0.09, { escala: [1.04, 0.82, 0.95], k: 0.04 }).esfera(0.06, CREME, d * 0.052, -0.055, -0.205, { escala: [1.12, 0.87, 0.87], k: 0.018 })
          .osso([d * 0.15, 0.15, -0.01], [d * 0.215, 0.34, -0.005], 0.088, 0.016, LARANJA, { k: 0.03 }).osso([d * 0.155, 0.17, -0.082], [d * 0.205, 0.295, -0.055], 0.046, 0.01, 0xf0a0b8, { tira: true, k: 0.012 })
          .esfera(0.052, LARANJA, d * 0.098, 0.055, -0.232, { escala: [1.1, 1.08, 0.6], tira: true, k: 0.014 }).osso([d * 0.05, 0.145, -0.19], [d * 0.14, 0.135, -0.168], 0.018, 0.012, LARANJA, { k: 0.016 });
        for (let i = 0; i < 3; i++) f.osso([d * 0.215, -i * 0.042, -0.11], [d * 0.268, -0.015 - i * 0.05, -0.07], 0.028, 0.008, i % 2 ? LARANJA : ESCURO, { k: 0.01 });
      }
      for (let i = -1; i < 2; i++) f.osso([i * 0.05, 0.15, -0.18], [i * 0.062, 0.23, -0.095], 0.015, 0.012, ESCURO, { k: 0.006 });
      f.esfera(0.036, CREME, 0, -0.11, -0.185, { escala: [1.25, 0.78, 1], k: 0.015 }).osso([0, -0.055, -0.256], [0, -0.085, -0.25], 0.007, 0.007, 0x7a3a24, { tira: true, k: 0.004 });
      f.de(OLHO).esfera(0.022, 0xe06a90, 0, -0.022, -0.252, { escala: [1.2, 0.85, 0.8] });
      f.de(PELE); for (const d of [-1, 1]) for (const a of [-1, 0, 1]) f.osso([d * 0.09, -0.05 + a * 0.016, -0.24], [d * 0.3, -0.04 + a * 0.055, -0.23], 0.0036, 0.0018, 0xfff8ec);
    });
    for (const d of [-1, 1]) this.olho(this.cabeca, d * 0.098, 0.055, -0.222, 0.03, 0xf2d95a);
    for (let i = 0; i < 5; i++) { const v = halo(0xcfe4ea, 0.3, 0.2); this.dentro.add(v); this.vapor.push(v); }
  }
  protected mexer(s: Ser, t: number): void {
    const a = Math.min(1, s.andando);
    this.patas.forEach((p, i) => { p.rotation.x = Math.sin(this.cadencia * 6 + (i % 3 ? PI : 0)) * 0.55 * a; });
    this.dentro.position.y = Math.abs(Math.sin(this.cadencia * 6)) * 0.04 * a;
    this.rabo.rotation.z = Math.sin(t * 1.6) * 0.35;
    this.cabeca.rotation.set(Math.sin(t * 0.8) * 0.06, 0, s.entendido ? Math.sin(t * 0.7) * 0.14 : 0);
    this.vapor.forEach((v, i) => { const k = (t * 0.45 + i / 5) % 1; v.position.set(0.7 + Math.sin(t + i * 2) * 0.05 * k, 1 + k * 0.7, 0); v.scale.setScalar(0.14 + k * 0.4); v.material.opacity = 0.2 * Math.sin(k * PI); });
  }
}

class Mariposa extends Corpo {
  private asas: { g: T.Group; d: number; baixo: boolean }[] = [];
  private fios: T.Group[] = [];
  constructor() {
    super();
    const alto = new T.Group();
    this.dentro.add(alto);
    this.parte(0, alto, 0, 0, 0, (f) => {
      f.de(LOUCA).caixa(0.5, 0.98, 0.11, 0x2c6fd0, 0, 0, 0, { raio: 0.05 }).de(METAL).caixa(0.515, 0.995, 0.05, 0x8ab4f0, 0, 0, 0, { raio: 0.024 }).de(LOUCA).caixa(0.44, 0.84, 0.02, 0xa8f0e8, 0, 0.01, -0.052, { raio: 0.008 }).caixa(0.14, 0.022, 0.02, 0x16305a, 0, 0.455, -0.05, { raio: 0.004 });
      f.de(PAREDE); for (let i = 0; i < 3; i++) f.caixa(0.35, 0.105, 0.014, i ? 0xf7f4ea : 0xf26a5a, 0, -0.12 - i * 0.13, -0.066, { raio: 0.006 }).cilindro(0.028, 0.028, 0.01, [0xffd9a0, 0x58b86a, 0xb06ae0][i]!, -0.13, -0.12 - i * 0.13, -0.075, { giro: [PI / 2, 0, 0] }).caixa(0.2, 0.014, 0.008, i ? 0x6a7a9a : 0xffe8e0, 0.035, -0.1 - i * 0.13, -0.075, { raio: 0 }).caixa(0.14, 0.012, 0.008, i ? 0xa8b0c0 : 0xffc0b0, 0.005, -0.135 - i * 0.13, -0.075, { raio: 0 });
      // boca de quem não descansa
      for (let i = 0; i < 5; i++) { const x = (i - 2) * 0.03; f.caixa(0.034, 0.014, 0.012, 0x16305a, x, 0.085 - abs(i - 2) * 0.008, -0.064, { raio: 0, giro: [0, 0, -(i - 2) * 0.22] }); }
      f.de(LOUCA).caixa(0.2, 0.2, 0.025, 0x23579f, 0.12, 0.33, 0.06, { raio: 0.012 }); for (const [x, y] of [[0.08, 0.37], [0.16, 0.37], [0.08, 0.29]] as const) f.cilindro(0.035, 0.035, 0.03, 0x101a30, x, y, 0.07, { giro: [PI / 2, 0, 0] });
      // o pelo da mariposa, em volta do aparelho
      f.de(PELO, 0.03); for (let i = 0; i < 11; i++) { const a = (i / 10 - 0.5) * 2.2; f.esfera(0.085, i % 2 ? 0xf8efd8 : 0xf0d8b8, sin(a) * 0.27, 0.5 - (1 - cos(a)) * 0.16, 0.035, { escala: [0.85, 1.1, 0.9] }); }
      for (const d of [-1, 1]) for (let i = 0; i < 5; i++) f.esfera(0.05, i % 2 ? 0xf8efd8 : 0xf0d8b8, d * 0.27, 0.27 - i * 0.075, 0.045);
    });
    for (const d of [-1, 1]) {
      this.olho(alto, d * 0.1, 0.21, -0.085, 0.042);
      for (const baixo of [false, true]) {
        const forma = new T.Shape();
        const e = baixo ? 0.72 : 1;
        forma.moveTo(0, 0);
        forma.bezierCurveTo(0.25 * e, 0.7 * e, 1 * e, 1 * e, 1.25 * e, 0.72 * e);
        forma.bezierCurveTo(1.35 * e, 0.35 * e, 0.9 * e, -0.1, 0, -0.12);
        const g = this.parte(1, alto, d * 0.22, baixo ? -0.12 : 0.16, 0.05, (f) => {
          const lado = (cor: number, k: number, z: number) => f.por(new T.ExtrudeGeometry(forma, { depth: 0.006, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.012, bevelSegments: 1, curveSegments: 14 }), cor, 0.03 * (1 - k), 0.05 * (1 - k), z, { escala: [k, k, 1] });
          f.de(PENA); lado(baixo ? 0xf0a63c : 0xe0508a, 1, 0); for (const z of [-0.009, 0.009]) { lado(baixo ? 0xf6d27a : 0x8a4fd0, 0.8, z); lado(baixo ? 0xe0508a : 0xf2a0c8, 0.5, z * 1.8); }
          for (const z of [-0.024, 0.034]) f.cilindro(0.14 * e, 0.14 * e, 0.012, 0xf8efd8, 0.78 * e, 0.5 * e, z, { giro: [PI / 2, 0, 0] }).cilindro(0.075 * e, 0.075 * e, 0.02, 0x1c2a5a, 0.78 * e, 0.5 * e, z, { giro: [PI / 2, 0, 0] }).cilindro(0.022 * e, 0.022 * e, 0.026, 0xa8f0e8, 0.81 * e, 0.53 * e, z, { giro: [PI / 2, 0, 0] });
          // as nervuras, da raiz até a borda
          f.de(PELE); for (const [x, y] of [[1.16, 0.82], [1.24, 0.6], [1.05, 0.28], [0.62, 0.02], [0.72, 0.86]] as const) f.osso([0, -0.01, 0.003], [x * e, y * e, 0.003], 0.017, 0.006, baixo ? 0xc8702a : 0x6a2f9a);
          f.de(PELO, 0.02); for (let i = 0; i < 4; i++) f.esfera(0.055 - i * 0.007, 0xf8efd8, i * 0.05, 0.01 + i * 0.035, 0.003, { escala: [1.2, 1, 0.75] });
        });
        // a asa da esquerda é a da direita, virada
        if (baixo) g.rotation.z = d > 0 ? -1.15 : 0;
        this.asas.push({ g, d, baixo });
      }
    }
    for (let i = 0; i < 6; i++) {
      const d = i % 2 ? 1 : -1;
      this.fios.push(this.parte(2, alto, d * (0.08 + Math.floor(i / 2) * 0.07), -0.46, 0, (f) => {
        f.de(COURO, 0.006).membro([[0, 0.03, 0], [d * 0.1, -0.2, -0.04], [d * 0.03, -0.42, 0.04], [d * 0.09, -0.62, 0]], () => 0.017, 0xf4f4ee, 16);
        f.de(COURO); for (let k = 0; k < 4; k++) f.cilindro(0.021, 0.021, 0.008, 0xc8ccd4, d * 0.085, -0.575 - k * 0.013, 0); f.de(LOUCA).caixa(0.052, 0.09, 0.032, 0x4fd08a, d * 0.09, -0.665, 0, { raio: 0.01 }).de(METAL).caixa(0.026, 0.05, 0.014, 0xd8dce2, d * 0.09, -0.725, 0);
      }));
    }
    for (const d of [-1, 1]) this.parte(2, alto, d * 0.12, 0.48, 0, (f) => {
      const p: [number, number, number][] = [[0, 0, 0], [d * 0.06, 0.22, -0.04], [d * 0.26, 0.38, -0.1]], c = new T.CatmullRomCurve3(p.map((q) => new T.Vector3(...q)));
      f.de(PELO, 0.006).membro(p, (t) => 0.018 - t * 0.006, 0xf4f4ee, 10); for (let i = 3; i < 11; i++) { const q = c.getPoint(i / 11); for (const l of [-1, 1]) f.osso([q.x, q.y, q.z], [q.x + l * 0.05 * (1 - i / 16), q.y + 0.035, q.z], 0.007, 0.003, 0xf0d8b8); }
      f.de(LOUCA).esfera(0.04, 0x4fd08a, d * 0.26, 0.38, -0.1);
    });
  }
  protected mexer(s: Ser, t: number): void {
    this.dentro.position.y = 1.75 + Math.sin(t * 1.7) * 0.14;
    const bate = Math.sin(t * (s.andando > 2 ? 15 : 6)) * 0.55;
    for (const { g, d, baixo } of this.asas) {
      g.rotation.y = (d > 0 ? 0 : PI) + (bate + 0.1) * (d > 0 ? 1 : -1) * (baixo ? 0.8 : 1);
      g.rotation.z = baixo ? -1.15 : 0;
    }
    this.dentro.rotation.x = -Math.min(1, s.andando / 5) * 0.4;
    this.fios.forEach((f, i) => { f.rotation.x = Math.sin(t * 2 + i) * 0.2 + Math.min(1, s.andando / 5) * 0.5; });
  }
}

/** O cachorro com cara de macaco e rabo de guarda-chuva (D-48). */
export class Bicho extends Corpo {
  private guardaChuva: T.Group;
  private cabeca: T.Group;
  constructor() {
    super();
    const L = 0xe08a3c, C = 0xfff0dc, E = 0xb8622a;
    this.parte(0, this.dentro, 0, 0, 0, (f) => {
      f.de(PELO, 0.06).esfera(0.31, L, 0, 0.95, -0.27, { escala: [0.95, 1.05, 1] }).esfera(0.27, L, 0, 0.92, 0.3, { escala: [1, 1, 1.1] }).osso([0, 0.92, -0.2], [0, 0.93, 0.3], 0.27, 0.24, L).esfera(0.2, C, 0, 0.85, -0.42, { k: 0.05 }).osso([0, 0.74, -0.2], [0, 0.78, 0.2], 0.12, 0.1, C, { k: 0.03 });
      for (const [x, z] of [[-0.17, -0.34], [0.17, -0.34], [-0.17, 0.36], [0.17, 0.36]] as const) {
        const t = z > 0 ? 0.07 : 0;
        f.esfera(0.13, L, x, 0.76, z, { escala: [0.85, 1.25, 1 + t * 3], k: 0.05 }).osso([x, 0.7, z + t * 0.4], [x, 0.38, z + t], 0.095, 0.07, L, { k: 0.04 }).osso([x, 0.38, z + t], [x, 0.12, z], 0.07, 0.062, L, { k: 0.03 }).esfera(0.095, C, x, 0.07, z - 0.04, { escala: [1, 0.72, 1.25], k: 0.02 });
        for (const d of [-1, 0, 1]) f.esfera(0.034, C, x + d * 0.045, 0.06, z - 0.135 + abs(d) * 0.018, { k: 0.008 });
      }
      for (const [x, y, z, r] of [[-0.27, 1.02, 0.12, 0.13], [0.26, 0.96, 0.32, 0.12], [0.24, 1.08, -0.22, 0.1], [-0.12, 1.2, 0.34, 0.11]] as const) f.esfera(r, E, x, y, z, { tinge: true });
      // coleira
      f.de(COURO).por(new T.TorusGeometry(0.205, 0.028, 10, 30), 0xd8423a, 0, 1.13, -0.42, { giro: [PI / 2 - 0.6, 0, 0] }).de(METAL).cilindro(0.05, 0.05, 0.014, 0xf2d24a, 0, 0.97, -0.61, { giro: [PI / 2 - 0.2, 0, 0] });
    });
    this.cabeca = this.parte(1, this.dentro, 0, 1.42, -0.52, (f) => {
      const R = 0x7a4fc0, P = 0xf6e2cc;
      f.de(PELO, 0.05).osso([0, -0.34, 0.16], [0, -0.14, 0.05], 0.15, 0.13, L).esfera(0.285, R, 0, 0.01, 0.01, { escala: [1.02, 1, 0.96] }).osso([0, 0.24, 0.06], [0, 0.4, 0.1], 0.07, 0.012, R, { k: 0.04 }).osso([0.05, 0.24, 0.05], [0.12, 0.36, 0.07], 0.05, 0.01, R, { k: 0.03 }).osso([-0.05, 0.24, 0.05], [-0.11, 0.35, 0.07], 0.05, 0.01, R, { k: 0.03 });
      for (const d of [-1, 1]) f.esfera(0.12, R, d * 0.3, 0.03, 0.02, { escala: [0.5, 1, 0.95], k: 0.03 });
      // a cara lisa, em coração, com o focinho para a frente
      f.de(PELE, 0.03); for (const d of [-1, 1]) f.esfera(0.13, P, d * 0.085, 0.07, -0.19, { escala: [1, 1.05, 0.62] }).esfera(0.085, 0xf0a2c0, d * 0.315, 0.03, -0.035, { escala: [0.45, 0.95, 0.75], k: 0.01 }).esfera(0.07, 0xf0b8a0, d * 0.15, -0.09, -0.25, { escala: [1, 0.8, 0.5], tinge: true });
      f.esfera(0.17, P, 0, -0.11, -0.2, { escala: [1.1, 0.72, 0.88], k: 0.05 });
      for (const d of [-1, 1]) f.esfera(0.018, 0x3a2020, d * 0.032, -0.065, -0.345, { tira: true, k: 0.006 }).osso([d * 0.04, 0.17, -0.26], [d * 0.14, 0.165, -0.22], 0.026, 0.018, P, { k: 0.014 }).osso([0, -0.155, -0.345], [d * 0.1, -0.135, -0.312], 0.011, 0.009, 0x7a3a34, { tira: true, k: 0.006 });
    });
    for (const d of [-1, 1]) this.olho(this.cabeca, d * 0.087, 0.075, -0.275, 0.034, 0xffffff);
    this.guardaChuva = new T.Group();
    this.guardaChuva.position.set(0, 1.05, 0.5);
    this.dentro.add(this.guardaChuva);
    this.parte(2, this.guardaChuva, 0, 0, 0, (f) => {
      f.de(METAL).cilindro(0.02, 0.022, 1.5, 0x2f5fd0, 0, 0.75, 0).cilindro(0.034, 0.034, 0.09, 0x1f3f90, 0, 1.18, 0).cilindro(0.006, 0.022, 0.12, 0xf2d24a, 0, 1.58, 0);
      f.de(PELO, 0.02).membro([[0, -0.16, -0.22], [0, -0.05, -0.08], [0, 0.12, 0], [0, 0.34, 0]], (t) => 0.085 - t * 0.048, (t) => (t > 0.8 ? C : L), 10);
    });
    this.lona = this.parte(2, this.guardaChuva, 0, 1.5, 0, (f) => {
      // oito gomos entre as varetas, com a borda em arcos
      const n = 8, gomo = new T.SphereGeometry(0.95, 64, 14, 0, PI * 2, 0, PI * 0.36), p = gomo.getAttribute('position');
      for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x), t = Math.hypot(x, z) / 0.86, c = abs(cos((a * n) / 2)); p.setXYZ(i, x * (1 - (1 - c) * 0.03 * t), y + (1 - c) * 0.075 * t * t * t, z * (1 - (1 - c) * 0.03 * t)); }
      gomo.computeVertexNormals();
      f.de(TECIDO).por(gomo, 0xd8326a, 0, -0.95, 0); const dentro = gomo.clone(); dentro.scale(-0.985, 0.985, 0.985); f.por(dentro, 0x9a1f4c, 0, -0.945, 0);
      f.de(METAL); for (let i = 0; i < n; i++) { const a = (i / n) * PI * 2; let q: [number, number, number] = [0, 0.004, 0]; for (let k = 1; k < 7; k++) { const b = (k / 6) * PI * 0.36, w: [number, number, number] = [cos(a) * sin(b) * 0.945, cos(b) * 0.945 - 0.95, sin(a) * sin(b) * 0.945]; f.osso(q, w, 0.009, 0.009, 0xf2d24a); q = w; } f.esfera(0.02, 0xf2d24a, ...q); }
    });
  }
  private lona: T.Group;
  mover(b: Regras, jogador: { x: number; z: number }, dt: number): void {
    this.pintar([b.parte(0), b.parte(1), b.parte(2)], b.inteiro ? 1 : 0, dt);
    this.cadencia += b.andando * dt;
    const { x, z, foge } = b, t = this.tempo.value;
    const abre = b.ativo ? b.abre : Math.min(1, Math.max(0, (foge - 1.4) / 0.7));
    const sobe = Math.max(0, foge - 2.4);
    this.lona.scale.set(0.12 + abre * 0.88, 1.9 - abre * 0.9, 0.12 + abre * 0.88);
    this.guardaChuva.rotation.x = 0.55 * (1 - abre);
    this.guardaChuva.position.z = 0.5 - abre * 0.35;
    this.grupo.position.set(x + Math.sin(sobe * 0.8) * sobe * 0.2, sobe * sobe * 0.16, z);
    this.grupo.rotation.set(0, Math.atan2(x - jogador.x, z - jogador.z) + Math.sin(t * 0.4) * 0.05, Math.sin(sobe * 1.3) * 0.12 * Math.min(1, sobe));
    if (b.ativo) {
      this.grupo.position.set(x, b.y + (b.inteiro ? 0.12 + Math.sin(t * 1.4) * 0.1 : Math.abs(Math.sin(this.cadencia * 4)) * 0.07), z);
      this.grupo.rotation.set(0, b.giro, b.inteiro ? Math.sin(t * 1.1) * 0.07 : 0);
    }
    this.cabeca.rotation.z = Math.sin(t * 0.6) * 0.13;
  }
  protected mexer(): void {}
}

export const criarSeres = (): Record<NomeDoSer, Corpo> => ({ garca: new Garca(), caracol: new Caracol(), gato: new Gato(), mariposa: new Mariposa() });

/** Um obstinado: grampeador com braços de gravata, agarrado ao cordão (D-63). */
export class Teimoso extends Corpo {
  private boca: T.Group;
  private bracos: T.Group[] = [];
  constructor() {
    super();
    this.parte(0, this.dentro, 0, 0, 0, (f) => { f.de(METAL).caixa(0.2, 0.05, 0.76, 0x3a3f52, 0, -0.1, -0.02, { raio: 0.022 }).de(COURO).caixa(0.21, 0.03, 0.78, 0x23252e, 0, -0.13, -0.02, { raio: 0.012 }).de(METAL).caixa(0.13, 0.02, 0.2, 0xd8dce2, 0, -0.07, -0.28, { raio: 0.008 }).caixa(0.05, 0.012, 0.03, 0x8a94a2, 0, -0.056, -0.33).caixa(0.17, 0.13, 0.08, 0x3a3f52, 0, -0.03, 0.31, { raio: 0.02 }).cilindro(0.022, 0.022, 0.23, 0xd8dce2, 0, 0, 0.3, { giro: [0, 0, PI / 2] }); });
    this.boca = this.parte(0, this.dentro, 0, -0.03, 0.3, (f) => {
      f.de(LOUCA, 0.03).osso([0, 0.08, -0.02], [0, 0.085, -0.57], 0.09, 0.075, 0xd8423a).esfera(0.1, 0xd8423a, 0, 0.12, -0.12, { escala: [0.95, 0.75, 1.5] }).esfera(0.085, 0xd8423a, 0, 0.115, -0.5, { escala: [1.05, 0.8, 1.1] }).osso([-0.08, 0.215, -0.43], [-0.02, 0.18, -0.55], 0.024, 0.018, 0xa82a28, { k: 0.012 }).osso([0.08, 0.215, -0.43], [0.02, 0.18, -0.55], 0.024, 0.018, 0xa82a28, { k: 0.012 });
      f.de(METAL).caixa(0.12, 0.05, 0.66, 0xc8ced6, 0, 0.0, -0.32, { raio: 0.01 }).caixa(0.09, 0.02, 0.5, 0x8a94a2, 0, -0.022, -0.3, { raio: 0.004 });
      for (let i = 0; i < 5; i++) for (const d of [-1, 1]) f.caixa(0.01, 0.055, 0.012, 0xf4f4ee, d * (0.045 - (i % 2) * 0.008), -0.045, -0.62 + i * 0.045, { raio: 0.003 });
    });
    for (const d of [-1, 1]) {
      this.bracos.push(this.parte(1, this.dentro, d * 0.1, 0.02, 0.02, (f) => {
        const pts: [number, number, number][] = [[0, 0, 0], [d * 0.24, 0.13, 0.05], [d * 0.2, 0.36, 0.02], [d * 0.03, 0.4, 0]];
        f.de(TECIDO, 0.012).membro(pts, (t) => 0.03 + t * 0.016, (t) => (Math.floor(t * 14) % 3 === 0 ? 0xf2d24a : 0x5a3fa0), 28, { escala: [1, 1, 1] });
        f.esfera(0.05, 0x4a2f8a, d * 0.03, 0.4, 0, { escala: [0.9, 1, 0.9] }); for (const a of [-0.35, 0.05, 0.4]) f.osso([0, 0.41, -0.01], [-d * 0.1, 0.41 + a * 0.12, -0.03 - a * 0.03], 0.026, 0.012, 0x5a3fa0);
      }));
      this.olho(this.boca, d * 0.062, 0.175, -0.555, 0.03, 0xffffff);
    }
    this.parte(2, this.dentro, 0, -0.1, 0.3, (f) => { f.de(TECIDO, 0.014); for (const d of [-1, 1]) f.osso([d * 0.06, -0.02, 0], [d * 0.12, -0.23, 0.06], 0.022, 0.018, 0xf2d24a).esfera(0.036, 0x5a3fa0, d * 0.125, -0.245, 0.035, { escala: [0.9, 0.7, 1.5] }); });
  }
  /** `ponto` é o lugar do cordão em que ele se agarra. */
  agarrar(o: { existe: boolean; preso: boolean; solto: number; tempo: number; visto: number }, firme: boolean, ponto: T.Vector3, jogador: { x: number; z: number }, falando: boolean, dt: number): void {
    this.grupo.visible = o.existe && o.tempo > -1.2 && o.solto < 7;
    if (!this.grupo.visible) return;
    const cor = o.solto ? 1 : o.visto;
    this.pintar([cor, cor, cor], Math.min(1, o.solto), dt);
    const t = this.tempo.value, chega = Math.min(1, Math.max(0, o.tempo + 1.2) / 1.2);
    if (!o.solto) this.grupo.position.set(ponto.x, Math.max(0.38, ponto.y - 0.38) + (1 - chega) * 3, ponto.z);
    else {
      // solta, cai e vai embora pela beira da rua
      this.grupo.position.y = Math.max(0.22, this.grupo.position.y - dt * 2.2) + Math.abs(Math.sin(t * 9)) * 0.02;
      if (this.grupo.position.y < 0.4) this.grupo.position.x += dt * (this.grupo.position.x < 0 ? -1.1 : 1.1);
    }
    this.grupo.rotation.y = o.solto > 1 ? (this.grupo.position.x < 0 ? PI / 2 : -PI / 2) : Math.atan2(this.grupo.position.x - jogador.x, this.grupo.position.z - jogador.z);
    this.grupo.scale.setScalar((firme ? 1.35 : 0.85) * (1 - Math.max(0, o.solto - 5.5) / 1.6));
    this.boca.rotation.x = falando ? Math.abs(Math.sin(t * 11)) * 0.42 : 0.06 + Math.sin(t * 1.8) * 0.04;
    this.dentro.rotation.z = Math.sin(t * 2.1) * 0.12;
    this.bracos.forEach((b, i) => { b.rotation.x = Math.sin(t * 3 + i) * 0.06 + (o.solto ? 1 : 0); });
  }
  protected mexer(): void {}
}

/** O ouriço de louça: pratos nas costas e garfos no lugar dos espinhos. */
export class Ourico extends Corpo {
  private garfos: T.Group;
  private louca: T.Group;
  private frente: T.Group;
  private patas: T.Group[] = [];
  constructor() {
    super();
    const B = 0xc98a5a, K = 0xe8bc8c;
    this.louca = this.parte(0, this.dentro, 0, 0.36, 0.05, (f) => {
      // pratos em fila, como um casco: cada um com beira, fundo e pintura
      f.de(LOUCA); for (let i = 0; i < 9; i++) {
        const a = -1.15 + i * 0.29, r = 0.3 - abs(i - 4) * 0.022, giro: [number, number, number] = [a + PI / 2, 0, 0], c = [0xf6f1e4, 0x3aa0a8, 0xf0c850, 0xe8584f][i % 4]!, em = (h: number): [number, number, number] => [0, cos(a) * (0.13 + h), sin(a) * (0.33 + h * 0.4)];
        f.cilindro(r, r * 0.66, 0.04, c, ...em(0), { giro }).por(new T.TorusGeometry(r * 0.985, 0.011, 8, 40), i % 4 ? 0xfff6e4 : 0x3a6ad8, 0, cos(a) * 0.13 + 0.02 * cos(a + PI / 2) * -0, sin(a) * 0.33, { giro: [a, 0, 0] });
        f.por(new T.TorusGeometry(r * 0.6, 0.008, 6, 36), 0xffffff, ...em(0.012), { giro: [a, 0, 0] });
      }
      f.cilindro(0.09, 0.07, 0.15, 0x5a62d0, 0.05, 0.42, 0.1, { giro: [0.25, 0, -0.2] }).cilindro(0.077, 0.077, 0.02, 0x2f3478, 0.067, 0.49, 0.118, { giro: [0.25, 0, -0.2] }).por(new T.TorusGeometry(0.05, 0.015, 8, 16), 0x5a62d0, 0.15, 0.44, 0.1);
      f.de(METAL).osso([0.02, 0.44, 0.1], [-0.09, 0.66, 0.05], 0.008, 0.008, 0xd8dfe8).esfera(0.034, 0xd8dfe8, -0.1, 0.68, 0.045, { escala: [0.8, 1.3, 0.4] });
    });
    this.garfos = this.parte(1, this.dentro, 0, 0.36, 0.08, (f) => {
      f.de(METAL); for (let i = 0; i < 26; i++) {
        const v = 0.25 + (i % 4) * 0.36, h = (i * 2.399) % (PI * 2), n = new T.Vector3(sin(v) * cos(h), cos(v), sin(v) * sin(h));
        if (n.z < -0.75) continue;
        const q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), n), cor = i % 3 ? 0xd8dfe8 : 0xf0cf70, em = (y: number, x = 0): [number, number, number] => new T.Vector3(x, y, 0).applyQuaternion(q).add(n.clone().multiplyScalar(0.3)).toArray() as [number, number, number];
        f.osso(em(0), em(0.21), 0.013, 0.008, cor).osso(em(0.2), em(0.245), 0.009, 0.02, cor).osso(em(0.25, -0.027), em(0.25, 0.027), 0.01, 0.01, cor);
        for (const x of [-0.027, 0, 0.027]) f.osso(em(0.25, x), em(0.345, x * 0.92), 0.0065, 0.0028, cor);
      }
    });
    this.frente = this.parte(2, this.dentro, 0, 0.27, -0.3, (f) => {
      f.de(PELO, 0.04).esfera(0.2, B, 0, 0, 0.06, { escala: [1.02, 0.95, 1.05] }).osso([0, -0.02, -0.08], [0, -0.035, -0.34], 0.12, 0.03, K).esfera(0.09, K, 0.085, -0.055, -0.08, { k: 0.03 }).esfera(0.09, K, -0.085, -0.055, -0.08, { k: 0.03 });
      for (const d of [-1, 1]) f.esfera(0.068, B, d * 0.15, 0.13, 0.03, { escala: [1, 1.05, 0.55], k: 0.02 }).esfera(0.046, 0xe58ab0, d * 0.152, 0.13, -0.008, { escala: [1, 1.05, 0.6], tira: true, k: 0.01 }).osso([d * 0.05, 0.125, -0.115], [d * 0.12, 0.12, -0.075], 0.02, 0.012, 0xa86a40, { k: 0.014 }).osso([0, -0.075, -0.33], [d * 0.05, -0.07, -0.24], 0.007, 0.006, 0x5a2a20, { tira: true, k: 0.005 });
      // o topete, onde os garfos não chegam
      for (let i = 0; i < 5; i++) f.osso([(i - 2) * 0.045, 0.16, 0.0], [(i - 2) * 0.06, 0.235, 0.06], 0.026, 0.006, 0x9a5f38, { k: 0.012 });
      f.de(OLHO).esfera(0.04, 0x2a1820, 0, -0.022, -0.375, { escala: [1.1, 0.9, 0.9] });
    });
    for (const d of [-1, 1]) this.olho(this.frente, d * 0.085, 0.065, -0.135, 0.027);
    for (const [x, z] of [[-0.15, -0.2], [0.15, -0.2], [-0.15, 0.24], [0.15, 0.24]] as const) this.patas.push(this.parte(2, this.dentro, x, 0.14, z, (f) => { f.de(PELO, 0.02).osso([0, 0.05, 0], [0, -0.08, 0], 0.06, 0.042, B).esfera(0.055, K, 0, -0.105, -0.025, { escala: [1, 0.6, 1.3] }); for (const t of [-1, 0, 1]) f.esfera(0.02, K, t * 0.028, -0.112, -0.085 + abs(t) * 0.012, { k: 0.006 }); }));
    this.grupo.scale.setScalar(1.35);
  }
  mover(o: RegrasDoOurico, dt: number): void {
    this.pintar([o.parte(0), o.parte(1), o.parte(2)], o.entendido ? Math.min(1, o.desde) : 0, dt);
    this.cadencia += o.andando * dt;
    const t = this.tempo.value, k = o.fechado, a = Math.min(1, o.andando * 3);
    this.grupo.position.set(o.x + Math.sin(t * 61) * 0.018 * o.treme, 0, o.z);
    this.grupo.rotation.y = o.giro;
    this.frente.position.z = -0.3 + k * 0.28; this.frente.scale.setScalar(1 - k * 0.55);
    // o aviso: os garfos se abrem e tudo chacoalha
    this.garfos.scale.setScalar(1 + o.treme * 0.22 + k * 0.12 + Math.sin(t * 2) * 0.012);
    this.louca.rotation.z = Math.sin(t * 47) * 0.07 * o.treme;
    this.dentro.position.y = -k * 0.1 + Math.abs(Math.sin(this.cadencia * 16)) * 0.02 * a;
    this.patas.forEach((p, i) => { p.rotation.x = Math.sin(this.cadencia * 16 + (i % 3 ? PI : 0)) * 0.5 * a; p.scale.setScalar(1 - k * 0.8); });
    this.frente.rotation.x = Math.sin(t * 5) * 0.05 * (1 - k);
  }
  protected mexer(): void {}
}

/** A tartaruga: casco de vaso, cabeça de abajur e corpo de ímã (D-70). */
export class Tartaruga extends Corpo {
  private cabeca: T.Group;
  private patas: T.Group[] = [];
  private broto: T.Group;
  private seca: T.Group;
  private brilho = new T.PointLight(0xffc070, 0, 5, 1.6);
  private clarao = halo(0xffc070, 1.5, 0);
  constructor() {
    super();
    const casco = this.parte(0, this.dentro, 0, 0.3, 0, (f) => {
      f.de(PEDRA).cilindro(0.4, 0.55, 0.48, 0xc4623c, 0, 0.26, 0).cilindro(0.43, 0.41, 0.075, 0xd8764a, 0, 0.485, 0).cilindro(0.61, 0.63, 0.12, 0xd8764a, 0, 0.02, 0);
      // as placas de um casco, em relevo no barro
      f.de(COURO, 0.014); for (let n = 0; n < 2; n++) for (let i = 0; i < 8; i++) { const a = ((i + n * 0.5) / 8) * PI * 2, y = 0.16 + n * 0.2, r = 0.515 - (y - 0.02) * 0.31; f.esfera(0.13 - n * 0.02, n ? 0xd8764a : 0xb8532f, sin(a) * r, y, cos(a) * r, { escala: [1.15, 0.78, 0.28], giro: [-0.3, a, 0] }); }
      f.k0(0.006); for (let i = 0; i < 18; i++) { const a = (i / 18) * PI * 2 + 0.17; f.esfera(0.032, i % 2 ? 0xf0c890 : 0xfff0d0, sin(a) * 0.625, 0.025, cos(a) * 0.625); }
      f.de(PEDRA, 0.03).cilindro(0.37, 0.37, 0.05, 0x4a2e20, 0, 0.49, 0); for (let i = 0; i < 16; i++) f.esfera(0.045 + (i % 3) * 0.012, i % 4 ? 0x5a3a28 : 0x7a5a44, cos(i * 2.4) * 0.09 * Math.sqrt(i), 0.51, sin(i * 2.4) * 0.09 * Math.sqrt(i));
    });
    const folhas = (viva: boolean) => this.parte(0, casco, 0, 0.52, 0, (f) => {
      f.de(FOLHA, 0.008); for (let i = 0; i < (viva ? 17 : 6); i++) {
        const a = i * 2.4, r = viva ? 0.16 + (i % 3) * 0.1 : 0.24, h = viva ? 0.42 - (i % 3) * 0.08 : 0.1, cor = viva ? [0x4fae5c, 0x7ac86a, 0x3a9068][i % 3]! : 0x8a6a42, em = (t: number): [number, number, number] => [cos(a) * (0.05 + r * t), Math.max(-0.01, h * sin(t * 2.2) / 0.9), sin(a) * (0.05 + r * t)];
        for (let k = 0; k < 5; k++) f.osso(em(k / 5), em((k + 1) / 5), viva ? 0.014 + sin((k / 5) * PI) * 0.034 : 0.012, viva ? 0.014 + sin(((k + 1) / 5) * PI) * 0.034 : 0.01, cor);
      }
      // cada flor, com cinco pétalas
      if (viva) for (let i = 0; i < 3; i++) { const x = cos(i * 2.1) * 0.16, z = sin(i * 2.1) * 0.16, y = 0.5 + i * 0.03; f.de(FOLHA).osso([x * 0.4, 0, z * 0.4], [x, y, z], 0.012, 0.009, 0x3a9068); f.de(PELE, 0.01); for (let k = 0; k < 5; k++) f.esfera(0.042, i % 2 ? 0xffa0b0 : 0xf2708a, x + cos(k * 1.257) * 0.045, y, z + sin(k * 1.257) * 0.045, { escala: [1, 0.5, 1] }); f.esfera(0.026, 0xf2d24a, x, y + 0.018, z); }
    });
    this.seca = folhas(false); this.broto = folhas(true);
    this.cabeca = this.parte(1, this.dentro, 0, 0.42, -0.56, (f) => {
      f.de(METAL, 0.012).membro([[0, -0.06, 0.16], [0, 0.02, -0.12], [0, 0.2, -0.22], [0, 0.34, -0.22]], (t) => 0.062 - t * 0.016, (t) => (Math.floor(t * 16) % 2 ? 0xc8973a : 0xe0b45a), 24);
      f.de(PELE, 0.03).esfera(0.125, 0xfff0c8, 0, 0.42, -0.24, { escala: [1.02, 0.95, 1] }).esfera(0.06, 0xfff0c8, 0, 0.375, -0.335, { escala: [1.25, 0.72, 0.8] }); for (const d of [-1, 1]) f.esfera(0.035, 0xf0b088, d * 0.09, 0.375, -0.33, { tinge: true }).osso([0, 0.362, -0.385], [d * 0.05, 0.372, -0.36], 0.006, 0.005, 0x7a4a2a, { tira: true, k: 0.004 });
      f.de(TECIDO).por(new T.CylinderGeometry(0.15, 0.27, 0.24, 40, 4, true), 0xf2b04a, 0, 0.55, -0.24).por(new T.CylinderGeometry(0.146, 0.266, 0.24, 40, 4, true).scale(-1, 1, 1), 0xfff0c8, 0, 0.55, -0.24).cilindro(0.15, 0.15, 0.012, 0xf2b04a, 0, 0.67, -0.24);
      for (let i = 0; i < 20; i++) { const a = (i / 20) * PI * 2; f.osso([sin(a) * 0.152, 0.668, -0.24 + cos(a) * 0.152], [sin(a) * 0.272, 0.43, -0.24 + cos(a) * 0.272], 0.006, 0.006, 0xd8923a).esfera(0.017, 0xd8584a, sin(a) * 0.272, 0.41, -0.24 + cos(a) * 0.272, { escala: [1, 1.6, 1] }); }
      f.por(new T.TorusGeometry(0.272, 0.013, 8, 40), 0xd8584a, 0, 0.43, -0.24, { giro: [PI / 2, 0, 0] }).por(new T.TorusGeometry(0.151, 0.01, 8, 32), 0xd8584a, 0, 0.67, -0.24, { giro: [PI / 2, 0, 0] });
      f.de(METAL).capsula(0.006, 0.12, 0xf4f0e6, 0.15, 0.36, -0.3).esfera(0.018, 0xd8584a, 0.15, 0.28, -0.3).esfera(0.03, 0xe0b45a, 0, 0.695, -0.24);
    });
    for (const d of [-1, 1]) this.olho(this.cabeca, d * 0.055, 0.405, -0.35, 0.024);
    this.clarao.position.set(0, 0.45, -0.26); this.brilho.position.set(0, 0.5, -0.4);
    this.cabeca.add(this.clarao, this.brilho);
    this.parte(2, this.dentro, 0, 0.2, 0, (f) => { f.de(COURO, 0.03).cilindro(0.5, 0.44, 0.13, 0x58b86a, 0, 0, 0).osso([0, 0, 0.45], [0, -0.03, 0.72], 0.075, 0.012, 0x86d88a).esfera(0.13, 0x58b86a, 0, 0.0, -0.44, { escala: [1.1, 0.7, 1] }); f.de(METAL).cilindro(0.3, 0.3, 0.04, 0x2a2a34, 0, -0.085, 0); });
    for (const [x, z] of [[-0.42, -0.34], [0.42, -0.34], [-0.42, 0.34], [0.42, 0.34]] as const) this.patas.push(this.parte(2, this.dentro, x, 0.2, z, (f) => {
      const d = Math.sign(x); f.de(COURO, 0.025).osso([-d * 0.04, 0.03, 0], [d * 0.05, -0.1, 0], 0.095, 0.095, 0x86d88a).esfera(0.105, 0x86d88a, d * 0.07, -0.135, -0.02, { escala: [1, 0.55, 1.1] }); for (const t of [-1, 0, 1]) f.esfera(0.022, 0xf6f0de, d * 0.075 + t * 0.045, -0.15, -0.125 + abs(t) * 0.014, { k: 0.006 }); f.k0(0.006); for (let i = 0; i < 5; i++) f.esfera(0.026, 0x4fa060, d * (0.06 + (i % 2) * 0.05), 0.02 - i * 0.032, -0.07 + (i % 3) * 0.05, { escala: [1, 1, 1] });
      f.de(METAL).cilindro(0.085, 0.085, 0.025, 0x2a2a34, x * 0.2, -0.185, 0);
    }));
  }
  /** `respira`, de 0 a 1, é a luz que acende e apaga no ritmo de quem dorme. */
  mover(o: RegrasDaTartaruga, cuidado: ProgressoDaCasa, respira: number, dt: number, lugar?: { x: number; z: number; giro: number }): void {
    const p = [o.parte(0), o.parte(1), o.parte(2)];
    this.pintar(p, p[1]!, dt);
    const andando = lugar ? 0 : o.andando;
    this.cadencia += andando * dt;
    const t = this.tempo.value, k = o.fechado, { x, z, giro } = lugar ?? o, a = Math.min(1, andando * 3);
    this.grupo.position.set(x, 0, z);
    this.grupo.rotation.y = giro;
    this.broto.visible = !!cuidado.regou; this.seca.visible = !cuidado.regou;
    this.broto.scale.setScalar(o.inteiro ? 1 : 0.6);
    this.cabeca.position.set(0, 0.42 - k * 0.2 - (lugar ? 0.12 : 0), -0.56 + k * 0.42);
    this.cabeca.scale.setScalar(1 - k * 0.6);
    this.cabeca.rotation.set(Math.sin(t * 0.9) * 0.05 + (lugar ? 0.18 : 0), Math.sin(t * 0.5) * 0.18, 0);
    this.dentro.position.y = -k * 0.12 - (lugar ? 0.1 : 0) + Math.abs(Math.sin(this.cadencia * 7)) * 0.03 * a;
    this.dentro.rotation.z = Math.sin(this.cadencia * 7) * 0.05 * a;
    this.patas.forEach((q, i) => { q.rotation.x = Math.sin(this.cadencia * 7 + (i % 3 ? PI : 0)) * 0.6 * a; q.scale.setScalar(1 - k * 0.7); });
    // ninguém a apagou: a luz pisca. Apagada, ela descansa em um brilho baixo.
    const luz = p[1]! * (lugar ? 0.15 + respira * 0.85 : cuidado.apagou ? 0.4 : 0.8 + (Math.sin(t * 23) > 0.86 ? -0.5 : 0));
    this.clarao.material.opacity = luz * 0.6; this.brilho.intensity = luz * 4;
  }
  protected mexer(): void {}
}
