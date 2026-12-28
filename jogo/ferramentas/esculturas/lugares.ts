import * as T from 'three';
import { MeshoptSimplifier } from 'meshoptimizer/simplifier';
import { limites, matrizDe, type Op } from '../../src/visual/formas';
import { FOLHA, PEDRA, PELO, PENA } from '../../src/visual/materias';
import { malhar, Peca, type V3, type Volume } from './escultor';
import { juntar, vazia, type Malha } from './gravar';

/** Esculpe os conjuntos de peças que o jogo descreve com `Formas`: beiras arredondadas, fusões, telhas, folhas e a sombra dos cantos. */
const { hypot, max, min, abs, sin, floor, ceil, PI } = Math;
const acaso = (i: number) => { const x = sin(i * 91.3 + 7.7) * 43758.5; return x - floor(x); };

/** O volume de uma peça, para a sombra dos cantos e para as fusões. */
function volume(pc: Peca, o: Op, mexe?: (r: number) => (x: number, y: number, z: number) => number): void {
  const [a, b, c, r] = o.p as [number, number, number, number], e = o.esc, c0 = o.em, l = limites(o), raio = hypot(l.max[0] - l.min[0], l.max[1] - l.min[1], l.max[2] - l.min[2]) / 2;
  const op = (tam: number) => ({ giro: o.giro, k: o.k, tira: o.tira, tinge: o.tinge, mat: o.mat, mexe: mexe && !o.tira && !o.tinge ? mexe(tam) : undefined }), menor = min(...e);
  const livre = (d: (x: number, y: number, z: number) => number, tam: number) => pc.por((x, y, z) => d(x / e[0], y / e[1], z / e[2]) * menor, c0, raio, o.cor, op(tam));
  const m = matrizDe(o), leva = (i: number): V3 => new T.Vector3(o.p[i]!, o.p[i + 1]!, o.p[i + 2]!).applyMatrix4(m).toArray() as V3, media = (e[0] + e[1] + e[2]) / 3;
  const antes = pc.volumes.length;
  switch (o.t) {
    case 'caixa': pc.caixa([a * e[0], b * e[1], c * e[2]], c0, max(0.001, min(r, min(a * e[0], b * e[1], c * e[2]) / 2.01)), o.cor, op(min(a, b, c))); break;
    case 'esfera': pc.bola(c0, [a * e[0], a * e[1], a * e[2]], o.cor, op(a * media)); break;
    case 'cilindro': livre((x, y, z) => { const t = max(0, min(1, y / c + 0.5)), R = b + (a - b) * t, k = c / hypot(c, a - b), p = (hypot(x, z) - R) * k, s = abs(y) - c / 2; return min(max(p, s), 0) + hypot(max(p, 0), max(s, 0)); }, max(a, b)); break;
    case 'capsula': livre((x, y, z) => hypot(x, y - max(-b / 2, min(b / 2, y)), z) - a, a * media); break;
    case 'toro': livre((x, y, z) => { let g = Math.atan2(y, x); if (g < 0) g += 2 * PI; if (g > c) g = g - c < 2 * PI - g ? c : 0; return hypot(x - Math.cos(g) * a, y - sin(g) * a, z) - b; }, b); break;
    case 'osso': {
      const A = leva(0), B = leva(3), ra = o.p[6]!, rb = o.p[7]!; if (media === 1) { pc.osso(A, B, ra, rb, o.cor, { ...op(ra), giro: undefined }); break; }
      const u = [B[0] - A[0], B[1] - A[1], B[2] - A[2]] as V3, l2 = u[0] ** 2 + u[1] ** 2 + u[2] ** 2 || 1e-9, meio: V3 = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2, (A[2] + B[2]) / 2];
      pc.por((x, y, z) => { const h = max(0, min(1, (x * u[0] + y * u[1] + z * u[2]) / l2 + 0.5)) - 0.5; return (hypot((x - u[0] * h) / e[0], (y - u[1] * h) / e[1], (z - u[2] * h) / e[2]) - (ra + (rb - ra) * (h + 0.5))) * menor; }, meio, raio * max(...e), o.cor, { ...op(ra), giro: undefined }); break;
    }
    case 'tubo': { const ps: V3[] = []; for (let i = 1; i < o.p.length; i += 3) ps.push(leva(i)); pc.tubo(ps, () => a * media, () => o.cor, { ...op(a * media), giro: undefined }, max(8, ps.length * 5)); break; }
    case 'telhado': livre((x, y, z) => { const n1 = hypot(b, a / 2), n2 = hypot(b, c / 2); return max(((abs(x) - a / 2) * b + (y + b / 2) * (a / 2)) / n1, ((abs(z) - c / 2) * b + (y + b / 2) * (c / 2)) / n2, -b / 2 - y); }, 1); break;
    case 'crua': return;
  }
  for (const v of pc.volumes.slice(antes)) for (const i of [0, 1, 2] as const) { v.min[i] = max(v.min[i], l.min[i] - 0.002); v.max[i] = min(v.max[i], l.max[i] + 0.002); }
}

