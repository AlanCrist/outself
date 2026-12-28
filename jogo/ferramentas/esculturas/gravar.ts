import * as T from 'three';
import { MeshoptSimplifier } from 'meshoptimizer/simplifier';
import { AMPLIA, cabeca, OSSOS, pesos, pessoa, type Traje } from './corpo';
import { escurecer, malhar, OLHO, type Peca, type V3 } from './escultor';
import { pecas, planos, soltas } from './quarto';

/** Tudo que o jogo carrega: as malhas simplificadas, com cor, matéria, sombra dos cantos e, nos corpos, os ossos. */
interface Malha { pos: number[]; nor: number[]; cor: number[]; mat: number[]; ao: number[]; oss: number[]; pes: number[]; idx: number[] }
const vazia = (): Malha => ({ pos: [], nor: [], cor: [], mat: [], ao: [], oss: [], pes: [], idx: [] });
function juntar(saida: Malha, g: T.BufferGeometry, mat: ArrayLike<number>, alvo: number, erro: number, nome?: string): void {
  const pos = g.getAttribute('position').array as Float32Array, nor = g.getAttribute('normal').array as Float32Array, cor = g.getAttribute('color').array as Float32Array, ao = g.getAttribute('ao').array as Float32Array, n = pos.length / 3, atr = new Float32Array(n * 7);
  for (let i = 0; i < n; i++) atr.set([nor[i * 3]!, nor[i * 3 + 1]!, nor[i * 3 + 2]!, cor[i * 3]!, cor[i * 3 + 1]!, cor[i * 3 + 2]!, ao[i]!], i * 7);
  const [idx] = MeshoptSimplifier.simplifyWithAttributes(new Uint32Array(g.index!.array), pos, 3, atr, 7, [0.02, 0.02, 0.02, 0.12, 0.12, 0.12, 0.05], null, Math.min(g.index!.count, Math.round(alvo) * 3), erro, ['ErrorAbsolute']);
  const novo = new Map<number, number>(), base = saida.pos.length / 3;
  for (const v of idx) {
    let k = novo.get(v);
    if (k === undefined) {
      k = base + novo.size; novo.set(v, k);
      const p: V3 = [pos[v * 3]!, pos[v * 3 + 1]!, pos[v * 3 + 2]!];
      saida.pos.push(...p); saida.nor.push(nor[v * 3]!, nor[v * 3 + 1]!, nor[v * 3 + 2]!); saida.cor.push(cor[v * 3]!, cor[v * 3 + 1]!, cor[v * 3 + 2]!); saida.mat.push(mat[v]!); saida.ao.push(ao[v]!);
      if (nome) { const w = pesos(nome, ...p).filter((q) => q[1] > 0.004).sort((a, b) => b[1] - a[1]).slice(0, 4), t = w.reduce((s, q) => s + q[1], 0); for (let i = 0; i < 4; i++) { saida.oss.push(w[i]?.[0] ?? 0); saida.pes.push(w[i] ? w[i]![1] / t : 0); } }
    }
    saida.idx.push(k);
  }
}
function esculpida(p: Peca, todas: readonly Peca[], chao: boolean, alcance: number): { g: T.BufferGeometry; mat: number[] } {
  const m = malhar(p), g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(m.pos, 3)); g.setIndex(m.idx); g.computeVertexNormals(); g.setAttribute('color', new T.Float32BufferAttribute(m.cor, 3)); escurecer(g, todas, chao, alcance);
  return { g, mat: m.mat };
}
function peca(ps: readonly Peca[], comOssos: boolean, erro = 0.0035): Malha {
  const s = vazia(); for (const p of ps) { const { g, mat } = esculpida(p, ps, true, comOssos ? 0.1 : 0.16); juntar(s, g, mat, p.alvo, p.mat === OLHO ? 0.0003 : p.nome === 'palpebras' ? 0.0005 : p.nome === 'cabeca' ? 0.0012 : erro, comOssos ? p.nome : undefined); } return s;
}
/** A sala inteira, e uma versão grossa só para projetar sombra. */
function sala(): { quarto: Malha; quartoSombra: Malha } {
  const ps = pecas(), f = planos(), quarto = vazia(), quartoSombra = vazia();
  // os móveis primeiro: o que eles cobrem da parede não chega a ser pintado
  for (const p of ps) { const { g, mat } = esculpida(p, ps, true, 0.2); juntar(quarto, g, mat, p.alvo, 0.004); juntar(quartoSombra, g, mat, Math.max(60, p.alvo * 0.1), 0.03); }
  for (const { g, cor, mat } of f) {
    const n = g.getAttribute('position').count, c = new T.Color(cor), cores = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.toArray(cores, i * 3);
    g.setAttribute('color', new T.BufferAttribute(cores, 3)); escurecer(g, ps, false, 0.42);
    // onde duas paredes se encontram, também escurece
    const p = g.getAttribute('position'), nor = g.getAttribute('normal'), ao = g.getAttribute('ao');
    for (let i = 0; i < n; i++) { const d = [Math.abs(nor.getY(i)) > 0.9 ? 9 : p.getY(i), Math.abs(nor.getX(i)) > 0.9 ? 9 : 3.2 - Math.abs(p.getX(i)), nor.getZ(i) > 0.9 ? 9 : p.getZ(i) + 2.6, nor.getZ(i) < -0.9 ? 9 : 3.4 - p.getZ(i), Math.abs(nor.getY(i)) > 0.9 ? 9 : 2.8 - p.getY(i)]; ao.setX(i, ao.getX(i) * d.reduce((s, v) => s * (1 - 0.42 * Math.exp(-Math.max(0, v) / 0.17)), 1)); }
    const mats = new Array<number>(n).fill(mat); juntar(quarto, g, mats, 22, 0.012); juntar(quartoSombra, g, mats, 12, 0.02);
  }
  return { quarto, quartoSombra };
}
/** Deitado: a cabeça para -x, o rosto para cima, com a origem no centro dela. */
function deitado(): Malha {
  const m = peca(cabeca('pijama', true), false, 0.002);
  const vira = (a: number[], centro: number) => { for (let i = 0; i < a.length; i += 3) { const [x, y, z] = [a[i]!, a[i + 1]! - centro, a[i + 2]!]; a[i] = -y * (centro ? AMPLIA : 1); a[i + 1] = -z * (centro ? AMPLIA : 1); a[i + 2] = x * (centro ? AMPLIA : 1); } };
  vira(m.pos, 1.545); vira(m.nor, 0); return m;
}
const srgb = (v: number) => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);
export async function gravar(diz: (t: string) => void): Promise<Uint8Array> {
  await MeshoptSimplifier.ready;
  const tudo: Record<string, Malha> = {};
  for (const t of ['trabalho', 'pijama', 'colega', 'luz'] as Traje[]) { const m = (tudo[t] = peca(pessoa(t), true, 0.0022)); m.pos = m.pos.map((v) => v * AMPLIA); }
  tudo.dormindo = deitado(); Object.assign(tudo, sala()); for (const [n, ps] of Object.entries(soltas())) tudo[n] = peca(ps, false);
  const cab: object[] = [], partes: Uint8Array[] = [];
  const poe = (a: ArrayBufferView) => { const b = new Uint8Array(Math.ceil(a.byteLength / 4) * 4); b.set(new Uint8Array(a.buffer, a.byteOffset, a.byteLength)); partes.push(b); };
  for (const [nome, m] of Object.entries(tudo)) {
    const n = m.pos.length / 3, escala = 32000 / m.pos.reduce((s, v) => Math.max(s, Math.abs(v)), 0), largo = n > 65535;
    cab.push({ nome, n, indices: m.idx.length, escala, ossos: m.oss.length > 0, largo });
    poe(Int16Array.from(m.pos, (v) => Math.round(v * escala))); poe(Int8Array.from(m.nor, (v) => Math.round(v * 127))); poe(Uint8Array.from(m.cor, (v) => Math.round(Math.min(1, srgb(Math.max(0, v))) * 255))); poe(Uint8Array.from(m.mat)); poe(Uint8Array.from(m.ao, (v) => Math.round(v * 255)));
    if (m.oss.length) { poe(Uint8Array.from(m.oss)); poe(Uint8Array.from(m.pes, (v) => Math.round(v * 255))); }
    poe(largo ? Uint32Array.from(m.idx) : Uint16Array.from(m.idx));
    diz(`${nome.padEnd(14)} ${String(n).padStart(6)} vértices ${String(m.idx.length / 3).padStart(6)} triângulos`);
  }
  const t = new TextEncoder().encode(JSON.stringify({ ossos: OSSOS.map((o) => ({ ...o, em: o.em.map((v) => v * AMPLIA) })), malhas: cab })), c = new Uint8Array(Math.ceil(t.length / 4) * 4).fill(32); c.set(t);
  const saida = new Uint8Array(4 + c.length + partes.reduce((s, p) => s + p.length, 0)); new DataView(saida.buffer).setUint32(0, c.length, true); saida.set(c, 4);
  let o = 4 + c.length; for (const p of partes) { saida.set(p, o); o += p.length; }
  return saida;
}
