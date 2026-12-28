import { caixa, type Caixa, type Ponto } from './geometria';

/** Única descrição dos lugares: a colisão e o desenho saem daqui. Medidas em metros. */
export const QUARTO = { x0: -3.2, x1: 3.2, z0: -2.6, z1: 3.4, altura: 2.8 };
export const JANELA = { x0: 0.15, x1: 1.65, y0: 1, y1: 2.35 };
export const MOVEIS = {
  cama: { x: -2.05, z: -1.75, l: 2.25, p: 1.45, a: 0.55 },
  criado: { x: -0.55, z: -2.3, l: 0.5, p: 0.45, a: 0.55 },
  mesa: { x: 2.4, z: -2.2, l: 1.45, p: 0.7, a: 0.76 },
  armario: { x: -2.85, z: 2.3, l: 0.65, p: 1.7, a: 2.1 },
  estante: { x: 3.02, z: 0.9, l: 0.34, p: 1.5, a: 1.75 },
} as const;
export const PORTA = { x: 1.5, l: 0.95, a: 2.1 };
/** Onde repousa a cabeça do corpo que dorme, e de onde sai o cordão. */
export const CABECA = { x: -2.72, y: 0.8, z: -1.75 };
export const PEITO = { x: -2.05, y: 0.86, z: -1.75 };

/** Corredor do sonho: mesas iguais que não acabam. */
export const SONHO = { x0: -2.6, x1: 2.6, z0: -34, z1: 2, altura: 3, mesas: 10, passo: 3, cama: { x: 0, z: -31.8 } };

const paredes = (q: { x0: number; x1: number; z0: number; z1: number; altura: number }): Caixa[] => {
  const mx = (q.x0 + q.x1) / 2, mz = (q.z0 + q.z1) / 2, l = q.x1 - q.x0 + 0.8, p = q.z1 - q.z0 + 0.8;
  return [
    caixa(q.x0 - 0.2, mz, 0.4, p, 4), caixa(q.x1 + 0.2, mz, 0.4, p, 4),
    caixa(mx, q.z0 - 0.2, l, 0.4, 4), caixa(mx, q.z1 + 0.2, l, 0.4, 4),
    caixa(mx, mz, l, p, 0.4, q.altura),
  ];
};
export const SOLIDOS_DO_QUARTO: readonly Caixa[] = [
  ...paredes(QUARTO), ...Object.values(MOVEIS).map((m) => caixa(m.x, m.z, m.l, m.p, m.a)),
];
export const mesasDoSonho: readonly Ponto[] = Array.from({ length: SONHO.mesas }, (_, i) => [-1, 1].map((d) => ({ x: d * 1.85, z: -1.5 - i * SONHO.passo }))).flat();
export const SOLIDOS_DO_SONHO: readonly Caixa[] = [
  ...paredes(SONHO), ...mesasDoSonho.map((m) => caixa(m.x, m.z, 1.3, 0.75, 0.76)), caixa(SONHO.cama.x, SONHO.cama.z, 1.45, 2.25, 0.55),
];

/** A rua, no astral. A casa fica na cabeceira (z = 3) e a rua corre para -z. Quanto mais longe, mais solta (D-34). */
export const RUA = { pista: 3, cerca: 5.4, z0: -64, z1: 3, praca: { x1: 13.5, z0: -38, z1: -27 } };
export const PORTA_DA_RUA = { x: 0, z: 2.6 };
export interface Casa { lado: -1 | 1; z: number; l: number; p: number; a: number; parede: number; telhado: number; sobe: number; tomba: number }
const CORES_DAS_CASAS: readonly [number, number][] = [[0xe07a55, 0x5a3fa0], [0x1f8a9c, 0xd8b84a], [0xd9559a, 0x2f6fc0], [0xe8a93c, 0x3f8f6a], [0x5a62d0, 0xd9604a], [0x4fae7c, 0x8a3f8f], [0xd86a4a, 0x2f8a9c]];
export const CASAS: readonly Casa[] = ([-1, 1] as const).flatMap((lado) => Array.from({ length: 7 }, (_, i): Casa => {
  const [parede, telhado] = CORES_DAS_CASAS[(i * 2 + (lado > 0 ? 3 : 0)) % 7]!;
  const longe = Math.max(0, i - 3);
  return { lado, z: -3.5 - i * 9, l: 6.4, p: 5 + ((i * 5 + lado) % 3) * 0.6, a: 3 + ((i * 7 + lado + 1) % 4) * 0.35, parede, telhado, sobe: longe * longe * 0.28, tomba: longe * 0.028 * (i % 2 ? 1 : -1) * lado };
})).filter((c) => c.lado < 0 || c.z > RUA.praca.z1 + 3 || c.z < RUA.praca.z0 - 3);
export const POSTES: readonly Ponto[] = [{ x: 4.3, z: -13 }, { x: -4.6, z: -26.5 }, { x: 8.6, z: -36.6 }, { x: -4.4, z: -45 }, { x: 4.4, z: -57 }];
export const ARVORE = { x: 11.4, z: -30 };
export const BANCO = { x: 7.6, z: -28.2 };
export const PONTO_DE_ONIBUS = { x: 4.3, z: -59.5 };

