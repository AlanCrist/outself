import * as T from 'three';
import type { Importante, NomeSimples, Simples } from '../regras/plano';
import { halo, type Formas } from './formas';
import { Corpo } from './seres';

const PI = Math.PI;
type Trio = [number, number, number];
const v = (p: Trio) => new T.Vector3(...p);
const tubo = (f: Formas, pontos: Trio[], raio: number, cor: number, passos = 16) => f.por(new T.TubeGeometry(new T.CatmullRomCurve3(pontos.map(v)), passos, raio, 10), cor, 0, 0, 0);
const cone = (f: Formas, r: number, a: number, cor: number, x: number, y: number, z: number, giro: Trio = [0, 0, 0], escala: Trio = [1, 1, 1]) => f.por(new T.ConeGeometry(r, a, 14), cor, x, y, z, { giro, escala });

/** Os seres das noites 5 a 9. A ordem das partes é a do texto: a cor chega na parte que se acabou de reconhecer. */
export abstract class Criatura extends Corpo {
  seguir(s: Simples, dt: number): void {
    this.pintar([s.parte(0), s.parte(1), s.parte(2)], s.entendido ? Math.min(1, s.desde) : 0, dt);
    this.cadencia += s.andando * dt;
    this.grupo.position.set(s.x + Math.sin(this.tempo.value * 61) * 0.018 * s.treme, s.y, s.z);
    this.grupo.rotation.y = s.giro;
    this.viver(s, this.tempo.value, Math.min(1, s.andando));
  }
  protected abstract viver(s: Simples, t: number, a: number): void;
  protected mexer(): void {}
}

/** Travesseiro, pantufas e urso. */
class Urso extends Criatura {
  private cabeca: T.Group;
  private patas: T.Group[] = [];
  constructor() {
    super();
    this.parte(0, this.dentro, 0, 0.78, 0.1, (f) => {
      f.caixa(1.15, 1.2, 0.72, 0x8a9ad8, 0, 0, 0, { raio: 0.32 }).caixa(0.8, 0.72, 0.1, 0xc8d0f4, 0, -0.02, -0.34, { raio: 0.05 });
      for (let i = 0; i < 5; i++) f.caixa(0.04, 1, 0.74, 0xf4f0ff, -0.42 + i * 0.21, 0, 0.01, { raio: 0.02 });
      for (const [x, y] of [[-0.55, 0.56], [0.55, 0.56], [-0.55, -0.56], [0.55, -0.56]] as const) cone(f, 0.1, 0.2, 0xf4f0ff, x, y, 0, [0, 0, Math.atan2(-x, y)]);
    });
    this.cabeca = this.parte(2, this.dentro, 0, 1.6, -0.12, (f) => {
      f.esfera(0.4, 0xa8703f, 0, 0, 0, { escala: [1.08, 0.92, 0.95] }).esfera(0.2, 0xe8c090, 0, -0.1, -0.32, { escala: [1.15, 0.85, 0.9] }).esfera(0.065, 0x3a2420, 0, -0.02, -0.5, { escala: [1.3, 0.9, 0.8] });
      for (const d of [-1, 1]) f.esfera(0.09, 0xe8a088, d * 0.26, -0.1, -0.29, { escala: [1, 0.8, 0.5] });
    });
    // orelhas de pantufa, com a sola para trás
    for (const d of [-1, 1]) this.parte(1, this.cabeca, d * 0.3, 0.3, 0, (f) => f.capsula(0.13, 0.2, 0xd8584a, 0, 0.1, 0, { giro: [0, 0, -d * 0.35], escala: [1, 1, 0.7] }).esfera(0.1, 0xf8e8d8, 0.02 * d, 0.03, -0.07, { escala: [1, 0.9, 0.6] }).capsula(0.12, 0.2, 0x8a3a34, d * 0.02, 0.1, 0.06, { giro: [0, 0, -d * 0.35], escala: [1, 1, 0.3] }));
    for (const d of [-1, 1]) this.olho(this.cabeca, d * 0.15, 0.09, -0.36, 0.036);
    for (const [x, z, y] of [[-0.52, -0.2, 0.85], [0.52, -0.2, 0.85], [-0.3, -0.12, 0.2], [0.3, -0.12, 0.2]] as const) this.patas.push(this.parte(2, this.dentro, x, y, z, (f) => { f.capsula(0.14, 0.22, 0xa8703f, 0, -0.08, -0.05, { giro: [0.5, 0, x * 0.4] }).esfera(0.09, 0xe8c090, 0, -0.18, -0.16, { escala: [1, 0.9, 0.6] }); }));
  }
  protected viver(s: Simples, t: number, a: number): void {
    const k = s.fechado, ar = Math.sin(t * 1.1);
    this.dentro.scale.set(1 + k * 0.12 + ar * 0.015, 1 - k * 0.38 + ar * 0.03, 1 + k * 0.1);
    this.cabeca.position.set(0, 1.6 - k * 0.3, -0.12 + k * 0.1);
    this.cabeca.rotation.set(0.06 + k * 0.5 + (s.entendido ? 0.12 : 0), 0, Math.sin(t * 0.6) * 0.09);
    this.dentro.rotation.z = Math.sin(this.cadencia * 4) * 0.08 * a;
    this.patas.forEach((p, i) => { p.rotation.x = Math.sin(this.cadencia * 5 + i * PI) * 0.4 * a - k * 0.5; });
  }
}