/** A superfície viva de cada matéria: tufos, folhas, pedra lascada. O tamanho segue o da peça. */
const VIVA: Record<number, (r: number) => (x: number, y: number, z: number) => number> = {
  [PELO]: (r) => { const a = min(0.0045, r * 0.028), f = 70; return (x, y, z) => sin(x * f + y * 50) * sin(z * 60 - y * 40) * a; },
  [PENA]: (r) => { const a = min(0.003, r * 0.022); return (x, y, z) => sin(y * 60 + sin(x * 45) * 1.6 + sin(z * 45) * 1.6) * a; },
  [FOLHA]: (r) => { const f = 5.2 / r, a = r * 0.075; return (x, y, z) => (sin(x * f + 1.3 * sin(y * f * 0.7)) * sin(y * f * 1.1 + 2 + sin(z * f * 0.8)) * sin(z * f + 1) + 0.45 * sin(x * f * 2.3 + 1) * sin(y * f * 2.1) * sin(z * f * 2.4 + 2)) * a; },
  [PEDRA]: (r) => { const f = 3.1 / r, a = r * 0.09; return (x, y, z) => (abs(sin(x * f + y * f * 0.6)) + abs(sin(y * f * 1.2 + 2 + z * f * 0.4)) + abs(sin(z * f * 0.9 + x * f * 0.5 + 4)) - 1.6) * a; },
};

