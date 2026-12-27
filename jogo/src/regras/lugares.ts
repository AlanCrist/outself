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