/** Barco de papel, tênis e pato. */
class Pato extends Criatura {
  private pes: T.Group[] = [];
  private cabeca: T.Group;
  constructor() {
    super();
    this.parte(0, this.dentro, 0, 0.55, 0, (f) => {
      // um casco de papel dobrado: dois triângulos inclinados e a vela no meio
      const lado = new T.Shape().moveTo(-0.85, 0.32).lineTo(0.85, 0.32).lineTo(0.42, -0.22).lineTo(-0.42, -0.22);
      for (const d of [-1, 1]) f.por(new T.ExtrudeGeometry(lado, { depth: 0.02, bevelEnabled: false }).rotateY(PI / 2), d > 0 ? 0x6ab8e8 : 0x4aa0d8, d * 0.2 - 0.01, 0, 0, { giro: [0, 0, -d * 0.42] });
      f.por(new T.ConeGeometry(0.42, 0.72, 4), 0xf4f0e4, 0, 0.45, 0.05, { escala: [0.42, 1, 1.05], giro: [0, 0, 0] }).caixa(0.3, 0.03, 0.9, 0x3a88c0, 0, -0.2, 0);
      for (let i = 0; i < 5; i++) f.caixa(0.012, 0.03, 0.5 - (i % 2) * 0.14, [0xe8584f, 0x58b86a, 0x4a4a5a][i % 3]!, 0.36, 0.2 - i * 0.07, 0.02, { giro: [0, 0, -0.42], raio: 0 });
    });
    for (const d of [-1, 1]) this.pes.push(this.parte(1, this.dentro, d * 0.17, 0.3, 0, (f) => { f.cilindro(0.03, 0.03, 0.22, 0xf0883c, 0, -0.08, 0).caixa(0.17, 0.11, 0.36, 0xd8423a, 0, -0.2, -0.05, { raio: 0.05 }).caixa(0.18, 0.045, 0.39, 0xf8f4ea, 0, -0.27, -0.05, { raio: 0.02 }).esfera(0.075, 0xf8f4ea, 0, -0.21, -0.2, { escala: [1, 0.7, 0.8] }); for (let i = 0; i < 3; i++) f.caixa(0.11, 0.012, 0.016, 0xffffff, 0, -0.14, -0.1 + i * 0.045, { raio: 0 }); }));
    this.cabeca = this.parte(2, this.dentro, 0, 0.82, -0.6, (f) => {
      tubo(f, [[0, -0.15, 0.2], [0, 0.05, 0.02], [0, 0.26, 0]], 0.09, 0xf2d24a);
      f.esfera(0.22, 0xf2d24a, 0, 0.4, -0.03).caixa(0.2, 0.045, 0.28, 0xf0883c, 0, 0.37, -0.32, { raio: 0.02 }).caixa(0.17, 0.035, 0.22, 0xd86a2a, 0, 0.325, -0.29, { raio: 0.015 });
      for (let i = 0; i < 3; i++) f.capsula(0.018, 0.12, 0xf2d24a, (i - 1) * 0.04, 0.64, 0.02, { giro: [0.3, 0, -(i - 1) * 0.4] });
    });
    for (const d of [-1, 1]) this.olho(this.cabeca, d * 0.115, 0.46, -0.205, 0.032);
  }
  protected viver(s: Simples, t: number, a: number): void {
    this.pes.forEach((p, i) => { p.rotation.x = Math.sin(this.cadencia * 7 + i * PI) * 0.6 * a; });
    this.dentro.rotation.set(Math.sin(t * 1.3) * 0.03, 0, Math.sin(this.cadencia * 7) * 0.09 * a + Math.sin(t * 0.9) * 0.04);
    this.dentro.position.y = Math.abs(Math.sin(this.cadencia * 7)) * 0.05 * a;
    this.cabeca.rotation.y = s.entendido ? Math.sin(t * 0.5) * 0.4 : Math.sin(t * 0.8) * 0.2;
  }
}

/** Chaleira de visita, cachecol e raposa. */
class Raposa extends Criatura {
  private cabeca: T.Group;
  private rabo: T.Group;
  private patas: T.Group[] = [];
  private tampa: T.Group;
  private vapor = [0, 1, 2, 3].map(() => halo(0xe8dcc8, 0.3, 0.2));
  constructor() {
    super();
    this.parte(0, this.dentro, 0, 0.66, 0.1, (f) => {
      f.esfera(0.4, 0xf0e8d8, 0, 0, 0, { escala: [0.95, 0.88, 1.1] }).cilindro(0.26, 0.3, 0.05, 0x5a8ad0, 0, 0.29, 0);
      for (let i = 0; i < 12; i++) f.esfera(0.05, i % 2 ? 0x5a8ad0 : 0xd8584a, Math.sin(i * 0.52) * 0.385, -0.02 + (i % 2) * 0.07, Math.cos(i * 0.52) * 0.44, { escala: [1, 1, 1] });
      // o esmalte lascado
      for (const [x, y, z] of [[0.33, -0.14, 0.16], [-0.3, -0.18, -0.2]] as const) f.esfera(0.06, 0x3a3a44, x, y, z, { escala: [0.8, 0.6, 1] });
      f.por(new T.TorusGeometry(0.28, 0.03, 10, 24, PI), 0x3a3a44, 0, 0.3, 0, { giro: [0, PI / 2, 0], escala: [1, 1.15, 1] });
      tubo(f, [[0.32, -0.02, 0], [0.52, 0.06, 0], [0.62, 0.26, 0]], 0.055, 0xf0e8d8);
    });
    this.tampa = this.parte(0, this.dentro, 0, 0.97, 0.1, (f) => f.esfera(0.24, 0xf0e8d8, 0, 0, 0, { escala: [1, 0.35, 1] }).esfera(0.05, 0xd8584a, 0, 0.1, 0));
    this.parte(1, this.dentro, 0, 0.98, -0.32, (f) => {
      f.por(new T.TorusGeometry(0.19, 0.075, 10, 26), 0x58b86a, 0, 0, 0, { giro: [PI / 2 - 0.25, 0, 0] });
      for (let i = 0; i < 6; i++) f.caixa(0.13, 0.1, 0.05, i % 2 ? 0xf4ead8 : 0x58b86a, 0.13, -0.12 - i * 0.09, -0.12 + i * 0.012, { giro: [0, 0, 0.1] });
    });
    this.cabeca = this.parte(2, this.dentro, 0, 1.22, -0.42, (f) => {
      f.esfera(0.22, 0xe8743a, 0, 0, 0, { escala: [1.15, 0.92, 1] });
      cone(f, 0.13, 0.34, 0xe8743a, 0, -0.05, -0.27, [-PI / 2, 0, 0]);
      f.esfera(0.1, 0xfff0dc, 0, -0.1, -0.16, { escala: [1.5, 0.7, 1.2] }).esfera(0.035, 0x2a1a1a, 0, -0.045, -0.44);
      for (const d of [-1, 1]) { cone(f, 0.1, 0.28, 0xe8743a, d * 0.16, 0.25, 0.02, [0, 0, -d * 0.22], [1, 1, 0.55]); cone(f, 0.055, 0.17, 0x3a2430, d * 0.16, 0.24, -0.025, [0, 0, -d * 0.22], [1, 1, 0.4]); }
    });
    for (const d of [-1, 1]) this.olho(this.cabeca, d * 0.1, 0.05, -0.19, 0.03);
    this.rabo = this.parte(2, this.dentro, 0, 0.62, 0.5, (f) => { for (let i = 0; i < 9; i++) f.esfera(0.07 + Math.sin((i / 8) * PI) * 0.1, i > 6 ? 0xfff0dc : 0xe8743a, 0, i * 0.05 + i * i * 0.004, i * 0.09); });
    for (const [x, z] of [[-0.2, -0.18], [0.2, -0.18], [-0.2, 0.36], [0.2, 0.36]] as const) this.patas.push(this.parte(2, this.dentro, x, 0.42, z, (f) => { f.capsula(0.055, 0.22, 0xe8743a, 0, -0.14, 0).esfera(0.07, 0x3a2430, 0, -0.33, -0.02, { escala: [1, 0.8, 1.2] }); }));
    this.dentro.add(...this.vapor);
  }
  protected viver(s: Simples, t: number, a: number): void {
    this.patas.forEach((p, i) => { p.rotation.x = Math.sin(this.cadencia * 7 + (i % 3 ? PI : 0)) * 0.55 * a; });
    this.rabo.rotation.set(0.1, Math.sin(t * (s.entendido ? 4 : 1.6)) * 0.4, 0);
    this.cabeca.rotation.set(Math.sin(t * 0.8) * 0.05, 0, Math.sin(t * 0.7) * 0.16);
    // o riso é a tampa batendo
    this.tampa.position.y = 0.97 + Math.max(0, Math.sin(t * 13)) * 0.035 * (Math.sin(t * 0.9) > 0.2 ? 1 : 0);
    this.vapor.forEach((h, i) => { const k = (t * 0.4 + i / 4) % 1; h.position.set(0.62, 0.95 + k * 0.6, 0.1); h.scale.setScalar(0.12 + k * 0.34); h.material.opacity = 0.18 * Math.sin(k * PI); });
  }
}