/** Uma caixa de beiras arredondadas, com vértices bastantes para a sombra dos cantos. */
function caixa(l: number, a: number, p: number, raio: number, malha: number): T.BufferGeometry {
  const m = [l / 2, a / 2, p / 2] as V3, fina = min(l, a, p), r = max(raio || min(0.012, fina * 0.22), 0.0004), R = min(r, fina * 0.499), d = R > 0.05 ? 4 : R > 0.015 ? 2 : 1;
  const eixo = (h: number) => { const v: number[] = []; for (let i = 0; i <= d; i++) v.push(-h + R * (1 - Math.cos((i / d) * PI / 2) * 1) * 1); const n = max(1, min(90, ceil((2 * (h - R)) / malha))); for (let i = 1; i < n; i++) v.push(-h + R + (2 * (h - R) * i) / n); for (let i = d; i >= 0; i--) v.push(h - R * (1 - Math.cos((i / d) * PI / 2))); return v; };
  const es = m.map(eixo), pos: number[] = [], nor: number[] = [], idx: number[] = [], id = new Map<string, number>();
  for (const e of [0, 1, 2]) for (const s of [-1, 1]) {
    const u = (e + 1) % 3, w = (e + 2) % 3, U = es[u]!, W = es[w]!, q: number[] = [];
    for (const x of U) for (const y of W) {
      const c = [0, 0, 0]; c[e] = s * m[e]!; c[u] = x; c[w] = y;
      const dentro = c.map((v, i) => max(-m[i]! + R, min(m[i]! - R, v))), n = c.map((v, i) => v - dentro[i]!), t = hypot(...n) || 1, f = n.map((v) => v / t), k = dentro.map((v, i) => (v + f[i]! * R).toFixed(5)).join();
      let i = id.get(k); if (i === undefined) { i = pos.length / 3; id.set(k, i); pos.push(...dentro.map((v, j) => v + f[j]! * R)); nor.push(...f); } q.push(i);
    }
    for (let i = 0; i < U.length - 1; i++) for (let j = 0; j < W.length - 1; j++) { const A = q[i * W.length + j]!, B = q[(i + 1) * W.length + j]!, C = q[(i + 1) * W.length + j + 1]!, D = q[i * W.length + j + 1]!; for (const t of s > 0 ? [[A, B, C], [A, C, D]] : [[A, C, B], [A, D, C]]) if (new Set(t).size === 3) idx.push(...t); }
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setIndex(idx); return g;
}
/** Um torneado: as beiras de cima e de baixo levam um filete. */
function torneado(r0: number, r1: number, a: number, malha: number): T.BufferGeometry {
  const q0 = min(0.02, a * 0.3, r0 * 0.3), q1 = min(0.02, a * 0.3, r1 * 0.3), R = max(r0, r1), v = (x: number, y: number) => new T.Vector2(max(x, 0), y), p: T.Vector2[] = [];
  const n = max(1, min(40, ceil(a / malha))), base = R > malha * 2 ? ceil(R / malha) : 1;
  for (let i = 0; i < base; i++) p.push(v(((r1 - q1) * i) / base, -a / 2));
  for (const t of [0, 0.5, 1]) p.push(v(r1 - q1 + q1 * sin((t * PI) / 2), -a / 2 + q1 * (1 - Math.cos((t * PI) / 2))));
  for (let i = 1; i < n; i++) { const t = i / n; p.push(v(r1 + (r0 - r1) * t, -a / 2 + q1 + (a - q0 - q1) * t)); }
  if (r0 > 0.0005) { for (const t of [0, 0.5, 1]) p.push(v(r0 - q0 + q0 * Math.cos((t * PI) / 2), a / 2 - q0 + q0 * sin((t * PI) / 2))); for (let i = base - 1; i >= 0; i--) p.push(v(((r0 - q0) * i) / base, a / 2)); } else p.push(v(0, a / 2));
  const g = new T.LatheGeometry(p, R > 1 ? 56 : R > 0.3 ? 40 : R > 0.08 ? 24 : R > 0.02 ? 12 : 7); g.deleteAttribute('uv'); return soldar(g);
}
/** Junta os vértices da emenda, para que a simplificação não abra frestas. */
function soldar(g: T.BufferGeometry): T.BufferGeometry {
  const p = g.getAttribute('position'), n = g.getAttribute('normal'), id = new Map<string, number>(), pos: number[] = [], nor: number[] = [], troca: number[] = [], idx: number[] = [];
  for (let i = 0; i < p.count; i++) { const k = [p.getX(i), p.getY(i), p.getZ(i)].map((v) => v.toFixed(5)).join(); let j = id.get(k); if (j === undefined) { j = pos.length / 3; id.set(k, j); pos.push(p.getX(i), p.getY(i), p.getZ(i)); nor.push(0, 0, 0); } for (const c of [0, 1, 2]) nor[j * 3 + c] = nor[j * 3 + c]! + n.getComponent(i, c); troca.push(j); }
  const q = g.index ? Array.from(g.index.array) : Array.from({ length: p.count }, (_, i) => i);
  for (let i = 0; i < q.length; i += 3) { const [a, b, c] = [troca[q[i]!]!, troca[q[i + 1]!]!, troca[q[i + 2]!]!]; if (a !== b && b !== c && a !== c) idx.push(a, b, c); }
  for (let i = 0; i < nor.length; i += 3) { const t = hypot(nor[i]!, nor[i + 1]!, nor[i + 2]!) || 1; nor[i] = nor[i]! / t; nor[i + 1] = nor[i + 1]! / t; nor[i + 2] = nor[i + 2]! / t; }
  const s = new T.BufferGeometry(); s.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); s.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); s.setIndex(idx); return s;
}
/** Telhas de verdade: fiadas em degraus, cada telha com o seu tom e a sua altura. */
function telhas(l: number, a: number, p: number, cor: T.Color, semente: number): { g: T.BufferGeometry; cor: Float32Array } {
  const pos: number[] = [], cores: number[] = [], comp = hypot(a, max(l, p) / 2), fiadas = max(4, min(12, Math.round(comp / 0.5))), sobe = min(0.06, comp * 0.02);
  const tri = (c: T.Color, ...v: V3[]) => { for (const q of v) { pos.push(...q); cores.push(c.r, c.g, c.b); } }, quad = (c: T.Color, A: V3, B: V3, C: V3, D: V3) => { tri(c, A, B, C); tri(c, A, C, D); };
  for (const lado of [0, 1, 2, 3]) for (let i = 0; i < fiadas; i++) {
    const t0 = i / fiadas, t1 = (i + 1) / fiadas, L = lado % 2 ? p : l, P = lado % 2 ? l : p, vira = (x: number, y: number, z: number): V3 => (lado === 0 ? [x, y, z] : lado === 1 ? [z, y, -x] : lado === 2 ? [-x, y, -z] : [-z, y, x]);
    const w0 = (L / 2) * (1 - t0), w1 = (L / 2) * (1 - t1), n = max(1, Math.round((w0 * 2) / 0.5)), z0 = (P / 2) * (1 - t0), z1 = (P / 2) * (1 - t1), y0 = -a / 2 + a * t0, y1 = -a / 2 + a * t1;
    for (let k = 0; k < n; k++) {
      const s = semente + lado * 311 + i * 37 + k, c = cor.clone().multiplyScalar(0.74 + acaso(s) * 0.5), h = sobe * (0.7 + acaso(s + 0.5) * 0.7), a0 = -w0 + (2 * w0 * k) / n, b0 = -w0 + (2 * w0 * (k + 1)) / n, a1 = -w1 + (2 * w1 * k) / n, b1 = -w1 + (2 * w1 * (k + 1)) / n, f = (b0 - a0) * 0.04;
      const A = vira(a0 + f, y0 + h * 0.4, z0 + h), B = vira(b0 - f, y0 + h * 0.4, z0 + h), C = vira(b1, y1, z1), D = vira(a1, y1, z1), m = vira((a0 + b0) / 2, y0 + h * 0.75, z0 + h * 1.5), t = vira((a1 + b1) / 2, y1 + h * 0.35, z1 + h * 0.4), e = c.clone().multiplyScalar(0.45);
      quad(c, A, m, t, D); quad(c, m, B, C, t); quad(e, vira(a0, y0 - 0.01, z0), vira(b0, y0 - 0.01, z0), B, A); tri(c, A, B, m);
    }
  }
  const b = cor.clone().multiplyScalar(0.5); quad(b, [-l / 2, -a / 2, p / 2], [-l / 2, -a / 2, -p / 2], [l / 2, -a / 2, -p / 2], [l / 2, -a / 2, p / 2]);
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); g.setIndex(Array.from({ length: pos.length / 3 }, (_, i) => i)); return { g, cor: new Float32Array(cores) };
}
function firme(o: Op, malha: number, semente: number): { g: T.BufferGeometry; cor?: Float32Array } {
  const [a, b, c, d] = o.p as [number, number, number, number], e = o.esc, m = matrizDe(o), g = (() => {
    switch (o.t) {
      case 'caixa': return caixa(a * e[0], b * e[1], c * e[2], d, malha).scale(1 / e[0], 1 / e[1], 1 / e[2]);
      case 'cilindro': if (!d) return torneado(a, b, c, malha); { const f = new T.CylinderGeometry(a, b, c, d, 4).toNonIndexed(); f.deleteAttribute('uv'); f.computeVertexNormals(); f.setIndex(Array.from({ length: f.getAttribute('position').count }, (_, i) => i)); return f; }
      case 'esfera': { const f = new T.SphereGeometry(a, a > 2 ? 48 : a > 0.3 ? 32 : a > 0.14 ? 20 : a > 0.09 ? 14 : a > 0.055 ? 10 : 7, a > 2 ? 32 : a > 0.3 ? 22 : a > 0.14 ? 14 : a > 0.09 ? 10 : a > 0.055 ? 7 : 5); return soldar(f); }
      case 'capsula': return soldar(new T.CapsuleGeometry(a, b, a > 0.1 ? 8 : 4, a > 0.1 ? 24 : a > 0.03 ? 14 : 8, max(1, min(12, ceil(b / malha)))));
      case 'toro': return soldar(new T.TorusGeometry(a, b, b > 0.03 ? 14 : 8, a > 0.5 ? 64 : 32, c));
      case 'tubo': { const ps: T.Vector3[] = []; for (let i = 1; i < o.p.length; i += 3) ps.push(new T.Vector3(o.p[i]!, o.p[i + 1]!, o.p[i + 2]!)); return soldar(new T.TubeGeometry(new T.CatmullRomCurve3(ps), 36, a, a > 0.03 ? 14 : 8)); }
      case 'osso': { const A = new T.Vector3(a, b, c), B = new T.Vector3(...(o.p.slice(3, 6) as V3)), h = A.distanceTo(B), f = torneado(o.p[7]!, o.p[6]!, h, malha), k = A.clone().add(B).multiplyScalar(0.5); return f.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), B.sub(A).normalize())).translate(k.x, k.y, k.z); }
      case 'crua': { const f = o.g!.clone(); if (!f.getAttribute('normal')) f.computeVertexNormals(); f.setIndex(Array.from({ length: f.getAttribute('position').count }, (_, i) => i)); return f; }
      case 'telhado': return undefined;
    }
  })();
  if (!g) { const t = telhas(a, b, c, new T.Color(o.cor), semente); t.g.applyMatrix4(m); return t; }
  return { g: g.applyMatrix4(m) };
}

