import type * as T from 'three';
import { criarPlano } from '../../src/regras/noites';
import type { Contexto, Sabado } from '../../src/regras/plano';
import { Formas, type Op } from '../../src/visual/formas';
import { lerCorpos } from '../../src/visual/escultura';
import { bytesDe, empacotar, type Item } from './gravar';
import { CONTA, esculpir, pronto } from './lugares';

/** Mudar quando a ferramenta mudar: tudo é esculpido de novo. */
export const VERSAO = 5;
interface Pedido { ops: readonly Op[]; todas: readonly Op[]; de: string }
/** Monta cada lugar e cada ser do jogo, sem desenhar, e anota o que cada um pede. */
export async function pedidos(corpos: ArrayBuffer): Promise<Map<string, Pedido>> {
  const nada: unknown = new Proxy(() => nada, { get: () => nada, set: () => true, apply: () => nada });
  (globalThis as { document?: unknown }).document ??= { createElement: () => ({ width: 0, height: 0, getContext: () => nada }) };
  lerCorpos(corpos);
  const lista = new Map<string, Pedido>(); let de = '';
  Formas.ouvinte = (chave, ops, todas) => { if (!lista.has(chave)) lista.set(chave, { ops, todas, de }); };
  const monta = async (nome: string, f: () => Promise<unknown>) => { de = nome; await f(); };
  await monta('quarto', async () => new (await import('../../src/visual/quarto')).Quarto());
  await monta('rua', async () => new (await import('../../src/visual/rua')).Rua());
  await monta('casa', async () => new (await import('../../src/visual/casa')).Casa());
  await monta('escritorio', async () => new (await import('../../src/visual/escritorio')).Escritorio());
  await monta('sonho', async () => new (await import('../../src/visual/sonho')).Sonho());
  const { criarMundo } = await import('../../src/visual/fim');
  const ctx = (sabado?: Sabado): Contexto => ({ dia: { trabalho: 'ficar', gesto: 'janela', habito: undefined, partes: [], flutua: true } as unknown as Contexto['dia'], sabado, seres: [], partes: [], vistos: new Set(), atitudes: { cuidar: 0.4, reparar: 0.4, parar: 0.4, tentar: 0.4 } });
  for (const s of ['descansar', 'sair', 'ver', 'trabalhar'] as const) await monta(`sabado-${s}`, async () => criarMundo(criarPlano(5, ctx(s), [])));
  for (const c of [6, 7, 8, 9, 10]) await monta(`noite-${c}`, async () => criarMundo(criarPlano(c, ctx(), [])));
  Formas.ouvinte = undefined;
  return lista;
}
export async function gravarLugares(corpos: ArrayBuffer, velhos: readonly ArrayBuffer[], so: string | undefined, diz: (t: string) => void, conta = false, parte?: readonly [number, number]): Promise<Uint8Array> {
  await pronto();
  const prontos = new Map<string, Item>();
  for (const velho of velhos) { const n = new DataView(velho).getUint32(0, true), cab = JSON.parse(new TextDecoder().decode(new Uint8Array(velho, 4, n))) as { versao: number; malhas: Item['cab'][] }; let p = 4 + n; if (cab.versao === VERSAO) for (const c of cab.malhas) { prontos.set(c.nome, { cab: c, dados: new Uint8Array(velho, p, c.bytes) }); p += c.bytes; } }
  const itens: Item[] = [], soma = new Map<string, { t: number; n: number; ms: number }>(); let novos = 0, vez = 0;
  for (const [chave, { ops, todas, de }] of await pedidos(corpos)) {
    const t = performance.now(); let i = prontos.get(chave);
    if (!i) { if ((so && !de.startsWith(so)) || (parte && vez++ % parte[1] !== parte[0])) continue; const m = esculpir(ops, todas); i = bytesDe(chave, m); novos++; }
    itens.push(i); const s = soma.get(de) ?? { t: 0, n: 0, ms: 0 }; s.t += i.cab.indices / 3; s.n++; s.ms += performance.now() - t; soma.set(de, s);
  }
  for (const [de, s] of soma) diz(`${de.padEnd(18)} ${String(s.n).padStart(4)} conjuntos ${String(Math.round(s.t)).padStart(8)} triângulos ${(s.ms / 1000).toFixed(1).padStart(6)} s`);
  diz(`${novos} esculpidos agora, ${itens.length - novos} reaproveitados`);
  if (conta) diz(Object.entries(CONTA).sort((a, b) => b[1][1] - a[1][1]).slice(0, 26).map(([k, v]) => `${k}: ${v[0]} × ${Math.round(v[1] / v[0])} = ${v[1]}`).join('\n'));
  return empacotar({ versao: VERSAO }, itens);
}
export type { T };
