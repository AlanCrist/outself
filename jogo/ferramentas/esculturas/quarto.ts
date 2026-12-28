import * as T from 'three';
import { JANELA as J, MOVEIS, PORTA, QUARTO as Q } from '../../src/regras/lugares';
import { COURO, FOLHA, LOUCA, MADEIRA, PAREDE, Peca, TECIDO, type V3 } from './escultor';
const { sin, cos, PI, exp, abs, round, max } = Math;

/** O quarto, com os móveis nas medidas das regras. Lugares de luzes, telas e papéis ficam em src/visual/quarto.ts. */
const MAD = 0x9a623c, CLARA = 0xb67a4c, ESC = 0x6a4028, B = 0xe2ddcf, OURO = 0xe0b04a, zp = Q.z1 - 0.02;

/** Superfícies planas: paredes, tábuas e batentes. */
export function planos(): { g: T.BufferGeometry; cor: number; mat: number }[] {
  const l: { g: T.BufferGeometry; cor: number; mat: number }[] = [];
  const bloco = (a: number, b: number, c: number, x: number, y: number, z: number, cor: number, mat: number, passo = 0.075) => { l.push({ g: new T.BoxGeometry(a, b, c, max(1, round(a / passo)), max(1, round(b / passo)), max(1, round(c / passo))).translate(x, y, z), cor, mat }); };
  const PAR = 0x6883b0, LAM = 0xa3b6c6, L = Q.x1 - Q.x0, P = Q.z1 - Q.z0, cz = (Q.z0 + Q.z1) / 2, zf = Q.z0 - 0.1, H = Q.altura, jx = (J.x0 + J.x1) / 2, jy = (J.y0 + J.y1) / 2, jl = J.x1 - J.x0, ja = J.y1 - J.y0;
  bloco(J.x0 - Q.x0 + 0.2, H, 0.2, (Q.x0 - 0.2 + J.x0) / 2, H / 2, zf, PAR, PAREDE); bloco(Q.x1 - J.x1 + 0.2, H, 0.2, (Q.x1 + 0.2 + J.x1) / 2, H / 2, zf, PAR, PAREDE); bloco(jl, J.y0, 0.2, jx, J.y0 / 2, zf, PAR, PAREDE); bloco(jl, H - J.y1, 0.2, jx, (H + J.y1) / 2, zf, PAR, PAREDE);
  bloco(0.2, H, P, Q.x0 - 0.1, H / 2, cz, PAR, PAREDE); bloco(0.2, H, P, Q.x1 + 0.1, H / 2, cz, PAR, PAREDE); bloco(L + 0.4, H, 0.2, 0, H / 2, Q.z1 + 0.1, PAR, PAREDE); bloco(L + 0.4, 0.2, P + 0.4, 0, H + 0.1, cz, 0xbcc1cc, PAREDE, 0.15);
  // madeira pintada até a altura da cama; acima dela, a parede fica livre para os desenhos
  const h = 0.72, vao = (x: number) => abs(x - PORTA.x) < PORTA.l / 2 + 0.13;
  for (let x = Q.x0 + 0.08; x < Q.x1; x += 0.16) { bloco(0.148, h, 0.02, x, h / 2, Q.z0 + 0.01, LAM, MADEIRA); if (!vao(x)) bloco(0.148, h, 0.02, x, h / 2, Q.z1 - 0.01, LAM, MADEIRA); }
  for (let z = Q.z0 + 0.08; z < Q.z1; z += 0.16) for (const d of [-1, 1]) bloco(0.02, h, 0.148, d * (Q.x1 - 0.01), h / 2, z, LAM, MADEIRA);
  for (const [y, a, e] of [[h + 0.02, 0.045, 0.045], [0.06, 0.12, 0.036], [H - 0.04, 0.08, 0.06]] as const) {
    bloco(L, a, e, 0, y, Q.z0 + e / 2, B, MADEIRA); for (const d of [-1, 1]) bloco(e, a, P, d * (Q.x1 - e / 2), y, cz, B, MADEIRA);
    if (y > 1) bloco(L, a, e, 0, y, Q.z1 - e / 2, B, MADEIRA); else for (const [x0, x1] of [[Q.x0, PORTA.x - PORTA.l / 2 - 0.08], [PORTA.x + PORTA.l / 2 + 0.08, Q.x1]] as const) bloco(x1 - x0, a, e, (x0 + x1) / 2, y, Q.z1 - e / 2, B, MADEIRA);
  }
  // tábuas de tamanhos diferentes
  for (let i = 0; i < 26; i++) for (let z = Q.z0 - ((i * 0.77) % 1.5); z < Q.z1; z += 1.5) { const a = max(z, Q.z0), b = Math.min(z + 1.494, Q.z1); if (b - a > 0.02) bloco(L / 26 - 0.006, 0.06, b - a, Q.x0 + (i + 0.5) * (L / 26), -0.03, (a + b) / 2, [0x8a5a3c, 0x96643f, 0x7d5036, 0xa06d47][(i * 7 + round(z * 5) + 50) % 4]!, MADEIRA, 0.1); }
  bloco(L, 0.02, P, 0, -0.06, cz, 0x2a1810, MADEIRA, 1);
  // janela
  bloco(jl + 0.3, 0.05, 0.24, jx, J.y0 - 0.01, Q.z0 + 0.09, B, MADEIRA); bloco(jl + 0.2, 0.09, 0.1, jx, J.y1 + 0.03, Q.z0 + 0.03, B, MADEIRA); for (const x of [J.x0 - 0.03, J.x1 + 0.03]) bloco(0.08, ja, 0.1, x, jy, Q.z0 + 0.03, B, MADEIRA); bloco(0.045, ja, 0.05, jx, jy, Q.z0 - 0.06, B, MADEIRA); bloco(jl, 0.04, 0.05, jx, jy + 0.2, Q.z0 - 0.06, B, MADEIRA);
  // porta e batente
  bloco(PORTA.l, PORTA.a, 0.05, PORTA.x, PORTA.a / 2, zp, CLARA, MADEIRA);
  for (const d of [-1, 1]) bloco(0.08, PORTA.a + 0.08, 0.08, PORTA.x + d * (PORTA.l / 2 + 0.04), PORTA.a / 2 + 0.04, zp - 0.005, B, MADEIRA); bloco(PORTA.l + 0.2, 0.09, 0.09, PORTA.x, PORTA.a + 0.045, zp - 0.005, B, MADEIRA);
  // corpo do armário e da estante
  const s = MOVEIS.estante, a = MOVEIS.armario;
  bloco(0.02, s.a, s.p - 0.04, Q.x1 - 0.03, s.a / 2, s.z, ESC, MADEIRA); bloco(a.l - 0.04, a.a - 0.12, a.p - 0.04, a.x - 0.01, a.a / 2, a.z, MAD, MADEIRA);
  // quadro
  bloco(0.016, 0.52, 0.76, Q.x0 + 0.02, 1.72, 0.35, 0x8fb8c4, PAREDE); bloco(0.018, 0.18, 0.76, Q.x0 + 0.021, 1.55, 0.35, 0x5f9a5e, PAREDE);
  return l;
}

