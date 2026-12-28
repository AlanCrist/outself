import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { PAREDE } from './materias';
export { materialDaRua, materialDoMundo, materialDoSer, type Manchas } from './materia';

export type { Tinta } from './materia';

type Trio = [number, number, number];
/** `tira` escava e `tinge` só pinta: os dois valem nas peças que se fundem. */
interface Opcoes { giro?: Trio; escala?: Trio; k?: number; tira?: boolean; tinge?: boolean }
type Tipo = 'caixa' | 'cilindro' | 'esfera' | 'capsula' | 'toro' | 'tubo' | 'osso' | 'telhado' | 'crua';
/** Uma peça descrita, ainda sem malha. Com `k` maior que zero, funde-se às vizinhas. */
export interface Op { t: Tipo; p: number[]; em: Trio; giro: Trio; esc: Trio; cor: number; mat: number; k: number; tira: boolean; tinge: boolean; longe: number; g?: T.BufferGeometry }

const GIRO = new T.Matrix4(), EULER = new T.Euler();
/** O nome de um conjunto: o que é exato (tipos, cores, matérias) vira um código; as medidas, uma soma. O seno do Node e o do navegador diferem na última casa, e a soma tolera isso. */
export function chaveDe(ops: readonly Op[]): string {
  let a = 0x811c9dc5, b = 0x1b873593, soma = 0, n = 0;
  const por = (v: number) => { a = Math.imul(a ^ v, 0x01000193); b = Math.imul(b ^ (v + 0x9e37), 0x85ebca6b); b ^= b >>> 13; }, mede = (v: number) => { soma += v * (1 + ((n++ * 7919) % 97) / 10); };
  for (const o of ops) {
    for (let i = 0; i < o.t.length; i++) por(o.t.charCodeAt(i));
    // o giro entra como matriz: perto de meia volta, o mesmo giro se escreve de dois jeitos
    const e = GIRO.makeRotationFromEuler(EULER.set(...o.giro)).elements; for (const l of [o.p, o.em, o.esc, [e[0]!, e[1]!, e[2]!, e[4]!, e[5]!, e[6]!]]) { por(l.length); l.forEach(mede); }
    por(o.cor); por(o.mat); mede(o.k); por((o.tira ? 1 : 0) + (o.tinge ? 2 : 0) + o.longe * 4);
    if (o.g) { const p = o.g.getAttribute('position').array; por(p.length); for (let i = 0; i < p.length; i++) mede(p[i]!); }
  }
  return `${(a >>> 0).toString(36)}${(b >>> 0).toString(36)}~${soma.toFixed(3)}`;
}
export const matrizDe = (o: Op): T.Matrix4 => new T.Matrix4().compose(new T.Vector3(...o.em), new T.Quaternion().setFromEuler(new T.Euler(...o.giro)), new T.Vector3(...(o.t === 'osso' ? [1, 1, 1] as Trio : o.esc)));
/** A malha simples de uma peça: serve enquanto o desenho não foi esculpido. */
function simples(o: Op): T.BufferGeometry {
  const p = o.p as [number, number, number, number, number, number, number, number], v = (i: number) => new T.Vector3(o.p[i]!, o.p[i + 1]!, o.p[i + 2]!);
  switch (o.t) {
    case 'caixa': return p[3] < 0.012 ? new T.BoxGeometry(p[0], p[1], p[2]) : new RoundedBoxGeometry(p[0], p[1], p[2], p[3] > 0.035 ? 2 : 1, p[3]);
    case 'cilindro': return new T.CylinderGeometry(p[0], p[1], p[2], p[3] || (p[1] > 0.3 ? 40 : p[1] > 0.05 ? 18 : 8));
    case 'esfera': return new T.SphereGeometry(p[0], p[0] > 0.1 ? 22 : 10, p[0] > 0.1 ? 16 : 8);
    case 'capsula': return new T.CapsuleGeometry(p[0], p[1], p[0] > 0.1 ? 6 : 3, p[0] > 0.1 ? 18 : 10);
    case 'toro': return new T.TorusGeometry(p[0], p[1], 8, 26, p[2]);
    case 'tubo': return new T.TubeGeometry(new T.CatmullRomCurve3(Array.from({ length: (p.length - 1) / 3 }, (_, i) => v(1 + i * 3))), 20, p[0], 8);
    case 'osso': { const a = v(0), b = v(3), q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), b.clone().sub(a).normalize()), m = a.clone().add(b).multiplyScalar(0.5); return new T.CylinderGeometry(p[7], p[6], a.distanceTo(b) + (p[6] + p[7]) / 2, 10).applyQuaternion(q).translate(m.x, m.y, m.z); }
    case 'telhado': return new T.ConeGeometry(Math.SQRT1_2, p[1], 4).rotateY(Math.PI / 4).scale(p[0], 1, p[2]);
    case 'crua': return o.g!.clone();
  }
}
const PRONTAS = new Map<string, { soma: number; g: T.BufferGeometry }[]>();
export function guardarForma(chave: string, g: T.BufferGeometry): void { const [nome, soma] = chave.split('~') as [string, string]; PRONTAS.set(nome, [...(PRONTAS.get(nome) ?? []), { soma: +soma, g }]); }
function pronta(chave: string): T.BufferGeometry | undefined {
  const [nome, soma] = chave.split('~') as [string, string]; let melhor: T.BufferGeometry | undefined, perto = 0.01;
  for (const q of PRONTAS.get(nome) ?? []) { const d = Math.abs(q.soma - +soma); if (d < perto) { perto = d; melhor = q.g; } } return melhor;
}