class Vizinhanca {
  private casas = new Map<number, Volume[]>();
  private s: number;
  constructor(readonly volumes: readonly Volume[], readonly alcance: number) {
    this.s = max(alcance, 0.02);
    for (const v of volumes) { const a = v.min.map((x) => floor((x - alcance) / this.s)), b = v.max.map((x) => floor((x + alcance) / this.s)); for (let i = a[0]!; i <= b[0]!; i++) for (let j = a[1]!; j <= b[1]!; j++) for (let k = a[2]!; k <= b[2]!; k++) { const c = this.casa(i, j, k); (this.casas.get(c) ?? this.casas.set(c, []).get(c)!).push(v); } }
  }
  private casa(i: number, j: number, k: number): number { return i + 4096 + (j + 4096) * 8192 + (k + 4096) * 67108864; }
  perto(x: number, y: number, z: number): readonly Volume[] { return this.casas.get(this.casa(floor(x / this.s), floor(y / this.s), floor(z / this.s))) ?? []; }
  escurecer(g: T.BufferGeometry): void {
    const p = g.getAttribute('position'), n = g.getAttribute('normal'), ao = new Float32Array(p.count);
    for (let i = 0; i < p.count; i++) {
      let o = 0;
      for (const [t, w] of [[0.12, 1], [0.4, 0.8], [1, 0.6]] as const) { const h = this.alcance * t, x = p.getX(i) + n.getX(i) * h, y = p.getY(i) + n.getY(i) * h, z = p.getZ(i) + n.getZ(i) * h; let d = 9; for (const v of this.perto(x, y, z)) d = min(d, v.d(x, y, z)); o += w * max(0, min(1, (h - d) / h)); }
      ao[i] = max(0.14, 1 - o / 2.3);
    }
    g.setAttribute('ao', new T.BufferAttribute(ao, 1));
  }
}
/** Tira o que ficou inteiro dentro de outra peça: ninguém vê. */
function ocultar(g: T.BufferGeometry, eu: Volume | undefined, viz: Vizinhanca): void {
  const p = g.getAttribute('position'), idx = g.index!.array, novo: number[] = [], onde = new Map<number, Volume[]>();
  const dentro = (i: number) => { let l = onde.get(i); if (!l) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); l = viz.perto(x, y, z).filter((v) => v !== eu && v.d(x, y, z) < -0.004); onde.set(i, l); } return l; };
  for (let i = 0; i < idx.length; i += 3) { const a = dentro(idx[i]!); if (a.length) { const b = dentro(idx[i + 1]!), c = dentro(idx[i + 2]!); if (a.some((v) => b.includes(v) && c.includes(v))) continue; } novo.push(idx[i]!, idx[i + 1]!, idx[i + 2]!); }
  g.setIndex(novo);
}
export const CONTA: Record<string, [number, number]> = {};
const CONVEXA = new Set(['caixa', 'esfera', 'capsula', 'cilindro', 'telhado']);