/** Planilhas, caneta e corvo. */
class Corvo extends Criatura {
  private asas: T.Group[] = [];
  private cabeca: T.Group;
  constructor() {
    super();
    const alto = this.dentro;
    for (const d of [-1, 1]) this.asas.push(this.parte(0, alto, d * 0.16, 0.12, 0.04, (f) => {
      for (let n = 0; n < 3; n++) {
        f.caixa(0.44, 0.012, 0.6 - n * 0.09, [0xf0f0e4, 0xd8ecdc, 0xf0f0e4][n]!, d * (0.24 + n * 0.4), 0.02 * n, n * 0.06, { raio: 0 });
        for (let i = 0; i < 5; i++) f.caixa(0.42, 0.016, 0.012, 0x3a8a6a, d * (0.24 + n * 0.4), 0.02 * n, n * 0.06 - 0.22 + i * 0.1, { raio: 0 });
        for (let i = 0; i < 4; i++) f.caixa(0.01, 0.017, 0.5 - n * 0.09, 0x7ab89a, d * (0.09 + n * 0.4 + i * 0.1), 0.02 * n, n * 0.06, { raio: 0 });
        for (let i = 0; i < 3; i++) f.caixa(0.07, 0.018, 0.05, i ? 0x3a4a7a : 0xd8423a, d * (0.14 + n * 0.4 + i * 0.1), 0.021 * n, n * 0.06 - 0.17 + ((i * 2 + n) % 4) * 0.1, { raio: 0 });
      }
    }));
    this.parte(2, alto, 0, 0, 0, (f) => { f.capsula(0.17, 0.34, 0x2a2c44, 0, 0, 0.05, { giro: [PI / 2 - 0.3, 0, 0] }); for (let i = 0; i < 5; i++) f.capsula(0.04, 0.32, i % 2 ? 0x3a3c5c : 0x2a2c44, (i - 2) * 0.06, -0.06, 0.42, { giro: [PI / 2, 0, (i - 2) * 0.16], escala: [1, 1, 0.4] }); for (const d of [-1, 1]) f.cilindro(0.012, 0.012, 0.2, 0xe0a640, d * 0.07, -0.22, 0.05); });
    this.cabeca = this.parte(2, alto, 0, 0.24, -0.26, (f) => { f.esfera(0.16, 0x2a2c44, 0, 0, 0).capsula(0.03, 0.12, 0x3a3c5c, 0, 0.17, 0.05, { giro: [0.9, 0, 0] }); });
    this.parte(1, this.cabeca, 0, -0.02, -0.14, (f) => { const g: Trio = [-PI / 2, 0, 0]; f.cilindro(0.04, 0.04, 0.26, 0x3a6ad8, 0, 0, -0.1, { giro: g }).cilindro(0.036, 0.036, 0.05, 0xf0f0e4, 0, 0, -0.24, { giro: g }); cone(f, 0.036, 0.1, 0xd8b45a, 0, 0, -0.31, g); f.esfera(0.012, 0x1a2a6a, 0, 0, -0.365); });
    for (const d of [-1, 1]) this.olho(this.cabeca, d * 0.085, 0.04, -0.12, 0.034);
  }
  protected viver(s: Simples, t: number, a: number): void {
    const pousado = s.entendido && !s.andando;
    this.dentro.position.y += ((pousado ? 0.32 : 1.5 + Math.sin(t * 1.4) * 0.12) - this.dentro.position.y) * 0.06;
    const bate = pousado ? -1.15 : Math.sin(t * (6 + a * 5)) * 0.6;
    this.asas.forEach((g, i) => { g.rotation.z = (i ? 1 : -1) * bate; });
    this.cabeca.rotation.set(0, 0, Math.floor(t * 0.7) % 3 === 0 ? 0.35 : -0.1);
  }
}

