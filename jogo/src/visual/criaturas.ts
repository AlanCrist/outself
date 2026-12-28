import * as T from 'three';
import type { Importante, NomeSimples, Simples } from '../regras/plano';
import { halo, type Formas } from './formas';
import { COURO, FOLHA, LOUCA, MADEIRA, METAL, OLHO, PAREDE, PELE, PELO, PENA, TECIDO } from './materias';
import { Corpo } from './seres';

const PI = Math.PI, { sin, cos, abs } = Math;
type Trio = [number, number, number];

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
    const AZ = 0x8a9ad8, CL = 0xc8d0f4, M = 0xa8703f, T_ = 0xe8c090;
    // a barriga é um travesseiro listrado, com vivo na costura
    this.parte(0, this.dentro, 0, 0.78, 0.1, (f) => {
      f.de(TECIDO, 0.09).caixa(1.02, 1.08, 0.3, AZ, 0, 0, 0, { raio: 0.14 }).esfera(0.5, AZ, 0, -0.04, 0, { escala: [1.02, 1.1, 0.8] });
      for (const [x, y] of [[-1, 1], [1, 1], [-1, -1], [1, -1]] as const) f.osso([x * 0.36, y * 0.38, 0], [x * 0.58, y * 0.6, 0], 0.15, 0.045, AZ);
      for (let i = 0; i < 7; i++) f.caixa(0.045, 2, 2, 0xf4f0ff, -0.48 + i * 0.16, 0, 0, { raio: 0.01, tinge: true });
      f.k0(0.012); for (const [a, b] of [[[-1, 1], [1, 1]], [[1, 1], [1, -1]], [[1, -1], [-1, -1]], [[-1, -1], [-1, 1]]] as const) for (let i = 0; i < 10; i++) { const em = (t: number): Trio => { const x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t, m = 1 - sin(t * PI) * 0.12; return [x * 0.575 * (abs(x) > 0.99 ? m : 1), y * 0.6 * (abs(y) > 0.99 ? m : 1), 0]; }; f.osso(em(i / 10), em((i + 1) / 10), 0.02, 0.02, 0xf4f0ff); }
      // o remendo da frente, com pontos à mão
      f.de(TECIDO).esfera(0.3, CL, 0, -0.06, -0.33, { escala: [1.05, 1.05, 0.32] }); for (let i = 0; i < 22; i++) { const a = (i / 22) * PI * 2; f.capsula(0.008, 0.045, 0xf0a63c, sin(a) * 0.285, -0.06 + cos(a) * 0.285, -0.362, { giro: [0, 0, -a] }); }
      f.de(MADEIRA).cilindro(0.04, 0.04, 0.02, 0xd8584a, 0, 0.27, -0.4, { giro: [PI / 2, 0, 0] });
    });
    this.cabeca = this.parte(2, this.dentro, 0, 1.6, -0.12, (f) => {
      f.de(PELO, 0.06).esfera(0.4, M, 0, 0.01, 0, { escala: [1.06, 0.92, 0.94] }).osso([0, -0.42, 0.1], [0, -0.2, 0.03], 0.26, 0.26, M);
      for (const d of [-1, 1]) f.esfera(0.17, M, d * 0.24, -0.11, -0.2, { k: 0.06 }).esfera(0.11, T_, d * 0.09, -0.13, -0.38, { k: 0.03 }).osso([d * 0.09, 0.21, -0.32], [d * 0.21, 0.19, -0.28], 0.032, 0.022, 0x7a4c28, { k: 0.02 }).esfera(0.085, 0xe8a088, d * 0.27, -0.09, -0.34, { tinge: true });
      f.esfera(0.17, T_, 0, -0.1, -0.3, { escala: [1.15, 0.85, 0.95] }).esfera(0.08, T_, 0, -0.22, -0.32, { k: 0.03 }).osso([0, -0.07, -0.5], [0, -0.16, -0.48], 0.011, 0.011, 0x5a3420, { tira: true, k: 0.008 });
      for (const d of [-1, 1]) f.osso([0, -0.16, -0.48], [d * 0.09, -0.19, -0.45], 0.011, 0.009, 0x5a3420, { tira: true, k: 0.008 });
      f.de(OLHO).esfera(0.062, 0x3a2420, 0, -0.03, -0.475, { escala: [1.3, 0.85, 0.75] });
    });
    // orelhas de pantufa, com a sola para trás
    for (const d of [-1, 1]) this.parte(1, this.cabeca, d * 0.3, 0.3, 0, (f) => {
      const g: Trio = [0, 0, -d * 0.35]; f.de(TECIDO, 0.03).capsula(0.135, 0.18, 0xd8584a, 0, 0.09, 0, { giro: g, escala: [1, 1, 0.72] }).esfera(0.1, 0x8a2f2a, d * 0.01, 0.03, -0.075, { escala: [0.95, 1.1, 0.8], tira: true, k: 0.02 });
      f.de(PELO, 0.02); for (let i = 0; i < 14; i++) { const a = (i / 14) * PI * 2; f.esfera(0.038, 0xf8e8d8, d * 0.012 + sin(a) * 0.105, 0.03 + cos(a) * 0.115, -0.08); }
      f.de(COURO).capsula(0.125, 0.19, 0x8a3a34, d * 0.02, 0.09, 0.075, { giro: g, escala: [1, 1, 0.24] });
    });
    for (const d of [-1, 1]) this.olho(this.cabeca, d * 0.15, 0.09, -0.36, 0.036);
    for (const [x, z, y] of [[-0.52, -0.2, 0.85], [0.52, -0.2, 0.85], [-0.3, -0.12, 0.2], [0.3, -0.12, 0.2]] as const) this.patas.push(this.parte(2, this.dentro, x, y, z, (f) => {
      f.de(PELO, 0.05).osso([-x * 0.18, 0.09, 0.08], [0, -0.12, -0.08], 0.15, 0.145, M).esfera(0.15, M, 0, -0.15, -0.1, { escala: [1, 0.9, 1] });
      f.de(TECIDO, 0.012).esfera(0.075, T_, 0, -0.17, -0.225, { escala: [1.1, 0.9, 0.45] }); for (const t of [-1, 0, 1]) f.esfera(0.032, T_, t * 0.065, -0.085 - abs(t) * 0.02, -0.232, { escala: [1, 1, 0.5] });
    }));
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
    const A = 0xf2d24a, B = 0xf0883c;
    this.parte(0, this.dentro, 0, 0.55, 0, (f) => {
      // um casco de papel dobrado: as abas inclinadas, as pontas e a vela no meio
      f.de(PAREDE); const lado = new T.Shape().moveTo(-0.92, 0.36).lineTo(0.92, 0.34).lineTo(0.46, -0.22).lineTo(-0.46, -0.22);
      for (const d of [-1, 1]) {
        f.por(new T.ExtrudeGeometry(lado, { depth: 0.012, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.004, bevelSegments: 1 }).rotateY(PI / 2), d > 0 ? 0x6ab8e8 : 0x4aa0d8, d * 0.2 - 0.01, 0, 0, { giro: [0, 0, -d * 0.42] });
        // a segunda folha, dobrada para fora
        const dobra = new T.Shape().moveTo(-0.92, 0.36).lineTo(0.92, 0.34).lineTo(0.6, 0.02).lineTo(-0.6, 0.02); f.por(new T.ExtrudeGeometry(dobra, { depth: 0.01, bevelEnabled: false }).rotateY(PI / 2), d > 0 ? 0x8accf0 : 0x5cb0e4, d * 0.235, 0, 0, { giro: [0, 0, -d * 0.46] });
        for (const z of [-0.45, 0, 0.45]) f.caixa(0.004, 0.42, 0.006, 0x2f78b0, d * 0.295, 0.13, z, { giro: [z * 0.9, 0, -d * 0.44], raio: 0 });
      }
      f.por(new T.ConeGeometry(0.42, 0.78, 4), 0xf4f0e4, 0, 0.48, 0.05, { escala: [0.42, 1, 1.05] }).caixa(0.3, 0.03, 0.94, 0x3a88c0, 0, -0.2, 0);
      for (let i = 0; i < 5; i++) f.caixa(0.008, 0.026, 0.5 - (i % 2) * 0.14, [0xe8584f, 0x58b86a, 0x4a4a5a][i % 3]!, 0.372 - i * 0.03, 0.27 - i * 0.055, 0.02, { giro: [0, 0, -0.44], raio: 0 });
      // o rabo de penas
      f.de(PENA, 0.02); for (let i = 0; i < 5; i++) { const a = (i - 2) * 0.4; f.esfera(0.075, i % 2 ? 0xffe27a : A, sin(a) * 0.12, 0.3 + abs(i - 2) * -0.03, 0.74, { escala: [0.7, 0.45, 2], giro: [0.7, a, 0] }); }
    });
    for (const d of [-1, 1]) this.pes.push(this.parte(1, this.dentro, d * 0.17, 0.3, 0, (f) => {
      f.de(PELE).cilindro(0.032, 0.03, 0.24, B, 0, -0.07, 0).de(TECIDO).cilindro(0.052, 0.05, 0.06, 0xffffff, 0, -0.135, 0.0);
      f.de(TECIDO, 0.03).osso([0, -0.2, 0.08], [0, -0.215, -0.14], 0.072, 0.07, 0xd8423a).osso([0, -0.15, 0.09], [0, -0.17, 0.0], 0.062, 0.055, 0xd8423a).esfera(0.074, 0xf8f4ea, 0, -0.222, -0.19, { escala: [1.08, 0.78, 0.9], k: 0.006 });
      f.de(COURO, 0.012).caixa(0.17, 0.05, 0.37, 0xf8f4ea, 0, -0.268, -0.05, { raio: 0.024 }).osso([-0.07, -0.268, -0.22], [0.07, -0.268, -0.22], 0.027, 0.027, 0xf8f4ea); f.de(COURO).caixa(0.176, 0.012, 0.36, 0x3a6ad8, 0, -0.262, -0.05, { raio: 0.004 });
      f.de(TECIDO); for (let i = 0; i < 4; i++) f.osso([-0.045, -0.136 - i * 0.008, -0.02 - i * 0.034], [0.045, -0.136 - i * 0.008, -0.034 - i * 0.034], 0.008, 0.008, 0xffffff); for (const e of [-1, 1]) f.por(new T.TorusGeometry(0.028, 0.007, 6, 14), 0xffffff, e * 0.035, -0.12, 0.0, { giro: [1.1, e * 0.4, 0], escala: [1.2, 0.8, 1] });
    }));
    this.cabeca = this.parte(2, this.dentro, 0, 0.82, -0.6, (f) => {
      f.de(PENA, 0.05).membro([[0, -0.2, 0.26], [0, -0.05, 0.12], [0, 0.12, 0.01], [0, 0.28, 0]], (t) => 0.14 - t * 0.04, A, 10).esfera(0.215, A, 0, 0.4, -0.02, { escala: [0.98, 0.98, 1.02] });
      for (const d of [-1, 1]) f.esfera(0.09, A, d * 0.12, 0.34, -0.13, { k: 0.04 }).esfera(0.05, 0xf0a04a, d * 0.16, 0.345, -0.17, { tinge: true }).osso([d * 0.07, 0.55, -0.16], [d * 0.14, 0.53, -0.12], 0.018, 0.012, 0xd8a82a, { k: 0.012 });
      for (let i = 0; i < 4; i++) f.membro([[(i - 1.5) * 0.02, 0.58, 0], [(i - 1.5) * 0.05, 0.68, 0.02], [(i - 1.5) * 0.085, 0.73, 0.07]], (t) => 0.026 - t * 0.016, A, 5, { k: 0.012 });
      // o bico largo, um pouco aberto
      f.de(COURO, 0.03).osso([-0.05, 0.375, -0.18], [-0.055, 0.365, -0.4], 0.05, 0.036, B).osso([0.05, 0.375, -0.18], [0.055, 0.365, -0.4], 0.05, 0.036, B).esfera(0.06, B, 0, 0.4, -0.22, { k: 0.03 }).osso([-0.035, 0.315, -0.18], [-0.04, 0.3, -0.34], 0.036, 0.026, 0xc85a22, { k: 0.02 }).osso([0.035, 0.315, -0.18], [0.04, 0.3, -0.34], 0.036, 0.026, 0xc85a22, { k: 0.02 });
      for (const d of [-1, 1]) f.esfera(0.011, 0x8a3a14, d * 0.03, 0.42, -0.31, { tira: true, k: 0.004 });
    });
    for (const d of [-1, 1]) this.olho(this.cabeca, d * 0.115, 0.46, -0.19, 0.032);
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
    const L = 0xe8743a, C = 0xfff0dc, E = 0x3a2430, ES = 0xf0e8d8;
    this.parte(0, this.dentro, 0, 0.66, 0.1, (f) => {
      f.de(LOUCA, 0.03).esfera(0.4, ES, 0, 0, 0, { escala: [0.94, 0.86, 1.08] }).cilindro(0.2, 0.23, 0.05, 0x5a8ad0, 0, -0.32, 0).cilindro(0.25, 0.28, 0.05, 0x5a8ad0, 0, 0.29, 0, { k: 0.012 })
        .membro([[0.3, -0.05, 0], [0.47, 0.0, 0], [0.55, 0.14, 0], [0.64, 0.26, 0]], (t) => 0.09 - t * 0.045, ES, 14).esfera(0.036, E, 0.655, 0.275, 0, { tira: true, k: 0.006 });
      // flores azuis e vermelhas da louça de visita, e o esmalte lascado
      for (let i = 0; i < 10; i++) { const a = i * 0.628 + 0.3, y = -0.03 + (i % 2) * 0.09, w = Math.sqrt(1 - (y / 0.35) ** 2); for (let k = 0; k < 6; k++) { const b = k * 1.257, q = k < 5 ? 0.045 : 0; f.esfera(k < 5 ? 0.032 : 0.026, k < 5 ? (i % 2 ? 0x5a8ad0 : 0xd8584a) : 0xf2d24a, sin(a) * 0.37 * w + cos(a) * cos(b) * q, y + sin(b) * q, cos(a) * 0.43 * w - sin(a) * cos(b) * q, { tinge: true }); } }
      for (const [x, y, z] of [[0.35, -0.16, 0.16], [-0.32, -0.2, -0.16], [0.1, -0.24, -0.34]] as const) f.esfera(0.05, 0x2c2c36, x, y, z, { escala: [0.9, 0.7, 1], tira: true, k: 0.006 });
      f.de(METAL).por(new T.TorusGeometry(0.28, 0.024, 10, 24, PI), 0x3a3a44, 0, 0.3, 0, { giro: [0, PI / 2, 0], escala: [1, 1.15, 1] }).de(MADEIRA).capsula(0.036, 0.16, 0x9a5a30, 0, 0.62, 0, { giro: [PI / 2, 0, 0] });
    });
    this.tampa = this.parte(0, this.dentro, 0, 0.97, 0.1, (f) => f.de(LOUCA, 0.012).esfera(0.235, ES, 0, -0.01, 0, { escala: [1, 0.36, 1] }).por(new T.TorusGeometry(0.225, 0.014, 8, 30), 0x5a8ad0, 0, 0, 0, { giro: [PI / 2, 0, 0] }).cilindro(0.022, 0.03, 0.03, ES, 0, 0.08, 0).esfera(0.046, 0xd8584a, 0, 0.115, 0));
    // o cachecol de tricô: voltas trançadas e a ponta com franja
    this.parte(1, this.dentro, 0, 0.98, -0.32, (f) => {
      f.de(TECIDO, 0.02); for (let n = 0; n < 2; n++) for (let i = 0; i < 26; i++) { const a = (i / 26) * PI * 2, q = 0.19 + n * 0.012, em = (b: number): Trio => [sin(b) * q, cos(b) * 0.05 + (n - 0.5) * 0.085, cos(b) * q * 0.98]; f.osso(em(a), em(a + 0.24), 0.052, 0.058, i % 6 < 3 ? 0x58b86a : 0x4aa85c); }
      for (let i = 0; i < 10; i++) f.osso([0.09, -0.08 - i * 0.055, -0.2 - sin(i * 0.3) * 0.02], [0.18, -0.09 - i * 0.055, -0.19 - sin(i * 0.3) * 0.02], 0.033, 0.033, (i >> 1) % 2 ? 0xf4ead8 : 0x58b86a);
      for (let i = 0; i < 6; i++) f.osso([0.075 + i * 0.022, -0.6, -0.2], [0.07 + i * 0.026, -0.69, -0.205], 0.01, 0.007, i % 2 ? 0xf4ead8 : 0x58b86a, { k: 0.004 });
    });
    this.cabeca = this.parte(2, this.dentro, 0, 1.22, -0.42, (f) => {
      f.de(PELO, 0.04).osso([0, -0.2, 0.08], [0, -0.05, 0.02], 0.13, 0.14, L).esfera(0.215, L, 0, 0.01, 0, { escala: [1.1, 0.9, 0.98] }).osso([0, -0.045, -0.12], [0, -0.06, -0.4], 0.11, 0.03, L).osso([0, -0.085, -0.12], [0, -0.09, -0.37], 0.08, 0.026, C, { k: 0.015 });
      for (const d of [-1, 1]) f.esfera(0.1, C, d * 0.14, -0.08, -0.08, { escala: [1.1, 0.75, 1], k: 0.02 }).osso([d * 0.2, -0.07, -0.04], [d * 0.31, -0.12, 0.03], 0.06, 0.01, C, { k: 0.02 }).osso([d * 0.19, -0.02, -0.02], [d * 0.3, -0.03, 0.05], 0.05, 0.01, L, { k: 0.02 })
        .osso([d * 0.13, 0.13, 0.02], [d * 0.21, 0.4, 0.03], 0.095, 0.014, L, { k: 0.02 }).osso([d * 0.135, 0.16, -0.055], [d * 0.195, 0.33, -0.03], 0.05, 0.01, E, { tira: true, k: 0.012 }).esfera(0.06, E, d * 0.215, 0.41, 0.03, { tinge: true }).osso([d * 0.045, 0.1, -0.18], [d * 0.13, 0.125, -0.145], 0.018, 0.012, 0xb8522a, { k: 0.014 })
        .osso([0, -0.095, -0.38], [d * 0.075, -0.1, -0.24], 0.007, 0.007, 0x7a2f24, { tira: true, k: 0.005 });
      f.de(OLHO).esfera(0.034, 0x2a1a1a, 0, -0.045, -0.425, { escala: [1.1, 0.9, 0.9] });
    });
    for (const d of [-1, 1]) this.olho(this.cabeca, d * 0.1, 0.055, -0.182, 0.026, 0xf0c04a);
    this.rabo = this.parte(2, this.dentro, 0, 0.62, 0.5, (f) => { f.de(PELO, 0.03).membro([[0, -0.03, -0.08], [0, 0.06, 0.16], [0, 0.24, 0.42], [0, 0.5, 0.62], [0, 0.78, 0.68]], (t) => 0.06 + sin(Math.min(1, t * 1.12) * PI) * 0.12, (t) => (t > 0.72 ? C : L), 20); for (let i = 0; i < 9; i++) { const a = i * 2.4; f.osso([sin(a) * 0.06, 0.5 + i * 0.02, 0.6 + cos(a) * 0.06], [sin(a) * 0.15, 0.62 + i * 0.022, 0.66 + cos(a) * 0.13], 0.05, 0.012, i > 3 ? C : L); } });
    for (const [x, z] of [[-0.2, -0.18], [0.2, -0.18], [-0.2, 0.36], [0.2, 0.36]] as const) this.patas.push(this.parte(2, this.dentro, x, 0.42, z, (f) => {
      f.de(PELO, 0.025).osso([0, 0.05, 0], [0, -0.17, 0.01], 0.085, 0.058, L).osso([0, -0.17, 0.01], [0, -0.32, 0], 0.056, 0.05, E, { k: 0.01 }).esfera(0.068, E, 0, -0.35, -0.025, { escala: [1, 0.72, 1.3] }); for (const t of [-1, 0, 1]) f.esfera(0.024, E, t * 0.034, -0.36, -0.1 + abs(t) * 0.014, { k: 0.007 });
    }));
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
    const alto = this.dentro, P = 0x2a2c44, Q = 0x3a3c5c;
    for (const d of [-1, 1]) this.asas.push(this.parte(0, alto, d * 0.16, 0.12, 0.04, (f) => {
      // folhas de planilha, uma por cima da outra, com a ponta virada
      f.de(PAREDE); for (let n = 0; n < 3; n++) {
        const y = 0.022 * n, giro: Trio = [0.04 * (n - 1), 0, d * n * 0.03];
        f.caixa(0.44, 0.008, 0.6 - n * 0.09, [0xf0f0e4, 0xd8ecdc, 0xf0f0e4][n]!, d * (0.24 + n * 0.4), y, n * 0.06, { raio: 0.003, giro }).caixa(0.43, 0.01, 0.05, 0x3a8a6a, d * (0.24 + n * 0.4), y + 0.001, n * 0.06 - 0.27 + n * 0.045, { raio: 0, giro });
        for (let i = 0; i < 5; i++) f.caixa(0.42, 0.011, 0.007, 0x3a8a6a, d * (0.24 + n * 0.4), y, n * 0.06 - 0.17 + i * 0.09, { raio: 0, giro });
        for (let i = 0; i < 4; i++) f.caixa(0.006, 0.0112, 0.5 - n * 0.09, 0x7ab89a, d * (0.09 + n * 0.4 + i * 0.1), y, n * 0.06 + 0.02, { raio: 0, giro });
        for (let i = 0; i < 6; i++) f.caixa(0.06, 0.012, i % 3 ? 0.016 : 0.045, i % 3 ? 0x3a4a7a : 0xd8423a, d * (0.14 + n * 0.4 + (i % 3) * 0.1), y, n * 0.06 - 0.12 + ((i * 2 + n) % 4) * 0.09, { raio: 0, giro });
      }
      f.de(METAL).capsula(0.008, 0.07, 0xc8ced6, d * 0.42, 0.018, -0.24, { giro: [PI / 2, 0, 0.2] }).capsula(0.008, 0.07, 0xc8ced6, d * 0.45, 0.018, -0.24, { giro: [PI / 2, 0, 0.2] });
      // as penas do ombro, por cima do papel
      f.de(PENA, 0.012); for (let i = 0; i < 6; i++) f.esfera(0.075, i % 2 ? Q : P, d * (0.03 + i * 0.035), 0.03, -0.18 + i * 0.075, { escala: [1.5, 0.35, 0.8], giro: [0, -d * 0.4, 0] });
    }));
    this.parte(2, alto, 0, 0, 0, (f) => {
      f.de(PENA, 0.05).osso([0, 0.08, -0.14], [0, -0.03, 0.2], 0.16, 0.12, P).esfera(0.17, P, 0, -0.01, -0.06, { escala: [1, 1.02, 1.1] }).esfera(0.13, Q, 0, -0.07, -0.12, { k: 0.03 });
      f.k0(0.012); for (let i = 0; i < 14; i++) { const a = (i % 5 - 2) * 0.42, z = -0.2 + Math.floor(i / 5) * 0.1; f.esfera(0.05, i % 2 ? Q : P, sin(a) * 0.15, -0.12 + (1 - cos(a)) * 0.12 - z * 0.12, z, { escala: [0.9, 0.6, 1.4], giro: [0.5, 0, a] }); }
      for (let i = 0; i < 7; i++) { const a = (i - 3) * 0.15; f.osso([(i - 3) * 0.02, -0.03 + (i % 2) * 0.012, 0.16], [sin(a) * 0.42, -0.1 + (i % 2) * 0.012, 0.18 + cos(a) * 0.42], 0.045, 0.03, i % 2 ? Q : P); }
      f.de(PELE, 0.012); for (const d of [-1, 1]) { f.osso([d * 0.07, -0.12, 0.05], [d * 0.075, -0.29, 0.03], 0.024, 0.015, 0xe0a640); for (const a of [-0.5, 0, 0.5, PI]) f.osso([d * 0.075, -0.29, 0.03], [d * 0.075 + sin(a) * 0.08, -0.305, 0.03 - cos(a) * 0.09], 0.015, 0.007, 0xe0a640); }
    });
    this.cabeca = this.parte(2, alto, 0, 0.24, -0.26, (f) => { f.de(PENA, 0.03).osso([0, -0.16, 0.12], [0, -0.02, 0.02], 0.13, 0.13, P).esfera(0.16, P, 0, 0, 0, { escala: [0.98, 0.96, 1.04] }); for (let i = 0; i < 6; i++) f.osso([(i - 2.5) * 0.025, 0.12, -0.03 + (i % 2) * 0.05], [(i - 2.5) * 0.045, 0.2 + (i % 3) * 0.015, 0.1 + (i % 2) * 0.05], 0.03, 0.007, i % 2 ? Q : P, { k: 0.01 }); for (const d of [-1, 1]) f.osso([d * 0.045, 0.1, -0.13], [d * 0.115, 0.075, -0.1], 0.02, 0.014, Q, { k: 0.01 }); });
    this.parte(1, this.cabeca, 0, -0.02, -0.14, (f) => {
      const g: Trio = [-PI / 2, 0, 0]; f.de(LOUCA).cilindro(0.04, 0.045, 0.24, 0x3a6ad8, 0, 0, -0.09, { giro: g }).cilindro(0.043, 0.043, 0.02, 0xf2d24a, 0, 0, -0.2, { giro: g }).cilindro(0.034, 0.038, 0.06, 0x2a4aa0, 0, 0, -0.235, { giro: g }); for (let i = 0; i < 4; i++) f.cilindro(0.04, 0.04, 0.007, 0x23407a, 0, 0, -0.222 - i * 0.012, { giro: g });
      f.de(METAL).osso([0, 0, -0.26], [0, 0, -0.36], 0.033, 0.005, 0xe0c060).caixa(0.014, 0.012, 0.16, 0xe8e8f0, 0, 0.049, -0.06, { raio: 0.004 }).de(OLHO).esfera(0.009, 0x1a2a6a, 0, 0, -0.366);
    });
    for (const d of [-1, 1]) this.olho(this.cabeca, d * 0.085, 0.04, -0.118, 0.03, 0xf0c850);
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
    const G = 0xe8b84a, M = 0x7a4a2a;
    this.parte(0, this.dentro, 0, 1, 0.12, (f) => {
      f.de(PAREDE).caixa(0.7, 0.42, 0.95, 0xd8dce2, 0, -0.02, 0, { raio: 0.07 }).caixa(0.66, 0.1, 0.62, 0xc2c8d2, 0, 0.2, 0.12, { raio: 0.03 }).caixa(0.54, 0.03, 0.46, 0x9fc4d8, 0, 0.25, 0.1, { raio: 0.01 });
      f.de(COURO).caixa(0.54, 0.09, 0.06, 0x2a2f3a, 0, -0.1, -0.455, { raio: 0.01 }).caixa(0.5, 0.022, 0.3, 0x4a5262, 0, -0.145, -0.56, { raio: 0.01 }); f.de(PAREDE); for (let i = 0; i < 4; i++) f.caixa(0.42, 0.004, 0.26, 0xfaf8f0, (i % 2) * 0.012, -0.128 + i * 0.006, -0.55 - i * 0.012, { raio: 0, giro: [0, (i - 1.5) * 0.04, 0] });
      f.caixa(0.24, 0.1, 0.02, 0x3a4252, 0.16, 0.09, -0.475, { raio: 0.008 }).caixa(0.1, 0.05, 0.02, 0x58d08a, 0.2, 0.1, -0.48, { raio: 0.004 }); f.de(LOUCA); for (let i = 0; i < 3; i++) f.cilindro(0.014, 0.014, 0.02, [0xd8423a, 0xf2d24a, 0x58b86a][i]!, 0.07 + i * 0.035, 0.065, -0.485, { giro: [PI / 2, 0, 0] });
      f.de(PAREDE).caixa(0.48, 0.36, 0.02, 0xb8c0ca, 0, 0.36, 0.42, { giro: [0.35, 0, 0], raio: 0.008 }); for (let i = 0; i < 3; i++) f.caixa(0.4, 0.34, 0.005, 0xfaf8f0, 0.01 * i, 0.4 + i * 0.012, 0.4 - i * 0.008, { giro: [0.35, 0, (i - 1) * 0.04], raio: 0 });
      for (const d of [-1, 1]) for (let i = 0; i < 6; i++) f.caixa(0.006, 0.012, 0.16, 0x8a94a2, d * 0.351, -0.12 + i * 0.022, 0.32, { raio: 0 });
    });
    for (const [x, z] of [[-0.26, -0.22], [0.26, -0.22], [-0.26, 0.48], [0.26, 0.48]] as const) this.pernas.push(this.parte(0, this.dentro, x, 0.72, z, (f) => { f.de(PELO, 0.025).osso([0, 0.08, 0], [0, -0.28, 0], 0.075, 0.042, G).esfera(0.052, G, 0, -0.32, 0).osso([0, -0.32, 0], [0, -0.62, 0], 0.042, 0.036, G); for (const [y, a] of [[-0.05, 0.5], [-0.17, 2.4], [-0.02, 3.6], [-0.42, 1], [-0.5, 3]] as const) f.esfera(0.042, 0xb87830, sin(a) * 0.055, y, cos(a) * 0.055, { tinge: true }); f.de(COURO, 0.01).cilindro(0.052, 0.066, 0.09, M, 0, -0.665, 0).caixa(0.012, 0.08, 0.08, M, 0, -0.67, -0.05, { tira: true, raio: 0.004 }); }));
    this.pescoco = this.parte(1, this.dentro, 0, 1.22, -0.24, (f) => {
      // duas hastes, molas e uma junta, como uma luminária de mesa
      f.de(METAL).cilindro(0.11, 0.13, 0.05, 0x8a2a24, 0, 0.0, -0.01); for (const d of [-0.045, 0.045]) f.cilindro(0.017, 0.017, 0.8, 0xd8423a, d, 0.36, 0.12, { giro: [0.3, 0, 0] }).cilindro(0.017, 0.017, 0.7, 0xd8423a, d, 1.05, 0.06, { giro: [-0.5, 0, 0] });
      for (const [y, z] of [[0.74, 0.24], [0.02, 0.02], [1.35, -0.1]] as const) f.cilindro(0.05, 0.05, 0.13, 0x8a2a24, 0, y, z, { giro: [0, 0, PI / 2] }).cilindro(0.026, 0.026, 0.16, 0xe0c060, 0, y, z, { giro: [0, 0, PI / 2] });
      const mola = (a: Trio, b: Trio, voltas: number) => { let q: Trio | undefined; for (let i = 0; i <= voltas * 8; i++) { const t = i / (voltas * 8), g = i * (PI / 4), w: Trio = [a[0] + (b[0] - a[0]) * t + cos(g) * 0.026, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t + sin(g) * 0.026]; if (q) f.osso(q, w, 0.006, 0.006, 0xc8ced6); q = w; } };
      mola([0, 0.14, 0.05], [0, 0.56, 0.18], 11); mola([0, 0.86, 0.17], [0, 1.16, 0.0], 8);
      f.de(COURO).tuboLiso([[0.05, 0.05, 0.06], [0.09, 0.45, 0.22], [0.07, 0.78, 0.3], [0.06, 1.1, 0.12], [0.03, 1.36, -0.08]], 0.009, 0x23252e);
    });
    this.cabeca = this.parte(1, this.pescoco, 0, 1.38, -0.14, (f) => { f.de(METAL).por(new T.CylinderGeometry(0.1, 0.24, 0.26, 36, 2, true), 0xd8423a, 0, 0.02, 0.02, { giro: [0.9, 0, 0] }).por(new T.CylinderGeometry(0.096, 0.235, 0.26, 36, 2, true).scale(-1, 1, 1), 0xfff0c8, 0, 0.02, 0.02, { giro: [0.9, 0, 0] }).por(new T.TorusGeometry(0.238, 0.01, 8, 40), 0xf06a50, 0, 0.02 - cos(0.9) * 0.13, 0.02 - sin(0.9) * 0.13, { giro: [0.9 + PI / 2, 0, 0] }).cilindro(0.06, 0.1, 0.06, 0x8a2a24, 0, 0.02 + cos(0.9) * 0.15, 0.02 + sin(0.9) * 0.15, { giro: [0.9, 0, 0] }); });
    this.parte(2, this.cabeca, 0, 0, 0, (f) => {
      f.de(PELO, 0.03).osso([0, 0.02, -0.06], [0, -0.1, -0.22], 0.11, 0.08, G).esfera(0.088, 0xf4dca0, 0, -0.135, -0.275, { escala: [1.12, 0.8, 1] }).esfera(0.05, 0xb87830, 0.06, 0.06, -0.11, { tinge: true }).esfera(0.04, 0xb87830, -0.07, 0.03, -0.06, { tinge: true });
      for (const d of [-1, 1]) f.osso([d * 0.06, 0.08, 0.0], [d * 0.065, 0.28, 0.02], 0.024, 0.016, G, { k: 0.012 }).esfera(0.036, M, d * 0.065, 0.305, 0.02, { k: 0.008 }).osso([d * 0.09, 0.05, -0.02], [d * 0.26, 0.1, 0.02], 0.045, 0.014, G, { k: 0.02 }).osso([d * 0.13, 0.055, -0.045], [d * 0.22, 0.085, -0.015], 0.022, 0.008, 0xf0b8a0, { tira: true, k: 0.008 }).esfera(0.013, 0x5a3420, d * 0.035, -0.105, -0.355, { tira: true, k: 0.005 }).osso([0, -0.165, -0.36], [d * 0.06, -0.15, -0.33], 0.007, 0.006, 0x7a4a2a, { tira: true, k: 0.004 });
    });
    // recados colados fazem as manchas
    this.parte(2, this.dentro, 0, 1, 0.12, (f) => { f.de(PAREDE); for (let i = 0; i < 16; i++) { const d = i % 2 ? 1 : -1, n = i >> 1, y = 0.13 - (n % 3) * 0.14, z = -0.36 + n * 0.1, giro: Trio = [(i % 5 - 2) * 0.12, 0, d * 0.1]; f.caixa(0.008, 0.13, 0.13, [0xf0a63c, 0xf27aa8, 0x8ad06a, 0xf2d24a][i % 4]!, d * 0.36, y, z, { raio: 0.002, giro }); for (let k = 0; k < 3; k++) f.caixa(0.006, 0.008, 0.09 - (k % 2) * 0.03, 0x4a4a5a, d * 0.3645, y + 0.03 - k * 0.028, z, { raio: 0, giro }); } });
    for (const d of [-1, 1]) this.olho(this.cabeca, d * 0.09, 0.02, -0.18, 0.03);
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
      // o crachá, com a foto, o nome e a presilha
      this.parte(0, g, 0, 0, 0, (f) => { f.de(LOUCA, 0.02).caixa(0.05, 0.24, 0.32, 0xf4f0e4, 0, 0, 0, { raio: 0.024 }).esfera(0.1, 0xf4f0e4, 0, 0, 0.02, { escala: [0.42, 1.02, 1.5] }); f.de(PAREDE); for (const d of [-1, 1]) { f.caixa(0.012, 0.055, 0.3, 0x3a6ad8, d * 0.042, 0.075, 0, { raio: 0.004, giro: [0, 0, d * 0.16] }).caixa(0.01, 0.1, 0.085, 0xa8d0e8, d * 0.044, -0.03, 0.02, { raio: 0.004 }).esfera(0.022, 0xe0b890, d * 0.048, -0.02, 0.02, { escala: [0.4, 1.1, 1] }).esfera(0.026, 0x3a2a24, d * 0.047, -0.002, 0.022, { escala: [0.4, 0.8, 1.05] }).esfera(0.03, 0xd8584a, d * 0.046, -0.068, 0.02, { escala: [0.4, 0.6, 1.2] }); for (let k = 0; k < 3; k++) f.caixa(0.01, 0.011, 0.08 - k * 0.015, 0x6a7482, d * 0.04, 0.0 - k * 0.026, 0.115, { raio: 0 }); } });
      this.parte(1, g, 0, 0, 0.17, (f) => { f.de(TECIDO, 0.01); for (const d of [-1, 1]) f.membro([[0, 0, 0], [0, d * 0.08, 0.1], [0, d * 0.15, 0.24], [0, d * 0.04, 0.32]], (t) => 0.016 + sin(t * PI) * 0.008, 0x3aa0c8, 8, { escala: [1, 1, 1] }); f.de(METAL).cilindro(0.022, 0.022, 0.03, 0xd8dce2, 0, 0, 0.01, { giro: [0, 0, PI / 2] }).caixa(0.026, 0.05, 0.05, 0xc8ced6, 0, 0, 0.0, { raio: 0.008 }); });
      this.parte(2, g, 0, 0, -0.17, (f) => { f.de(PELE, 0.02).osso([0, 0, 0.03], [0, -0.005, -0.055], 0.052, 0.026, 0xf0a63c).osso([0, 0.05, 0.03], [0, -0.05, 0.03], 0.045, 0.045, 0xf0a63c).osso([0, 0.012, -0.07], [0, 0.014, -0.09], 0.019, 0.013, 0xe8843c, { k: 0.006 }).osso([0, -0.018, -0.066], [0, -0.022, -0.084], 0.017, 0.011, 0xe8843c, { k: 0.006 }); f.de(FOLHA, 0.008); for (let k = 0; k < 4; k++) f.osso([0, 0.09 + k * 0.004, 0.06 + k * 0.05], [0, 0.17 - k * 0.012, 0.11 + k * 0.055], 0.014, 0.005, 0xf0a63c); });
      if (i < 3) for (const d of [-1, 1]) this.olho(g, d * 0.045, 0.03, -0.165, 0.022, 0xffffff);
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
    const M = 0xa8784a, C = 0xd8a870;
    for (const d of [-1, 1]) this.asas.push(this.parte(0, this.dentro, d * 0.16, 1.62, 0.02, (f) => {
      f.de(PAREDE); for (let n = 0; n < 4; n++) {
        const x = d * (0.14 + n * 0.1), y = -0.32 - n * 0.09, z = n * 0.03, giro: Trio = [0, d * 0.12, d * 0.16 * n], v = new T.Vector3(), e = new T.Euler(...giro), em = (dx: number, dy: number): Trio => { v.set(dx, dy, -0.006).applyEuler(e); return [x + v.x, y + v.y, z + v.z]; };
        f.caixa(0.34, 0.6 - n * 0.06, 0.009, n % 2 ? 0xe8e4d4 : 0xd8d4c4, x, y, z, { raio: 0.003, giro }).caixa(0.29, 0.05, 0.006, 0x33333c, ...em(0, 0.22 - n * 0.03), { raio: 0, giro }).caixa(0.13, 0.13, 0.006, [0x8a9aa8, 0xa88a7a, 0x7a9a8a, 0x9a8aa8][n]!, ...em(-0.075, 0.1 - n * 0.03), { raio: 0, giro });
        for (let i = 0; i < 4; i++) f.caixa(0.12, 0.01, 0.006, 0x6a6a74, ...em(0.075, 0.15 - n * 0.03 - i * 0.03), { raio: 0, giro }); for (let i = 0; i < 6; i++) f.caixa(i % 3 === 2 ? 0.18 : 0.28, 0.01, 0.006, 0x6a6a74, ...em(i % 3 === 2 ? -0.05 : 0, -0.0 - n * 0.03 - i * 0.032), { raio: 0, giro });
      }
      f.de(PENA, 0.02); for (let i = 0; i < 5; i++) f.esfera(0.09, i % 2 ? M : C, d * (0.0 + i * 0.07), -0.02 - i * 0.03, 0.0, { escala: [1, 1.2, 0.45] });
    }));
    this.parte(1, this.dentro, 0, 0, 0, (f) => {
      f.de(METAL).cilindro(0.15, 0.17, 1.55, 0x8a9098, 0, 0.95, 0).cilindro(0.18, 0.3, 0.12, 0x6a7078, 0, 0.2, 0).cilindro(0.3, 0.32, 0.14, 0x5a6068, 0, 0.07, 0); for (const y of [0.32, 0.9, 1.5]) f.por(new T.TorusGeometry(0.168, 0.018, 8, 30), 0x6a7078, 0, y, 0, { giro: [PI / 2, 0, 0] }); for (let i = 0; i < 6; i++) f.cilindro(0.022, 0.022, 0.03, 0x3a3f48, cos(i * 1.047) * 0.25, 0.15, sin(i * 1.047) * 0.25);
      for (let i = 0; i < 8; i++) f.capsula(0.008, 1.0, 0x7a8088, cos(i * 0.785) * 0.163, 1.2, sin(i * 0.785) * 0.163);
      f.de(PAREDE); for (const [y, a, cor] of [[0.5, 0, 0xf2d24a], [0.85, 0.7, 0xf27aa8], [1.15, -0.5, 0x6ad0c0], [0.72, 2.6, 0xf0a63c], [1.3, 3.4, 0xa8d86a]] as const) { const g: Trio = [0, a, 0.08]; f.caixa(0.17, 0.22, 0.01, cor, -sin(a) * 0.187, y, -cos(a) * 0.187, { giro: g, raio: 0.003 }).caixa(0.12, 0.025, 0.012, 0x3a3a44, -sin(a) * 0.189, y + 0.06, -cos(a) * 0.189, { giro: g, raio: 0 }); for (let k = 0; k < 4; k++) f.caixa(0.022, 0.05, 0.012, k % 2 ? 0xffffff : cor, -sin(a) * 0.188 + cos(a) * (k - 1.5) * 0.035, y - 0.1, -cos(a) * 0.188 - sin(a) * (k - 1.5) * 0.035, { giro: g, raio: 0 }); }
      // as garras que seguram o poste
      f.de(PELE, 0.012); for (const d of [-1, 1]) for (const t of [-1, 0, 1]) f.membro([[d * 0.09, 1.68, -0.12], [d * 0.09 + t * 0.03, 1.64, -0.19], [d * 0.09 + t * 0.04, 1.57, -0.185]], (k) => 0.026 - k * 0.012, 0xf0a63c, 5);
    });
    this.cabeca = this.parte(2, this.dentro, 0, 1.95, 0, (f) => {
      f.de(PENA, 0.05).esfera(0.36, M, 0, 0, 0, { escala: [1.12, 0.92, 0.88] }).osso([0, -0.3, 0], [0, -0.1, 0], 0.25, 0.3, M);
      for (const d of [-1, 1]) f.osso([d * 0.2, 0.2, -0.05], [d * 0.36, 0.46, 0.0], 0.1, 0.014, M, { k: 0.04 }).osso([d * 0.2, 0.2, -0.12], [d * 0.32, 0.38, -0.06], 0.04, 0.01, C, { k: 0.012 }).osso([d * 0.05, 0.13, -0.32], [d * 0.33, 0.25, -0.24], 0.05, 0.03, 0x7a5430, { k: 0.02 });
      f.k0(0.012); for (let i = 0; i < 18; i++) { const l = Math.floor(i / 5), a = ((i % 5) - 2 + (l % 2) * 0.5) * 0.36; f.esfera(0.058, l % 2 ? C : 0xc89058, sin(a) * 0.31, -0.17 - l * 0.055, -cos(a) * (0.29 - l * 0.012), { escala: [1, 1.15, 0.45], giro: [0.25, -a, 0] }); }
      // olhos de semáforo, com viseira
      f.de(METAL); for (const d of [-1, 1]) f.cilindro(0.165, 0.165, 0.09, 0x3a3f4a, d * 0.16, 0.03, -0.29, { giro: [PI / 2, 0, 0] }).por(new T.TorusGeometry(0.165, 0.024, 10, 36), 0xf0d8a8, d * 0.16, 0.03, -0.337).por(new T.TorusGeometry(0.15, 0.02, 8, 24, PI), 0x2a2e38, d * 0.16, 0.05, -0.38, { escala: [1, 1, 3.2] });
      f.de(COURO, 0.012).osso([0, -0.05, -0.36], [0, -0.17, -0.41], 0.055, 0.012, 0xf0a63c).osso([0, -0.06, -0.35], [0, -0.13, -0.37], 0.05, 0.02, 0xd8862a);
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
    const A = 0x3a78c8, CL = 0xa8d0e8;
    this.parte(0, this.dentro, 0, 0.9, 0, (f) => {
      f.de(LOUCA, 0.12).caixa(1.46, 1.05, 3.4, A, 0, 0.32, 0, { raio: 0.38 }).esfera(0.7, A, 0, 0.28, -1.25, { escala: [1.02, 0.86, 1] }).esfera(0.62, A, 0, 0.32, 1.35, { escala: [1.05, 0.8, 1] });
      f.de(PAREDE).caixa(1.2, 0.08, 2.8, 0xf4ead8, 0, 0.86, 0, { raio: 0.035 }).caixa(0.5, 0.1, 0.7, 0xd8dce2, 0, 0.92, 0.5, { raio: 0.03 }); f.de(METAL).caixa(1.52, 0.07, 3.1, 0xf0a63c, 0, 0.0, 0, { raio: 0.03 }).caixa(1.515, 0.03, 3.0, 0xf4ead8, 0, 0.1, 0, { raio: 0.012 });
      f.de(COURO).caixa(0.86, 0.22, 0.08, 0x1a1c28, 0, 0.72, -1.83, { raio: 0.03 }); f.de(PAREDE); for (let i = 0; i < 9; i++) if (i !== 3) f.caixa(0.05, 0.1 - (i % 3) * 0.02, 0.03, 0xffb84a, -0.32 + i * 0.08, 0.72, -1.865, { raio: 0 });
      f.de(LOUCA).caixa(1.15, 0.42, 0.06, 0x8ad0e8, 0, 0.42, -1.9, { raio: 0.025, giro: [-0.12, 0, 0] }).de(COURO).caixa(0.03, 0.42, 0.07, 0x23407a, 0, 0.42, -1.905, { giro: [-0.12, 0, 0] });
      for (const d of [-1, 1]) for (const z of [-1.1, 1.1]) { const g: Trio = [0, 0, PI / 2]; f.de(COURO).por(new T.TorusGeometry(0.2, 0.075, 12, 32), 0x23252e, d * 0.7, -0.24, z, { giro: [0, PI / 2, 0] }).de(METAL).cilindro(0.15, 0.15, 0.1, 0xc8ced6, d * 0.7, -0.24, z, { giro: g }).cilindro(0.05, 0.05, 0.14, 0x8a94a2, d * 0.7, -0.24, z, { giro: g }); for (let k = 0; k < 5; k++) f.cilindro(0.018, 0.018, 0.125, 0x5a6272, d * 0.7, -0.24 + sin(k * 1.257) * 0.09, z + cos(k * 1.257) * 0.09, { giro: g }); }
      // o respiro, em cima
      f.de(PELE, 0.03).esfera(0.13, 0x2f66b0, 0, 0.9, -0.95, { escala: [1.2, 0.5, 1.4] }).esfera(0.05, 0x16305a, 0, 0.97, -0.95, { escala: [1, 0.8, 1.6], tira: true });
    });
    this.parte(1, this.dentro, 0, 1.3, 0, (f) => { for (const d of [-1, 1]) for (let i = 0; i < 5; i++) {
      const z = -1.2 + i * 0.6, x = d * 0.745; f.de(METAL).caixa(0.05, 0.5, 0.52, 0xd8dce2, x - d * 0.012, 0.02, z, { raio: 0.02 }).de(PAREDE).caixa(0.05, 0.44, 0.46, 0xffe0a0, x + d * 0.002, 0.02, z, { raio: 0.015 });
      const s = [0xe8b890, 0x9a6a4a, 0xc88a64][i % 3]!; f.de(PELE, 0.02).esfera(0.088, s, x + d * 0.012, -0.0, z + 0.06, { escala: [0.42, 1.1, 0.95] }).esfera(0.022, s, x + d * 0.045, -0.01, z + 0.0, { k: 0.01 }).de(TECIDO, 0.02).esfera(0.13, [0x4f9a8a, 0xb8574a, 0x5a62a0][i % 3]!, x + d * 0.01, -0.17, z + 0.06, { escala: [0.35, 0.6, 1.2] }).de(PELO, 0.012).esfera(0.095, [0x5a3a2a, 0x2b1d18, 0x8a6a4a][i % 3]!, x + d * 0.006, 0.045, z + 0.085, { escala: [0.42, 0.85, 0.95] });
      f.de(PELE).osso([x + d * 0.044, 0.005, z + 0.02], [x + d * 0.044, 0.0, z + 0.05], 0.006, 0.006, 0x3a2420);
    } });
    const barriga = this.parte(2, this.dentro, 0, 0.72, -0.3, (f) => {
      f.de(PELE, 0.06).osso([0, -0.02, -1.0], [0, -0.03, 1.1], 0.58, 0.42, CL, { escala: [1.06, 0.72, 1] }).esfera(0.52, CL, 0, 0.02, -1.25, { escala: [1.22, 0.7, 0.9] });
      f.k0(0.025); for (let i = 0; i < 9; i++) { const x = (i - 4) * 0.12, y = -0.44 + abs(i - 4) ** 1.7 * 0.017; f.osso([x, y + 0.06, -1.6 + abs(i - 4) * 0.04], [x, y, -1.0], 0.02, 0.026, 0x6aa0c8, { tira: true }).osso([x, y, -1.0], [x * 0.85, y + 0.05, 0.6], 0.026, 0.014, 0x6aa0c8, { tira: true }); }
      // a boca larga, que sorri de um lado ao outro
      let q: Trio | undefined; for (let i = 0; i <= 14; i++) { const a = (i / 14 - 0.5) * 2.5, w: Trio = [sin(a) * 0.64, 0.1 + (1 - cos(a)) * 0.12, -1.25 - cos(a) * 0.48]; if (q) f.osso(q, w, 0.026, 0.026, 0x3a5a80, { tira: true }); q = w; }
    });
    for (const d of [-1, 1]) this.olho(barriga, d * 0.66, 0.24, -1.24, 0.058, 0xffffff);
    this.cauda = this.parte(2, this.dentro, 0, 1.05, 1.7, (f) => {
      f.de(PELE, 0.08).membro([[0, 0, -0.2], [0, 0.02, 0.4], [0, 0.12, 0.9], [0, 0.24, 1.35]], (t) => 0.5 - t * 0.38, A, 10);
      for (const d of [-1, 1]) for (let i = 0; i < 5; i++) { const em = (t: number): Trio => [d * t * 0.85, 0.26 + t * 0.05, 1.32 + t * t * 0.34]; f.osso(em(i / 5), em((i + 1) / 5), 0.14 - i * 0.02, 0.12 - i * 0.021, A, { escala: [1, 0.45, 1], k: 0.05 }); }
    });
    for (const d of [-1, 1]) this.nadadeiras.push(this.parte(2, this.dentro, d * 0.7, 0.62, -0.7, (f) => { f.de(PELE, 0.05); for (let i = 0; i < 6; i++) { const em = (t: number): Trio => [d * (t * 0.9 - 0.06), -0.05 - t * 0.04, t * t * 0.42]; f.osso(em(i / 6), em((i + 1) / 6), 0.17 + sin((i / 6) * PI) * 0.05 - i * 0.012, 0.17 + sin(((i + 1) / 6) * PI) * 0.05 - (i + 1) * 0.02, 0x2f66b0, { escala: [1, 0.38, 1] }); } }));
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
      const g: Trio = [PI / 2, 0, 0]; f.de(METAL).caixa(0.78, 0.84, 0.32, 0x5a6272, 0, 0, 0, { raio: 0.09 }).caixa(0.84, 0.07, 0.38, 0x434a58, 0, 0.4, 0, { raio: 0.03 }).caixa(0.84, 0.07, 0.38, 0x434a58, 0, -0.38, 0, { raio: 0.03 }).de(PAREDE).cilindro(0.31, 0.31, 0.04, 0xf4f0e4, 0, 0.06, -0.165, { giro: g }).de(METAL).por(new T.TorusGeometry(0.318, 0.028, 12, 48), 0xc8ced6, 0, 0.06, -0.18).caixa(0.46, 0.05, 0.05, 0x16181e, 0, -0.31, -0.165);
      for (const [x, y] of [[-1, 1], [1, 1], [-1, -1], [1, -1]] as const) f.cilindro(0.022, 0.022, 0.02, 0xc8ced6, x * 0.33, 0.01 + y * 0.31, -0.165, { giro: g }); f.cilindro(0.05, 0.05, 0.04, 0xd8b45a, 0.3, -0.24, -0.165, { giro: g }).caixa(0.012, 0.05, 0.045, 0x3a2a10, 0.3, -0.24, -0.17);
      const c: Trio = [0.1, 0, 0.06]; f.de(PAREDE).caixa(0.3, 0.24, 0.008, 0xf4e8c0, 0.04, -0.46, -0.17, { giro: c, raio: 0.002 }).caixa(0.26, 0.03, 0.01, 0xd8423a, 0.035, -0.375, -0.163, { giro: c, raio: 0 }); for (let i = 0; i < 4; i++) for (let k = 0; k < 4; k++) f.caixa(0.045, 0.012, 0.01, 0x7a6a50, -0.05 + k * 0.06, -0.42 - i * 0.032, -0.167 - i * 0.003, { giro: c, raio: 0 });
      for (let i = 0; i < 60; i++) { const a = (i / 60) * PI * 2, h = i % 5 === 0, q = i % 15 === 0; f.caixa(h ? 0.018 : 0.006, q ? 0.06 : h ? 0.035 : 0.016, 0.01, 0x2a2c38, sin(a) * (q ? 0.25 : 0.265), 0.06 + cos(a) * (q ? 0.25 : 0.265), -0.188, { giro: [0, 0, -a], raio: 0 }); }
      f.caixa(0.03, 0.16, 0.012, 0x2a2c38, 0, -0.01, -0.2, { raio: 0.004 });
    });
    this.ponteiro = this.parte(1, this.cabeca, 0, 0.44, -0.205, (f) => f.de(METAL).caixa(0.016, 0.24, 0.01, 0xd8423a, 0, 0.09, 0, { raio: 0.004 }).cilindro(0.03, 0.03, 0.016, 0xd8423a, 0, 0, 0, { giro: [PI / 2, 0, 0] }));
    this.parte(2, this.dentro, 0, 1.25, 0, (f) => {
      const P = 0xe8705a, Q = 0xf09a80; f.de(PELE, 0.08).esfera(0.5, P, 0, 0.02, 0, { escala: [1.1, 0.85, 1] }).esfera(0.42, Q, 0, -0.16, -0.08, { escala: [1.05, 0.62, 1] }).esfera(0.36, P, 0, 0.2, 0.16, { escala: [1.15, 0.9, 1] });
      for (let i = 0; i < 8; i++) { const a = (i / 8) * PI * 2 + PI / 8; f.osso([sin(a) * 0.2, -0.12, cos(a) * 0.2], [sin(a) * 0.46, -0.2, cos(a) * 0.44], 0.16, 0.075, P, { k: 0.05 }); }
      // as pálpebras e uma boca apertada
      for (const d of [-1, 1]) f.esfera(0.105, P, d * 0.2, 0.09, -0.4, { k: 0.02 }).osso([d * 0.11, 0.16, -0.47], [d * 0.29, 0.13, -0.42], 0.03, 0.024, 0xb84a3a, { k: 0.02 }).esfera(0.07, 0xf0a090, d * 0.3, -0.05, -0.42, { tinge: true }).osso([0, -0.09, -0.5], [d * 0.08, -0.105, -0.485], 0.012, 0.01, 0x8a2f2a, { tira: true, k: 0.008 });
      f.k0(0.012); for (let i = 0; i < 16; i++) { const a = 1.2 + i * 0.27; f.esfera(0.028 + (i % 3) * 0.013, 0xf8c0a0, sin(a) * 0.5, 0.12 + (i % 3) * 0.09, -cos(a) * 0.45 + 0.02, { escala: [1, 0.8, 1] }); }
    });
    for (const d of [-1, 1]) this.olho(this.dentro, d * 0.2, 1.33, -0.485, 0.05, 0xfff0d0);
    const CORES = [0x3a3f52, 0xd8423a, 0x3a6ad8, 0xe0a640, 0x3a3f52, 0x58b86a, 0xe8e4d8, 0xa04fc0];
    const COISAS: ((f: Formas) => unknown)[] = [
      (f) => f.de(LOUCA).cilindro(0.08, 0.07, 0.17, 0xd9a13a, 0, 0, 0).cilindro(0.07, 0.07, 0.012, 0x4a2a1a, 0, 0.081, 0).por(new T.TorusGeometry(0.05, 0.014, 8, 16), 0xd9a13a, 0.1, 0, 0),
      (f) => { for (let k = 0; k < 7; k++) f.caixa(0.26, 0.006, 0.36, k % 3 ? 0xf4f0e4 : 0xdcd6c4, (k % 2) * 0.012, k * 0.008 - 0.025, (k % 3) * 0.008, { raio: 0, giro: [0, (k - 3) * 0.05, 0] }); },
      (f) => { f.de(COURO).caixa(0.42, 0.024, 0.16, 0x3a3f52, 0, 0, 0, { raio: 0.01 }); for (let k = 0; k < 40; k++) f.caixa(0.032, 0.016, 0.028, k % 9 ? 0xc8ced6 : 0xe8a040, -0.18 + (k % 10) * 0.04, 0.016, -0.054 + Math.floor(k / 10) * 0.035, { raio: 0.005 }); },
      (f) => f.de(LOUCA).caixa(0.12, 0.018, 0.23, 0x2c6fd0, 0, 0, 0, { raio: 0.008 }).caixa(0.105, 0.006, 0.2, 0xa8f0e8, 0, 0.009, 0, { raio: 0.002 }),
      (f) => f.de(LOUCA, 0.02).caixa(0.22, 0.05, 0.2, 0xd8423a, 0, -0.045, 0, { raio: 0.02 }).osso([0, -0.04, 0], [0, 0.01, 0], 0.08, 0.05, 0xd8423a).osso([-0.12, 0.05, 0], [0.12, 0.05, 0], 0.026, 0.026, 0xb82f2a, { k: 0.004 }).esfera(0.045, 0xb82f2a, -0.125, 0.035, 0).esfera(0.045, 0xb82f2a, 0.125, 0.035, 0),
      (f) => f.de(COURO).caixa(0.28, 0.24, 0.1, 0x6b4128, 0, 0, 0, { raio: 0.03 }).caixa(0.29, 0.13, 0.11, 0x8a5636, 0, 0.055, 0, { raio: 0.02 }).por(new T.TorusGeometry(0.05, 0.012, 6, 14, PI), 0x4a2a18, 0, 0.12, 0).de(METAL).caixa(0.04, 0.03, 0.12, 0xf0c850, 0, -0.005, 0),
      (f) => { f.de(PAREDE).cilindro(0.06, 0.06, 0.26, 0xf0c850, 0, 0, 0); for (const y of [-0.12, 0.12]) f.cilindro(0.068, 0.068, 0.03, 0xd8423a, 0, y, 0); },
      (f) => f.de(LOUCA, 0.02).osso([0, 0.02, -0.12], [0, 0.03, 0.1], 0.045, 0.05, 0x58b86a).de(METAL).caixa(0.09, 0.03, 0.3, 0x3a3f52, 0, -0.035, 0),
    ];
    for (let i = 0; i < 8; i++) {
      const g = new T.Group(), a = (i / 8) * PI * 2 + PI / 8, elos: T.Group[] = [];
      g.position.set(Math.sin(a) * 0.32, 1.08, Math.cos(a) * 0.3); g.rotation.y = a;
      let pai: T.Object3D = g;
      for (let k = 0; k < 7; k++) { const e = this.parte(0, pai, 0, 0, k ? 0.2 : 0, (f) => { f.de(COURO, 0.012).osso([0, 0, -0.01], [0, 0, 0.21], 0.056 - k * 0.004, 0.052 - k * 0.004, CORES[i]!); for (let n = 0; n < 2; n++) f.esfera(0.024 - k * 0.0015, 0xf8c0a0, 0, -0.05 + k * 0.004, 0.05 + n * 0.1, { escala: [1, 0.6, 1], k: 0.006 }); if (k === 6) f.de(LOUCA).caixa(0.09, 0.06, 0.12, 0x23252e, 0, 0, 0.25, { raio: 0.016 }).de(METAL).caixa(0.05, 0.03, 0.06, 0xd8dce2, 0, 0, 0.32); }); elos.push(e); pai = e; }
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
      f.de(COURO).caixa(0.62, 0.5, 1.05, 0xa8603a, 0, 0, 0, { raio: 0.12 }).caixa(0.636, 0.02, 1.066, 0x6a3a20, 0, 0.05, 0, { raio: 0.008 }).de(METAL).caixa(0.64, 0.012, 1.07, 0xd8b45a, 0, 0.066, 0, { raio: 0.004 }).caixa(0.64, 0.012, 1.07, 0xd8b45a, 0, 0.034, 0, { raio: 0.004 });
      f.de(COURO, 0.02).por(new T.TorusGeometry(0.13, 0.028, 8, 20, PI), 0x5a3018, 0, 0.25, 0.1, { giro: [0, PI / 2, 0] }).esfera(0.045, 0x5a3018, 0, 0.25, -0.03).esfera(0.045, 0x5a3018, 0, 0.25, 0.23);
      for (const z of [-0.3, 0.32]) { f.de(COURO).caixa(0.65, 0.53, 0.07, 0x5a3018, 0, 0, z, { raio: 0.025 }); for (const x of [-0.328, 0.328]) f.de(METAL).caixa(0.026, 0.1, 0.09, 0xf0cf70, x, 0.04, z, { raio: 0.01 }).caixa(0.032, 0.05, 0.045, 0x5a3018, x, 0.04, z, { raio: 0.006 }); f.de(TECIDO); for (let i = 0; i < 11; i++) for (const e of [-1, 1]) f.caixa(0.026, 0.006, 0.006, 0xf0d8a0, -0.25 + i * 0.05, 0.267, z + e * 0.027, { raio: 0 }); }
      f.de(METAL); for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) f.esfera(0.07, 0xd8b45a, x * 0.262, y * 0.202, z * 0.477);
      // selos de viagens que não aconteceram
      f.de(PAREDE); for (const [y, z, cor, r] of [[-0.08, 0.08, 0xd8584a, 0.075], [0.14, 0.02, 0x3a90a8, 0.055], [-0.14, -0.1, 0xf2d24a, 0.06]] as const) for (const x of [-1, 1]) f.cilindro(r, r, 0.006, cor, x * 0.312, y, z, { giro: [0, 0, PI / 2] }).cilindro(r * 0.7, r * 0.7, 0.008, 0xf4f0e4, x * 0.312, y, z, { giro: [0, 0, PI / 2] });
      f.caixa(0.012, 0.16, 0.11, 0xf4f0e4, 0.34, -0.14, 0.2, { raio: 0.003, giro: [0.2, 0, 0] }).caixa(0.014, 0.04, 0.09, 0xd8423a, 0.342, -0.1, 0.207, { raio: 0, giro: [0.2, 0, 0] });
    });
    for (const d of [-1, 1]) {
      const ombro = new T.Group(); ombro.position.set(d * 0.3, 1.02, -0.12); this.dentro.add(ombro);
      const dobras: T.Group[] = [];
      let pai: T.Object3D = ombro;
      for (let k = 0; k < 4; k++) {
        const l = 0.5 - k * 0.03, p = 0.82 - k * 0.15;
        const g = this.parte(1, pai, k ? d * (0.5 - (k - 1) * 0.03) : 0, 0, k ? 0.06 : 0, (f) => {
          f.de(PAREDE).caixa(l, 0.01, p, k % 2 ? 0xf4ecd0 : 0xe8dcb4, d * l / 2, 0, 0, { raio: 0.003 }); for (let i = 0; i < 5; i++) f.caixa(l * 0.98, 0.0112, 0.004, 0xc8bc94, d * l / 2, 0, -p / 2 + ((i + 0.5) * p) / 5, { raio: 0 }).caixa(0.004, 0.0112, p * 0.98, 0xc8bc94, d * ((i + 0.5) * l) / 5, 0, 0, { raio: 0 });
          for (const y of [-0.009, 0.009]) { f.caixa(l * 0.96, 0.003, 0.05, 0x5aa8d8, d * l / 2, y, -0.12 + Math.sin(k * 2) * 0.12, { raio: 0, giro: [0, 0.3 * (k % 2 ? 1 : -1), 0] }).caixa(l * 0.5, 0.003, p * 0.32, 0x9ad08a, d * l * 0.45, y, 0.2, { raio: 0, giro: [0, 0.5, 0] }).caixa(l * 0.9, 0.0035, 0.02, 0xe8584f, d * l / 2, y * 1.1, 0.04, { raio: 0, giro: [0, -0.4, 0] }); if (k > 0) f.por(new T.TorusGeometry(0.07, 0.012, 6, 18), 0xd8423a, d * l / 2, y * 1.6, -0.1, { giro: [PI / 2, 0, 0] }); }
        });
        dobras.push(g); pai = g;
      }
      this.asas.push({ ombro, dobras, d });
    }
    this.cabeca = this.parte(2, this.dentro, 0, 1.14, -0.55, (f) => {
      const Z = 0x2a4a9a, F = 0xe8743a; f.de(PENA, 0.05).osso([0, -0.2, 0.22], [0, -0.02, 0.05], 0.17, 0.19, Z).esfera(0.225, Z, 0, 0.05, 0, { escala: [1, 0.96, 1.05] }).esfera(0.15, F, 0, -0.06, -0.09, { escala: [1.12, 0.8, 0.95], k: 0.02 }).osso([0, -0.12, -0.02], [0, -0.28, 0.12], 0.14, 0.12, F, { k: 0.02 });
      for (const d of [-1, 1]) f.osso([d * 0.05, 0.175, -0.16], [d * 0.15, 0.165, -0.12], 0.022, 0.014, 0x1c3474, { k: 0.012 }).esfera(0.05, F, d * 0.13, -0.02, -0.15, { k: 0.02 });
      for (let i = 0; i < 4; i++) f.osso([(i - 1.5) * 0.04, 0.24, 0.04], [(i - 1.5) * 0.06, 0.29, 0.16], 0.035, 0.008, i % 2 ? 0x3a62c0 : Z, { k: 0.012 });
      f.de(COURO, 0.012).osso([0, 0.035, -0.2], [0, 0.02, -0.4], 0.05, 0.006, 0x2a2430).osso([0, 0.0, -0.2], [0, 0.0, -0.35], 0.036, 0.006, 0x3a3040);
    });
    for (const d of [-1, 1]) {
      this.olho(this.cabeca, d * 0.12, 0.1, -0.185, 0.03);
      this.parte(2, this.dentro, d * 0.1, 0.82, 0.56, (f) => { f.de(PENA, 0.02); for (let i = 0; i < 4; i++) f.membro([[0, i * 0.008, -0.06 + i * 0.02], [d * (0.06 - i * 0.02), i * 0.008 - 0.01, 0.4 - i * 0.08], [d * (0.24 - i * 0.07), -0.03 + i * 0.008, 0.95 - i * 0.2]], (t) => 0.055 - t * 0.042, i % 2 ? 0x3a62c0 : 0x2a4a9a, 8); });
      this.parte(2, this.dentro, d * 0.14, 0.58, 0.05, (f) => { f.de(PELE, 0.015).osso([0, 0.02, 0], [0, -0.28, 0.02], 0.032, 0.02, 0x3a3040).osso([0, -0.28, 0.02], [0, -0.54, 0], 0.024, 0.018, 0x3a3040); for (const a of [-0.45, 0, 0.45, PI]) f.osso([0, -0.54, 0], [sin(a) * 0.13, -0.562, -cos(a) * (a === PI ? 0.09 : 0.15)], 0.02, 0.009, 0x3a3040); });
    }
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
    const LZ = 0x8ad0f0;
    this.parte(1, this.dentro, 0, 1.3, 0, (f) => {
      f.de(PELE, 0.06).osso([0, 0.22, 0], [0, -0.05, 0], 0.17, 0.14, LZ, { escala: [1.25, 1, 0.85] }).osso([0, -0.05, 0], [0, -0.28, 0], 0.14, 0.16, LZ, { escala: [1.15, 1, 0.9] }).osso([0, 0.36, 0], [0, 0.56, 0], 0.075, 0.07, LZ).osso([-0.24, 0.3, 0], [0.24, 0.3, 0], 0.085, 0.085, LZ);
      const g: Trio = [PI / 2, 0, 0]; f.de(LOUCA).cilindro(0.16, 0.16, 0.05, 0x7a3fb0, 0, 0.1, -0.15, { giro: g }).por(new T.TorusGeometry(0.145, 0.018, 10, 36), 0xb06ae0, 0, 0.1, -0.176).de(PAREDE).cilindro(0.13, 0.13, 0.055, 0xf8efd8, 0, 0.1, -0.152, { giro: g }); for (let i = 0; i < 12; i++) { const a = (i / 12) * PI * 2; f.caixa(0.008, 0.02, 0.006, 0x3a2350, sin(a) * 0.108, 0.1 + cos(a) * 0.108, -0.181, { giro: [0, 0, -a], raio: 0 }); }
      for (let i = 0; i < 7; i++) { const a = (i - 3) * 0.24; f.de(PENA, 0.012).esfera(0.06, [0xe8584f, 0xf0a63c, 0xf2d24a, 0x58b86a, 0x3aa0c8, 0x5a62d0, 0xa35ac8][i]!, sin(a) * 0.34, -0.16 - cos(a) * 0.24, 0.12, { giro: [0.35, 0, a], escala: [0.8, 2.6, 0.3] }); }
    });
    this.ponteiro = this.parte(1, this.dentro, 0, 1.4, -0.185, (f) => f.de(METAL).caixa(0.014, 0.1, 0.01, 0x2a1838, 0, 0.045, 0, { raio: 0.003 }).esfera(0.014, 0xd8423a, 0, 0, 0));
    // pernas: garça de um lado, cachorro do outro
    this.parte(0, this.dentro, -0.12, 0.95, 0, (f) => { f.de(TECIDO, 0.01); for (let i = 0; i < 12; i++) f.osso([0, 0.08 - i * 0.08, 0], [0, 0.005 - i * 0.08, 0], 0.056 - i * 0.0012, 0.055 - i * 0.0012, (i >> 1) % 2 ? 0xd8423a : 0xf4ead8); f.de(PELE, 0.015); for (const a of [-0.55, 0, 0.55, PI]) f.osso([0, -0.88, 0], [sin(a) * 0.19, -0.925, -cos(a) * (a === PI ? 0.09 : 0.19)], 0.034, 0.012, 0xd8423a); });
    this.parte(0, this.dentro, 0.12, 0.95, 0, (f) => { f.de(PELO, 0.03).osso([0, 0.08, 0], [0, -0.42, 0.02], 0.11, 0.075, 0xe08a3c).osso([0, -0.42, 0.02], [0, -0.8, 0], 0.075, 0.062, 0xe08a3c).esfera(0.095, 0xfff0dc, 0, -0.86, -0.04, { escala: [1, 0.72, 1.3], k: 0.015 }); for (const t of [-1, 0, 1]) f.esfera(0.034, 0xfff0dc, t * 0.045, -0.87, -0.135 + abs(t) * 0.018, { k: 0.008 }); });
    this.bracos.push(this.parte(2, this.dentro, -0.24, 1.6, 0, (f) => { f.de(COURO, 0.012).membro([[0.02, 0.0, 0], [-0.1, -0.25, -0.02], [-0.2, -0.52, -0.04], [-0.32, -0.8, -0.08]], (t) => 0.06 - t * 0.018, (t) => (Math.floor(t * 9) % 2 ? 0xd8423a : 0x3a6ad8), 22); f.de(PELE, 0.02).membro([[-0.31, -0.78, -0.08], [-0.36, -0.88, -0.1], [-0.33, -0.98, -0.16], [-0.27, -0.95, -0.2]], (t) => 0.06 - t * 0.035, 0xe8705a, 8); for (let i = 0; i < 4; i++) f.esfera(0.016, 0xf8c0a0, -0.375 + i * 0.012, -0.86 - i * 0.03, -0.13 - i * 0.015, { k: 0.005 }); }));
    this.asa = this.parte(2, this.dentro, 0.24, 1.6, 0.04, (f) => {
      f.de(PELE, 0.03).osso([-0.03, 0, -0.04], [0.14, -0.06, 0], 0.075, 0.05, LZ); f.de(PAREDE); for (let k = 0; k < 4; k++) { const x = 0.16 + k * 0.27, y = -0.12 + k * 0.05, a = 0.55 - k * 0.09, giro: Trio = [0, k % 2 ? 0.35 : -0.35, 0]; f.caixa(0.3, a, 0.01, k % 2 ? 0xf4ecd0 : 0xe0508a, x, y, 0, { raio: 0.003, giro }); if (k % 2) for (let i = 0; i < 4; i++) f.caixa(0.28, 0.005, 0.0115, i === 1 ? 0xe8584f : 0x5aa8d8, x, y - a * 0.3 + i * a * 0.2, 0, { raio: 0, giro: [0, 0.35, (i - 1.5) * 0.16] }); else for (const z of [-0.004, 0.004]) f.cilindro(a * 0.24, a * 0.24, 0.006, 0xf8efd8, x, y, z, { giro: [PI / 2, 0, -giro[1]!] }).cilindro(a * 0.13, a * 0.13, 0.009, 0x8a4fd0, x, y, z, { giro: [PI / 2, 0, -giro[1]!] }); }
    });
    this.bracos.push(this.asa);
    this.cabeca = this.parte(0, this.dentro, 0, 2, 0, (f) => {
      const R = 0xb8e4f8; f.de(PELE, 0.04).esfera(0.225, R, 0, 0.02, 0.01, { escala: [0.95, 1.1, 1] }).osso([0, -0.08, -0.07], [0, -0.16, -0.08], 0.13, 0.08, R).osso([0, 0.0, -0.2], [0, -0.045, -0.235], 0.022, 0.028, R, { k: 0.02 });
      for (const d of [-1, 1]) f.osso([d * 0.04, 0.1, -0.19], [d * 0.13, 0.1, -0.16], 0.02, 0.014, 0x8ac4e0, { k: 0.014 }).osso([0, -0.115, -0.2], [d * 0.05, -0.105, -0.185], 0.01, 0.008, 0x6aa8c8, { tira: true, k: 0.008 });
      f.de(PELO, 0.02).osso([-0.12, 0.18, 0.01], [-0.19, 0.38, 0.015], 0.08, 0.014, 0xf09a3c).osso([-0.125, 0.2, -0.05], [-0.18, 0.33, -0.03], 0.04, 0.008, 0xf0a0b8, { tira: true, k: 0.01 }).de(PELE, 0.02).esfera(0.095, 0x7a4fc0, 0.235, 0.05, 0.01, { escala: [0.5, 1, 0.95] }).esfera(0.066, 0xf0a2c0, 0.25, 0.05, -0.03, { escala: [0.45, 0.95, 0.75], k: 0.008 });
      for (const d of [-1, 1]) f.de(PELE, 0.01).membro([[d * 0.03, 0.22, -0.02], [d * 0.07, 0.38, -0.04], [d * 0.13, 0.5, -0.02]], (t) => 0.018 - t * 0.007, 0xf2c84a, 7).de(LOUCA).esfera(0.035, 0x4fd08a, d * 0.13, 0.51, -0.02);
      f.de(METAL); for (let i = 0; i < 9; i++) { const a = (i - 4) * 0.27, em = (t: number, w = 0): Trio => [sin(a) * (0.1 + t) + cos(a) * w, 0.08 + cos(a) * (0.12 + t * 0.9) - sin(a) * w, 0.14 + t * 0.5]; f.osso(em(0), em(0.18), 0.011, 0.007, 0xd8dfe8).osso(em(0.18, -0.02), em(0.18, 0.02), 0.008, 0.008, 0xd8dfe8); for (const w of [-0.02, 0, 0.02]) f.osso(em(0.18, w), em(0.26, w), 0.006, 0.003, 0xd8dfe8); }
    });
    for (const d of [-1, 1]) this.olho(this.cabeca, d * 0.085, 0.045, -0.2, 0.032, 0xffffff);
    this.aura.position.y = 1.4; this.dentro.add(this.aura);
  }
  /** `olhar` de 0 a 4: quanto já viu. `recolhido`: esconde-se de quem o encara. */
  mover(i: Importante, olhar: number, recolhido: number, dt: number): void {
    const c = 0.35 + olhar * 0.1625;
    this.pintar([c, c, c], Math.min(1, olhar / 4) * 0.9, dt);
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
