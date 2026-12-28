import { LOUCA, OLHO, Peca, PELE, PELO, type V3 } from './escultor';
const { sin, cos, PI, max, abs } = Math;

/** O gato com corpo de bule, do estudo aprovado (D-82). Ainda não está no jogo. */
export function gato(): Peca[] {
  const verde = 0x2a9d8b, ouro = 0xf0c445, rubro = 0xd8423a, laranja = 0xf0953a, escuro = 0xc05c22, creme = 0xfff0da;
  const bule = new Peca(LOUCA, 0.01, 0.03);
  bule.bola([0, 0.62, 0], [0.37, 0.31, 0.4], verde).disco([0, 0.36, 0.02], 0.2, 0.06, 0.02, verde, { k: 0.03 }).disco([0, 0.895, 0.03], 0.2, 0.05, 0.02, ouro, { k: 0.018 }).bola([0, 0.915, 0.03], [0.175, 0.075, 0.175], verde, { k: 0.008 }).bola([0, 1.01, 0.03], [0.05, 0.045, 0.05], rubro, { k: 0.012 }).disco([0, 0.978, 0.03], 0.03, 0.03, 0.008, ouro, { k: 0.01 })
    .tubo([[0.27, 0.55, 0], [0.45, 0.58, 0], [0.55, 0.74, 0], [0.62, 0.9, 0], [0.7, 0.95, 0]], (t) => 0.092 - t * 0.052, () => ouro, { k: 0.028 }).bola([0.72, 0.965, 0], [0.034, 0.026, 0.026], 0x5a2a12, { tira: true, k: 0.008 })
    .tubo([[-0.29, 0.79, 0], [-0.45, 0.85, 0], [-0.56, 0.72, 0], [-0.5, 0.53, 0], [-0.33, 0.49, 0]], (t) => 0.034 + sin(t * PI) * 0.006, () => rubro, { k: 0.02 });
  // a cintura pintada
  for (let i = 0; i < 18; i++) { const a = (i / 18) * PI * 2, f: V3 = [sin(a) * 0.365, 0.6, cos(a) * 0.395]; if (abs(cos(a)) < 0.3) continue; bule.bola(f, [0.032, 0.032, 0.032], i % 2 ? creme : ouro, { k: 0.003 }); }
  const pelo = new Peca(PELO, 0.01, 0.03);
  const tufo = (x: number, y: number, z: number) => sin(x * 70 + y * 50) * sin(z * 60 - y * 40) * 0.0026;
  for (const [x, z, a] of [[-0.19, -0.23, -0.05], [0.19, -0.23, 0.03], [-0.2, 0.24, 0.04], [0.2, 0.24, -0.03]] as const) {
    pelo.osso([x, 0.46, z], [x * 1.02, 0.09, z + a], 0.098, 0.064, laranja, { mexe: tufo }).bola([x * 1.02, 0.055, z + a - 0.035], [0.082, 0.055, 0.105], creme, { mexe: tufo });
    for (const t of [-1, 0, 1]) pelo.bola([x * 1.02 + t * 0.043, 0.047, z + a - 0.118 + abs(t) * 0.016], [0.028, 0.034, 0.034], creme, { k: 0.008 });
    for (const y of [0.24, 0.32]) pelo.osso([x - 0.05, y, z + a * 0.5 - 0.055], [x + 0.05, y, z + a * 0.5 - 0.055], 0.017, 0.017, escuro, { k: 0.006 });
  }
  pelo.tubo([[0, 0.66, 0.36], [0, 0.7, 0.56], [0.03, 0.9, 0.72], [0.02, 1.16, 0.74], [-0.04, 1.32, 0.62], [-0.05, 1.3, 0.5]], (t) => 0.062 + t * 0.02 - max(0, t - 0.85) * 0.2, (t) => (t > 0.82 ? creme : Math.floor(t * 13) % 3 === 1 ? escuro : laranja), { mexe: tufo, k: 0.006 }, 44);
  const cab = new Peca(PELO, 0.008, 0.035), h: V3 = [0, 1.0, -0.44], em = (x: number, y: number, z: number): V3 => [h[0] + x, h[1] + y, h[2] + z];
  cab.osso([0, 0.78, -0.27], em(0, -0.08, 0.06), 0.14, 0.13, laranja, { mexe: tufo }).bola(em(0, 0, 0), [0.255, 0.22, 0.215], laranja, { mexe: tufo });
  for (const d of [-1, 1]) {
    cab.bola(em(d * 0.15, -0.07, -0.07), [0.115, 0.09, 0.105], laranja, { mexe: tufo, k: 0.04 }).bola(em(d * 0.052, -0.075, -0.185), [0.068, 0.052, 0.052], creme, { k: 0.018 })
      .osso(em(d * 0.15, 0.13, 0.01), em(d * 0.215, 0.32, 0.015), 0.088, 0.016, laranja, { k: 0.03 }).osso(em(d * 0.155, 0.15, -0.062), em(d * 0.205, 0.275, -0.035), 0.046, 0.01, 0xf0a0b8, { tira: true, k: 0.012 })
      .bola(em(d * 0.098, 0.035, -0.205), [0.058, 0.056, 0.03], laranja, { tira: true, k: 0.014 }).osso(em(d * 0.05, 0.125, -0.17), em(d * 0.14, 0.115, -0.148), 0.018, 0.012, laranja, { k: 0.016 });
    for (let i = 0; i < 3; i++) cab.osso(em(d * 0.215, -0.02 - i * 0.042, -0.09), em(d * 0.268, -0.035 - i * 0.05, -0.05), 0.028, 0.008, i % 2 ? laranja : escuro, { k: 0.01 });
  }
  for (let i = -1; i < 2; i++) cab.osso(em(i * 0.05, 0.13, -0.16), em(i * 0.062, 0.21, -0.075), 0.015, 0.012, escuro, { k: 0.006 });
  cab.bola(em(0, -0.13, -0.165), [0.045, 0.028, 0.035], creme, { k: 0.015 }).osso(em(0, -0.075, -0.236), em(0, -0.1, -0.23), 0.006, 0.006, 0x7a3a24, { tira: true, k: 0.004 });
  const miudo = new Peca(OLHO, 0.0045, 0.004);
  miudo.bola(em(0, -0.045, -0.232), [0.026, 0.018, 0.017], 0xe06a90, { mat: PELE, k: 0.004 });
  for (const d of [-1, 1]) {
    miudo.bola(em(d * 0.098, 0.036, -0.168), 0.046, 0xf2d95a, { k: 0.0005 }).bola(em(d * 0.099, 0.034, -0.2), [0.019, 0.031, 0.021], 0x17100e, { k: 0.0005 }).bola(em(d * 0.09, 0.05, -0.2165), 0.008, 0xffffff, { k: 0.0005 });
    for (const a of [-1, 0, 1]) miudo.osso(em(d * 0.09, -0.07 + a * 0.016, -0.22), em(d * 0.29, -0.06 + a * 0.055, -0.21), 0.0032, 0.0018, creme, { mat: PELE, k: 0.0005 });
  }
  return [bule, pelo, cab, miudo];
}