/** Impressora, luminária e girafa. */
class Girafa extends Criatura {
  private pescoco: T.Group;
  private cabeca: T.Group;
  private pernas: T.Group[] = [];
  constructor() {
    super();
    this.parte(0, this.dentro, 0, 1, 0.12, (f) => {
      f.caixa(0.7, 0.46, 0.95, 0xd8dce2, 0, 0, 0, { raio: 0.06 }).caixa(0.62, 0.06, 0.4, 0x4a5262, 0, 0.24, 0.1).caixa(0.5, 0.05, 0.3, 0x4a5262, 0, -0.12, -0.5, { raio: 0.01 }).caixa(0.16, 0.05, 0.02, 0x58d08a, 0.2, 0.12, -0.48, { raio: 0 }).caixa(0.46, 0.34, 0.03, 0xb8c0ca, 0, 0.36, 0.42, { giro: [0.35, 0, 0] });
      for (const [x, z] of [[-0.26, -0.34], [0.26, -0.34], [-0.26, 0.36], [0.26, 0.36]] as const) f.cilindro(0.05, 0.05, 0.12, 0x4a5262, x, -0.27, z);
    });
    for (const [x, z] of [[-0.26, -0.22], [0.26, -0.22], [-0.26, 0.48], [0.26, 0.48]] as const) this.pernas.push(this.parte(0, this.dentro, x, 0.72, z, (f) => { f.cilindro(0.035, 0.035, 0.6, 0xe8b84a, 0, -0.34, 0).cilindro(0.06, 0.07, 0.08, 0x7a4a2a, 0, -0.67, 0); }));
    this.pescoco = this.parte(1, this.dentro, 0, 1.22, -0.24, (f) => {
      // duas hastes e uma junta, como uma luminária de mesa
      for (const d of [-0.04, 0.04]) f.cilindro(0.018, 0.018, 0.8, 0xd8423a, d, 0.36, 0.12, { giro: [0.3, 0, 0] });
      f.esfera(0.06, 0x8a2a24, 0, 0.74, 0.24); for (const d of [-0.04, 0.04]) f.cilindro(0.018, 0.018, 0.7, 0xd8423a, d, 1.05, 0.06, { giro: [-0.5, 0, 0] });
      for (let i = 0; i < 8; i++) f.por(new T.TorusGeometry(0.03, 0.008, 6, 12), 0xc8ced6, 0, 0.2 + i * 0.05, 0.06 + i * 0.014, { giro: [PI / 2 + 0.3, 0, 0] });
    });
    this.cabeca = this.parte(1, this.pescoco, 0, 1.38, -0.14, (f) => { f.por(new T.CylinderGeometry(0.1, 0.24, 0.26, 22, 1, true), 0xd8423a, 0, 0.02, 0.02, { giro: [0.9, 0, 0] }).por(new T.CylinderGeometry(0.096, 0.235, 0.26, 22, 1, true).scale(-1, 1, 1), 0xfff0c8, 0, 0.02, 0.02, { giro: [0.9, 0, 0] }); });
    this.parte(2, this.cabeca, 0, 0, 0, (f) => { f.capsula(0.1, 0.16, 0xe8b84a, 0, -0.06, -0.15, { giro: [PI / 2 - 0.5, 0, 0] }).esfera(0.085, 0xf4dca0, 0, -0.13, -0.27, { escala: [1.1, 0.8, 1] }); for (const d of [-1, 1]) f.cilindro(0.014, 0.014, 0.16, 0xe8b84a, d * 0.06, 0.22, 0.02).esfera(0.035, 0x7a4a2a, d * 0.06, 0.31, 0.02).capsula(0.035, 0.1, 0xe8b84a, d * 0.2, 0.1, 0.02, { giro: [0, 0, -d * 1.2], escala: [1, 1, 0.5] }).esfera(0.012, 0x5a3420, d * 0.03, -0.12, -0.35); });
    // recados colados fazem as manchas
    this.parte(2, this.dentro, 0, 1, 0.12, (f) => { for (let i = 0; i < 16; i++) { const d = i % 2 ? 1 : -1, n = i >> 1; f.caixa(0.012, 0.13, 0.14, [0xf0a63c, 0xf27aa8, 0x8ad06a, 0xf2d24a][i % 4]!, d * 0.357, 0.13 - (n % 3) * 0.14, -0.36 + n * 0.1, { raio: 0, giro: [(i % 5 - 2) * 0.12, 0, 0] }); } });
    for (const d of [-1, 1]) this.olho(this.cabeca, d * 0.085, 0.02, -0.2, 0.03);
  }
  protected viver(s: Simples, t: number, a: number): void {
    const k = s.fechado;
    this.pescoco.rotation.x = -k * 1.25 + Math.sin(t * 0.8) * 0.05;
    this.cabeca.rotation.set(-0.25 + k * 0.9, Math.sin(t * 0.5) * 0.3 * (1 - k), 0);
    this.pernas.forEach((p, i) => { p.rotation.x = Math.sin(this.cadencia * 4 + (i % 3 ? PI : 0)) * 0.3 * a; p.scale.y = 1 - k * 0.45; });
    this.dentro.position.y = -k * 0.3 + Math.sin(t * 40) * 0.004 * (s.entendido ? 0 : 1);
  }
}

/** Um cardume de crachás. */
class Peixe extends Criatura {
  private cardume: T.Group[] = [];
  constructor() {
    super();
    for (let i = 0; i < 9; i++) {
      const g = new T.Group();
      this.parte(0, g, 0, 0, 0, (f) => { f.caixa(0.05, 0.24, 0.34, 0xf4f0e4, 0, 0, 0, { raio: 0.02 }); for (const d of [-1, 1]) { f.caixa(0.008, 0.06, 0.33, 0x3a6ad8, d * 0.027, 0.08, 0, { raio: 0 }).caixa(0.008, 0.09, 0.08, 0xe0b890, d * 0.028, -0.03, 0.02, { raio: 0 }).caixa(0.009, 0.04, 0.09, 0x3a2a24, d * 0.028, 0.01, 0.02, { raio: 0 }); for (let k = 0; k < 2; k++) f.caixa(0.008, 0.014, 0.1, 0x8a94a2, d * 0.028, -0.03 - k * 0.03, 0.115, { raio: 0 }); } });
      this.parte(1, g, 0, 0, 0.17, (f) => { for (const d of [-1, 1]) tubo(f, [[0, 0, 0], [0, d * 0.08, 0.1], [0, d * 0.14, 0.24], [0, 0.0, 0.3]], 0.014, 0x3aa0c8, 10); f.esfera(0.02, 0xd8dce2, 0, 0, 0.02); });
      this.parte(2, g, 0, 0, -0.17, (f) => { cone(f, 0.1, 0.1, 0xf0a63c, 0, 0, -0.03, [-PI / 2, 0, 0], [0.4, 1, 1.1]); });
      if (i < 3) for (const d of [-1, 1]) this.olho(g, d * 0.035, 0.03, -0.16, 0.024);
      this.dentro.add(g); this.cardume.push(g);
    }
  }
  protected viver(s: Simples, t: number): void {
    const k = s.fechado;
    this.cardume.forEach((g, i) => {
      const a = i * 2.4, r = (0.32 + (i % 3) * 0.16) * (1 + k * 3.2);
      g.position.set(Math.cos(a + Math.sin(t * 0.5) * 0.3) * r, 1.25 + Math.sin(t * 1.2 + i) * 0.1 + ((i % 3) - 1) * 0.24 * (1 + k), Math.sin(a) * r);
      g.rotation.set(0, Math.sin(t * 5 + i) * 0.14 + k * a, 0);
      g.scale.setScalar(1.15 - k * 0.3);
    });
  }
}