const lombadas = [0xd06a54, 0x3f8fa2, 0xe0a840, 0x7a5a9c, 0x649a60, 0xe6dcc6, 0x3a5c8c];
export function pecas(): Peca[] {
  const c = MOVEIS.cama, k = MOVEIS.criado, e = MOVEIS.mesa, a = MOVEIS.armario, s = MOVEIS.estante, r: Peca[] = [];
  const nova = (mat: number, passo: number, liga: number, alvo: number) => { const p = new Peca(mat, passo, liga, '', alvo); r.push(p); return p; };
  // cama: cabeceira arqueada
  const cama = nova(MADEIRA, 0.014, 0.008, 3600), P = c.x - c.l / 2 + 0.03;
  cama.caixa([0.07, 0.86, c.p + 0.06], [P, 0.52, c.z], 0.03, MAD).osso([P, 0.95, c.z - c.p / 2 + 0.06], [P, 0.95, c.z + c.p / 2 - 0.06], 0.055, 0.055, CLARA, { k: 0.03 }).osso([P, 0.95, c.z - 0.3], [P, 1.04, c.z], 0.055, 0.06, CLARA, { k: 0.05 }).osso([P, 1.04, c.z], [P, 0.95, c.z + 0.3], 0.06, 0.055, CLARA, { k: 0.05 })
    .caixa([c.l - 0.1, 0.17, c.p], [c.x, 0.25, c.z], 0.025, MAD).caixa([0.07, 0.42, c.p + 0.04], [c.x + c.l / 2 - 0.02, 0.34, c.z], 0.03, MAD).osso([c.x + c.l / 2 - 0.02, 0.56, c.z - c.p / 2], [c.x + c.l / 2 - 0.02, 0.56, c.z + c.p / 2], 0.045, 0.045, CLARA, { k: 0.02 });
  for (const i of [-1, 1]) for (const j of [-1, 1]) cama.osso([c.x + i * (c.l / 2 - 0.04), 0.03, c.z + j * (c.p / 2 - 0.03)], [c.x + i * (c.l / 2 - 0.04), 0.24, c.z + j * (c.p / 2 - 0.03)], 0.035, 0.05, CLARA, { k: 0.02 });
  for (const j of [-1, 1]) cama.bola([P, 0.99, c.z + j * (c.p / 2 - 0.03)], 0.065, CLARA, { k: 0.015 });
  nova(TECIDO, 0.016, 0.03, 900).caixa([c.l - 0.12, 0.2, c.p - 0.05], [c.x, 0.43, c.z], 0.07, 0xece6da);
  const amassa = (x: number, _y: number, z: number) => 0.05 * exp(-(((x - c.x + 0.78) / 0.13) ** 2) - (((z - c.z) / 0.2) ** 2)) + sin(x * 30 + z * 18) * 0.004;
  const trav = nova(TECIDO, 0.011, 0.05, 1800).caixa([0.42, 0.17, 0.84], [c.x - 0.77, 0.61, c.z], 0.08, 0xf6f0e2, { mexe: amassa });
  for (const i of [-1, 1]) for (const j of [-1, 1]) trav.bola([c.x - 0.77 + i * 0.19, 0.59, c.z + j * 0.4], [0.04, 0.03, 0.04], 0xf6f0e2, { k: 0.04 });
  // criado-mudo e mesa
  const m = nova(MADEIRA, 0.011, 0.006, 4600);
  m.caixa([k.l, 0.4, k.p], [k.x, 0.32, k.z], 0.02, MAD).caixa([k.l + 0.05, 0.035, k.p + 0.05], [k.x, 0.517, k.z], 0.015, CLARA, { k: 0.004 });
  for (const y of [0.235, 0.41]) m.caixa([k.l - 0.07, 0.14, 0.03], [k.x, y, k.z + k.p / 2], 0.012, CLARA, { k: 0.003 }).bola([k.x, y, k.z + k.p / 2 + 0.03], 0.02, OURO, { mat: LOUCA, k: 0.004 });
  for (const i of [-1, 1]) for (const j of [-1, 1]) m.osso([k.x + i * (k.l / 2 - 0.04), 0.15, k.z + j * (k.p / 2 - 0.04)], [k.x + i * (k.l / 2 - 0.02), 0.02, k.z + j * (k.p / 2 - 0.02)], 0.03, 0.018, MAD);
  m.caixa([e.l, 0.045, e.p], [e.x, 0.75, e.z], 0.018, CLARA).caixa([0.4, 0.58, e.p - 0.08], [e.x + 0.48, 0.44, e.z], 0.015, MAD);
  for (let i = 0; i < 3; i++) m.caixa([0.34, 0.155, 0.03], [e.x + 0.48, 0.24 + i * 0.185, e.z + e.p / 2 - 0.03], 0.012, CLARA, { k: 0.003 }).bola([e.x + 0.48, 0.24 + i * 0.185, e.z + e.p / 2], 0.018, OURO, { mat: LOUCA, k: 0.004 });
  for (const j of [-1, 1]) m.osso([e.x - e.l / 2 + 0.09, 0.73, e.z + j * 0.27], [e.x - e.l / 2 + 0.05, 0.02, e.z + j * 0.3], 0.032, 0.02, MAD);
  // cadeira afastada
  const cad = nova(MADEIRA, 0.011, 0.014, 2600), X = 1.62, Z = -1.95, g = 0.5, em = (x: number, y: number, z: number): V3 => [X + x * cos(g) + z * sin(g), y, Z - x * sin(g) + z * cos(g)];
  cad.caixa([0.42, 0.035, 0.42], [X, 0.45, Z], 0.016, CLARA, { giro: [0, g, 0] }); nova(TECIDO, 0.012, 0.02, 700).caixa([0.38, 0.055, 0.38], [X, 0.485, Z], 0.026, 0x4a6ea0, { giro: [0, g, 0] });
  for (const i of [-1, 1]) { for (const j of [-1, 1]) cad.osso(em(i * 0.17, 0.44, j * 0.17), em(i * 0.2, 0.02, j * 0.2), 0.021, 0.015, MAD); cad.osso(em(i * 0.18, 0.44, 0.18), em(i * 0.17, 0.92, 0.25), 0.02, 0.018, MAD); }
  for (const y of [0.64, 0.76, 0.89]) cad.osso(em(-0.17, y, 0.2 + (y - 0.44) * 0.13), em(0.17, y, 0.2 + (y - 0.44) * 0.13), 0.018, 0.018, CLARA);
  // armário: duas portas com almofada, cornija e pés
  const arm = nova(MADEIRA, 0.017, 0.006, 3000), fx = a.x + a.l / 2;
  arm.caixa([a.l + 0.08, 0.09, a.p + 0.08], [a.x + 0.01, a.a - 0.04, a.z], 0.035, CLARA).caixa([a.l + 0.04, 0.12, a.p + 0.04], [a.x, 0.07, a.z], 0.02, ESC);
  for (const d of [-1, 1]) { const z = a.z + d * a.p / 4; arm.caixa([0.05, a.a - 0.28, a.p / 2 - 0.05], [fx - 0.01, a.a / 2, z], 0.012, CLARA, { k: 0.003 }).caixa([0.03, 0.78, a.p / 2 - 0.27], [fx + 0.02, 1.5, z], 0.012, MAD, { k: 0.004 }).caixa([0.03, 0.66, a.p / 2 - 0.27], [fx + 0.02, 0.56, z], 0.012, MAD, { k: 0.004 }).osso([fx + 0.045, 0.97, a.z + d * 0.07], [fx + 0.045, 1.11, a.z + d * 0.07], 0.013, 0.013, OURO, { mat: LOUCA, k: 0.004 }); }
  // porta: quatro almofadas e maçaneta
  const por = nova(MADEIRA, 0.012, 0.004, 1800);
  for (const d of [-1, 1]) for (const [y, h] of [[1.52, 0.8], [0.58, 0.72]] as const) por.caixa([0.32, h, 0.03], [PORTA.x + d * 0.21, y, zp - 0.026], 0.012, MAD);
  por.bola([PORTA.x - 0.38, 1, zp - 0.075], 0.036, OURO, { mat: LOUCA }).osso([PORTA.x - 0.38, 1, zp - 0.02], [PORTA.x - 0.38, 1, zp - 0.07], 0.02, 0.014, OURO, { mat: LOUCA, k: 0.01 });
  por.caixa([0.66, 0.1, 0.03], [2.6, 1.62, zp - 0.005], 0.012, CLARA); for (const x of [2.4, 2.6, 2.8]) por.osso([x, 1.62, zp - 0.02], [x, 1.6, zp - 0.08], 0.011, 0.011, OURO, { mat: LOUCA, k: 0.004 }).bola([x, 1.615, zp - 0.09], 0.017, OURO, { mat: LOUCA, k: 0.006 });
  // casaco no gancho, com dobras que caem
  const cai = (x: number, y: number, z: number) => sin(x * 75 + z * 30) * 0.008 * (1.62 - y);
  nova(TECIDO, 0.011, 0.03, 1700).osso([2.8, 1.52, zp - 0.09], [2.8, 0.92, zp - 0.09], 0.07, 0.13, 0x4a5270, { mexe: cai }).osso([2.68, 1.42, zp - 0.09], [2.65, 0.98, zp - 0.1], 0.045, 0.05, 0x56608a, { mexe: cai, k: 0.012 }).osso([2.92, 1.42, zp - 0.09], [2.95, 0.98, zp - 0.1], 0.045, 0.05, 0x56608a, { mexe: cai, k: 0.012 }).osso([2.72, 1.53, zp - 0.13], [2.88, 1.53, zp - 0.13], 0.024, 0.024, 0x3a4260);
  // estante, livros e a plantinha de cima
  const est = nova(MADEIRA, 0.012, 0.004, 2400), liv = nova(PAREDE, 0.0085, 0.0008, 6000);
  est.caixa([s.l + 0.03, 0.04, s.p + 0.05], [s.x - 0.01, s.a, s.z], 0.014, CLARA); for (const d of [-1, 1]) est.caixa([s.l, s.a, 0.04], [s.x, s.a / 2, s.z + d * (s.p / 2 - 0.02)], 0.012, MAD);
  for (let n = 0; n < 4; n++) {
    const y = 0.08 + n * 0.42; est.caixa([s.l - 0.01, 0.03, s.p - 0.06], [s.x, y, s.z], 0.01, CLARA);
    let z = s.z - s.p / 2 + 0.075;
    for (let i = 0; z < s.z + (n === 2 ? 0.2 : 0.62); i++) { const w = 0.03 + ((i * 13 + n * 5) % 4) * 0.009, h = 0.2 + ((i * 7 + n * 3) % 5) * 0.022, x = s.x - 0.01 + ((i * 5 + n) % 4) * 0.009, cor = lombadas[(i * 5 + n * 3) % 7]!; liv.caixa([0.2, h, w], [x, y + 0.016 + h / 2, z], 0.006, cor); for (const f of [0.22, 0.8]) liv.caixa([0.03, 0.012, w], [x - 0.1, y + 0.016 + h * f, z], 0.002, 0xf0d890, { tinge: true }); z += w + 0.005 + ((i + n) % 6 === 5 ? 0.09 : 0); }
  }
  const verde = nova(FOLHA, 0.0065, 0.004, 2200);
  const vaso = (x: number, y: number, z: number, q: number, n: number) => {
    verde.osso([x, y + 0.03 * q, z], [x, y + 0.11 * q, z], 0.045 * q, 0.06 * q, 0xc4623c, { mat: LOUCA }).anel([x, y + 0.125 * q, z], 0.056 * q, 0.012 * q, 0xd87850, { mat: LOUCA });
    for (let i = 0; i < n; i++) { const f = i * 2.4, w = (0.05 + (i % 4) * 0.025) * q, h = y + (0.2 + (i % 5) * 0.035) * q; verde.osso([x, y + 0.12 * q, z], [x + cos(f) * w, h, z + sin(f) * w], 0.0045, 0.0045, 0x4a7a3a).bola([x + cos(f) * (w + 0.02 * q), h + 0.01, z + sin(f) * (w + 0.02 * q)], [0.042 * q, 0.009, 0.026 * q], i % 3 ? 0x4fa358 : 0x86c866, { giro: [sin(f) * 0.5, -f, cos(f) * 0.4] }); }
  };
  vaso(s.x - 0.01, 0.94, s.z + 0.44, 1, 11);
  // cortinas com pregas, presas de lado
  const pano = nova(TECIDO, 0.0135, 0.02, 5000), jx = (J.x0 + J.x1) / 2, jl = J.x1 - J.x0, prega = (_x: number, y: number, z: number) => sin(y * 9 + z * 20) * 0.004;
  for (const d of [-1, 1]) {
    for (let i = 0; i < 6; i++) { const x = jx + d * (jl / 2 - 0.1 + i * 0.075), z = Q.z0 + 0.12 + (i % 2) * 0.03, q = 1.05 + i * 0.01, w = jx + d * (jl / 2 + 0.16 + i * 0.022), cor = i % 2 ? 0xc65a48 : 0xd4705a; pano.osso([x, 2.5, z], [w, q, z], 0.045, 0.03, cor, { mexe: prega }).osso([w, q, z], [w + d * (i - 2.5) * 0.035, 0.12, z], 0.03, 0.05, cor, { mexe: prega }); }
    pano.osso([jx + d * (jl / 2 + 0.11), 1.07, Q.z0 + 0.17], [jx + d * (jl / 2 + 0.32), 1.03, Q.z0 + 0.17], 0.028, 0.028, 0xf0c445, { k: 0.004 });
  }
  const var_ = nova(MADEIRA, 0.01, 0.006, 500).osso([jx - 1.2, 2.55, Q.z0 + 0.13], [jx + 1.2, 2.55, Q.z0 + 0.13], 0.017, 0.017, OURO); for (const d of [-1, 1]) var_.bola([jx + d * 1.24, 2.55, Q.z0 + 0.13], 0.036, OURO);
  // tapete de tranças
  const tap = nova(TECIDO, 0.012, 0.004, 6500), cores = [0xe3c08a, 0x3a8090, 0x3a8090, 0xe9a24a, 0xb8574a];
  for (let i = 0; i < 10; i++) tap.anel([0.45, 0.012, 0.55], 0.06 + i * 0.115, 0.056, cores[Math.floor(i / 2)]!, { mexe: (x, _y, z) => sin(Math.atan2(z - 0.55, x - 0.45) * (18 + i * 10)) * 0.0021 }, 0.3);
  // abajur, caneca, telefone, relógio e papéis
  const lx = k.x + 0.08, lz = k.z - 0.06, mi = nova(LOUCA, 0.006, 0.008, 3600);
  mi.disco([lx, 0.548, lz], 0.075, 0.025, 0.01, 0x2f7f8f).bola([lx, 0.617, lz], [0.055, 0.06, 0.055], 0x2f9aa0, { k: 0.02 }).osso([lx, 0.66, lz], [lx, 0.76, lz], 0.018, 0.013, OURO)
    .disco([e.x + 0.42, 0.825, e.z + 0.05], 0.042, 0.095, 0.01, 0xe9a93a).disco([e.x + 0.42, 0.865, e.z + 0.05], 0.033, 0.05, 0.005, 0x3a1c10, { tira: true, k: 0.004 }).anel([e.x + 0.475, 0.825, e.z + 0.05], 0.026, 0.0085, 0xe9a93a, { giro: [PI / 2, 0, 0] });
  const pre = nova(COURO, 0.0075, 0.004, 3800);
  pre.caixa([0.68, 0.44, 0.045], [e.x - 0.12, 1.11, e.z - 0.13], 0.02, 0x3c3f4c).osso([e.x - 0.12, 0.8, e.z - 0.15], [e.x - 0.12, 0.95, e.z - 0.15], 0.022, 0.02, 0x3c3f4c).disco([e.x - 0.12, 0.785, e.z - 0.12], 0.11, 0.02, 0.008, 0x3c3f4c).caixa([0.17, 0.09, 0.08], [k.x - 0.12, 0.572, k.z + 0.08], 0.02, 0x3a3440).caixa([0.08, 0.014, 0.155], [k.x + 0.13, 0.541, k.z + 0.13], 0.006, 0x2c6fd0, { giro: [0, 0.3, 0] }).caixa([0.066, 0.02, 0.13], [k.x + 0.13, 0.545, k.z + 0.13], 0.002, 0xa8f0e8, { giro: [0, 0.3, 0], tinge: true });
  // sapatos do trabalho, largados
  for (const [x, z, q] of [[1.12, 2.75, 0.4], [0.86, 2.88, -0.5]] as const) pre.bola([x - sin(q) * 0.06, 0.038, z - cos(q) * 0.06], [0.044, 0.036, 0.075], 0x3a2219, { giro: [0, q, 0], k: 0.02 }).bola([x + sin(q) * 0.04, 0.048, z + cos(q) * 0.04], [0.042, 0.044, 0.062], 0x3a2219, { giro: [0, q, 0], k: 0.02 }).bola([x + sin(q) * 0.045, 0.09, z + cos(q) * 0.045], [0.026, 0.03, 0.042], 0x1a0e0a, { tira: true, giro: [0, q, 0], k: 0.006 });
  const tec = nova(PAREDE, 0.0055, 0.0015, 2600); tec.caixa([0.42, 0.02, 0.14], [e.x - 0.14, 0.783, e.z + 0.14], 0.008, 0xb9bdc8);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 12; j++) tec.caixa([0.026, 0.012, 0.024], [e.x - 0.323 + j * 0.0333, 0.796, e.z + 0.094 + i * 0.0305], 0.004, (i * 12 + j) % 11 === 5 ? 0xe07a5a : 0xeceef2, { k: 0.0005 });
  for (let i = 0; i < 5; i++) tec.caixa([0.21, 0.011, 0.29], [e.x + 0.5 + (i % 2) * 0.012, 0.779 + i * 0.011, e.z - 0.16], 0.002, i % 2 ? 0xe6dfd0 : 0xf4efe4, { giro: [0, 0.1 * ((i % 3) - 1), 0] });
  // chinelos ao lado da cama
  const chi = nova(TECIDO, 0.0075, 0.02, 1100); for (const [x, z, q] of [[c.x + 0.62, c.z + 0.86, 0.25], [c.x + 0.8, c.z + 0.92, -0.2]] as const) chi.caixa([0.09, 0.022, 0.24], [x, 0.018, z], 0.01, 0xd8b58a, { giro: [0, q, 0] }).bola([x - sin(q) * 0.05, 0.04, z - cos(q) * 0.05], [0.05, 0.045, 0.075], 0xc4634f, { giro: [0, q, 0] });
  // moldura do quadro, e o sol dele
  const mol = nova(MADEIRA, 0.0105, 0.006, 1100), qx = Q.x0 + 0.03; for (const d of [-1, 1]) mol.osso([qx, 1.72 + d * 0.285, -0.06], [qx, 1.72 + d * 0.285, 0.76], 0.026, 0.026, ESC).osso([qx, 1.435, 0.35 + d * 0.405], [qx, 2.005, 0.35 + d * 0.405], 0.026, 0.026, ESC); mol.bola([Q.x0 + 0.026, 1.82, 0.2], [0.013, 0.065, 0.065], 0xf6cc5a);
  // o adesivo de macaco, na borda da tela (D-48)
  const mac = nova(PAREDE, 0.0024, 0.002, 900), ax = e.x + 0.175, az = e.z - 0.105; mac.bola([ax, 0.93, az], [0.03, 0.03, 0.007], 0x8a5634).bola([ax, 0.923, az + 0.004], [0.022, 0.018, 0.007], 0xf0c79a); for (const d of [-1, 1]) mac.bola([ax + d * 0.032, 0.934, az], [0.013, 0.013, 0.005], 0x8a5634).bola([ax + d * 0.009, 0.932, az + 0.008], [0.004, 0.005, 0.005], 0x1a1010);
  return r;
}

