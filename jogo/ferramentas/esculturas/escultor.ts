import * as T from 'three';

/** Esculpe uma superfície contínua a partir de volumes que se fundem. Cada vértice leva cor, matéria e sombra de canto. */
export type V3 = [number, number, number];
export const PELE = 0, TECIDO = 1, PELO = 2, LOUCA = 3, MADEIRA = 4, PAREDE = 5, COURO = 6, FOLHA = 7, OLHO = 8;
interface Op { k?: number; giro?: V3; tira?: boolean; tinge?: boolean; mexe?: (x: number, y: number, z: number) => number; mat?: number }
interface Volume { d: (x: number, y: number, z: number) => number; cor: T.Color; mat: number; k: number; tira: boolean; tinge: boolean; min: V3; max: V3 }
const { hypot, max, min, abs, sqrt } = Math;

export class Peca {
  volumes: Volume[] = [];
  /** `nome` diz a que parte do corpo pertence; `alvo`, quantos triângulos sobram. */
  constructor(readonly mat: number, readonly passo = 0.008, readonly k = 0.02, readonly nome = '', readonly alvo = 2000) {}
  private por(local: (x: number, y: number, z: number) => number, c: V3, raio: number, cor: number, o: Op): this {
    const inv = o.giro && new T.Matrix4().makeRotationFromEuler(new T.Euler(...o.giro)).invert().elements;
    const d = (X: number, Y: number, Z: number): number => {
      let x = X - c[0], y = Y - c[1], z = Z - c[2];
      if (inv) { const a = x, b = y, e = z; x = inv[0]! * a + inv[4]! * b + inv[8]! * e; y = inv[1]! * a + inv[5]! * b + inv[9]! * e; z = inv[2]! * a + inv[6]! * b + inv[10]! * e; }
      return local(x, y, z) + (o.mexe ? o.mexe(X, Y, Z) : 0);
    };
    this.volumes.push({ d, cor: new T.Color(cor), mat: o.mat ?? this.mat, k: o.k ?? this.k, tira: !!o.tira, tinge: !!o.tinge, min: [c[0] - raio, c[1] - raio, c[2] - raio], max: [c[0] + raio, c[1] + raio, c[2] + raio] });
    return this;
  }
  bola(c: V3, r: V3 | number, cor: number, o: Op = {}): this {
    const [a, b, e] = typeof r === 'number' ? [r, r, r] : r;
    return this.por((x, y, z) => { const k0 = hypot(x / a, y / b, z / e), k1 = hypot(x / (a * a), y / (b * b), z / (e * e)); return k1 < 1e-6 ? -min(a, b, e) : (k0 * (k0 - 1)) / k1; }, c, max(a, b, e), cor, o);
  }
  /** Um membro: de um ponto a outro, com um raio em cada ponta. */
  osso(a: V3, b: V3, ra: number, rb: number, cor: number, o: Op = {}): this {
    const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], l2 = bx * bx + by * by + bz * bz;
    const c: V3 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
    this.por((x, y, z) => { const px = x + bx / 2, py = y + by / 2, pz = z + bz / 2, h = max(0, min(1, (px * bx + py * by + pz * bz) / l2)); return hypot(px - bx * h, py - by * h, pz - bz * h) - (ra + (rb - ra) * h); }, c, sqrt(l2) / 2 + max(ra, rb), cor, o);
    const v = this.volumes.at(-1)!, r = max(ra, rb);
    for (const i of [0, 1, 2] as const) { v.min[i] = min(a[i], b[i]) - r; v.max[i] = max(a[i], b[i]) + r; }
    return this;
  }
  tubo(pontos: V3[], r: (t: number) => number, cor: (t: number) => number, o: Op = {}, n = 24): this {
    const curva = new T.CatmullRomCurve3(pontos.map((p) => new T.Vector3(...p)));
    for (let i = 0; i < n; i++) this.osso(curva.getPoint(i / n).toArray() as V3, curva.getPoint((i + 1) / n).toArray() as V3, r(i / n), r((i + 1) / n), cor(i / n), { k: 0.004, ...o });
    return this;
  }
  caixa(t: V3, c: V3, r: number, cor: number, o: Op = {}): this {
    const [a, b, e] = [t[0] / 2 - r, t[1] / 2 - r, t[2] / 2 - r];
    return this.por((x, y, z) => { const p = abs(x) - a, q = abs(y) - b, s = abs(z) - e; return hypot(max(p, 0), max(q, 0), max(s, 0)) + min(max(p, q, s), 0) - r; }, c, hypot(...t) / 2, cor, o);
  }
  anel(c: V3, R: number, r: number, cor: number, o: Op = {}, achata = 1): this { return this.por((x, y, z) => (hypot(hypot(x, z) - R, y / achata) - r) * min(1, achata), c, R + r * max(1, achata), cor, o); }
  disco(c: V3, r: number, h: number, q: number, cor: number, o: Op = {}): this { return this.por((x, y, z) => { const p = hypot(x, z) - r + q, s = abs(y) - h / 2 + q; return min(max(p, s), 0) + hypot(max(p, 0), max(s, 0)) - q; }, c, hypot(r, h / 2), cor, o); }
}