/** Jornais, poste e coruja. */
class Coruja extends Criatura {
  private asas: T.Group[] = [];
  private cabeca: T.Group;
  private luzes = new Map<'verde' | 'vermelho', { m: T.MeshBasicMaterial; h: T.Sprite }[]>();
  constructor() {
    super();
    for (const d of [-1, 1]) this.asas.push(this.parte(0, this.dentro, d * 0.16, 1.62, 0.02, (f) => { for (let n = 0; n < 4; n++) { f.caixa(0.34, 0.6 - n * 0.06, 0.012, n % 2 ? 0xe8e4d4 : 0xd8d4c4, d * (0.14 + n * 0.1), -0.32 - n * 0.09, n * 0.03, { raio: 0, giro: [0, 0, d * 0.16 * n] }); for (let i = 0; i < 5; i++) f.caixa(0.24, i ? 0.014 : 0.05, 0.018, 0x4a4a54, d * (0.14 + n * 0.1), -0.12 - n * 0.09 - i * 0.075, n * 0.03 - 0.001, { raio: 0, giro: [0, 0, d * 0.16 * n] }); } }));
    this.parte(1, this.dentro, 0, 0, 0, (f) => {
      f.cilindro(0.17, 0.2, 1.8, 0x8a9098, 0, 0.9, 0).cilindro(0.26, 0.3, 0.14, 0x6a7078, 0, 0.07, 0);
      for (const [y, a, cor] of [[0.5, 0, 0xf2d24a], [0.85, 0.7, 0xf27aa8], [1.15, -0.5, 0x6ad0c0], [0.72, 2.6, 0xf0a63c], [1.3, 3.4, 0xa8d86a]] as const) f.caixa(0.17, 0.22, 0.012, cor, -Math.sin(a) * 0.19, y, -Math.cos(a) * 0.19, { giro: [0, a, 0.08], raio: 0 }).caixa(0.12, 0.025, 0.016, 0x3a3a44, -Math.sin(a) * 0.193, y + 0.05, -Math.cos(a) * 0.193, { giro: [0, a, 0.08], raio: 0 });
    });
    this.cabeca = this.parte(2, this.dentro, 0, 1.95, 0, (f) => {
      f.esfera(0.36, 0xa8784a, 0, 0, 0, { escala: [1.12, 0.9, 0.9] });
      for (const d of [-1, 1]) { f.cilindro(0.17, 0.17, 0.08, 0x3a3f4a, d * 0.16, 0.03, -0.29, { giro: [PI / 2, 0, 0] }).por(new T.TorusGeometry(0.17, 0.028, 8, 24), 0xf0d8a8, d * 0.16, 0.03, -0.34); cone(f, 0.09, 0.24, 0xa8784a, d * 0.27, 0.32, 0, [0, 0, -d * 0.3], [1, 1, 0.6]); }
      cone(f, 0.06, 0.16, 0xf0a63c, 0, -0.1, -0.36, [PI - 0.5, 0, 0]);
      for (let i = 0; i < 9; i++) f.esfera(0.05, 0xd8a870, ((i % 3) - 1) * 0.13, -0.2 - Math.floor(i / 3) * 0.05, -0.24 + Math.floor(i / 3) * 0.05, { escala: [1, 1, 0.5] });
    });
    for (const [nome, cor, x] of [['verde', 0x18c850, -0.16], ['vermelho', 0xff4a3a, 0.16]] as const) this.luzes.set(nome, [0].map(() => { const m = new T.MeshBasicMaterial({ color: cor }), o = new T.Mesh(new T.CircleGeometry(0.13, 24).rotateY(PI), m), h = halo(cor, 1.5, 0); o.position.set(x, 0.03, -0.345); h.position.set(x, 0.03, -0.45); this.cabeca.add(o, h); return { m, h }; }));
  }
  protected viver(s: Simples, t: number): void {
    // duas marcas além da cor: o vermelho fica do outro lado, e a cabeça se inclina
    const verde = s.entendido || s.verde;
    for (const [nome, l] of this.luzes) { const on = (nome === 'verde') === verde; for (const { m, h } of l) { m.color.set(nome === 'verde' ? 0x18c850 : 0xf03020).multiplyScalar(on ? 1 : 0.12); h.material.opacity = on ? 0.32 : 0; } }
    this.cabeca.rotation.z += ((verde ? 0.14 : -0.2) + Math.sin(t * 0.6) * 0.03 - this.cabeca.rotation.z) * 0.1;
    const abre = verde ? 0.12 : 0.75;
    this.asas.forEach((g, i) => { const alvo = (i ? 1 : -1) * (abre + Math.sin(t * 1.3 + i) * 0.04); g.rotation.z += (alvo - g.rotation.z) * 0.1; });
  }
}

/** Ônibus e baleia, sem barulho. */
class Baleia extends Criatura {
  private cauda: T.Group;
  private nadadeiras: T.Group[] = [];
  constructor() {
    super();
    this.dentro.scale.setScalar(0.86);
    this.parte(0, this.dentro, 0, 0.9, 0, (f) => {
      f.caixa(1.5, 1.15, 3.6, 0x3a78c8, 0, 0.3, 0, { raio: 0.4 }).caixa(1.36, 0.1, 3.1, 0xf4ead8, 0, 0.86, 0, { raio: 0.05 }).caixa(0.8, 0.2, 0.06, 0x1a1c28, 0, 0.72, -1.79).caixa(1.53, 0.09, 3.2, 0xf0a63c, 0, 0.0, 0, { raio: 0.04 });
      for (const d of [-1, 1]) for (const z of [-1.1, 1.1]) f.cilindro(0.26, 0.26, 0.1, 0x23252e, d * 0.7, -0.24, z, { giro: [0, 0, PI / 2] }).cilindro(0.12, 0.12, 0.12, 0xc8ced6, d * 0.71, -0.24, z, { giro: [0, 0, PI / 2] });
    });
    this.parte(1, this.dentro, 0, 1.3, 0, (f) => { for (const d of [-1, 1]) for (let i = 0; i < 5; i++) { const z = -1.2 + i * 0.6; f.caixa(0.04, 0.44, 0.46, 0xffe0a0, d * 0.75, 0.02, z, { raio: 0.015 }).esfera(0.1, [0x5a3a2a, 0x2b1d18, 0x8a6a4a][i % 3]!, d * 0.76, -0.02, z + 0.08, { escala: [0.4, 1, 1] }).esfera(0.13, [0x4f9a8a, 0xb8574a, 0x5a62a0][i % 3]!, d * 0.76, -0.17, z + 0.04, { escala: [0.35, 0.7, 1.2] }); } });
    const barriga = this.parte(2, this.dentro, 0, 0.72, -0.3, (f) => { f.capsula(0.62, 2, 0xa8d0e8, 0, 0, 0, { giro: [PI / 2, 0, 0], escala: [1.05, 1, 0.7] }); for (let i = 0; i < 7; i++) f.capsula(0.022, 1.7, 0x6aa0c8, (i - 3) * 0.14, -0.41 + Math.abs(i - 3) * 0.035, -0.2, { giro: [PI / 2, 0, 0] }); f.capsula(0.03, 0.8, 0x3a5a80, 0, 0.12, -1.62, { giro: [0, 0, PI / 2] }); });
    for (const d of [-1, 1]) this.olho(barriga, d * 0.62, 0.2, -1.28, 0.06);
    this.cauda = this.parte(2, this.dentro, 0, 1.05, 1.7, (f) => { for (let i = 0; i < 7; i++) f.esfera(0.42 - i * 0.05, 0x3a78c8, 0, i * 0.035, i * 0.2); for (const d of [-1, 1]) f.capsula(0.16, 0.6, 0x3a78c8, d * 0.4, 0.26, 1.4, { giro: [0, d * 0.5, PI / 2], escala: [1, 1, 0.3] }); });
    for (const d of [-1, 1]) this.nadadeiras.push(this.parte(2, this.dentro, d * 0.7, 0.62, -0.7, (f) => { f.capsula(0.17, 0.7, 0x2f66b0, d * 0.42, -0.05, 0.1, { giro: [0, d * 0.4, PI / 2], escala: [1, 1, 0.3] }); }));
  }
  protected viver(_s: Simples, t: number): void {
    this.dentro.position.y = Math.sin(t * 0.6) * 0.22;
    this.dentro.rotation.set(Math.sin(t * 0.6 + 1) * 0.05, 0, Math.sin(t * 0.4) * 0.05);
    this.cauda.rotation.x = Math.sin(t * 1.1) * 0.32;
    this.nadadeiras.forEach((n, i) => { n.rotation.z = (i ? 1 : -1) * (Math.sin(t * 1.1 + 0.6) * 0.3 - 0.15); });
  }
}

