import * as T from 'three';
import type { NomeDoSer, Ser } from '../regras/rua';
import type { Bicho as Regras } from '../regras/terceira';
import type { Ourico as RegrasDoOurico, ProgressoDaCasa, Tartaruga as RegrasDaTartaruga } from '../regras/casa';
import { Formas, halo, materialDoSer, type Tinta } from './formas';

const PI = Math.PI;
type Monta = (f: Formas) => void;

/** Cada ser tem três partes, que ganham cor uma por vez. De frente para -z. */
export abstract class Corpo {
  readonly grupo = new T.Group();
  protected dentro = new T.Group();
  protected tempo = { value: 0 };
  protected tintas: Tinta[] = [{ value: 0 }, { value: 0 }, { value: 0 }];
  private materiais = this.tintas.map((t) => materialDoSer(t, this.tempo));
  private olhos: T.MeshBasicMaterial[] = [];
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
  /** Na sombra, só os olhos brilham. Entendidos, viram olhos comuns. */
  protected olho(pai: T.Object3D, x: number, y: number, z: number, r: number): void {
    const m = new T.MeshBasicMaterial({ color: 0xfff0c0 });
    const o = new T.Mesh(new T.SphereGeometry(r, 12, 10), m);
    o.position.set(x, y, z);
    const h = halo(0xffe2a0, r * 11, 0.4);
    h.position.set(x, y, z - r * 1.5);
    pai.add(o, h);
    this.olhos.push(m);
    this.brilhos.push(h);
  }
  protected pintar(cores: readonly number[], olhar: number, dt: number): void {
    this.tempo.value += dt;
    cores.forEach((c, i) => { this.tintas[i]!.value += (c - this.tintas[i]!.value) * (1 - Math.exp(-dt * 6)); });
    this.olhos.forEach((m) => m.color.set(0xfff0c0).lerp(new T.Color(0x140e10), olhar));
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
    const y = 1.75;
    this.parte(0, this.dentro, 0, y, 0, (f) => {
      f.cilindro(0.55, 0.55, 0.26, 0x7a3fb0, 0, 0, 0, { giro: [PI / 2, 0, 0] }).cilindro(0.47, 0.47, 0.03, 0xf8efd8, 0, 0, -0.14, { giro: [PI / 2, 0, 0] })
        .por(new T.TorusGeometry(0.51, 0.05, 10, 40), 0xb06ae0, 0, 0, -0.12);
      for (let i = 0; i < 12; i++) { const a = (i / 12) * PI * 2; f.caixa(0.03, i % 3 ? 0.05 : 0.1, 0.02, 0x3a2350, Math.sin(a) * 0.4, Math.cos(a) * 0.4, -0.16, { giro: [0, 0, -a] }); }
      // 18h02: de frente para -z, a direita de quem olha é -x
      f.caixa(0.045, 0.27, 0.02, 0x2a1838, 0, -0.12, -0.17).cilindro(0.04, 0.04, 0.05, 0xd8423a, 0, 0, -0.17, { giro: [PI / 2, 0, 0] });
      // penas da cauda, em leque
      for (let i = 0; i < 7; i++) f.capsula(0.055, 0.5, [0xe8584f, 0xf0a63c, 0xf2d24a, 0x58b86a, 0x3aa0c8, 0x5a62d0, 0xa35ac8][i]!, Math.sin((i - 3) * 0.36) * 0.62, 0.1 + Math.cos((i - 3) * 0.36) * 0.62, 0.2, { giro: [0.35, 0, -(i - 3) * 0.36], escala: [1, 1, 0.4] });
    });
    this.ponteiro = this.parte(0, this.dentro, 0, y, -0.175, (f) => { f.caixa(0.028, 0.38, 0.015, 0x2a1838, 0, 0.17, 0); });
    this.ponteiro.rotation.z = 0.2;
    for (const d of [-1, 1]) this.pernas.push(this.parte(1, this.dentro, d * 0.2, 1.3, 0, (f) => {
      for (let i = 0; i < 8; i++) f.cilindro(0.045, 0.045, 0.152, LISTRA[i % 2]!, 0, -0.07 - i * 0.15, 0);
      for (const a of [-0.5, 0, 0.5]) f.capsula(0.025, 0.2, 0xd8423a, Math.sin(a) * 0.12, -1.27, -Math.cos(a) * 0.12, { giro: [PI / 2, 0, a] });
    }));
    this.pescoco = this.parte(2, this.dentro, 0, y + 0.48, 0.02, (f) => {
      f.por(new T.TubeGeometry(new T.CatmullRomCurve3([[0, 0, 0], [0, 0.25, 0.16], [0, 0.5, 0.06], [0, 0.72, -0.12]].map((p) => new T.Vector3(...p as [number, number, number]))), 20, 0.075, 12), 0xe86a5a, 0, 0, 0)
        .esfera(0.17, 0x35a5a8, 0, 0.82, -0.18, { escala: [0.9, 0.95, 1.15] }).por(new T.ConeGeometry(0.06, 0.6, 14), 0xf0a63c, 0, 0.79, -0.62, { giro: [-PI / 2, 0, 0] });
      for (let i = 0; i < 3; i++) f.capsula(0.018, 0.26, 0x2a5a9a, 0, 0.95 - i * 0.05, 0.08 + i * 0.03, { giro: [1 + i * 0.25, 0, 0] });
    });
    for (const d of [-1, 1]) this.olho(this.pescoco, d * 0.125, 0.86, -0.27, 0.038);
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
      f.capsula(0.24, 1.3, 0xe58ab0, 0, 0.2, 0.05, { giro: [PI / 2, 0, 0], escala: [1.15, 1, 0.8] }).capsula(0.2, 0.42, 0xf0a2c0, 0, 0.5, -0.78, { giro: [0.35, 0, 0] }).esfera(0.23, 0xf0a2c0, 0, 0.8, -0.86);
      for (let i = 0; i < 9; i++) f.esfera(0.05, 0xf8d0a0, (i % 2 ? 1 : -1) * 0.25, 0.22, -0.55 + i * 0.16);
      f.capsula(0.012, 0.1, 0x8a3a5a, 0, 0.72, -1.075, { giro: [0, 0, PI / 2] });
    });
    for (const d of [-1, 1]) {
      const a = this.parte(0, this.dentro, d * 0.12, 0.95, -0.86, (f) => { f.capsula(0.035, 0.36, 0xf2c84a, 0, 0.2, 0).esfera(0.085, 0xfff4e0, 0, 0.46, 0); });
      a.rotation.z = -d * 0.28;
      this.olho(a, 0, 0.46, -0.07, 0.042);
      this.antenas.push(a);
    }
    this.concha = this.parte(2, this.dentro, 0, 0.88, 0.22, (f) => {
      f.caixa(1.05, 0.95, 1, 0xa8602f, 0, 0, 0, { raio: 0.2 }).caixa(1.09, 0.42, 1.05, 0xc87a3c, 0, 0.27, -0.02, { raio: 0.17 });
      for (const d of [-1, 1]) f.caixa(0.12, 0.72, 0.04, 0x5a3018, d * 0.27, 0.02, -0.54).caixa(0.17, 0.13, 0.05, 0xf0c850, d * 0.27, -0.03, -0.57);
      f.por(new T.TorusGeometry(0.16, 0.035, 8, 20, PI), 0x5a3018, 0, 0.5, 0);
      // a espiral da concha, nos lados da bolsa
      for (const d of [-1, 1]) for (let i = 0; i < 26; i++) { const a = i * 0.42, r = 0.04 + i * 0.0125; f.esfera(0.038, 0xf0c890, d * 0.535, Math.sin(a) * r - 0.02, Math.cos(a) * r); }
      // papéis que não couberam
      for (let i = 0; i < 9; i++) f.caixa(0.42, 0.56, 0.012, i % 3 ? 0xf6f0de : 0xbfe0e8, (i % 4) * 0.17 - 0.27, 0.6 + (i % 3) * 0.07, 0.2 - i * 0.045, { giro: [0.12 * (i % 3 - 1), 0.2 * (i % 2), 0.22 * ((i * 5) % 4 - 1.5)], raio: 0 });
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
    this.parte(0, this.dentro, 0, 0.62, 0, (f) => {
      f.esfera(0.38, 0x2f9c8c, 0, 0, 0, { escala: [1, 0.86, 1.12] }).cilindro(0.24, 0.28, 0.06, 0xf2d24a, 0, 0.29, 0.04).esfera(0.24, 0x2f9c8c, 0, 0.29, 0.04, { escala: [1, 0.4, 1] }).esfera(0.055, 0xd8423a, 0, 0.42, 0.04)
        .por(new T.TubeGeometry(new T.CatmullRomCurve3([[0.3, -0.05, 0], [0.52, 0.04, 0], [0.6, 0.26, 0], [0.7, 0.34, 0]].map((p) => new T.Vector3(...p as [number, number, number]))), 16, 0.06, 12), 0xf2d24a, 0, 0, 0)
        .por(new T.TorusGeometry(0.26, 0.035, 10, 24, PI), 0xd8423a, 0, 0.3, 0.04, { giro: [0, PI / 2, 0], escala: [1, 1.1, 1] });
      for (let i = 0; i < 10; i++) f.esfera(0.045, 0xf6f0de, Math.sin(i * 0.63) * 0.37, -0.03, Math.cos(i * 0.63) * 0.415, { escala: [1, 1, 1] });
    });
    for (const [x, z] of [[-0.2, -0.24], [0.2, -0.24], [-0.2, 0.26], [0.2, 0.26]] as const) this.patas.push(this.parte(1, this.dentro, x, 0.42, z, (f) => { f.capsula(0.065, 0.26, 0xf09a3c, 0, -0.17, 0).esfera(0.08, 0xfff0dc, 0, -0.35, -0.03, { escala: [1, 0.7, 1.25] }); }));
    this.rabo = this.parte(1, this.dentro, 0, 0.68, 0.4, (f) => {
      const curva = new T.CatmullRomCurve3([[0, 0, 0], [0, 0.1, 0.28], [0, 0.42, 0.36], [0, 0.72, 0.22]].map((p) => new T.Vector3(...p as [number, number, number])));
      for (let i = 0; i <= 22; i++) { const p = curva.getPoint(i / 22); f.esfera(0.062, i > 18 ? 0xfff0dc : Math.floor(i / 3) % 2 ? 0xc8662a : 0xf09a3c, p.x, p.y, p.z); }
    });
    this.cabeca = this.parte(2, this.dentro, 0, 0.98, -0.42, (f) => {
      f.esfera(0.25, 0xf09a3c, 0, 0, 0, { escala: [1.12, 0.94, 0.95] }).esfera(0.12, 0xfff0dc, 0, -0.08, -0.17, { escala: [1.25, 0.8, 0.8] }).esfera(0.028, 0xe5709a, 0, -0.035, -0.275);
      for (const d of [-1, 1]) {
        f.por(new T.ConeGeometry(0.105, 0.22, 14), 0xf09a3c, d * 0.165, 0.25, 0, { giro: [0, 0, -d * 0.28], escala: [1, 1, 0.55] }).por(new T.ConeGeometry(0.06, 0.14, 12), 0xf0a2c0, d * 0.165, 0.24, -0.035, { giro: [0, 0, -d * 0.28], escala: [1, 1, 0.5] });
        for (const a of [-1, 0, 1]) f.cilindro(0.005, 0.005, 0.26, 0xfff8ec, d * 0.27, -0.08 + a * 0.035, -0.2, { giro: [0, 0, PI / 2 + a * d * 0.16] });
      }
      for (let i = -1; i < 2; i++) f.capsula(0.016, 0.08, 0xc8662a, i * 0.06, 0.2, -0.13, { giro: [-0.75, 0, 0] });
    });
    for (const d of [-1, 1]) this.olho(this.cabeca, d * 0.1, 0.04, -0.215, 0.036);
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
      f.caixa(0.5, 0.98, 0.13, 0x2c6fd0, 0, 0, 0, { raio: 0.06 }).caixa(0.43, 0.83, 0.02, 0xa8f0e8, 0, 0.01, -0.066, { raio: 0.008 }).caixa(0.14, 0.025, 0.02, 0x16305a, 0, 0.455, -0.068, { raio: 0.004 });
      for (let i = 0; i < 3; i++) f.caixa(0.34, 0.1, 0.012, i ? 0xf7f4ea : 0xf26a5a, 0, -0.12 - i * 0.13, -0.08, { raio: 0.005 });
      f.cilindro(0.055, 0.055, 0.02, 0x101a30, 0.15, 0.35, 0.07, { giro: [PI / 2, 0, 0] });
    });
    for (const d of [-1, 1]) {
      this.olho(alto, d * 0.1, 0.2, -0.085, 0.045);
      for (const baixo of [false, true]) {
        const forma = new T.Shape();
        const e = baixo ? 0.72 : 1;
        forma.moveTo(0, 0);
        forma.bezierCurveTo(0.25 * e, 0.7 * e, 1 * e, 1 * e, 1.25 * e, 0.72 * e);
        forma.bezierCurveTo(1.35 * e, 0.35 * e, 0.9 * e, -0.1, 0, -0.12);
        const g = this.parte(1, alto, d * 0.22, baixo ? -0.12 : 0.16, 0.05, (f) => {
          const lado = (cor: number, k: number, z: number) => f.por(new T.ExtrudeGeometry(forma, { depth: 0.012, bevelEnabled: false, curveSegments: 14 }), cor, 0.03 * (1 - k), 0.05 * (1 - k), z, { escala: [k, k, 1] });
          lado(baixo ? 0xf0a63c : 0xe0508a, 1, 0); lado(baixo ? 0xf6d27a : 0x8a4fd0, 0.8, -0.008); lado(baixo ? 0xe0508a : 0xf2a0c8, 0.5, -0.016);
          for (const z of [-0.03, 0.02]) f.cilindro(0.14 * e, 0.14 * e, 0.012, 0xf8efd8, 0.78 * e, 0.5 * e, z, { giro: [PI / 2, 0, 0] }).cilindro(0.075 * e, 0.075 * e, 0.016, 0x1c2a5a, 0.78 * e, 0.5 * e, z, { giro: [PI / 2, 0, 0] });
        });
        // a asa da esquerda é a da direita, virada
        if (baixo) g.rotation.z = d > 0 ? -1.15 : 0;
        this.asas.push({ g, d, baixo });
      }
    }
    for (let i = 0; i < 6; i++) {
      const d = i % 2 ? 1 : -1;
      this.fios.push(this.parte(2, alto, d * (0.08 + Math.floor(i / 2) * 0.07), -0.46, 0, (f) => {
        f.por(new T.TubeGeometry(new T.CatmullRomCurve3([[0, 0, 0], [d * 0.1, -0.2, -0.04], [d * 0.03, -0.42, 0.04], [d * 0.09, -0.62, 0]].map((p) => new T.Vector3(...p as [number, number, number]))), 14, 0.014, 6), 0xf4f4ee, 0, 0, 0).caixa(0.05, 0.09, 0.03, 0x4fd08a, d * 0.09, -0.66, 0).caixa(0.026, 0.05, 0.014, 0xd8dce2, d * 0.09, -0.72, 0);
      }));
    }
    for (const d of [-1, 1]) this.parte(2, alto, d * 0.12, 0.48, 0, (f) => { f.por(new T.TubeGeometry(new T.CatmullRomCurve3([[0, 0, 0], [d * 0.06, 0.22, -0.04], [d * 0.26, 0.38, -0.1]].map((p) => new T.Vector3(...p as [number, number, number]))), 12, 0.014, 6), 0xf4f4ee, 0, 0, 0).esfera(0.04, 0x4fd08a, d * 0.26, 0.38, -0.1); });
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
    this.parte(0, this.dentro, 0, 0, 0, (f) => {
      f.capsula(0.3, 0.62, 0xe08a3c, 0, 0.92, 0, { giro: [PI / 2, 0, 0] });
      for (const [x, z] of [[-0.17, -0.34], [0.17, -0.34], [-0.17, 0.36], [0.17, 0.36]] as const) f.capsula(0.075, 0.55, 0xe08a3c, x, 0.4, z).esfera(0.1, 0xfff0dc, x, 0.08, z - 0.03, { escala: [1, 0.7, 1.2] });
    });
    this.cabeca = this.parte(1, this.dentro, 0, 1.42, -0.52, (f) => {
      f.capsula(0.13, 0.2, 0xe08a3c, 0, -0.27, 0.12, { giro: [0.6, 0, 0] }).esfera(0.29, 0x7a4fc0, 0, 0, 0).esfera(0.2, 0xf6e2cc, 0, 0.04, -0.14, { escala: [1.1, 0.85, 0.8] }).esfera(0.17, 0xf6e2cc, 0, -0.12, -0.2, { escala: [1.2, 0.75, 0.9] });
      for (const d of [-1, 1]) f.esfera(0.12, 0xf0a2c0, d * 0.31, 0.02, 0, { escala: [0.5, 1, 1] }).esfera(0.014, 0x3a2020, d * 0.03, -0.09, -0.35);
    });
    for (const d of [-1, 1]) this.olho(this.cabeca, d * 0.085, 0.07, -0.28, 0.04);
    this.guardaChuva = new T.Group();
    this.guardaChuva.position.set(0, 1.05, 0.5);
    this.dentro.add(this.guardaChuva);
    this.parte(2, this.guardaChuva, 0, 0, 0, (f) => { f.cilindro(0.022, 0.022, 1.5, 0x2f5fd0, 0, 0.75, 0); });
    this.lona = this.parte(2, this.guardaChuva, 0, 1.5, 0, (f) => { f.por(new T.SphereGeometry(0.95, 16, 8, 0, PI * 2, 0, PI * 0.36), 0xd8326a, 0, -0.95, 0); });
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
    this.parte(0, this.dentro, 0, 0, 0, (f) => { f.caixa(0.2, 0.07, 0.74, 0x3a3f52, 0, -0.09, -0.02, { raio: 0.03 }).caixa(0.13, 0.025, 0.2, 0xd8dce2, 0, -0.045, -0.28); });
    this.boca = this.parte(0, this.dentro, 0, -0.03, 0.3, (f) => {
      f.caixa(0.19, 0.15, 0.7, 0xd8423a, 0, 0.09, -0.32, { raio: 0.06 }).caixa(0.12, 0.03, 0.66, 0xd8dce2, 0, 0.005, -0.32);
      for (let i = 0; i < 4; i++) f.caixa(0.1 - (i % 2) * 0.02, 0.05, 0.012, 0xf4f4ee, 0, -0.025, -0.6 + i * 0.05);
    });
    for (const d of [-1, 1]) {
      this.bracos.push(this.parte(1, this.dentro, d * 0.1, 0.02, 0.02, (f) => {
        const pts = [[0, 0, 0], [d * 0.24, 0.13, 0.05], [d * 0.2, 0.36, 0.02], [d * 0.03, 0.4, 0]].map((p) => new T.Vector3(...p as [number, number, number]));
        const c = new T.CatmullRomCurve3(pts);
        for (let i = 0; i <= 16; i++) { const p = c.getPoint(i / 16); f.esfera(0.042, Math.floor(i / 2) % 2 ? 0xf2d24a : 0x5a3fa0, p.x, p.y, p.z, { escala: [1, 1, 0.55] }); }
        f.por(new T.ConeGeometry(0.075, 0.17, 4), 0x5a3fa0, 0, 0.41, -0.02, { giro: [0, 0, d * PI / 2], escala: [1, 1, 0.4] });
      }));
      this.olho(this.boca, d * 0.07, 0.19, -0.53, 0.032);
    }
    this.parte(2, this.dentro, 0, -0.1, 0.3, (f) => { for (const d of [-1, 1]) f.capsula(0.02, 0.2, 0xf2d24a, d * 0.09, -0.14, 0, { giro: [0.5, 0, d * 0.3] }); });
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
    this.louca = this.parte(0, this.dentro, 0, 0.36, 0.05, (f) => {
      // pratos em fila, como um casco
      for (let i = 0; i < 9; i++) { const a = -1.15 + i * 0.29, r = 0.3 - Math.abs(i - 4) * 0.022; f.cilindro(r, r * 0.72, 0.045, [0xf6f1e4, 0x3aa0a8, 0xf0c850, 0xe8584f][i % 4]!, 0, Math.cos(a) * 0.13, Math.sin(a) * 0.33, { giro: [a + PI / 2, 0, 0] }).cilindro(r * 0.6, r * 0.6, 0.05, 0xffffff, 0, Math.cos(a) * 0.13, Math.sin(a) * 0.33, { giro: [a + PI / 2, 0, 0] }); }
      f.cilindro(0.09, 0.07, 0.15, 0x5a62d0, 0.05, 0.42, 0.1, { giro: [0.25, 0, -0.2] }).por(new T.TorusGeometry(0.05, 0.015, 8, 16), 0x5a62d0, 0.15, 0.44, 0.1);
    });
    this.garfos = this.parte(1, this.dentro, 0, 0.36, 0.08, (f) => {
      for (let i = 0; i < 26; i++) {
        const v = 0.25 + (i % 4) * 0.36, h = (i * 2.399) % (PI * 2), n = new T.Vector3(Math.sin(v) * Math.cos(h), Math.cos(v), Math.sin(v) * Math.sin(h));
        if (n.z < -0.75) continue;
        const q = new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), n));
        const em = (y: number, x = 0) => new T.Vector3(x, y, 0).applyEuler(q).add(n.clone().multiplyScalar(0.3));
        const giro: [number, number, number] = [q.x, q.y, q.z], cor = i % 3 ? 0xd8dfe8 : 0xf0cf70;
        const c = em(0.12); f.cilindro(0.01, 0.014, 0.24, cor, c.x, c.y, c.z, { giro });
        const p = em(0.25); f.caixa(0.062, 0.03, 0.014, cor, p.x, p.y, p.z, { giro, raio: 0 });
        for (const x of [-0.024, 0, 0.024]) { const w = em(0.3, x); f.cilindro(0.004, 0.006, 0.09, cor, w.x, w.y, w.z, { giro }); }
      }
    });
    this.frente = this.parte(2, this.dentro, 0, 0.27, -0.3, (f) => { f.esfera(0.21, 0xc98a5a, 0, 0, 0.05, { escala: [1, 0.95, 1.05] }).por(new T.ConeGeometry(0.12, 0.28, 16), 0xe0ab78, 0, -0.03, -0.24, { giro: [-PI / 2, 0, 0] }).esfera(0.042, 0x3a2430, 0, -0.02, -0.39); for (const d of [-1, 1]) f.esfera(0.065, 0xe58ab0, d * 0.15, 0.14, 0.02, { escala: [1, 1, 0.5] }); });
    for (const d of [-1, 1]) this.olho(this.frente, d * 0.085, 0.055, -0.15, 0.03);
    for (const [x, z] of [[-0.15, -0.2], [0.15, -0.2], [-0.15, 0.24], [0.15, 0.24]] as const) this.patas.push(this.parte(2, this.dentro, x, 0.14, z, (f) => { f.capsula(0.045, 0.08, 0xc98a5a, 0, -0.05, 0).esfera(0.055, 0xe0ab78, 0, -0.1, -0.03, { escala: [1, 0.6, 1.3] }); }));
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
      f.cilindro(0.4, 0.56, 0.5, 0xc4623c, 0, 0.25, 0).cilindro(0.62, 0.62, 0.13, 0xd8764a, 0, 0.02, 0).cilindro(0.36, 0.36, 0.05, 0x5a3a28, 0, 0.5, 0);
      // rachaduras, que lembram as placas de um casco
      for (let i = 0; i < 8; i++) { const a = (i / 8) * PI * 2; f.capsula(0.012, 0.36, 0x7a3520, Math.sin(a) * 0.49, 0.26, Math.cos(a) * 0.49, { giro: [-0.31 * Math.cos(a), 0, 0.31 * Math.sin(a)] }); }
      for (let i = 0; i < 12; i++) { const a = (i / 12) * PI * 2 + 0.26; f.esfera(0.035, 0xf0c890, Math.sin(a) * 0.625, 0.02, Math.cos(a) * 0.625); }
    });
    const folhas = (viva: boolean) => this.parte(0, casco, 0, 0.52, 0, (f) => { for (let i = 0; i < (viva ? 15 : 5); i++) { const a = i * 2.4, abre = viva ? 0.25 + (i % 3) * 0.3 : 1; f.capsula(viva ? 0.055 : 0.016, viva ? 0.3 : 0.2, viva ? [0x4fae5c, 0x7ac86a, 0x3a9068][i % 3]! : 0x8a6a42, Math.cos(a) * 0.17, viva ? 0.17 : 0.07, Math.sin(a) * 0.17, { giro: [Math.sin(a) * abre, 0, -Math.cos(a) * abre], escala: [1, 1, 0.4] }); } if (viva) for (let i = 0; i < 3; i++) f.esfera(0.06, 0xf2708a, Math.cos(i * 2.1) * 0.16, 0.42, Math.sin(i * 2.1) * 0.16); });
    this.seca = folhas(false); this.broto = folhas(true);
    this.cabeca = this.parte(1, this.dentro, 0, 0.42, -0.56, (f) => {
      const p = [[0, -0.06, 0.12], [0, 0.02, -0.12], [0, 0.2, -0.22], [0, 0.36, -0.22]].map((v) => new T.Vector3(...v as [number, number, number]));
      f.por(new T.TubeGeometry(new T.CatmullRomCurve3(p), 16, 0.05, 10), 0xc8973a, 0, 0, 0).esfera(0.13, 0xfff0c8, 0, 0.42, -0.24);
      f.por(new T.CylinderGeometry(0.15, 0.27, 0.24, 24, 1, true), 0xf2b04a, 0, 0.55, -0.24).por(new T.CylinderGeometry(0.146, 0.266, 0.24, 24, 1, true).scale(-1, 1, 1), 0xfff0c8, 0, 0.55, -0.24).por(new T.TorusGeometry(0.27, 0.014, 8, 28), 0xd8584a, 0, 0.43, -0.24, { giro: [PI / 2, 0, 0] }).cilindro(0.15, 0.15, 0.012, 0xf2b04a, 0, 0.67, -0.24);
      f.capsula(0.006, 0.12, 0xf4f0e6, 0.15, 0.36, -0.3).esfera(0.018, 0xd8584a, 0.15, 0.28, -0.3);
    });
    for (const d of [-1, 1]) this.olho(this.cabeca, d * 0.055, 0.4, -0.355, 0.026);
    this.clarao.position.set(0, 0.45, -0.26); this.brilho.position.set(0, 0.5, -0.4);
    this.cabeca.add(this.clarao, this.brilho);
    this.parte(2, this.dentro, 0, 0.2, 0, (f) => { f.cilindro(0.5, 0.46, 0.14, 0x58b86a, 0, 0, 0).cilindro(0.3, 0.3, 0.04, 0x2a2a34, 0, -0.09, 0).por(new T.ConeGeometry(0.06, 0.22, 10), 0x86d88a, 0, 0, 0.6, { giro: [PI / 2, 0, 0] }); });
    for (const [x, z] of [[-0.42, -0.34], [0.42, -0.34], [-0.42, 0.34], [0.42, 0.34]] as const) this.patas.push(this.parte(2, this.dentro, x, 0.2, z, (f) => { f.capsula(0.1, 0.1, 0x86d88a, x * 0.12, -0.08, 0, { giro: [0, 0, x * 0.6] }).cilindro(0.085, 0.085, 0.03, 0x2a2a34, x * 0.2, -0.18, 0); }));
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