/** Superfície a partir da grade: um vértice por célula que a corta. */
export function malhar(p: Peca): { pos: number[]; cor: number[]; mat: number[]; idx: number[] } {
  const e = p.passo, lo: V3 = [1e9, 1e9, 1e9], hi: V3 = [-1e9, -1e9, -1e9];
  for (const v of p.volumes) if (!v.tira && !v.tinge) for (const i of [0, 1, 2] as const) { lo[i] = min(lo[i], v.min[i] - 4 * e); hi[i] = max(hi[i], v.max[i] + 4 * e); }
  const n = [0, 1, 2].map((i) => Math.ceil((hi[i]! - lo[i]!) / e) + 1) as V3, [nx, ny, nz] = n, N = nx * ny * nz;
  const F = new Float32Array(N).fill(0.5), C = new Float32Array(N * 3), M = new Float32Array(N);
  for (const v of p.volumes) {
    const folga = 4 * e + v.k, a = [0, 1, 2].map((i) => max(0, Math.floor((v.min[i]! - folga - lo[i]!) / e))), b = [0, 1, 2].map((i) => min(n[i]! - 1, Math.ceil((v.max[i]! + folga - lo[i]!) / e)));
    for (let k = a[2]!; k <= b[2]!; k++) for (let j = a[1]!; j <= b[1]!; j++) for (let i = a[0]!; i <= b[0]!; i++) {
      const q = i + nx * (j + ny * k), d = v.d(lo[0] + i * e, lo[1] + j * e, lo[2] + k * e), f = F[q]!;
      if (v.tinge) { const w = max(0, min(1, 0.5 - d / e)); if (w > 0) for (const c of [0, 1, 2]) C[q * 3 + c] = C[q * 3 + c]! + ([v.cor.r, v.cor.g, v.cor.b][c]! - C[q * 3 + c]!) * w; continue; }
      if (v.tira) { const h = max(0, min(1, 0.5 - (f + d) / (2 * v.k + 1e-6))); F[q] = f + (-d - f) * h + v.k * h * (1 - h); if (d < 0) { C[q * 3] = v.cor.r; C[q * 3 + 1] = v.cor.g; C[q * 3 + 2] = v.cor.b; } continue; }
      const h = max(0, min(1, 0.5 + (f - d) / (2 * v.k + 1e-6))); F[q] = f + (d - f) * h - v.k * h * (1 - h);
      // a cor muda em uma faixa mais estreita que a forma
      const w = max(0, min(1, 0.5 + (f - d) / (2 * e)));
      C[q * 3] = C[q * 3]! + (v.cor.r - C[q * 3]!) * w; C[q * 3 + 1] = C[q * 3 + 1]! + (v.cor.g - C[q * 3 + 1]!) * w; C[q * 3 + 2] = C[q * 3 + 2]! + (v.cor.b - C[q * 3 + 2]!) * w; if (w > 0.5) M[q] = v.mat;
    }
  }
  const pos: number[] = [], cor: number[] = [], mat: number[] = [], idx: number[] = [], id = new Int32Array(N).fill(-1);
  const canto = [0, 1, nx, nx + 1, nx * ny, nx * ny + 1, nx * ny + nx, nx * ny + nx + 1], arestas: [number, number][] = [];
  for (let i = 0; i < 8; i++) for (const b of [1, 2, 4]) if (!(i & b)) arestas.push([i, i | b]);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const q = i + nx * (j + ny * k); let m = 0;
    for (let c = 0; c < 8; c++) if (F[q + canto[c]!]! < 0) m |= 1 << c;
    if (m === 0 || m === 255) continue;
    let x = 0, y = 0, z = 0, s = 0, r = 0, g = 0, b = 0, perto = 9, mt = 0;
    for (const [a, c] of arestas) { const fa = F[q + canto[a]!]!, fc = F[q + canto[c]!]!; if (fa < 0 === fc < 0) continue; const t = fa / (fa - fc); x += (a & 1) + ((c & 1) - (a & 1)) * t; y += ((a >> 1) & 1) + (((c >> 1) & 1) - ((a >> 1) & 1)) * t; z += (a >> 2) + ((c >> 2) - (a >> 2)) * t; s++; }
    let sw = 0;
    for (let c = 0; c < 8; c++) { const o = q + canto[c]!, f = F[o]!, w = f < e ? 1 / (abs(f) + e * 0.3) : 0; if (abs(f) < perto) { perto = abs(f); mt = M[o]!; } r += C[o * 3]! * w; g += C[o * 3 + 1]! * w; b += C[o * 3 + 2]! * w; sw += w; }
    id[q] = pos.length / 3; pos.push(lo[0] + (i + x / s) * e, lo[1] + (j + y / s) * e, lo[2] + (k + z / s) * e); cor.push(r / sw, g / sw, b / sw); mat.push(mt);
  }
  const quad = (a: number, b: number, c: number, d: number, vira: boolean) => { if (min(a, b, c, d) < 0) return; if (vira) idx.push(a, c, b, a, d, c); else idx.push(a, b, c, a, c, d); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const q = i + nx * (j + ny * k), f = F[q]! < 0, X = nx, Z = nx * ny;
    if (f !== F[q + 1]! < 0) quad(id[q - X - Z]!, id[q - Z]!, id[q]!, id[q - X]!, !f);
    if (f !== F[q + X]! < 0) quad(id[q - 1 - Z]!, id[q - 1]!, id[q]!, id[q - Z]!, !f);
    if (f !== F[q + Z]! < 0) quad(id[q - 1 - X]!, id[q - X]!, id[q]!, id[q - 1]!, !f);
  }
  return { pos, cor, mat, idx };
}