const FABRICA: Record<NomeSimples, () => Criatura> = { urso: () => new Urso(), pato: () => new Pato(), raposa: () => new Raposa(), corvo: () => new Corvo(), girafa: () => new Girafa(), peixe: () => new Peixe(), coruja: () => new Coruja(), baleia: () => new Baleia() };
export const criarCriatura = (id: NomeSimples): Criatura => FABRICA[id]();

/** O polvo do escritório: cabos, relógio de ponto e o polvo do aquário. Segura oito coisas. */
export class Polvo extends Corpo {
  private bracos: { g: T.Group; elos: T.Group[]; coisa: T.Group; caiu: number }[] = [];
  private cabeca: T.Group;
  private ponteiro: T.Group;
  constructor() {
    super();
    this.cabeca = new T.Group(); this.cabeca.position.y = 1.5; this.dentro.add(this.cabeca);
    // ordem das partes: cabos, ponto, aquário
    this.parte(1, this.cabeca, 0, 0.38, 0, (f) => {
      f.caixa(0.78, 0.84, 0.34, 0x5a6272, 0, 0, 0, { raio: 0.1 }).cilindro(0.31, 0.31, 0.04, 0xf4f0e4, 0, 0.06, -0.17, { giro: [PI / 2, 0, 0] }).por(new T.TorusGeometry(0.32, 0.03, 8, 30), 0xc8ced6, 0, 0.06, -0.18).caixa(0.44, 0.05, 0.05, 0x23252e, 0, -0.33, -0.17);
      f.caixa(0.3, 0.24, 0.012, 0xf4e8c0, 0.04, -0.46, -0.17, { giro: [0.1, 0, 0.06], raio: 0 }).caixa(0.2, 0.02, 0.016, 0xd8423a, 0.03, -0.43, -0.178, { giro: [0.1, 0, 0.06], raio: 0 });
      for (let i = 0; i < 12; i++) { const a = (i / 12) * PI * 2; f.caixa(0.02, i % 3 ? 0.03 : 0.06, 0.012, 0x2a2c38, Math.sin(a) * 0.25, 0.06 + Math.cos(a) * 0.25, -0.195, { giro: [0, 0, -a], raio: 0 }); }
      f.caixa(0.03, 0.16, 0.012, 0x2a2c38, 0, -0.01, -0.2, { raio: 0 });
    });
    this.ponteiro = this.parte(1, this.cabeca, 0, 0.44, -0.205, (f) => f.caixa(0.018, 0.22, 0.01, 0xd8423a, 0, 0.09, 0, { raio: 0 }));
    this.parte(2, this.dentro, 0, 1.25, 0, (f) => { f.esfera(0.5, 0xe8705a, 0, 0, 0, { escala: [1.1, 0.85, 1] }).esfera(0.46, 0xf09a80, 0, -0.12, -0.06, { escala: [1, 0.7, 1] }); for (let i = 0; i < 9; i++) f.esfera(0.05, 0xf8c0a0, Math.sin(i * 0.7) * 0.5, 0.14 + (i % 2) * 0.1, Math.cos(i * 0.7) * 0.42); });
    for (const d of [-1, 1]) this.olho(this.dentro, d * 0.2, 1.3, -0.47, 0.055);
    const CORES = [0x3a3f52, 0xd8423a, 0x3a6ad8, 0xe0a640, 0x3a3f52, 0x58b86a, 0xe8e4d8, 0xa04fc0];
    const COISAS: ((f: Formas) => unknown)[] = [
      (f) => f.cilindro(0.08, 0.07, 0.17, 0xd9a13a, 0, 0, 0).por(new T.TorusGeometry(0.05, 0.014, 8, 16), 0xd9a13a, 0.1, 0, 0),
      (f) => f.caixa(0.26, 0.05, 0.36, 0xf4f0e4, 0, 0, 0),
      (f) => f.caixa(0.42, 0.03, 0.16, 0x3a3f52, 0, 0, 0),
      (f) => f.caixa(0.12, 0.02, 0.23, 0x2c6fd0, 0, 0, 0),
      (f) => f.capsula(0.035, 0.22, 0xd8423a, 0, 0.04, 0, { giro: [0, 0, PI / 2] }).caixa(0.22, 0.09, 0.2, 0xd8423a, 0, -0.03, 0),
      (f) => f.caixa(0.28, 0.24, 0.1, 0x6b4128, 0, 0, 0, { raio: 0.03 }),
      (f) => f.cilindro(0.07, 0.07, 0.26, 0xf0c850, 0, 0, 0),
      (f) => f.caixa(0.1, 0.09, 0.3, 0x58b86a, 0, 0, 0),
    ];
    for (let i = 0; i < 8; i++) {
      const g = new T.Group(), a = (i / 8) * PI * 2 + PI / 8, elos: T.Group[] = [];
      g.position.set(Math.sin(a) * 0.32, 1.08, Math.cos(a) * 0.3); g.rotation.y = a;
      let pai: T.Object3D = g;
      for (let k = 0; k < 7; k++) { const e = this.parte(0, pai, 0, 0, k ? 0.2 : 0, (f) => { f.capsula(0.052 - k * 0.004, 0.17, CORES[i]!, 0, 0, 0.1, { giro: [PI / 2, 0, 0] }); if (k === 6) f.caixa(0.09, 0.06, 0.12, 0x23252e, 0, 0, 0.24).caixa(0.05, 0.03, 0.06, 0xd8dce2, 0, 0, 0.32); }); elos.push(e); pai = e; }
      const coisa = this.parte(0, this.dentro, 0, 0, 0, (f) => void COISAS[i]!(f));
      this.dentro.add(g); this.bracos.push({ g, elos, coisa, caiu: 0 });
    }
  }
  /** `soltos`: quantas coisas já largou. `passou`, de 0 a 1: foi embora pela parede. */
  mover(i: Importante, soltos: number, passou: number, dt: number): void {
    this.pintar([i.parte(0), i.parte(1), i.parte(2)], i.inteiro ? 1 : 0, dt);
    const t = this.tempo.value;
    this.grupo.position.set(i.x + passou * 7.2, i.y, i.z + passou * 2.2);
    this.grupo.rotation.y = passou > 0 ? -PI / 2 : i.giro;
    this.grupo.visible = passou < 1;
    this.dentro.position.y = Math.sin(t * 1.2) * 0.07 + passou * 0.2;
    this.cabeca.rotation.z = Math.sin(t * 0.9) * 0.05;
    this.ponteiro.rotation.z = -Math.floor(t) * (PI / 30) * 5;
    const p = new T.Vector3();
    this.bracos.forEach((b, n) => {
      const solto = n < Math.floor(soltos);
      b.caiu = solto ? Math.min(4, b.caiu + dt) : 0;
      const alivio = Math.min(1, b.caiu * 1.4);
      // ocupado, o braço sobe e se retesa; vazio, pende e ondula como na água
      b.elos.forEach((e, k) => { e.rotation.set((k === 0 ? 0.35 : k < 3 ? -0.18 : -0.3) * (1 - alivio) + alivio * ((k === 0 ? 0.7 : -0.05) + Math.sin(t * 1.6 - k * 0.7 + n) * 0.16) + Math.sin(t * 9 + n * 2 + k) * 0.012 * (1 - alivio), Math.sin(t * 0.8 + n + k * 0.5) * (0.05 + alivio * 0.12), 0); });
      if (!solto) { b.g.updateMatrixWorld(true); b.elos[6]!.localToWorld(p.set(0, 0.1, 0.34)); this.dentro.worldToLocal(p); b.coisa.position.copy(p); b.coisa.rotation.set(0, n, 0); }
      else { b.coisa.position.y = Math.max(0.08 - this.dentro.position.y, b.coisa.position.y - dt * (1 + b.caiu * 7)); b.coisa.rotation.z = Math.min(0.5, b.caiu) * (n % 2 ? 1 : -1); b.coisa.visible = passou === 0; }
    });
  }
  protected mexer(): void {}
}