/** Descreve muitas peças de uma vez. A malha esculpida vem gravada; a cor fica em cada vértice. */
export class Formas {
  private ops: Op[] = [];
  private mat = PAREDE;
  private k = 0;
  private distancia = 1;
  /** A ferramenta que esculpe ouve por aqui. */
  static ouvinte?: (chave: string, ops: readonly Op[], todas: readonly Op[]) => void;
  /** Conjuntos que o jogo pediu e que ainda não foram esculpidos: rodar `npm run esculturas`. */
  static readonly faltas = new Set<string>();

  /** A matéria das próximas peças. Com `k`, elas se fundem umas nas outras, com cantos desse tamanho. */
  de(mat: number, k = 0): this { this.mat = mat; this.k = k; return this; }
  /** A mesma matéria, com outro canto entre as peças. */
  k0(k: number): this { this.k = k; return this; }
  /** Quanto o que vem agora fica longe de quem joga: 1 é ao alcance da mão; com mais, gasta menos detalhe. */
  longe(n: number): this { this.distancia = n; return this; }
  private base?: T.Matrix4;
  /** Monta um pedaço inteiro em outro lugar e com outro giro: as medidas de dentro são as do pedaço. */
  em(x: number, y: number, z: number, giro: Trio, monta: (f: this) => unknown): this {
    const antes = this.base, m = new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(...giro)), new T.Vector3(1, 1, 1));
    this.base = antes ? antes.clone().multiply(m) : m; monta(this); this.base = antes; return this;
  }
  private op(t: Tipo, p: number[], cor: number, x: number, y: number, z: number, o: Opcoes = {}, g?: T.BufferGeometry): this {
    let em: Trio = [x, y, z], giro: Trio = o.giro ?? [0, 0, 0];
    if (this.base) { const m = this.base.clone().multiply(new T.Matrix4().compose(new T.Vector3(...em), new T.Quaternion().setFromEuler(new T.Euler(...giro)), new T.Vector3(1, 1, 1))), e = new T.Euler().setFromRotationMatrix(m); em = new T.Vector3().setFromMatrixPosition(m).toArray() as Trio; giro = [e.x, e.y, e.z]; }
    this.ops.push({ t, p, em, giro, esc: o.escala ?? [1, 1, 1], cor, mat: this.mat, k: this.k ? (o.k ?? this.k) : 0, tira: !!o.tira, tinge: !!o.tinge, longe: this.distancia, g });
    return this;
  }
  /** Uma forma do Three.js. As que têm descrição própria são reconhecidas; as outras vão como estão. */
  por(g: T.BufferGeometry, cor: number, x: number, y: number, z: number, o: Opcoes = {}): this {
    const q = (g as T.TorusGeometry).parameters as unknown as Record<string, number>;
    if (g.type === 'ConeGeometry') return this.op('cilindro', [0, q.radius!, q.height!, q.radialSegments! < 12 ? q.radialSegments! : 0], cor, x, y, z, o);
    if (g.type === 'TorusGeometry') return this.op('toro', [q.radius!, q.tube!, q.arc!], cor, x, y, z, o);
    if (g.type === 'TubeGeometry') return this.op('tubo', [q.radius!, ...((q as unknown as { path: T.CatmullRomCurve3 }).path.points.flatMap((v) => v.toArray()))], cor, x, y, z, o);
    const p = g.index ? g.toNonIndexed() : g; p.deleteAttribute('uv');
    return this.op('crua', [], cor, x, y, z, o, p);
  }
  caixa(l: number, a: number, p: number, cor: number, x: number, y: number, z: number, o?: Opcoes & { raio?: number }): this { return this.op('caixa', [l, a, p, o?.raio ?? Math.min(0.025, Math.min(l, a, p) * 0.3)], cor, x, y, z, o); }
  cilindro(r0: number, r1: number, a: number, cor: number, x: number, y: number, z: number, o?: Opcoes): this { return this.op('cilindro', [r0, r1, a, 0], cor, x, y, z, o); }
  esfera(r: number, cor: number, x: number, y: number, z: number, o?: Opcoes): this { return this.op('esfera', [r], cor, x, y, z, o); }
  capsula(r: number, a: number, cor: number, x: number, y: number, z: number, o?: Opcoes): this { return this.op('capsula', [r, a], cor, x, y, z, o); }
  /** De um ponto a outro, com um raio em cada ponta. A escala achata a grossura, sem mexer nas pontas. */
  osso(a: Trio, b: Trio, ra: number, rb: number, cor: number, o?: Opcoes): this { return this.op('osso', [...a, ...b, ra, rb], cor, 0, 0, 0, o); }
  /** Uma curva de grossura e cor que variam. */
  membro(pontos: Trio[], r: (t: number) => number, cor: number | ((t: number) => number), n = 14, o?: Opcoes): this {
    const c = new T.CatmullRomCurve3(pontos.map((p) => new T.Vector3(...p)));
    for (let i = 0; i < n; i++) this.osso(c.getPoint(i / n).toArray() as Trio, c.getPoint((i + 1) / n).toArray() as Trio, r(i / n), r((i + 1) / n), typeof cor === 'number' ? cor : cor(i / n), o);
    return this;
  }
  /** Um fio de grossura igual, que não se funde a nada. */
  tuboLiso(pontos: Trio[], raio: number, cor: number, o?: Opcoes): this { return this.op('tubo', [raio, ...pontos.flat()], cor, 0, 0, 0, o); }
  /** Telhado de quatro águas: largura, altura e profundidade, com a base em y. */
  telhado(l: number, a: number, p: number, cor: number, x: number, y: number, z: number, o?: Opcoes): this {
    const v = new T.Vector3(0, a / 2, 0).applyEuler(new T.Euler(...(o?.giro ?? [0, 0, 0])));
    return this.op('telhado', [l, a, p], cor, x + v.x, y + v.y, z + v.z, o);
  }
  /** Várias malhas, uma por trecho de z: o que está fora da vista não é desenhado. */
  blocos(m: T.Material, tamanho: number): T.Group {
    const trechos = new Map<number, Op[]>(), todas = this.ops;
    for (const o of todas) {
      const [a, b] = emZ(o), k = b - a > tamanho ? NaN : Math.floor((a + b) / 2 / tamanho);
      trechos.set(k, [...(trechos.get(k) ?? []), o]);
    }
    const g = new T.Group();
    for (const ops of trechos.values()) { this.ops = ops; g.add(this.malha(m, true, todas)); }
    return g;
  }
  malha(m: T.Material, sombra = true, todas: readonly Op[] = this.ops): T.Mesh {
    const chave = chaveDe(this.ops);
    Formas.ouvinte?.(chave, this.ops, todas);
    let g = pronta(chave);
    if (!g) {
      Formas.faltas.add(chave);
      g = mergeGeometries(this.ops.filter((o) => !o.tira && !o.tinge).map((o) => {
        const q = simples(o), p = q.index ? q.toNonIndexed() : q, n = p.getAttribute('position').count, c = new T.Color(o.cor), cores = new Float32Array(n * 3);
        p.deleteAttribute('uv'); p.applyMatrix4(matrizDe(o));
        for (let i = 0; i < n; i++) c.toArray(cores, i * 3);
        p.setAttribute('color', new T.BufferAttribute(cores, 3)); p.setAttribute('mat', new T.BufferAttribute(new Float32Array(n).fill(o.mat), 1)); p.setAttribute('ao', new T.BufferAttribute(new Uint8Array(n).fill(255), 1, true));
        return p;
      }));
    }
    const k = new T.Mesh(g, m);
    k.castShadow = k.receiveShadow = sombra;
    return k;
  }
}
/** De onde a onde uma peça vai, em cada eixo, já no lugar. */
export function limites(o: Op): { min: Trio; max: Trio } {
  const p = o.p, pontos: T.Vector3[] = [], m = matrizDe(o);
  let folga = 0;
  if (o.t === 'tubo' || o.t === 'osso') { folga = o.t === 'tubo' ? p[0]! : Math.max(p[6]!, p[7]!) * Math.max(...o.esc); for (let i = o.t === 'tubo' ? 1 : 0; i < (o.t === 'tubo' ? p.length : 6); i += 3) pontos.push(new T.Vector3(p[i]!, p[i + 1]!, p[i + 2]!)); }
  else if (o.t === 'crua') { o.g!.computeBoundingBox(); const b = o.g!.boundingBox!; for (const x of [b.min.x, b.max.x]) for (const y of [b.min.y, b.max.y]) for (const z of [b.min.z, b.max.z]) pontos.push(new T.Vector3(x, y, z)); }
  else {
    const r = Math.max(p[0]!, p[1]!), [a, b, c] = o.t === 'caixa' || o.t === 'telhado' ? [p[0]! / 2, p[1]! / 2, p[2]! / 2] : o.t === 'esfera' ? [p[0]!, p[0]!, p[0]!] : o.t === 'capsula' ? [p[0]!, p[1]! / 2 + p[0]!, p[0]!] : o.t === 'toro' ? [p[0]! + p[1]!, p[0]! + p[1]!, p[1]!] : [r, p[2]! / 2, r];
    for (const x of [-a, a]) for (const y of [-b, b]) for (const z of [-c, c]) pontos.push(new T.Vector3(x, y, z));
  }
  const cx = new T.Box3().setFromPoints(pontos.map((v) => v.applyMatrix4(m))).expandByScalar(folga);
  return { min: cx.min.toArray() as Trio, max: cx.max.toArray() as Trio };
}
const emZ = (o: Op): [number, number] => { const l = limites(o); return [l.min[2], l.max[2]]; };

export const brilho = (cor: number, forca: number): T.MeshStandardMaterial =>
  new T.MeshStandardMaterial({ color: 0x000000, emissive: cor, emissiveIntensity: forca });

let mancha: T.Texture | undefined;
/** Halo em volta das luzes. Faz o papel do brilho em tela cheia, que pesa demais em vídeo integrado. */
export function halo(cor: number, tamanho: number, forca: number): T.Sprite {
  if (!mancha) {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const x = c.getContext('2d')!;
    const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    for (let i = 0; i <= 10; i++) g.addColorStop(i / 10, `rgba(255,255,255,${((1 - i / 10) ** 2.6).toFixed(4)})`);
    x.fillStyle = g;
    x.fillRect(0, 0, 128, 128);
    mancha = new T.CanvasTexture(c);
  }
  const s = new T.Sprite(new T.SpriteMaterial({ map: mancha, color: cor, opacity: forca, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false }));
  s.scale.setScalar(tamanho);
  s.renderOrder = 4;
  return s;
}
