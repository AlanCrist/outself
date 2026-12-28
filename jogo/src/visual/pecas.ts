import * as T from 'three';
import type { Formas } from './formas';
import { COURO, FOLHA, GRAMA, LOUCA, MADEIRA, METAL, PAREDE, PEDRA, PELE, TECIDO } from './materias';

/** As peças que se repetem pelos lugares do jogo. Cada uma é montada na origem, de frente para +z: `f.em` leva ao lugar. */
const PI = Math.PI, { sin, cos, floor, max, min } = Math;
export const acaso = (i: number) => { const x = sin(i * 127.1 + 3.7) * 43758.5; return x - floor(x); };
type Trio = [number, number, number];
const CREME = 0xf6ead2;

export interface Casinha { l: number; a: number; p: number; parede: number; telhado: number; semente: number; acesas?: readonly boolean[]; alto?: number; porta?: number; dentro?: number }
/** Uma casa de tábuas, com telhas, janelas de venezianas, porta e chaminé. A frente fica em z = p/2. */
export function casa(f: Formas, c: Casinha): void {
  const { l, a, p, semente: s } = c, h = c.alto ?? 1.95, zf = p / 2, escura = new T.Color(c.parede).multiplyScalar(0.8).getHex();
  f.de(PAREDE).caixa(l, a, p, c.parede, 0, a / 2, 0, { raio: 0.01 }).de(PEDRA).caixa(l + 0.14, 0.34, p + 0.14, 0x8f88a8, 0, 0.17, 0, { raio: 0.03 });
  // tábuas sobrepostas, na frente e dos lados
  f.de(MADEIRA); const n = max(4, Math.round((a - 0.35) / 0.3)), e = (a - 0.35) / n;
  for (let i = 0; i < n; i++) { const y = 0.35 + (i + 0.5) * e, cor = i % 3 === (s % 3) ? escura : c.parede; f.caixa(l + 0.03, e * 0.97, 0.03, cor, 0, y, zf + 0.012, { giro: [-0.06, 0, 0], raio: 0.006 }); for (const d of [-1, 1]) f.caixa(0.03, e * 0.97, p, cor, d * (l / 2 + 0.012), y, 0, { giro: [0, 0, d * 0.06], raio: 0.006 }); }
  f.de(PAREDE); for (const d of [-1, 1]) f.caixa(0.16, a, 0.16, CREME, d * (l / 2 - 0.02), a / 2, zf - 0.02, { raio: 0.02 }).caixa(0.14, a, 0.14, CREME, d * (l / 2 - 0.02), a / 2, -zf + 0.02, { raio: 0.02 });
  janelas(f, c, zf); portaDaRua(f, c.porta ?? c.telhado, 0.15, zf);
  // beiral e telhado
  f.de(PAREDE).caixa(l + 0.75, 0.12, p + 0.75, CREME, 0, a + 0.02, 0, { raio: 0.025 }).de(PEDRA).telhado(l + 0.95, h, p + 0.95, c.telhado, 0, a + 0.07, 0).esfera(0.12, c.telhado, 0, a + 0.07 + h, 0);
  // chaminé de tijolos
  const cx = l * 0.27, cz = -p * 0.14; f.de(PEDRA).caixa(0.5, 1.3, 0.5, 0xa86a58, cx, a + 1.15, cz, { raio: 0.02 }); for (let k = 0; k < 6; k++) for (let i = 0; i < 2; i++) f.caixa(0.25, 0.09, 0.53, [0xb87a64, 0x9a5c4c, 0xc48a70][(k + i) % 3]!, cx - 0.13 + i * 0.26 + (k % 2) * 0.02, a + 1.25 + k * 0.105, cz, { raio: 0.012 }); f.caixa(0.62, 0.1, 0.62, 0x6a6480, cx, a + 1.84, cz, { raio: 0.02 }).cilindro(0.13, 0.15, 0.24, 0xc4704f, cx, a + 2, cz);
}
function janelas(f: Formas, c: Casinha, zf: number): void {
  const x = c.l * 0.32; [-x, x].forEach((px, i) => f.em(px, 1.75, zf + 0.04, [0, 0, 0], (g) => janela(g, 1.15, 1.05, c.acesas?.[i] ?? false, new T.Color(c.telhado).getHex(), c.semente + i)));
}
/** Uma janela com moldura, peitoril, venezianas e, às vezes, flores. */
export function janela(f: Formas, l: number, a: number, acesa: boolean, cor: number, s = 0, venezianas = true): void {
  f.de(PAREDE).caixa(l + 0.2, a + 0.2, 0.09, CREME, 0, 0, 0, { raio: 0.02 }).de(acesa ? PAREDE : LOUCA).caixa(l, a, 0.05, acesa ? 0xffd97a : 0x24305a, 0, 0, 0.035, { raio: 0.004 });
  // a cortina, atrás do vidro aceso
  if (acesa) { f.de(TECIDO); for (const d of [-1, 1]) for (let i = 0; i < 3; i++) f.caixa(0.09, a * 0.96, 0.02, i % 2 ? 0xf0a860 : 0xe89850, d * (l / 2 - 0.05 - i * 0.075), 0, 0.055, { raio: 0.008 }); }
  f.de(PAREDE).caixa(0.055, a, 0.05, CREME, 0, 0, 0.065, { raio: 0.01 }).caixa(l, 0.055, 0.05, CREME, 0, 0.06, 0.065, { raio: 0.01 }).caixa(l + 0.36, 0.08, 0.22, CREME, 0, -a / 2 - 0.12, 0.08, { raio: 0.02 }).caixa(l + 0.3, 0.09, 0.14, CREME, 0, a / 2 + 0.13, 0.04, { raio: 0.02 });
  if (venezianas) for (const d of [-1, 1]) { f.de(MADEIRA).caixa(0.36, a + 0.12, 0.05, cor, d * (l / 2 + 0.31), 0, 0.02, { raio: 0.012 }); for (let i = 0; i < 9; i++) f.caixa(0.27, 0.05, 0.035, cor, d * (l / 2 + 0.31), -a / 2 + 0.08 + (i * (a - 0.16)) / 8, 0.05, { giro: [0.5, 0, 0], raio: 0.006 }); }
  if (s % 3 === 0) { f.de(MADEIRA).caixa(l + 0.1, 0.2, 0.24, 0xb8704a, 0, -a / 2 - 0.24, 0.2, { raio: 0.02 }); floreira(f, l, -a / 2 - 0.14, 0.2, s); }
}
export function floreira(f: Formas, l: number, y: number, z: number, s: number): void {
  f.de(FOLHA, 0.05); const n = max(4, Math.round(l / 0.17)); for (let i = 0; i < n; i++) f.esfera(0.1, i % 2 ? 0x4fae5c : 0x3a9068, -l / 2 + ((i + 0.5) * l) / n, y + 0.03, z + (acaso(i + s) - 0.5) * 0.08);
  f.de(PELE); for (let i = 0; i < n * 1.6; i++) f.esfera(0.05, [0xf26a8a, 0xf2d24a, 0xf4ead8, 0xb070e0][(i + s) % 4]!, -l / 2 + acaso(i * 3 + s) * l, y + 0.09 + acaso(i + s * 5) * 0.09, z + (acaso(i + s + 9) - 0.4) * 0.17, { escala: [1, 0.7, 1] });
}
/** Porta com almofadas, moldura, degrau e um pequeno telhado. */
export function portaDaRua(f: Formas, cor: number, x: number, z: number): void {
  const clara = new T.Color(cor).multiplyScalar(1.25).getHex();
  f.de(PAREDE).caixa(1.16, 2.25, 0.12, CREME, x, 1.12, z + 0.02, { raio: 0.02 }).de(MADEIRA).caixa(0.9, 2.05, 0.08, cor, x, 1.03, z + 0.08, { raio: 0.012 });
  for (const [y, h] of [[0.5, 0.62], [1.12, 0.4]] as const) for (const d of [-1, 1]) f.caixa(0.32, h, 0.04, clara, x + d * 0.2, y, z + 0.12, { raio: 0.014 }); f.de(LOUCA).caixa(0.72, 0.36, 0.03, 0xffd97a, x, 1.68, z + 0.115, { raio: 0.01 }).de(PAREDE).caixa(0.03, 0.36, 0.04, CREME, x, 1.68, z + 0.125, { raio: 0.006 });
  f.de(METAL).esfera(0.045, 0xf2d24a, x + 0.35, 1, z + 0.17).cilindro(0.03, 0.03, 0.06, 0xd8b03a, x + 0.35, 1, z + 0.14, { giro: [PI / 2, 0, 0] }).caixa(0.2, 0.05, 0.03, 0xf2d24a, x, 1.38, z + 0.125, { raio: 0.01 });
  f.de(PEDRA).caixa(1.6, 0.14, 0.8, 0xa598cc, x, 0.07, z + 0.42, { raio: 0.03 }).caixa(1.35, 0.14, 0.45, 0xb4a8d4, x, 0.2, z + 0.26, { raio: 0.03 });
  f.de(MADEIRA).caixa(1.6, 0.07, 0.75, cor, x, 2.5, z + 0.34, { giro: [0.24, 0, 0], raio: 0.015 }); for (const d of [-1, 1]) f.osso([x + d * 0.6, 2.05, z + 0.06], [x + d * 0.6, 2.42, z + 0.56], 0.035, 0.03, CREME);
}
/** Uma árvore: tronco com raízes e galhos, copa em bolas de folhas. */
export function arvore(f: Formas, alt: number, copa: number, cores: readonly number[], s: number, tronco = 0x8a4f3a): void {
  f.de(MADEIRA, 0.06).osso([0, 0, 0], [0.04 * alt * (acaso(s) - 0.5), alt * 0.55, 0], alt * 0.085, alt * 0.062, tronco).osso([0.04 * alt * (acaso(s) - 0.5), alt * 0.55, 0], [0, alt, 0], alt * 0.062, alt * 0.045, tronco);
  for (let i = 0; i < 5; i++) { const a = i * 1.257 + s; f.osso([cos(a) * alt * 0.04, 0.14 * alt * 0.4, sin(a) * alt * 0.04], [cos(a) * alt * 0.17, -0.04, sin(a) * alt * 0.17], alt * 0.05, alt * 0.02, tronco); if (i < 4) f.osso([0, alt * (0.6 + i * 0.07), 0], [cos(a + 1) * copa * 0.75, alt * (0.95 + i * 0.05), sin(a + 1) * copa * 0.75], alt * 0.035, alt * 0.016, tronco); }
  f.de(FOLHA, copa * 0.13); for (let i = 0; i < 9; i++) f.esfera(copa * (0.44 + acaso(i + s) * 0.24), cores[i % cores.length]!, sin(i * 2.4) * copa * 0.66, alt + copa * (0.12 + acaso(i + 9 + s) * 0.85), cos(i * 2.4) * copa * 0.66);
}
export function arbusto(f: Formas, r: number, cor: number, s: number): void {
  f.de(FOLHA, r * 0.16); for (let i = 0; i < 5; i++) f.esfera(r * (0.5 + acaso(s + i) * 0.22), cor, sin(i * 2.4 + s) * r * 0.5 * (i ? 1 : 0), r * (0.35 + acaso(s + i * 3) * 0.4), cos(i * 2.4 + s) * r * 0.5 * (i ? 1 : 0));
  if (s % 2 < 1) { f.de(PELE); for (let i = 0; i < 7; i++) { const a = i * 2.4 + s, b = 0.5 + (i % 3) * 0.35; f.esfera(0.05, [0xf26a8a, 0xf4ead8, 0xf2d24a][floor(s) % 3]!, sin(a) * sin(b) * r * 0.97, r * 0.42 + cos(b) * r * 0.75, cos(a) * sin(b) * r * 0.97, { escala: [1, 0.8, 1] }); } }
}
/** Uma flor de pétalas, com folhas no pé. */
export function flor(f: Formas, alt: number, r: number, cor: number, s: number): void {
  const t = (acaso(s) - 0.5) * 0.12, n = 5; f.de(FOLHA).osso([0, -0.02, 0], [t, alt, t * 0.5], 0.012, 0.008, 0x3fa860); for (const d of [-1, 1]) f.esfera(0.05, 0x4fb86c, d * 0.045, alt * 0.28, 0, { escala: [1.1, 0.22, 0.42], giro: [0, s, d * 0.6] });
  f.de(PELE); for (let i = 0; i < n; i++) { const a = (i / n) * PI * 2 + s; f.esfera(r * 0.62, cor, t + cos(a) * r * 0.62, alt + 0.01, t * 0.5 + sin(a) * r * 0.62, { escala: [1, 0.35, 0.72], giro: [0, -a, 0.28] }); } f.esfera(r * 0.36, 0xf2c23a, t, alt + 0.025, t * 0.5, { escala: [1, 0.6, 1] });
}
export function tufo(f: Formas, alt: number, s: number, cor = 0x3f9a5c): void { f.de(FOLHA); for (let i = 0; i < 5; i++) { const a = i * 1.3 + s, r = 0.04 + acaso(s + i) * 0.05; f.osso([cos(a) * 0.02, -0.02, sin(a) * 0.02], [cos(a) * r * 1.6, alt * (0.6 + acaso(s + i * 7) * 0.5), sin(a) * r * 1.6], 0.012, 0.002, i % 2 ? cor : 0x57b86c); } }
/** Uma tábua de cerca, de ponta. */
export function piquete(f: Formas, alt: number, cor: number): void { f.de(MADEIRA).caixa(0.13, alt, 0.036, cor, 0, alt / 2, 0, { raio: 0.008 }).caixa(0.093, 0.093, 0.034, cor, 0, alt, 0, { giro: [0, 0, PI / 4], raio: 0.006 }); }
/** Um poste antigo, com o braço para +x. O globo de luz fica por conta de quem chama. */
export function poste(f: Formas, alt: number, cor: number, braco = 0.6): void {
  f.de(METAL).cilindro(0.045, 0.065, alt - 0.3, cor, 0, alt / 2 + 0.15, 0).cilindro(0.1, 0.17, 0.34, cor, 0, 0.17, 0).cilindro(0.19, 0.21, 0.08, cor, 0, 0.04, 0); for (const [y, r] of [[0.36, 0.1], [0.42, 0.08], [alt * 0.62, 0.075], [alt - 0.05, 0.075]] as const) f.cilindro(r, r, 0.035, cor, 0, y, 0);
  f.esfera(0.07, cor, 0, alt + 0.02, 0).tuboLiso([[0, alt - 0.5, 0], [braco * 0.25, alt - 0.18, 0], [braco * 0.6, alt + 0.06, 0], [braco, alt + 0.04, 0]], 0.028, cor).tuboLiso([[0.02, alt - 0.75, 0], [0.16, alt - 0.55, 0], [0.12, alt - 0.38, 0], [0.04, alt - 0.45, 0]], 0.014, cor);
  f.cilindro(0.07, 0.26, 0.16, cor, braco, alt - 0.04, 0).cilindro(0.27, 0.27, 0.025, cor, braco, alt - 0.13, 0).cilindro(0.03, 0.05, 0.08, cor, braco, alt + 0.07, 0);
}
export function banco(f: Formas, l: number, cor: number, ferro: number): void {
  f.de(MADEIRA); for (let i = 0; i < 4; i++) f.caixa(l, 0.04, 0.095, cor, 0, 0.46, 0.17 - i * 0.11, { raio: 0.012 }); for (let i = 0; i < 3; i++) f.caixa(l, 0.1, 0.035, cor, 0, 0.62 + i * 0.13, -0.24 - i * 0.03, { giro: [-0.2, 0, 0], raio: 0.012 });
  f.de(METAL); for (const d of [-1, 1]) { const x = d * (l / 2 - 0.14); f.tuboLiso([[x, 0, 0.2], [x, 0.24, 0.13], [x, 0.43, 0.2]], 0.024, ferro).tuboLiso([[x, 0, -0.22], [x, 0.24, -0.16], [x, 0.45, -0.2], [x, 0.94, -0.33]], 0.024, ferro).osso([x, 0.42, 0.2], [x, 0.42, -0.2], 0.022, 0.022, ferro).tuboLiso([[x, 0.62, -0.24], [x, 0.7, -0.05], [x, 0.68, 0.16], [x, 0.44, 0.21]], 0.02, ferro); }
}
export function lixeira(f: Formas, cor: number): void { f.de(METAL).cilindro(0.27, 0.22, 0.76, cor, 0, 0.4, 0).cilindro(0.29, 0.29, 0.06, 0xf4ead8, 0, 0.8, 0).cilindro(0.1, 0.28, 0.1, cor, 0, 0.88, 0).cilindro(0.03, 0.03, 0.06, 0xf4ead8, 0, 0.95, 0).cilindro(0.24, 0.24, 0.05, 0x3a3440, 0, 0.03, 0); for (let i = 0; i < 12; i++) { const a = (i / 12) * PI * 2; f.osso([cos(a) * 0.225, 0.08, sin(a) * 0.225], [cos(a) * 0.272, 0.74, sin(a) * 0.272], 0.012, 0.012, cor); } }
/** Terra e pedra presas embaixo do que se soltou do chão. A ponta desce de y = 0. */
export function raizDePedra(f: Formas, rx: number, h: number, rz: number, cor: number, s: number): void {
  const m = max(rx, rz), desce = (y: number, meia: number) => min(y, -meia * 0.55); f.de(PEDRA, m * 0.09); for (let k = 0; k < 5; k++) { const t = k / 5, meia = h * (0.17 + t * 0.09); f.esfera(1, cor, (acaso(s + k) - 0.5) * m * 0.16 * t, desce(-h * (0.06 + t * 0.62), meia), (acaso(s + k * 3) - 0.5) * m * 0.16 * t, { escala: [rx * (1.0 - t * 0.78), meia, rz * (1.0 - t * 0.78)] }); }
  for (let k = 0; k < 6; k++) { const a = k * 1.05 + s, t = 0.12 + acaso(s + k * 7) * 0.35, e = 1.2 + acaso(k + s); f.esfera(m * 0.2, cor, cos(a) * rx * (0.82 - t), desce(-h * t, m * 0.2 * e), sin(a) * rz * (0.82 - t), { escala: [1, e, 1] }); }
  // em cima, um corte reto: é onde o chão se apoia
  f.caixa(rx * 2.8, h, rz * 2.8, cor, 0, h / 2, 0, { tira: true, k: 0.02, raio: 0.01 });
}
/** Um pedaço de chão que flutua: relva em cima, pedra embaixo. */
export function ilha(f: Formas, r: number, cor: number, terra: number, s: number): void {
  f.de(GRAMA).cilindro(r, r * 0.95, 0.3, cor, 0, -0.15, 0); f.em(0, -0.2, 0, [0, 0, 0], (g) => raizDePedra(g, r * 0.94, r * 1.25, r * 0.94, terra, s));
  f.de(GRAMA); for (let i = 0; i < 11; i++) { const a = (i / 11) * PI * 2; f.esfera(0.19 + acaso(i + s) * 0.09, cor, cos(a) * r * 0.96, -0.13, sin(a) * r * 0.96, { escala: [1, 0.8, 1] }); }
}
export function carro(f: Formas, cor: number, vidro = 0xa8e0f0): void {
  const e = new T.Color(cor).multiplyScalar(0.7).getHex();
  f.de(LOUCA, 0.1).caixa(1.6, 0.46, 3.6, cor, 0, 0.55, 0, { raio: 0.2 }).caixa(1.38, 0.5, 1.7, cor, 0, 0.98, 0.1, { raio: 0.24 }).caixa(1.5, 0.2, 1.0, cor, 0, 0.72, -1.2, { raio: 0.1 }); for (const x of [-1, 1]) for (const z of [-1.12, 1.15]) f.cilindro(0.4, 0.4, 0.5, e, x * 0.78, 0.36, z, { giro: [0, 0, PI / 2], tira: true, k: 0.03 }).esfera(0.42, cor, x * 0.62, 0.5, z, { escala: [0.6, 0.86, 1.1] }).cilindro(0.35, 0.35, 0.5, e, x * 0.8, 0.34, z, { giro: [0, 0, PI / 2], tira: true, k: 0.02 });
  f.de(LOUCA); for (const d of [-1, 1]) f.caixa(0.03, 0.32, 0.68, vidro, d * 0.705, 1.03, -0.25, { raio: 0.012 }).caixa(0.03, 0.32, 0.66, vidro, d * 0.705, 1.03, 0.48, { raio: 0.012 }); f.caixa(1.14, 0.34, 0.03, vidro, 0, 1.04, -0.755, { raio: 0.012, giro: [-0.14, 0, 0] }).caixa(1.14, 0.32, 0.03, vidro, 0, 1.04, 0.955, { raio: 0.012, giro: [0.14, 0, 0] });
  for (const x of [-1, 1]) { for (const z of [-1.12, 1.15]) f.de(COURO).por(new T.TorusGeometry(0.235, 0.09, 12, 30), 0x23252e, x * 0.76, 0.32, z, { giro: [0, PI / 2, 0] }).de(METAL).cilindro(0.17, 0.17, 0.1, 0xd8dce2, x * 0.77, 0.32, z, { giro: [0, 0, PI / 2] }).cilindro(0.06, 0.06, 0.13, 0x8a94a2, x * 0.77, 0.32, z, { giro: [0, 0, PI / 2] }); f.de(LOUCA).esfera(0.13, 0xfff0c0, x * 0.52, 0.66, -1.74, { escala: [1, 1, 0.5] }).caixa(0.26, 0.12, 0.05, 0xa81f2a, x * 0.55, 0.66, 1.79, { raio: 0.02 }).de(METAL).por(new T.TorusGeometry(0.135, 0.018, 8, 26), 0xd8dce2, x * 0.52, 0.66, -1.76).caixa(0.03, 0.03, 0.16, 0xd8dce2, x * 0.815, 0.78, 0.0, { raio: 0.01 }); }
  f.de(METAL).caixa(1.6, 0.1, 0.12, 0xd8dce2, 0, 0.4, -1.8, { raio: 0.04 }).caixa(1.6, 0.1, 0.12, 0xd8dce2, 0, 0.4, 1.8, { raio: 0.04 }); for (let i = 0; i < 5; i++) f.caixa(0.5, 0.018, 0.03, 0xd8dce2, 0, 0.55 + i * 0.04, -1.8, { raio: 0.006 }); f.de(PAREDE).caixa(0.4, 0.12, 0.02, 0xf4f0e6, 0, 0.42, 1.865, { raio: 0.006 });
}
/** O abrigo do ponto de ônibus, aberto para -x, com a placa. */
export function abrigo(f: Formas, vidro: number, teto: number, ferro: number): void {
  f.de(METAL); for (const z of [-1.3, 0, 1.3]) f.cilindro(0.04, 0.04, 2.3, ferro, 0.7, 1.15, z).cilindro(0.07, 0.08, 0.06, ferro, 0.7, 0.03, z); for (const y of [0.35, 1.3, 2.2]) f.osso([0.7, y, -1.3], [0.7, y, 1.3], 0.022, 0.022, ferro); f.de(LOUCA); for (const z of [-0.65, 0.65]) f.caixa(0.025, 1.78, 1.2, vidro, 0.7, 1.28, z, { raio: 0.01 });
  f.de(METAL, 0.04); for (let i = 0; i < 8; i++) { const em = (t: number): Trio => [0.85 - t * 1.55, 2.36 + sin(t * PI) * 0.16, 0], A = em(i / 8), B = em((i + 1) / 8), m: Trio = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2, 0]; f.caixa(0.24, 0.06, 2.95, teto, m[0], m[1], 0, { giro: [0, 0, Math.atan2(B[1] - A[1], B[0] - A[0])], raio: 0.025 }); } f.de(PAREDE).caixa(0.05, 0.17, 2.95, CREME, -0.72, 2.34, 0, { raio: 0.02 }); for (let i = 0; i < 7; i++) f.caixa(0.012, 0.07, 0.1 + (i % 3) * 0.05, ferro, -0.748, 2.34, -0.7 + i * 0.22, { raio: 0 });
  f.de(MADEIRA); for (let i = 0; i < 4; i++) f.caixa(0.09, 0.045, 2, 0xc8803a, 0.24 + i * 0.11, 0.46, 0, { raio: 0.012 }); f.de(METAL); for (const z of [-0.8, 0.8]) f.osso([0.7, 0.42, z], [0.22, 0.42, z], 0.025, 0.025, ferro).osso([0.68, 0.14, z], [0.4, 0.42, z], 0.02, 0.02, ferro);
  f.cilindro(0.035, 0.035, 2.6, ferro, -0.5, 1.3, 1.7).cilindro(0.09, 0.11, 0.07, ferro, -0.5, 0.035, 1.7); f.de(LOUCA).cilindro(0.29, 0.29, 0.05, 0xd8423a, -0.5, 2.55, 1.7, { giro: [0, 0, PI / 2] }).cilindro(0.24, 0.24, 0.06, 0xf8f4ea, -0.5, 2.55, 1.7, { giro: [0, 0, PI / 2] }).de(PAREDE).caixa(0.07, 0.17, 0.26, 0x2f5fd0, -0.5, 2.57, 1.7, { raio: 0.03 }).caixa(0.074, 0.06, 0.2, 0xf8f4ea, -0.5, 2.6, 1.7, { raio: 0.01 }); for (const z of [1.62, 1.78]) f.cilindro(0.03, 0.03, 0.074, 0x23252e, -0.5, 2.47, z, { giro: [0, 0, PI / 2] });
  f.de(PAREDE).caixa(0.03, 0.55, 0.38, 0xf4f0e6, -0.5, 1.45, 1.7, { raio: 0.01 }); for (let i = 0; i < 7; i++) f.caixa(0.036, 0.018, 0.28 - (i % 3) * 0.06, i ? 0x8a94a2 : 0xd8423a, -0.5, 1.66 - i * 0.065, 1.68, { raio: 0 });
}
/** Guarda-chuva fechado, deitado ao longo de z. */
export function guardaChuvaFechado(f: Formas): void { f.de(TECIDO, 0.02).osso([0, 0, 0.28], [0, 0, -0.24], 0.03, 0.058, 0xd8326a); for (let i = 0; i < 6; i++) { const a = i * 1.047; f.osso([cos(a) * 0.02, sin(a) * 0.02, 0.28], [cos(a + 0.4) * 0.055, sin(a + 0.4) * 0.055, -0.26], 0.012, 0.018, i % 2 ? 0xe84a80 : 0xb8245a); } f.de(METAL).osso([0, 0, 0.27], [0, 0, 0.44], 0.012, 0.004, 0xf2d24a).osso([0, 0, -0.24], [0, 0, -0.42], 0.013, 0.013, 0x2f5fd0).de(MADEIRA).tuboLiso([[0, 0, -0.4], [0, 0, -0.5], [0.05, 0, -0.57], [0.11, 0, -0.52]], 0.02, 0x8a4f2a); }
export function casinhaDeCachorro(f: Formas, cor: number): void { f.de(MADEIRA); for (let i = 0; i < 6; i++) f.caixa(0.82, 0.115, 0.82, i % 2 ? cor : new T.Color(cor).multiplyScalar(0.85).getHex(), 0, 0.08 + i * 0.118, 0, { raio: 0.012 }); f.de(COURO).caixa(0.4, 0.34, 0.03, 0x1a1420, 0, 0.24, 0.405, { raio: 0 }).cilindro(0.2, 0.2, 0.03, 0x1a1420, 0, 0.41, 0.405, { giro: [PI / 2, 0, 0] }).de(PAREDE).por(new T.TorusGeometry(0.21, 0.03, 8, 20, PI), CREME, 0, 0.41, 0.415); for (const d of [-1, 1]) f.caixa(0.06, 0.38, 0.05, CREME, d * 0.21, 0.22, 0.415, { raio: 0.012 }); f.de(PEDRA).telhado(1.12, 0.55, 1.12, 0xf6ead2, 0, 0.76, 0); }
/** Moita, relva e flores, espalhadas em um retângulo. */
export function canteiro(f: Formas, n: number, x0: number, x1: number, z0: number, z1: number, s: number, onde: (x: number, z: number) => boolean = () => true, y = 0): void {
  for (let i = 0; i < n; i++) { const x = x0 + acaso(i + s) * (x1 - x0), z = z0 + acaso(i + s + 200) * (z1 - z0); if (!onde(x, z)) continue; f.em(x, y, z, [0, i, 0], (g) => (i % 5 < 2 ? tufo(g, 0.2 + acaso(i + s + 40) * 0.14, i + s) : flor(g, 0.22 + acaso(i + s + 60) * 0.12, 0.075 + acaso(i + s + 80) * 0.03, [0xf26a8a, 0xf2d24a, 0xb070e0, 0x6ad0f0, 0xf4ead8][(i + floor(s)) % 5]!, i + s))); }
}