/** A andorinha: mala, mapa dobrado e a do beiral. */
export class Andorinha extends Corpo {
  private asas: { ombro: T.Group; dobras: T.Group[]; d: number }[] = [];
  private cabeca: T.Group;
  private abre = 0;
  constructor() {
    super();
    this.parte(0, this.dentro, 0, 0.85, 0.05, (f) => {
      f.caixa(0.62, 0.5, 1.05, 0xa8603a, 0, 0, 0, { raio: 0.12 }).caixa(0.64, 0.04, 1.07, 0xd8b45a, 0, 0.05, 0, { raio: 0.01 }).por(new T.TorusGeometry(0.13, 0.028, 8, 20, PI), 0x5a3018, 0, 0.25, 0.1, { giro: [0, PI / 2, 0] });
      for (const z of [-0.3, 0.32]) f.caixa(0.65, 0.53, 0.07, 0x5a3018, 0, 0, z, { raio: 0.02 }).caixa(0.05, 0.1, 0.08, 0xf0cf70, 0.325, 0.04, z).caixa(0.05, 0.1, 0.08, 0xf0cf70, -0.325, 0.04, z);
      f.caixa(0.012, 0.16, 0.11, 0xf4f0e4, 0.34, -0.12, 0.05, { raio: 0, giro: [0.2, 0, 0] }).caixa(0.014, 0.04, 0.09, 0xd8423a, 0.342, -0.08, 0.055, { raio: 0, giro: [0.2, 0, 0] });
    });
    for (const d of [-1, 1]) {
      const ombro = new T.Group(); ombro.position.set(d * 0.3, 1.02, -0.12); this.dentro.add(ombro);
      const dobras: T.Group[] = [];
      let pai: T.Object3D = ombro;
      for (let k = 0; k < 4; k++) {
        const l = 0.5 - k * 0.03, p = 0.82 - k * 0.15;
        const g = this.parte(1, pai, k ? d * (0.5 - (k - 1) * 0.03) : 0, 0, k ? 0.06 : 0, (f) => {
          f.caixa(l, 0.014, p, k % 2 ? 0xf4ecd0 : 0xe8dcb4, d * l / 2, 0, 0, { raio: 0 });
          for (const y of [-0.009, 0.009]) { f.caixa(l * 0.96, 0.003, 0.05, 0x5aa8d8, d * l / 2, y, -0.12 + Math.sin(k * 2) * 0.12, { raio: 0, giro: [0, 0.3 * (k % 2 ? 1 : -1), 0] }).caixa(l * 0.5, 0.003, p * 0.32, 0x9ad08a, d * l * 0.45, y, 0.2, { raio: 0, giro: [0, 0.5, 0] }).caixa(l * 0.9, 0.0035, 0.02, 0xe8584f, d * l / 2, y * 1.1, 0.04, { raio: 0, giro: [0, -0.4, 0] }); if (k > 0) f.por(new T.TorusGeometry(0.07, 0.012, 6, 18), 0xd8423a, d * l / 2, y * 1.6, -0.1, { giro: [PI / 2, 0, 0] }); }
        });
        dobras.push(g); pai = g;
      }
      this.asas.push({ ombro, dobras, d });
    }
    this.cabeca = this.parte(2, this.dentro, 0, 1.14, -0.55, (f) => { f.esfera(0.24, 0x2a4a9a, 0, 0.05, 0).esfera(0.16, 0xe8743a, 0, -0.06, -0.1, { escala: [1.1, 0.75, 0.9] }).capsula(0.13, 0.16, 0x2a4a9a, 0, -0.1, 0.14, { giro: [0.9, 0, 0] }); cone(f, 0.055, 0.2, 0x2a2430, 0, 0.02, -0.3, [-PI / 2, 0, 0]); });
    for (const d of [-1, 1]) { this.olho(this.cabeca, d * 0.12, 0.1, -0.19, 0.033); this.parte(2, this.dentro, d * 0.1, 0.82, 0.56, (f) => { f.capsula(0.06, 0.85, 0x2a4a9a, d * 0.12, -0.02, 0.46, { giro: [PI / 2, d * 0.26, 0], escala: [1, 1, 0.35] }); }); this.parte(2, this.dentro, d * 0.14, 0.58, 0.05, (f) => { f.cilindro(0.018, 0.018, 0.5, 0x3a3040, 0, -0.28, 0).capsula(0.02, 0.14, 0x3a3040, 0, -0.55, -0.06, { giro: [PI / 2, 0, 0] }); }); }
  }
  mover(i: Importante, voando: boolean, dt: number): void {
    this.pintar([i.parte(0), i.parte(1), i.parte(2)], i.inteiro ? 1 : 0, dt);
    const t = this.tempo.value;
    // as asas continuam dobradas até o mapa ser reconhecido
    const alvo = voando ? 1 : i.inteiro ? 0.86 : i.parte(1) * 0.35;
    this.abre += (alvo - this.abre) * (1 - Math.exp(-dt * 2.2));
    const a = this.abre, bate = voando ? Math.sin(t * 5.2) * 0.42 : Math.sin(t * 1.1) * 0.05 * a;
    this.grupo.position.set(i.x, i.y + (voando ? Math.sin(t * 5.2 + 2) * 0.12 : 0), i.z);
    this.grupo.rotation.y = i.giro;
    this.dentro.rotation.z = voando ? Math.sin(t * 0.8) * 0.12 : 0;
    for (const { ombro, dobras, d } of this.asas) {
      ombro.rotation.z = d * (-(1 - a) * 1.15 + bate + a * 0.12);
      dobras.forEach((g, k) => { if (k) g.rotation.z = d * ((1 - a) * (k % 2 ? 2.9 : -2.9) - bate * 0.25); });
    }
    this.cabeca.rotation.set(Math.sin(t * 0.9) * 0.05, i.inteiro ? 0 : Math.floor(t * 0.4) % 2 ? 0.7 : 0, 0);
  }
  protected mexer(): void {}
}