/** O portão do vizinho, onde o cachorro espera, e o carro estacionado. */
export const PORTAO = { x: 5.3, z: -8.5 };
export const CARRO = { x: -5.2, z: -17.2 };
/** Pedaços da rua que se soltaram: só se chega a eles flutuando. `y` é a altura do chão de cada um. */
export const ILHAS: readonly { x: number; y: number; z: number; r: number }[] = [
  { x: -2.4, y: 2.3, z: -48, r: 1.7 }, { x: 1.6, y: 4.5, z: -51.2, r: 1.6 }, { x: -1.9, y: 6.7, z: -54.6, r: 1.6 }, { x: 1.4, y: 8.9, z: -59, r: 2.6 },
];
export const CABINE = { x: 1.6, y: 8.9, z: -60.2 };

const cerca = (x0: number, x1: number, z0: number, z1: number) => caixa((x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0, 0.95);
export const CERCAS: readonly Caixa[] = [
  cerca(-RUA.cerca - 0.1, -RUA.cerca, RUA.z0, RUA.z1),
  cerca(RUA.cerca, RUA.cerca + 0.1, RUA.praca.z1, RUA.z1), cerca(RUA.cerca, RUA.cerca + 0.1, RUA.z0, RUA.praca.z0),
  cerca(RUA.cerca, RUA.praca.x1, RUA.praca.z1, RUA.praca.z1 + 0.1), cerca(RUA.cerca, RUA.praca.x1, RUA.praca.z0 - 0.1, RUA.praca.z0),
  cerca(RUA.praca.x1, RUA.praca.x1 + 0.1, RUA.praca.z0, RUA.praca.z1),
];
export const SOLIDOS_DA_RUA: readonly Caixa[] = [
  ...CERCAS, caixa(0, RUA.z1 + 3, 34, 6, 14), ...ILHAS.map((i) => caixa(i.x, i.z, i.r * 1.7, i.r * 1.7, 0.3, i.y - 0.3)), caixa(CABINE.x, CABINE.z - 0.35, 0.9, 0.5, 2.2, CABINE.y),
  // os limites do mundo, para quem já sabe passar por cima das cercas
  caixa(-16.5, -30, 1, 80, 16), caixa(16.5, -30, 1, 80, 16), caixa(0, RUA.z0 - 0.5, 34, 1, 16),
  ...CASAS.map((c) => caixa(c.lado * (7.6 + c.p / 2), c.z, c.p, c.l, c.a + c.sobe + 1.9)),
  ...POSTES.map((p) => caixa(p.x, p.z, 0.2, 0.2, 3.6)),
  caixa(ARVORE.x, ARVORE.z, 0.6, 0.6, 2.4), caixa(BANCO.x, BANCO.z, 1.7, 0.5, 0.8), caixa(PONTO_DE_ONIBUS.x + 0.7, PONTO_DE_ONIBUS.z, 0.12, 2.6, 2.4),
];

/** O escritório, às 18h02. */
export const ESCRITORIO = { x0: -4.2, x1: 4.2, z0: -3.6, z1: 3.8, altura: 2.8 };
export const MESAS_DO_ESCRITORIO: readonly (Ponto & { sua?: boolean })[] = [{ x: 2.3, z: -1.7, sua: true }, { x: -2.3, z: -1.7 }, { x: 2.3, z: 1.4 }, { x: -2.3, z: 1.4 }];
export const COLEGA = { x: -1.35, z: -1.15 };
export const ELEVADOR = { x: 0, z: 3.7 };
export const SOLIDOS_DO_ESCRITORIO: readonly Caixa[] = [...paredes(ESCRITORIO), ...MESAS_DO_ESCRITORIO.map((m) => caixa(m.x, m.z, 1.5, 0.8, 0.76)), caixa(COLEGA.x, COLEGA.z, 0.4, 0.4, 1.7)];

/** A casa inteira (D-72, noite 4): sala, cozinha e o corredor que leva ao quarto. A mesma planta acordado e no astral. */
export const CASA = { x0: -5.2, x1: 5.2, z0: -4, z1: 2.6, altura: 2.8, corredor: { x0: -1, x1: 1, z1: 6.2 }, divisa: 1.2, vao: [-1.2, 1.3] as const };
export const PORTA_DO_QUARTO = { x: 0, z: 6.1 };
export const PORTA_DE_ENTRADA = { x: -5.1, z: 1.4 };
export const JANELA_DA_SALA = { x0: -3.6, x1: -1.8, y0: 0.95, y1: 2.3 };
export const NA_CASA = {
  aparador: { x: -2.7, z: -3.74, l: 1.7, p: 0.42, a: 0.82 },
  mesinha: { x: 0.55, z: -3.6, l: 0.55, p: 0.55, a: 0.55 },
  sofa: { x: -4.65, z: -1.1, l: 0.95, p: 2.1, a: 0.75 },
  caixas: { x: -4.55, z: -3.35, l: 1.1, p: 1.1, a: 1.25 },
  caixa: { x: -2.5, z: 2.2, l: 0.9, p: 0.7, a: 0.6 },
  balcao: { x: 2.8, z: -3.68, l: 3, p: 0.62, a: 0.9 },
  geladeira: { x: 4.78, z: -3.6, l: 0.8, p: 0.78, a: 1.85 },
  mesa: { x: 3.5, z: 1.5, l: 1.2, p: 0.8, a: 0.75 },
} as const;
export const VASO = { x: -2.7, y: 0.82, z: -3.74 };
export const ABAJUR = { x: 0.55, y: 0.55, z: -3.6 };
export const IMA = { x: 4.78, y: 1.4, z: -3.2 };
export const PAREDES_DA_CASA: readonly Caixa[] = (() => {
  const c = CASA, k = c.corredor, reta = (x0: number, x1: number, z0: number, z1: number, base = 0, a = 4) => caixa((x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0, a, base);
  return [
    reta(c.x0 - 0.4, c.x0, c.z0 - 0.4, c.z1 + 0.4), reta(c.x1, c.x1 + 0.4, c.z0 - 0.4, c.z1 + 0.4), reta(c.x0 - 0.4, c.x1 + 0.4, c.z0 - 0.4, c.z0),
    reta(c.x0 - 0.4, k.x0, c.z1, c.z1 + 0.2), reta(k.x1, c.x1 + 0.4, c.z1, c.z1 + 0.2),
    reta(k.x0 - 0.2, k.x0, c.z1, k.z1 + 0.4), reta(k.x1, k.x1 + 0.2, c.z1, k.z1 + 0.4), reta(k.x0 - 0.2, k.x1 + 0.2, k.z1, k.z1 + 0.4),
    reta(c.divisa - 0.08, c.divisa + 0.08, c.z0, c.vao[0]), reta(c.divisa - 0.08, c.divisa + 0.08, c.vao[1], c.z1),
    reta(c.x0 - 0.4, c.x1 + 0.4, c.z0 - 0.4, k.z1 + 0.4, c.altura, 0.4),
  ];
})();
export const SOLIDOS_DA_CASA: readonly Caixa[] = [...PAREDES_DA_CASA, ...Object.values(NA_CASA).map((m) => caixa(m.x, m.z, m.l, m.p, m.a)), caixa(VASO.x, VASO.z, 0.3, 0.3, 0.5, VASO.y)];