/** Um piso de placas quadradas, com a face em y. */
export function placas(f: Formas, x0: number, x1: number, z0: number, z1: number, tam: number, cores: readonly number[], y = 0, esp = 0.08, folga = 0.008): void {
  const n = max(1, Math.round((x1 - x0) / tam)), m = max(1, Math.round((z1 - z0) / tam)), l = (x1 - x0) / n, p = (z1 - z0) / m;
  for (let i = 0; i < n; i++) for (let k = 0; k < m; k++) f.caixa(l - folga, esp, p - folga, cores[cores.length === 2 ? (i + k) % 2 : floor(acaso(i * 13 + k * 7 + x0) * cores.length)]!, x0 + (i + 0.5) * l, y - esp / 2, z0 + (k + 0.5) * p, { raio: min(0.02, folga * 0.7) });
}
/** Um assoalho: tábuas ao longo de z, com emendas desencontradas, sobre um fundo escuro. */
export function assoalho(f: Formas, x0: number, x1: number, z0: number, z1: number, larg = 0.24, y = 0, cores: readonly number[] = [0x7a5038, 0x81563c, 0x734a34, 0x8a5e42]): void {
  const n = max(1, Math.round((x1 - x0) / larg)), l = (x1 - x0) / n, p = z1 - z0;
  f.de(COURO).caixa(x1 - x0, 0.06, p, 0x2a1a14, (x0 + x1) / 2, y - 0.12, (z0 + z1) / 2, { raio: 0 }).de(MADEIRA);
  for (let i = 0; i < n; i++) { const meio = z0 + p * (0.25 + acaso(i + x0) * 0.5); for (const [a, b] of p > 2.6 ? [[z0, meio], [meio, z1]] as const : [[z0, z1]] as const) f.caixa(l - 0.007, 0.1, b - a - 0.007, cores[floor(acaso(i * 7 + a) * cores.length)]!, x0 + (i + 0.5) * l, y - 0.05, (a + b) / 2, { raio: 0.004 }); }
}
/** Tapete redondo, em anéis de trança. */
export function tapeteRedondo(f: Formas, r: number, cores: readonly number[]): void { f.de(TECIDO); const n = Math.round(r / 0.1), e = r / n; f.cilindro(r - e * 0.5, r - e * 0.5, 0.012, new T.Color(cores[0]!).multiplyScalar(0.6).getHex(), 0, 0.006, 0); for (let i = 0; i < n; i++) f.por(new T.TorusGeometry((i + 0.5) * e, e * 0.56, 6, 48), cores[floor((i / n) * cores.length)]!, 0, 0.006, 0, { giro: [PI / 2, 0, 0], escala: [1, 1, 0.34] }); }
/** Um pedaço de lugar, solto no vazio: a pedra que ficou presa embaixo dele. Vai da face y = 0 para baixo. */
export function pedacoSolto(f: Formas, l: number, cor: number, terra: number, s: number): void {
  const e = new T.Color(cor).multiplyScalar(0.75).getHex(); f.de(PEDRA).caixa(l, 0.2, l, e, 0, -0.22, 0, { raio: 0.04 }); f.em(0, -0.25, 0, [0, 0, 0], (g) => raizDePedra(g, l * 0.56, l * 0.62 + 0.6, l * 0.56, terra, s));
}