export async function pronto(): Promise<void> { await MeshoptSimplifier.ready; }
export function esculpir(ops: readonly Op[], todas: readonly Op[]): Malha {
  const ls = ops.map(limites), tam = hypot(...[0, 1, 2].map((i) => max(...ls.map((l) => l.max[i]!)) - min(...ls.map((l) => l.min[i]!)))), alcance = max(0.03, min(0.45, tam * 0.11)), fina = max(0.05, min(0.5, tam / 26));
  // um volume por peça, na mesma ordem
  const donos = new Map<Op, Volume[]>(); for (const o of todas) { const pc = new Peca(o.mat); volume(pc, o); donos.set(o, pc.volumes); }
  const cheias = todas.filter((o) => !o.tira && !o.tinge), viz = new Vizinhanca(cheias.flatMap((o) => donos.get(o)!), alcance), solidas = new Vizinhanca(cheias.filter((o) => CONVEXA.has(o.t) && !o.k).flatMap((o) => donos.get(o)!), 0.02 + alcance);
  const s = vazia();
  // as que se fundem, por grupos que se tocam
  const moles = ops.map((o, i) => ({ o, l: ls[i]!, g: i })).filter(({ o }) => o.k > 0 && o.t !== 'crua'), raiz = new Map(moles.map((m) => [m.g, m.g])), acha = (i: number): number => { while (raiz.get(i) !== i) i = raiz.get(i)!; return i; };
  for (const a of moles) for (const b of moles) if (a.g < b.g && (a.o.tira || b.o.tira || a.o.tinge || b.o.tinge || max(a.o.k, b.o.k) < 20 * min(a.o.k, b.o.k))) { const f = min(a.o.k, b.o.k) * 0.8; if ([0, 1, 2].every((i) => a.l.min[i]! - f < b.l.max[i]! && b.l.min[i]! - f < a.l.max[i]!)) raiz.set(acha(a.g), acha(b.g)); }
  const grupos = new Map<number, typeof moles>(); for (const m of moles) grupos.set(acha(m.g), [...(grupos.get(acha(m.g)) ?? []), m]);
  for (const g of grupos.values()) {
    if (g.every((m) => m.o.tira || m.o.tinge)) continue;
    const cheios = g.filter((m) => !m.o.tira), lo = [0, 1, 2].map((i) => min(...cheios.map((m) => m.l.min[i]!))), hi = [0, 1, 2].map((i) => max(...cheios.map((m) => m.l.max[i]!))), d = hi.map((h, i) => h - lo[i]!), T_ = max(...d);
    // o passo da grade segue a peça mais fina, sem passar do que cabe na memória
    const fino = min(...g.filter((m) => !m.o.tinge && !m.o.tira).map((m) => min(...[0, 1, 2].map((i) => m.l.max[i]! - m.l.min[i]!)))), passo = max(T_ / 190, min(T_ / 60, max(fino / 5, 0.004)), Math.cbrt((d[0]! * d[1]! * d[2]!) / 3.2e6));
    const longe = min(...g.map((m) => m.o.longe)), pc = new Peca(g[0]!.o.mat, passo, 0.01); for (const { o } of g) volume(pc, o, VIVA[o.mat]);
    const m = malhar(pc), antes = s.idx.length; if (!m.idx.length) continue;
    const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(m.pos, 3)); q.setIndex(m.idx); q.computeVertexNormals(); q.setAttribute('color', new T.Float32BufferAttribute(m.cor, 3)); viz.escurecer(q);
    juntar(s, q, m.mat, 200, max(0.0013, min(0.024, T_ * (T_ > 2.4 || g[0]!.o.mat === FOLHA || g[0]!.o.mat === PEDRA ? 0.0032 : 0.0017))) * longe, undefined, 0.8 / longe, 4 / longe); { const e = (CONTA[`fusao m${g[0]!.o.mat} ${T_ < 0.5 ? 'm' : T_ < 2 ? 'g' : 'e'}`] ??= [0, 0]); e[0]++; e[1] += (s.idx.length - antes) / 3; }
  }
  ops.forEach((o, i) => {
    if ((o.k > 0 && o.t !== 'crua') || o.tira || o.tinge) return;
    // tábua, placa e tampo: malha mais fina, para a sombra dos móveis não escorrer pela peça inteira
    const d = [0, 1, 2].map((j) => ls[i]!.max[j]! - ls[i]!.min[j]!), chata = o.t === 'caixa' && d[1]! < 0.13 && min(d[0]!, d[2]!) > 0.15 && max(d[0]!, d[2]!) < 9 && o.longe === 1;
    const { g, cor } = firme(o, chata ? min(fina, 0.2) : fina, i * 53), n = g.getAttribute('position').count, c = new T.Color(o.cor), l = ls[i]!, t = hypot(...[0, 1, 2].map((j) => l.max[j]! - l.min[j]!));
    let cores = cor; if (!cores) { cores = new Float32Array(n * 3); for (let j = 0; j < n; j++) c.toArray(cores, j * 3); }
    g.setAttribute('color', new T.BufferAttribute(cores, 3)); viz.escurecer(g); ocultar(g, donos.get(o)![0], solidas);
    const antes = s.idx.length; if (g.index!.count) juntar(s, g, new Uint8Array(n).fill(o.mat), 2, chata ? 0.0016 : max(0.0009, min(0.035, o.t === 'crua' || o.t === 'toro' || o.t === 'tubo' ? max(0.0015, min(...d) * 0.12) : 9, t * (o.t === 'caixa' ? 0.005 : t < 1.6 ? 0.0032 : 0.0055))) * o.longe, undefined, chata ? 0.6 : (t < 0.35 ? 0.12 : 0.25) / o.longe);
    { const k = `${o.t} m${o.mat} ${t < 0.1 ? 'p' : t < 0.5 ? 'm' : t < 2 ? 'g' : 'e'}`, e = (CONTA[k] ??= [0, 0]); e[0]++; e[1] += (s.idx.length - antes) / 3; }
  });
  return s;
}