/** O que aparece e some: a coberta arrumada, a bolsa e o que só existe na última manhã. */
export function soltas(): Record<string, Peca[]> {
  const c = MOVEIS.cama, rugas = (x: number, y: number, z: number) => sin(x * 13 + z * 7 + sin(z * 9) * 1.4) * 0.009 + sin(x * 6 - z * 15) * 0.007 + sin(y * 30 + x * 17) * 0.004 * (y < 0.5 ? 1 : 0);
  const cob = new Peca(TECIDO, 0.0125, 0.03, '', 6500);
  cob.caixa([1.42, 0.36, c.p + 0.1], [c.x + 0.3, 0.44, c.z], 0.1, 0x2f8496, { mexe: rugas, k: 0.01 }).osso([c.x - 0.4, 0.62, c.z - 0.42], [c.x - 0.38, 0.61, c.z + 0.44], 0.062, 0.07, 0x55a9b4, { mexe: rugas, k: 0.03 }).osso([c.x - 0.4, 0.56, c.z + 0.44], [c.x - 0.37, 0.36, c.z + 0.53], 0.06, 0.05, 0x55a9b4, { mexe: rugas, k: 0.03 });
  for (let i = 0; i < 5; i++) cob.caixa([0.07, 0.7, 2], [c.x - 0.16 + i * 0.25, 0.44, c.z], 0.004, i % 2 ? 0xe9a24a : 0x7cc3c0, { tinge: true });
  const bolsa = new Peca(COURO, 0.009, 0.012, '', 1800), g: V3 = [0, 0.3, 0];
  bolsa.caixa([0.44, 0.3, 0.13], [2.1, 0.165, 2.95], 0.045, 0x8a5434, { giro: g, mexe: (x, y) => sin(x * 25 + y * 18) * 0.003 }).caixa([0.42, 0.16, 0.15], [2.1, 0.245, 2.95], 0.04, 0x74452a, { giro: g, k: 0.004 }).osso([2.03, 0.33, 2.97], [2.05, 0.385, 2.965], 0.013, 0.013, 0x4a2c1a).osso([2.05, 0.385, 2.965], [2.15, 0.385, 2.935], 0.013, 0.013, 0x4a2c1a).osso([2.15, 0.385, 2.935], [2.17, 0.33, 2.93], 0.013, 0.013, 0x4a2c1a).caixa([0.05, 0.04, 0.02], [2.08, 0.19, 2.872], 0.006, 0xe0b04a, { giro: g, mat: LOUCA });
  const planta = (viva: boolean) => {
    const p = new Peca(FOLHA, 0.0095, 0.006, '', viva ? 5000 : 1800), x = 2.85, z = -0.75;
    p.osso([x, 0.03, z], [x, 0.29, z], 0.13, 0.18, 0xc4623c, { mat: LOUCA }).anel([x, 0.33, z], 0.19, 0.03, 0xd87850, { mat: LOUCA }).disco([x, 0.33, z], 0.165, 0.03, 0.008, viva ? 0x4a2e20 : 0xa08a70, { mat: TECIDO });
    if (viva) for (let i = 0; i < 18; i++) { const a = i * 2.4, r = 0.06 + (i % 4) * 0.055, h = 0.5 + (i % 5) * 0.11; p.osso([x, 0.33, z], [x + cos(a) * r, h, z + sin(a) * r], 0.013, 0.009, 0x3f8a4a); if (i % 6 === 4) p.bola([x + cos(a) * r, h + 0.03, z + sin(a) * r], 0.045, 0xf2708a, { k: 0.01 }).bola([x + cos(a) * r, h + 0.07, z + sin(a) * r], 0.018, 0xf6d060); else p.bola([x + cos(a) * (r + 0.05), h + 0.02, z + sin(a) * (r + 0.05)], [0.1, 0.016, 0.055], i % 3 ? 0x4fae5c : 0x8ad072, { giro: [sin(a) * 0.5, -a, cos(a) * 0.45] }); }
    else { for (let i = 0; i < 6; i++) { const a = i * 1.1; p.osso([x, 0.33, z], [x + cos(a) * 0.08, 0.52, z + sin(a) * 0.08], 0.011, 0.008, 0x9a8458).osso([x + cos(a) * 0.08, 0.52, z + sin(a) * 0.08], [x + cos(a) * 0.17, 0.46, z + sin(a) * 0.17], 0.009, 0.012, 0xa8905c); } p.osso([x, 0.33, z], [x + 0.01, 0.45, z], 0.012, 0.01, 0x5fb85c).bola([x + 0.035, 0.46, z], [0.034, 0.012, 0.022], 0x7ac86a); }
    return p;
  };
  const mala = new Peca(COURO, 0.0115, 0.006, '', 2400);
  mala.caixa([0.66, 0.44, 0.22], [0, 0.24, 0], 0.05, 0xb06a40); for (const d of [-1, 1]) { mala.caixa([0.05, 0.46, 0.24], [d * 0.2, 0.24, 0], 0.012, 0x6a4028, { k: 0.003 }).caixa([0.06, 0.05, 0.02], [d * 0.2, 0.33, 0.125], 0.008, 0xe0b04a, { mat: LOUCA }).osso([d * 0.09, 0.46, 0], [d * 0.08, 0.51, 0], 0.015, 0.015, 0x5a3826); for (const j of [-1, 1]) mala.bola([d * 0.3, 0.05, j * 0.08], 0.034, 0x5a3826); } mala.osso([-0.08, 0.51, 0], [0.08, 0.51, 0], 0.017, 0.017, 0x5a3826);
  return { coberta: [cob], bolsa: [bolsa], plantaViva: [planta(true)], plantaSeca: [planta(false)], mala: [mala] };
}
