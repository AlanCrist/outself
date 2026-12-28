import { COURO, LOUCA, OLHO, Peca, PELE, PELO, TECIDO, type V3 } from './escultor';
const { sin, cos, PI, exp, abs, hypot, max, min } = Math;

/** Ele e os outros, com esqueleto. De frente para -z, a esquerda em -x. Tudo é medido em um corpo de 1,72 m e ampliado depois. */
export type Traje = 'trabalho' | 'pijama' | 'colega' | 'luz';
export const AMPLIA = 1.06;
export const OSSOS: { nome: string; pai: number; em: V3 }[] = [
  { nome: 'raiz', pai: -1, em: [0, 0, 0] }, { nome: 'tronco', pai: 0, em: [0, 0.88, 0] }, { nome: 'cabeca', pai: 1, em: [0, 1.36, 0.02] }, { nome: 'palpebras', pai: 2, em: [0, 1.541, -0.109] },
  ...([-1, 1] as const).flatMap((d, i) => [{ nome: `coxa${i}`, pai: 0, em: [d * 0.085, 0.85, 0] as V3 }, { nome: `canela${i}`, pai: 4 + i * 2, em: [d * 0.094, 0.47, 0] as V3 }]),
  ...([-1, 1] as const).flatMap((d, i) => [{ nome: `braco${i}`, pai: 1, em: [d * 0.182, 1.215, 0.012] as V3 }, { nome: `ante${i}`, pai: 8 + i * 2, em: [d * 0.222, 0.968, 0.012] as V3 }]),
];
const suave = (a: number, b: number, x: number) => { const t = max(0, min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Quais ossos movem um ponto, e quanto cada um. */
export function pesos(nome: string, x: number, y: number, z: number): [number, number][] {
  const i = x < 0 ? 0 : 1, coxa = 4 + i * 2, braco = 8 + i * 2;
  if (nome === 'palpebras') return [[3, 1]];
  if (nome === 'rosto') return [[2, 1]];
  if (nome === 'cabeca') { const w = suave(1.29, 1.39, y); return [[2, w], [1, 1 - w]]; }
  if (nome === 'pes') return [[coxa + 1, 1]];
  if (nome === 'pernas') {
    const t = suave(0.82, 0.9, y), p = 1 - suave(0.74, 0.87, y), d = suave(-0.025, 0.025, x), j = 1 - suave(0.425, 0.515, y);
    return [[1, t], [0, max(0, 1 - t - p)], [4, p * (1 - d) * (1 - j)], [5, p * (1 - d) * j], [6, p * d * (1 - j)], [7, p * d * j]];
  }
  if (nome === 'tronco') return [[1, 1]];
  if (nome === 'inteiro') return pesos(Math.abs(x) > 0.17 || y > 0.9 ? 'mangas' : 'pernas', x, y, z);
  const o = OSSOS[braco]!.em, c = OSSOS[braco + 1]!.em, v: V3 = [c[0] - o[0], c[1] - o[1], c[2] - o[2]], L = hypot(...v), t = ((x - o[0]) * v[0] + (y - o[1]) * v[1] + (z - o[2]) * v[2]) / L, q = max(0, min(L * 2, t));
  const doBraco = hypot(x - o[0] - (v[0] / L) * q, y - o[1] - (v[1] / L) * q, z - o[2] - (v[2] / L) * q) - 0.055, doTronco = (hypot(x / 0.15, (z - 0.005) / 0.105) - 1) * 0.105;
  const b = nome === 'mangas' ? suave(-0.028, 0.03, doTronco - doBraco) : 1, e = suave(-0.04, 0.04, t - L);
  return [[1, 1 - b], [braco, b * (1 - e)], [braco + 1, b * e]];
}

interface Cores { pele: number; corada: number; cabelo: number; fio: number; tronco: number; borda: number; perna: number }
const CORES: Record<Traje, Cores> = {
  trabalho: { pele: 0xc88a62, corada: 0xc88060, cabelo: 0x33211b, fio: 0x4a3026, tronco: 0xdde4ee, borda: 0xeaf0f8, perna: 0x39435c },
  pijama: { pele: 0xc88a62, corada: 0xc88060, cabelo: 0x33211b, fio: 0x4a3026, tronco: 0x5f86b4, borda: 0xe8eef4, perna: 0x5279a8 },
  colega: { pele: 0x9a6444, corada: 0xa05c42, cabelo: 0x1f1614, fio: 0x382622, tronco: 0x459a88, borda: 0x37806f, perna: 0x6a5448 },
  luz: { pele: 0xffffff, corada: 0xffffff, cabelo: 0xffffff, fio: 0xffffff, tronco: 0xffffff, borda: 0xffffff, perna: 0xffffff },
};

/** Olhos cansados, sobrancelhas e boca, sem expressão marcada (D-83). De luz, o rosto é só uma forma (D-26). */
export function cabeca(traje: Traje, dormindo = false): Peca[] {
  const { pele, corada, cabelo, fio } = CORES[traje], deLuz = traje === 'luz';
  const c = new Peca(PELE, 0.006, 0.03, 'cabeca', deLuz ? 1500 : 3400);
  c.bola([0, 1.545, 0.005], [0.128, 0.148, 0.138], pele).bola([0, 1.462, -0.03], [0.085, 0.08, 0.093], pele).bola([0, 1.402, -0.066], [0.038, 0.026, 0.032], pele, { k: 0.03 }).osso([0, 1.26, 0.03], [0, 1.44, 0.015], 0.056, 0.052, pele, { k: 0.025 });
  for (const d of [-1, 1]) {
    c.osso([d * 0.028, 1.583, -0.125], [d * 0.078, 1.578, -0.104], 0.016, 0.012, pele, { k: 0.02 }).bola([d * 0.068, 1.49, -0.082], [0.032, 0.026, 0.026], pele, { k: 0.03 }).bola([d * 0.051, 1.541, -0.134], [0.031, 0.026, 0.02], deLuz ? pele : 0xbc7c56, { tira: true, k: 0.012 })
      .bola([d * 0.131, 1.52, 0.012], [0.018, 0.038, 0.027], pele, { k: 0.008, giro: [0.2, d * 0.35, 0] });
    if (!deLuz) c.bola([d * 0.146, 1.523, 0.002], [0.011, 0.022, 0.013], corada, { tira: true, k: 0.006 }).bola([d * 0.07, 1.486, -0.105], [0.026, 0.018, 0.026], corada, { tinge: true });
  }
  c.osso([0, 1.555, -0.128], [0, 1.505, -0.155], 0.012, 0.0175, pele, { k: 0.014 });
  if (deLuz) { c.bola([0, 1.59, 0.03], [0.139, 0.125, 0.14], cabelo, { k: 0.02 }).bola([0, 1.5, 0.082], [0.112, 0.09, 0.072], cabelo); return [c]; }
  c.bola([-0.015, 1.5, -0.142], 0.012, pele, { k: 0.008 }).bola([0.015, 1.5, -0.142], 0.012, pele, { k: 0.008 }).osso([-0.026, 1.4535, -0.124], [0.026, 1.4535, -0.124], 0.0062, 0.0062, 0xb0664e, { k: 0.01 }).osso([-0.031, 1.455, -0.1325], [0.031, 1.455, -0.1325], 0.0022, 0.0022, 0x6a3024, { tira: true, k: 0.003 });
  const olhos = new Peca(OLHO, 0.0022, 0.0004, 'rosto', 2200), p = new Peca(PELE, 0.0032, 0.003, 'palpebras', 800), pelos = new Peca(PELO, 0.006, 0.014, 'rosto', 3000);
  for (const d of [-1, 1]) {
    if (!dormindo) olhos.bola([d * 0.051, 1.541, -0.109], 0.0265, 0xf4eee4).bola([d * 0.049, 1.5375, -0.124], [0.0142, 0.0148, 0.0142], 0x4a2c1a).bola([d * 0.0485, 1.537, -0.1312], [0.0068, 0.0072, 0.0085], 0x120b09).bola([d * 0.0435, 1.5435, -0.1365], 0.0036, 0xffffff);
    // a pálpebra cai até um terço do olho
    p.bola([d * 0.051, 1.542, -0.109], [0.0305, 0.029, 0.0305], 0xb87a58);
    if (dormindo) p.osso([d * 0.028, 1.53, -0.134], [d * 0.075, 1.53, -0.128], 0.0028, 0.0028, 0x4a2a20, { k: 0.001 }); else p.caixa([0.08, 0.06, 0.09], [d * 0.051, 1.5185, -0.115], 0.002, 0x7a4632, { tira: true, k: 0.002, giro: [-0.12, 0, d * -0.1] });
    pelos.osso([d * 0.024, 1.588, -0.139], [d * 0.078, 1.582, -0.117], 0.0075, 0.004, cabelo, { k: 0.003 }).osso([d * 0.126, 1.57, -0.02], [d * 0.125, 1.505, -0.028], 0.016, 0.006, cabelo);
  }
  pelos.bola([0, 1.59, 0.03], [0.139, 0.125, 0.14], cabelo).bola([0, 1.5, 0.082], [0.112, 0.09, 0.072], cabelo);
  if (traje === 'colega') { // cabelo até os ombros
    for (let i = 0; i < 13; i++) { const a = -2.2 + i * 0.367, r = 0.125; pelos.osso([sin(a) * r, 1.6, 0.03 + cos(a) * r], [sin(a) * (r + 0.022), 1.36 + abs(sin(i * 5)) * 0.02, 0.035 + cos(a) * (r * 0.95)], 0.036, 0.02, i % 3 ? cabelo : fio, { k: 0.012 }); }
    pelos.bola([0, 1.5, -0.12], [0.103, 0.12, 0.09], cabelo, { tira: true, k: 0.012 });
    for (let i = 0; i < 9; i++) { const a = -0.8 + i * 0.2; pelos.osso([-0.05, 1.7, -0.02], [sin(a) * 0.135, 1.605 - abs(a) * 0.03, -0.125 + abs(a) * 0.055], 0.03, 0.014, i % 3 ? cabelo : fio, { k: 0.01 }); }
  } else {
    pelos.bola([0, 1.515, -0.115], [0.112, 0.098, 0.09], cabelo, { tira: true, k: 0.012 });
    for (let i = 1; i < 10; i++) { const a = -0.95 + i * 0.19, l = 0.05 + ((i * 7) % 5) * 0.008; pelos.osso([sin(a) * 0.09 + 0.02, 1.685 - abs(a) * 0.03, -0.06 + abs(a) * 0.03], [sin(a) * 0.135 - 0.015, 1.63 - l * 0.45 - abs(a) * 0.02, -0.126 + abs(a) * 0.055], 0.027, 0.008, i % 3 ? cabelo : fio, { k: 0.01 }); }
    for (let i = 0; i < 16; i++) { const a = i * 2.4, r = 0.05 + (i % 4) * 0.022; pelos.osso([sin(a) * r, 1.7 - r * 0.35, 0.035 + cos(a) * r], [sin(a + 0.5) * (r + 0.026), 1.695 - r * 0.95, 0.036 + cos(a + 0.5) * (r + 0.03)], 0.024, 0.007, i % 3 ? cabelo : fio, { k: 0.01 }); }
  }
  return [c, p, pelos, ...(dormindo ? [] : [olhos])];
}

export function pessoa(traje: Traje): Peca[] {
  const { pele, tronco, borda, perna } = CORES[traje], deLuz = traje === 'luz', pijama = traje === 'pijama', formal = traje === 'trabalho';
  const dobra = (x: number, y: number, z: number) => (deLuz ? 0 : sin(y * 62 + x * 26 + z * 30) * 0.0036 * exp(-(((y - 0.98) / 0.09) ** 2)) + sin(x * 40 - y * 34 + z * 12) * 0.002);
  const roupa = new Peca(TECIDO, 0.0085, 0.045, deLuz ? 'inteiro' : 'mangas', deLuz ? 5000 : 3400), o = { mexe: dobra };
  roupa.bola([0, 1.16, 0.012], [0.168, 0.155, 0.112], tronco, o).bola([0, 0.99, 0], [0.147, 0.15, 0.112], tronco, o).osso([-0.13, 1.235, 0.028], [0.13, 1.235, 0.028], 0.062, 0.062, tronco, o).bola([0, 1, -0.04], [0.115, 0.1, 0.08], tronco, o);
  if (formal) roupa.disco([0, 0.905, 0], 0.143, 0.07, 0.02, tronco, { k: 0.02, ...o }); else roupa.disco([0, 0.875, 0], deLuz ? 0.115 : 0.156, 0.12, 0.02, tronco, { k: 0.03, ...o });
  const calcas = deLuz ? roupa : new Peca(TECIDO, 0.0085, 0.03, 'pernas', 2600), pes = new Peca(formal || traje === 'colega' ? COURO : PELE, 0.0065, 0.014, 'pes', 1300), maos = new Peca(PELE, 0.0052, 0.009, 'maos', 3200), feitio = new Peca(TECIDO, 0.0055, 0.006, 'tronco', 1500), punhos = new Peca(TECIDO, 0.0055, 0.006, 'maos', 900), couro = new Peca(COURO, 0.0055, 0.004, 'tronco', 700);
  calcas.bola([0, 0.86, 0.004], [0.152, 0.088, 0.118], perna);
  for (const d of [-1, 1]) {
    const larga = formal ? 0 : deLuz ? -0.004 : 0.007, i = d < 0 ? 0 : 1, ombro = OSSOS[8 + i * 2]!.em, cot = OSSOS[9 + i * 2]!.em, pulso: V3 = [d * 0.256, 0.745, 0.004];
    const ru = { mexe: (x: number, y: number, z: number) => (deLuz ? 0 : sin(y * 95 + z * 60 + x * 20) * 0.0036 * exp(-(((y - 0.98) / 0.07) ** 2)) + sin(y * 60 - z * 40) * 0.0014) };
    roupa.osso(ombro, cot, 0.061, 0.05, tronco, { k: 0.03, ...ru });
    if (formal) { roupa.osso(cot, [d * 0.231, 0.912, 0.01], 0.051, 0.049, tronco, { k: 0.015, ...ru }); punhos.anel([d * 0.232, 0.905, 0.01], 0.041, 0.0115, 0xcdd6e4, { giro: [0, 0, d * 0.16] }, 1.7).anel([d * 0.235, 0.885, 0.01], 0.039, 0.009, tronco, { giro: [0, 0, d * 0.16] }, 1.4); maos.osso(cot, pulso, 0.04, 0.026, pele, { k: 0.01 }); }
    else { roupa.osso(cot, [d * 0.252, 0.768, 0.005], 0.05, deLuz ? 0.03 : 0.041, tronco, { k: 0.015, ...ru }); if (!deLuz) punhos.anel([d * 0.253, 0.764, 0.005], 0.032, 0.01, borda, { giro: [0, 0, d * 0.16] }, 1.5); maos.osso([d * 0.248, 0.79, 0.005], pulso, 0.028, 0.026, pele, { k: 0.01 }); }
    const m: V3 = [d * 0.262, 0.692, -0.002];
    maos.bola(m, [0.021, 0.045, 0.036], pele, { k: 0.016 });
    for (let n = 0; n < 4; n++) { const z = m[2] - 0.026 + n * 0.0165, c = 0.05 - abs(n - 1.3) * 0.006; maos.osso([m[0], m[1] - 0.03, z], [m[0] - d * 0.006, m[1] - 0.03 - c * 0.7, z], 0.0098, 0.0092, pele, { k: 0.005 }).osso([m[0] - d * 0.006, m[1] - 0.03 - c * 0.7, z], [m[0] - d * 0.022, m[1] - 0.03 - c * 1.25, z + 0.002], 0.0092, 0.0078, pele, { k: 0.004 }); }
    maos.osso([m[0] - d * 0.006, m[1] + 0.022, m[2] - 0.026], [m[0] - d * 0.018, m[1] - 0.018, m[2] - 0.048], 0.0135, 0.0095, pele, { k: 0.01 });
    const pr = { mexe: (x: number, y: number, z: number) => (deLuz ? 0 : sin(y * 85 + x * 30) * 0.0048 * exp(-(((y - 0.12) / 0.075) ** 2)) + sin(y * 70 - z * 50) * 0.0032 * exp(-(((y - 0.47) / 0.07) ** 2)) - (formal ? 0.003 * exp(-(((x - d * 0.098) / 0.006) ** 2)) * (z < 0 ? 1 : 0) : 0)) };
    calcas.osso([d * 0.078, 0.82, 0.004], [d * 0.094, 0.47, 0], 0.083, 0.06 + larga, perna, pr).osso([d * 0.094, 0.47, 0], [d * 0.1, deLuz ? 0.08 : 0.095, 0.004], 0.06 + larga, 0.053 + larga, perna, { k: 0.02, ...pr });
    if (formal || traje === 'colega') {
      const s = formal ? 0x3a2219 : 0x59402e;
      pes.bola([d * 0.104, 0.05, -0.006], [0.044, 0.044, 0.062], s).bola([d * 0.11, 0.036, -0.096], [0.047, 0.036, 0.078], s, { k: 0.03 }).osso([d * 0.095, 0.074, -0.041], [d * 0.118, 0.07, -0.048], 0.006, 0.006, 0x1d100c, { k: 0.003 }).osso([d * 0.095, 0.067, -0.062], [d * 0.12, 0.063, -0.069], 0.006, 0.006, 0x1d100c, { k: 0.003 }).caixa([0.088, 0.016, 0.2], [d * 0.108, 0.008, -0.061], 0.007, 0x15100f, { k: 0.002, giro: [0, d * -0.06, 0] });
    } else {
      pes.osso([d * 0.1, 0.1, 0.004], [d * 0.101, 0.045, 0.006], 0.034, 0.036, pele, { k: 0.02 }).osso([d * 0.103, 0.034, -0.005], [d * 0.109, 0.026, -0.098], 0.034, 0.026, pele, { k: 0.03 }).osso([d * 0.092, 0.022, -0.1], [d * 0.125, 0.02, -0.09], 0.022, 0.02, pele, { k: 0.02 });
      for (let n = 0; n < 5; n++) pes.bola([d * (0.084 + n * 0.0128), 0.016, -0.128 + n * n * 0.0024], [n ? 0.0085 : 0.0125, n ? 0.011 : 0.014, 0.017], pele, { k: 0.006 });
    }
    if (!deLuz) feitio.caixa([0.066, 0.052, 0.011], [d * 0.044, 1.274, -0.05], 0.005, borda, { giro: [0.8, d * -0.35, d * 0.5] });
  }
  const pecas = [...cabeca(traje), roupa, ...(deLuz ? [] : [calcas]), pes, maos];
  if (deLuz) return pecas;
  feitio.anel([0, 1.303, 0.026], 0.062, 0.011, borda, { giro: [0.24, 0, 0] }, 1.7);
  if (formal) {
    // gravata, frouxa e torta
    feitio.bola([0.006, 1.243, -0.095], [0.02, 0.02, 0.014], 0xa8324a, { k: 0.004 }).osso([0.008, 1.225, -0.103], [0.022, 0.99, -0.14], 0.012, 0.024, 0xa8324a, { k: 0.008 }).osso([0.022, 0.99, -0.14], [0.022, 0.962, -0.136], 0.022, 0.003, 0xa8324a, { k: 0.004 });
    for (let i = 0; i < 4; i++) feitio.caixa([0.1, 0.011, 0.08], [0.012 + i * 0.004, 1.19 - i * 0.056, -0.13], 0.002, 0xe8b04a, { tinge: true, giro: [0, 0, 0.45] });
    couro.disco([0, 0.888, 0], 0.149, 0.032, 0.008, 0x2a1812, {}).caixa([0.044, 0.036, 0.012], [0, 0.888, -0.149], 0.005, 0xd8b45a, { mat: LOUCA });
    pecas.push(couro);
  } else if (pijama) {
    // vivo e botões
    feitio.osso([0, 1.27, -0.088], [0, 1.12, -0.115], 0.0062, 0.0062, borda, { k: 0.004 }).osso([0, 1.12, -0.115], [0, 0.85, -0.15], 0.0062, 0.0062, borda, { k: 0.004 }); for (let i = 0; i < 4; i++) feitio.bola([0.02, 1.22 - i * 0.09, -0.103 - i * 0.0115], [0.011, 0.011, 0.007], 0xf4ead8, { k: 0.002 });
    feitio.caixa([0.07, 0.075, 0.012], [-0.075, 1.17, -0.094], 0.005, 0x6b93c0, { giro: [0.1, 0.35, 0], k: 0.004 }).osso([-0.11, 1.208, -0.086], [-0.042, 1.208, -0.106], 0.006, 0.006, borda, { k: 0.003 });
  } else for (let i = 0; i < 3; i++) feitio.disco([0, 0.835 + i * 0.012, 0], 0.158, 0.012, 0.005, borda, { k: 0.002 });
  void cos; void PI;
  return [...pecas, feitio, punhos];
}