/** A sombra dos cantos: quanto de cada ponto está cercado pelas peças. */
export function escurecer(g: T.BufferGeometry, pecas: readonly Peca[], chao = true, alcance = 0.16): void {
  const pos = g.getAttribute('position').array as Float32Array;
  const nor = g.getAttribute('normal'), ao = new Float32Array(pos.length / 3), S = 0.12, chave = (i: number, j: number, k: number) => (i + 512) + (j + 512) * 1024 + (k + 512) * 1048576, caixas = new Map<number, Volume[]>(), vol = pecas.flatMap((p) => p.volumes.filter((v) => !v.tira && !v.tinge));
  for (const v of vol) { const a = [0, 1, 2].map((i) => Math.floor((v.min[i]! - alcance) / S)), b = [0, 1, 2].map((i) => Math.floor((v.max[i]! + alcance) / S)); for (let i = a[0]!; i <= b[0]!; i++) for (let j = a[1]!; j <= b[1]!; j++) for (let k = a[2]!; k <= b[2]!; k++) { const c = chave(i, j, k); (caixas.get(c) ?? caixas.set(c, []).get(c)!).push(v); } }
  for (let i = 0; i < ao.length; i++) {
    let o = 0;
    for (const [t, w] of [[0.12, 1], [0.35, 0.8], [1, 0.6]] as const) {
      const h = alcance * t, x = pos[i * 3]! + nor.getX(i) * h, y = pos[i * 3 + 1]! + nor.getY(i) * h, z = pos[i * 3 + 2]! + nor.getZ(i) * h;
      let d = chao ? y : 9; for (const v of caixas.get(chave(Math.floor(x / S), Math.floor(y / S), Math.floor(z / S))) ?? []) d = min(d, v.d(x, y, z));
      o += w * max(0, min(1, (h - d) / h));
    }
    ao[i] = max(0.12, 1 - o / 2.1);
  }
  g.setAttribute('ao', new T.BufferAttribute(ao, 1));
}
