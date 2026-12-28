import * as T from 'three';
import arquivo from '../dados/esculturas.bin?url';

/** As malhas gravadas por `npm run esculturas`. */
export type NomeDaEscultura = 'trabalho' | 'pijama' | 'colega' | 'luz' | 'dormindo' | 'quarto' | 'quartoSombra' | 'coberta' | 'bolsa' | 'plantaViva' | 'plantaSeca' | 'mala';
interface Osso { nome: string; pai: number; em: [number, number, number] }
const MALHAS = new Map<string, T.BufferGeometry>();
let ossos: Osso[] = [];
const linear = (v: number): number => (v < 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);

/** Antes disto, nenhum corpo pode ser montado. */
export async function carregarEsculturas(): Promise<void> {
  const r = await fetch(arquivo); if (!r.ok) throw new Error('As esculturas não carregaram.');
  const b = await r.arrayBuffer(), n = new DataView(b).getUint32(0, true), cab = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))) as { ossos: Osso[]; malhas: { nome: string; n: number; indices: number; escala: number; ossos: boolean; largo: boolean }[] };
  let p = 4 + n; ossos = cab.ossos;
  type Vetor = Int16Array | Int8Array | Uint8Array | Uint16Array | Uint32Array;
  const le = <A extends Vetor>(Tipo: new (b: ArrayBuffer, o: number, n: number) => A, quantos: number): A => { const a = new Tipo(b, p, quantos); p += Math.ceil(a.byteLength / 4) * 4; return a; };
  for (const c of cab.malhas) {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(Float32Array.from(le(Int16Array, c.n * 3), (x) => x / c.escala), 3));
    g.setAttribute('normal', new T.BufferAttribute(Float32Array.from(le(Int8Array, c.n * 3), (x) => x / 127), 3));
    // guardadas como se veem; a luz se calcula na escala linear
    g.setAttribute('color', new T.BufferAttribute(Uint16Array.from(le(Uint8Array, c.n * 3), (x) => Math.round(linear(x / 255) * 65535)), 3, true));
    g.setAttribute('mat', new T.BufferAttribute(Float32Array.from(le(Uint8Array, c.n)), 1));
    g.setAttribute('ao', new T.BufferAttribute(le(Uint8Array, c.n), 1, true));
    if (c.ossos) { g.setAttribute('skinIndex', new T.BufferAttribute(le(Uint8Array, c.n * 4), 4)); g.setAttribute('skinWeight', new T.BufferAttribute(le(Uint8Array, c.n * 4), 4, true)); }
    g.setIndex(new T.BufferAttribute(c.largo ? le(Uint32Array, c.indices) : le(Uint16Array, c.indices), 1));
    MALHAS.set(c.nome, g);
  }
}
export function escultura(nome: NomeDaEscultura, m: T.Material, sombra = true): T.Mesh {
  const k = new T.Mesh(MALHAS.get(nome)!, m); k.castShadow = k.receiveShadow = sombra; return k;
}
const EM_VOLTA = new T.Sphere(new T.Vector3(0, 0.95, 0), 1.6);
/** Um corpo com esqueleto. Cada material dado vira uma camada da mesma forma. */
export function corpoComOssos(nome: 'trabalho' | 'pijama' | 'colega' | 'luz', materiais: readonly T.Material[]): { malhas: T.SkinnedMesh[]; raiz: T.Bone; osso: (nome: string) => T.Bone } {
  const lista = ossos.map((o) => { const k = new T.Bone(), pai = ossos[o.pai]; k.name = o.nome; k.position.set(...o.em); if (pai) k.position.sub(new T.Vector3(...pai.em)); return k; });
  ossos.forEach((o, i) => { if (o.pai >= 0) lista[o.pai]!.add(lista[i]!); });
  const raiz = lista[0]!; raiz.updateMatrixWorld(true);
  const esqueleto = new T.Skeleton(lista);
  const malhas = materiais.map((m) => { const k = new T.SkinnedMesh(MALHAS.get(nome)!, m); k.boundingSphere = EM_VOLTA; k.bind(esqueleto, new T.Matrix4()); return k; });
  return { malhas, raiz, osso: (n) => lista[ossos.findIndex((o) => o.nome === n)]! };
}