/** O que observa quem joga: um corpo de luz com pedaços de todos os outros (D-69). */
export class Espelho extends Corpo {
  private bracos: T.Group[] = [];
  private asa: T.Group;
  private cabeca: T.Group;
  private ponteiro: T.Group;
  private aura = halo(0xa8d8ff, 4.2, 0.35);
  constructor() {
    super();
    this.dentro.scale.setScalar(1.25);
    this.parte(1, this.dentro, 0, 1.3, 0, (f) => { f.capsula(0.19, 0.42, 0x8ad0f0, 0, 0, 0, { escala: [1.15, 1, 0.8] }).cilindro(0.16, 0.16, 0.05, 0x7a3fb0, 0, 0.1, -0.15, { giro: [PI / 2, 0, 0] }).cilindro(0.13, 0.13, 0.055, 0xf8efd8, 0, 0.1, -0.152, { giro: [PI / 2, 0, 0] }); for (let i = 0; i < 5; i++) f.capsula(0.045, 0.26, [0xe8584f, 0xf0a63c, 0x58b86a, 0x3aa0c8, 0xa35ac8][i]!, (i - 2) * 0.09, -0.36, 0.06, { giro: [0.3, 0, (i - 2) * 0.2] }); });
    this.ponteiro = this.parte(1, this.dentro, 0, 1.4, -0.185, (f) => f.caixa(0.016, 0.1, 0.01, 0x2a1838, 0, 0.045, 0, { raio: 0 }));
    // pernas: garça de um lado, cachorro do outro
    this.parte(0, this.dentro, -0.12, 0.95, 0, (f) => { for (let i = 0; i < 6; i++) f.cilindro(0.045, 0.045, 0.152, i % 2 ? 0xd8423a : 0xf4ead8, 0, -0.07 - i * 0.15, 0); });
    this.parte(0, this.dentro, 0.12, 0.95, 0, (f) => { f.capsula(0.07, 0.7, 0xe08a3c, 0, -0.42, 0).esfera(0.095, 0xfff0dc, 0, -0.86, -0.03, { escala: [1, 0.7, 1.2] }); });
    this.bracos.push(this.parte(2, this.dentro, -0.24, 1.6, 0, (f) => { for (let k = 0; k < 6; k++) f.capsula(0.045 - k * 0.003, 0.1, k % 2 ? 0xd8423a : 0x3a6ad8, -k * 0.05, -0.08 - k * 0.12, -k * 0.012); f.esfera(0.06, 0xe8705a, -0.32, -0.82, -0.08); }));
    this.asa = this.parte(2, this.dentro, 0.24, 1.6, 0.04, (f) => { for (let k = 0; k < 4; k++) f.caixa(0.3, 0.55 - k * 0.09, 0.012, k % 2 ? 0xf4ecd0 : 0xe0508a, 0.16 + k * 0.27, -0.12 + k * 0.05, 0, { raio: 0, giro: [0, k % 2 ? 0.35 : -0.35, 0] }); });
    this.bracos.push(this.asa);
    this.cabeca = this.parte(0, this.dentro, 0, 2, 0, (f) => {
      f.esfera(0.24, 0xb8e4f8, 0, 0, 0, { escala: [0.95, 1.1, 0.95] });
      cone(f, 0.07, 0.18, 0xf09a3c, -0.15, 0.26, 0, [0, 0, 0.3], [1, 1, 0.55]); f.esfera(0.09, 0xf0a2c0, 0.25, 0.05, 0, { escala: [0.5, 1, 1] });
      for (const d of [-1, 1]) f.capsula(0.014, 0.24, 0xf2c84a, d * 0.06, 0.36, -0.02, { giro: [0, 0, -d * 0.3] }).esfera(0.035, 0x4fd08a, d * 0.1, 0.5, -0.02);
      for (let i = 0; i < 7; i++) { const a = (i - 3) * 0.32; f.cilindro(0.008, 0.012, 0.24, 0xd8dfe8, Math.sin(a) * 0.1, 0.05 + Math.cos(a) * 0.24, 0.16, { giro: [0.7, 0, -a] }); }
    });
    for (const d of [-1, 1]) this.olho(this.cabeca, d * 0.085, 0.03, -0.205, 0.036);
    this.aura.position.y = 1.4; this.dentro.add(this.aura);
  }
  /** `olhar` de 0 a 4: quanto já viu. `recolhido`: esconde-se de quem o encara. */
  mover(i: Importante, olhar: number, recolhido: number, dt: number): void {
    const c = 0.35 + olhar * 0.1625;
    this.pintar([c, c, c], Math.min(1, olhar / 4) * 0.7, dt);
    const t = this.tempo.value;
    this.grupo.position.set(i.x, i.y + 0.1 + Math.sin(t * 1.1) * 0.06, i.z);
    this.grupo.rotation.y = i.giro + recolhido * PI;
    this.dentro.scale.set(1.25 * (1 - recolhido * 0.3), 1.25 * (1 - recolhido * 0.45), 1.25 * (1 - recolhido * 0.3));
    // enquanto olha, inclina-se na direção de quem está parado
    this.dentro.rotation.x = -0.1 * Math.min(1, olhar) * (1 - recolhido);
    this.cabeca.rotation.set(recolhido * 0.6, 0, Math.sin(t * 0.5) * 0.22 * (1 - recolhido));
    this.bracos.forEach((b, n) => { b.rotation.z = (n ? 1 : -1) * (0.1 + Math.sin(t * 0.9 + n) * 0.08 + recolhido * 0.4); });
    this.ponteiro.rotation.z = -t * 0.8;
    this.aura.material.opacity = 0.22 + olhar * 0.06 - recolhido * 0.18;
  }
  protected mexer(): void {}
}