/* ---- de dentro ---- */
export function mesa(f: Formas, l: number, p: number, a: number, cor: number, pe = cor, fundo = true): void {
  f.de(MADEIRA).caixa(l, 0.045, p, cor, 0, a - 0.022, 0, { raio: 0.014 }).caixa(l - 0.1, 0.07, p - 0.1, pe, 0, a - 0.08, 0, { raio: 0.01 }); for (const x of [-1, 1]) for (const z of [-1, 1]) f.osso([x * (l / 2 - 0.09), a - 0.06, z * (p / 2 - 0.09)], [x * (l / 2 - 0.06), 0, z * (p / 2 - 0.06)], 0.034, 0.022, pe);
  if (fundo) f.caixa(l - 0.16, a * 0.5, 0.025, pe, 0, a * 0.66, -p / 2 + 0.08, { raio: 0.006 });
}
export function monitor(f: Formas, l = 0.7, a = 0.45): void { f.de(COURO).caixa(l, a, 0.03, 0x2b2d35, 0, 0.36, 0, { raio: 0.014 }).caixa(l * 0.6, a * 0.6, 0.05, 0x23252c, 0, 0.35, -0.025, { raio: 0.02 }).caixa(l - 0.07, a - 0.07, 0.006, 0x10131a, 0, 0.365, 0.014, { raio: 0 }).de(METAL).osso([0, 0.3, -0.05], [0, 0.02, -0.06], 0.026, 0.03, 0x4a4e5a).cilindro(0.12, 0.135, 0.016, 0x4a4e5a, 0, 0.008, -0.04, { escala: [1.15, 1, 0.8] }); }
export function teclado(f: Formas, l = 0.44, p = 0.15): void { f.de(COURO).caixa(l, 0.016, p, 0xc8ccd4, 0, 0.008, 0, { raio: 0.006 }); for (let i = 0; i < 4; i++) for (let k = 0; k < 11; k++) f.caixa((l - 0.05) / 12, 0.012, (p - 0.03) / 5, i === 3 && k > 2 && k < 8 ? 0xffffff : 0xf0f2f4, -l / 2 + 0.035 + (k * (l - 0.07)) / 10, 0.02, -p / 2 + 0.028 + (i * (p - 0.056)) / 3, { raio: 0.003 }); }
export function caneca(f: Formas, cor: number, r = 0.04): void { f.de(LOUCA).cilindro(r, r * 0.88, r * 2.4, cor, 0, r * 1.2, 0).cilindro(r * 0.86, r * 0.86, 0.004, 0x3a2016, 0, r * 2.41, 0).por(new T.TorusGeometry(r * 0.62, r * 0.17, 8, 18), cor, r * 1.25, r * 1.2, 0); }
export function papeis(f: Formas, n: number, s = 0, l = 0.23, p = 0.31): void { f.de(PAREDE); const m = Math.ceil(n / 3); for (let k = 0; k < m; k++) f.caixa(l, 0.0125 * 3 * 0.9, p, [0xf4efe2, 0xe6dfcc, 0xf0ebdf, 0xd8d2c0][(k + s) % 4]!, (acaso(k + s) - 0.5) * 0.03, 0.019 + k * 0.0375, (acaso(k * 3 + s) - 0.5) * 0.03, { raio: 0.003, giro: [0, (acaso(k + s * 7) - 0.5) * 0.26, 0] }).caixa(l * 1.004, 0.002, p * 1.004, 0xb8b09a, (acaso(k + s) - 0.5) * 0.03, 0.019 + k * 0.0375, (acaso(k * 3 + s) - 0.5) * 0.03, { raio: 0, giro: [0, (acaso(k + s * 7) - 0.5) * 0.26, 0] }); }
export function cadeira(f: Formas, cor: number, ferro = 0x2b2d35): void {
  f.de(TECIDO, 0.03).caixa(0.46, 0.08, 0.44, cor, 0, 0.47, 0, { raio: 0.038 }).de(TECIDO, 0.03).caixa(0.43, 0.46, 0.07, cor, 0, 0.84, 0.24, { raio: 0.034, giro: [0.12, 0, 0] }).esfera(0.16, cor, 0, 0.72, 0.21, { escala: [1.1, 0.7, 0.35] });
  f.de(METAL).osso([0, 0.45, 0.16], [0, 0.72, 0.27], 0.02, 0.02, ferro).cilindro(0.028, 0.032, 0.32, ferro, 0, 0.28, 0); for (let i = 0; i < 5; i++) { const a = i * 1.257; f.osso([0, 0.13, 0], [sin(a) * 0.24, 0.075, cos(a) * 0.24], 0.026, 0.016, ferro).de(COURO).esfera(0.034, 0x16181e, sin(a) * 0.245, 0.034, cos(a) * 0.245, { escala: [0.8, 1, 1] }).de(METAL); }
  for (const d of [-1, 1]) f.tuboLiso([[d * 0.22, 0.46, 0.1], [d * 0.28, 0.56, 0.06], [d * 0.27, 0.68, 0.0]], 0.014, ferro).de(COURO).caixa(0.05, 0.03, 0.24, ferro, d * 0.27, 0.69, -0.02, { raio: 0.014 }).de(METAL);
}
export function cadeiraDeCozinha(f: Formas, cor: number, pe = 0x5a3826): void { f.de(MADEIRA).caixa(0.4, 0.04, 0.4, cor, 0, 0.46, 0, { raio: 0.016 }); for (const x of [-1, 1]) f.osso([x * 0.16, 0.45, -0.15], [x * 0.19, 0, -0.19], 0.022, 0.015, pe).osso([x * 0.16, 0.45, 0.16], [x * 0.19, 0, 0.2], 0.022, 0.015, pe).osso([x * 0.17, 0.46, 0.18], [x * 0.18, 0.96, 0.25], 0.02, 0.016, cor); for (let i = 0; i < 3; i++) f.caixa(0.38, 0.075, 0.022, cor, 0, 0.62 + i * 0.14, 0.205 + i * 0.02, { raio: 0.009, giro: [0.13, 0, 0] }); }
/** Um vaso com folhas largas que caem para os lados. */
export function planta(f: Formas, r: number, h: number, vaso: number, folha: number, n = 12, folhaLonga = 0.62): void {
  f.de(PEDRA).cilindro(r, r * 0.74, h, vaso, 0, h / 2, 0).cilindro(r * 1.1, r * 1.06, h * 0.18, new T.Color(vaso).multiplyScalar(1.15).getHex(), 0, h * 0.92, 0).cilindro(r * 0.93, r * 0.93, 0.02, 0x3a2418, 0, h * 0.985, 0);
  f.de(FOLHA, 0.008); const clara = new T.Color(folha).multiplyScalar(1.3).getHex(); for (let i = 0; i < n; i++) { const a = i * 2.4, q = r * (0.7 + (i % 3) * 0.55), H = folhaLonga * (1.05 - (i % 3) * 0.2), g = r * 0.34, em = (t: number): Trio => [cos(a) * (r * 0.2 + q * t), h * 0.95 + H * sin(t * 2) * 1.05, sin(a) * (r * 0.2 + q * t)]; for (let k = 0; k < 6; k++) f.osso(em(k / 6), em((k + 1) / 6), g * (0.2 + sin((k / 6) * PI) * 0.8), g * (0.2 + sin(((k + 1) / 6) * PI) * 0.8), i % 2 ? folha : clara, { escala: [1, 0.55, 1] }); }
}
/** Uma cama de solteiro ao longo de x, cabeceira em -x, colchão com a face em y = 0.53. */
export function cama(f: Formas, l: number, p: number, madeira = 0x8a5a3a): void {
  f.de(MADEIRA).caixa(l, 0.18, p - 0.06, madeira, 0, 0.24, 0, { raio: 0.02 }).caixa(0.08, 1.02, p, madeira, -l / 2 + 0.02, 0.53, 0, { raio: 0.035 }).caixa(0.06, 0.5, p, madeira, l / 2 - 0.02, 0.27, 0, { raio: 0.028 }); for (let i = 0; i < 5; i++) f.caixa(0.03, 0.42, p * 0.15, new T.Color(madeira).multiplyScalar(1.22).getHex(), -l / 2 + 0.07, 0.76, (i - 2) * p * 0.18, { raio: 0.012 }); for (const x of [-1, 1]) for (const z of [-1, 1]) f.cilindro(0.045, 0.035, 0.16, madeira, x * (l / 2 - 0.08), 0.08, z * (p / 2 - 0.08));
  f.de(TECIDO, 0.03).caixa(l - 0.14, 0.2, p - 0.06, 0xe8e3d8, 0, 0.43, 0, { raio: 0.075 }).de(TECIDO, 0.05).caixa(0.42, 0.13, p * 0.66, 0xf4f0e6, -l / 2 + 0.36, 0.6, 0, { raio: 0.06 }).esfera(0.2, 0xf4f0e6, -l / 2 + 0.36, 0.6, 0, { escala: [0.95, 0.42, 1.7] });
}
export function sofa(f: Formas, l: number, p: number, cor: number, clara: number): void {
  // de frente para +x, comprido em z
  f.de(TECIDO, 0.05).caixa(l, 0.26, p - 0.1, cor, 0, 0.26, 0, { raio: 0.06 }).caixa(0.24, 0.62, p - 0.1, cor, -l / 2 + 0.12, 0.52, 0, { raio: 0.1 }); for (const e of [-1, 1]) f.caixa(l, 0.4, 0.2, cor, 0, 0.36, e * (p / 2 - 0.1), { raio: 0.09 }).osso([-l / 2 + 0.1, 0.56, e * (p / 2 - 0.1)], [l / 2 - 0.06, 0.55, e * (p / 2 - 0.1)], 0.11, 0.115, cor);
  f.de(TECIDO, 0.02); for (const e of [-1, 1]) f.caixa(l - 0.28, 0.15, p / 2 - 0.23, clara, 0.13, 0.45, e * (p / 4 - 0.1), { raio: 0.065 }); for (const e of [-1, 1]) f.caixa(0.15, 0.38, p / 2 - 0.25, clara, -l / 2 + 0.29, 0.68, e * (p / 4 - 0.1), { raio: 0.07, giro: [0, 0, 0.16] });
  f.de(MADEIRA); for (const x of [-1, 1]) for (const z of [-1, 1]) f.cilindro(0.032, 0.022, 0.14, 0x5a3826, x * (l / 2 - 0.1), 0.07, z * (p / 2 - 0.12));
}
/** Um abajur de mesa: pé de louça e cúpula de tecido. */
export function abajur(f: Formas, a: number, pe: number, cupula: number): void { f.de(LOUCA, 0.012).cilindro(0.075, 0.085, 0.025, pe, 0, 0.012, 0).esfera(0.062, pe, 0, a * 0.24, 0, { escala: [1, 1.25, 1] }).cilindro(0.014, 0.02, a * 0.5, pe, 0, a * 0.4, 0); f.de(TECIDO).cilindro(0.09, 0.16, a * 0.44, cupula, 0, a * 0.8, 0).por(new T.TorusGeometry(0.16, 0.008, 6, 26), new T.Color(cupula).multiplyScalar(0.7).getHex(), 0, a * 0.58, 0, { giro: [PI / 2, 0, 0] }); }
export function gaveteiro(f: Formas, l: number, a: number, p: number, cor: number, puxador: number, n: number): void { const c = new T.Color(cor).multiplyScalar(1.12).getHex(); f.de(MADEIRA).caixa(l, a, p, cor, 0, a / 2, 0, { raio: 0.018 }).caixa(l + 0.05, 0.035, p + 0.04, c, 0, a, 0, { raio: 0.012 }); for (let i = 0; i < n; i++) { const y = ((i + 0.5) * (a - 0.06)) / n + 0.02; f.caixa(l - 0.07, (a - 0.06) / n - 0.035, 0.025, c, 0, y, p / 2 + 0.006, { raio: 0.01 }); f.de(METAL).esfera(0.02, puxador, 0, y, p / 2 + 0.036).de(MADEIRA); } }
/** Porta de dentro, com almofadas e maçaneta. */
export function porta(f: Formas, cor: number, almofada: number, moldura: number): void { f.de(MADEIRA).caixa(0.95, 2.1, 0.05, cor, 0, 1.05, 0, { raio: 0.008 }); for (const [y, h] of [[1.55, 0.72], [0.6, 0.86]] as const) for (const d of [-1, 1]) f.caixa(0.33, h, 0.02, almofada, d * 0.2, y, 0.024, { raio: 0.008 }).caixa(0.25, h - 0.09, 0.02, cor, d * 0.2, y, 0.032, { raio: 0.009 }); f.de(METAL).cilindro(0.03, 0.03, 0.014, 0xc8a04a, 0.38, 1, 0.032, { giro: [PI / 2, 0, 0] }).esfera(0.035, 0xd8b45a, 0.38, 1, 0.07).cilindro(0.012, 0.012, 0.05, 0xd8b45a, 0.38, 1, 0.045, { giro: [PI / 2, 0, 0] }); f.de(PAREDE).caixa(1.17, 0.1, 0.09, moldura, 0, 2.15, 0, { raio: 0.014 }); for (const d of [-1, 1]) f.caixa(0.1, 2.12, 0.09, moldura, d * 0.53, 1.06, 0, { raio: 0.014 }); }
/** Caixa de papelão fechada com fita. */
export function caixote(f: Formas, l: number, a: number, p: number, s: number, cor = 0xc79a62): void { const e = new T.Color(cor).multiplyScalar(0.62).getHex(); f.de(COURO).caixa(l, a, p, cor, 0, a / 2, 0, { raio: 0.012 }); for (const d of [-1, 1]) f.caixa(l - 0.01, 0.01, p / 2 - 0.004, new T.Color(cor).multiplyScalar(1.1).getHex(), 0, a + 0.004, (d * p) / 4, { raio: 0.003, giro: [d * 0.012, 0, 0] }); f.de(PAREDE).caixa(l + 0.004, 0.014, 0.065, 0xe8d8b0, 0, a + 0.006, 0, { raio: 0.002 }); for (const d of [-1, 1]) f.caixa(0.006, a * 0.3, 0.065, 0xe8d8b0, d * (l / 2 + 0.001), a * 0.86, 0, { raio: 0 }); for (let i = 0; i < 3; i++) f.caixa(l * (0.42 - i * 0.08), 0.018, 0.004, e, -l * 0.1, a * 0.62 - i * 0.045, p / 2 + 0.002, { raio: 0 }); f.caixa(0.05, 0.075, 0.004, e, l * 0.32, a * 0.3, p / 2 + 0.002, { raio: 0 }).caixa(0.025, 0.03, 0.005, cor, l * 0.32, a * 0.3 + 0.02, p / 2 + 0.002, { raio: 0 }); if (s % 2) f.caixa(0.1, 0.07, 0.004, 0xd8584a, -l * 0.3, a * 0.24, p / 2 + 0.002, { raio: 0 }); }
