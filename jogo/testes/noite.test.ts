import { describe, expect, it } from 'vitest';
import { encosta } from '../src/regras/geometria';
import { CABECA, SOLIDOS_DO_QUARTO, SOLIDOS_DO_SONHO, SONHO } from '../src/regras/lugares';
import { mover, novoCorpo, RAIO } from '../src/regras/movimento';
import { giroPara, Noite, vendoOCorpo } from '../src/regras/noite';

const passar = (n: Noite, s: number, vendo = false) => { for (let i = 0; i < s * 60; i++) n.avancar(1 / 60, vendo); };
const usar = (n: Noite, x: number, z: number, giro: number) => { const a = n.alvo({ x, z }, giro); expect(a).toBeDefined(); n.usar(a!); };
const ateOAstral = () => {
  const n = new Noite();
  usar(n, -1, -0.6, Math.PI / 4);
  passar(n, 5.1);
  usar(n, 0, SONHO.cama.z + 1.5, 0);
  passar(n, 5.6);
  expect(n.fase).toBe('astral');
  return n;
};

describe('primeira noite', () => {
  it('vai da chegada à manhã, sem pular etapa', () => {
    const n = ateOAstral();
    passar(n, 5);
    expect(n.fase).toBe('astral');
    passar(n, 1.3, true);
    expect(n.fase).toBe('susto');
    expect(n.controla).toBe(false);
    passar(n, 4.5);
    expect(n.fase).toBe('manha');
    expect(n.medo).toBe(0);
    usar(n, -0.4, -1.5, giroPara({ x: -0.4, z: -1.5 }, { x: -1.35, z: -2.6 }));
    passar(n, 12);
    expect(n.fase).toBe('fim');
  });
  it('um olhar rápido não assusta, e o medo volta a cair', () => {
    const n = ateOAstral();
    passar(n, 5);
    passar(n, 0.6, true);
    passar(n, 3);
    expect(n.fase).toBe('astral');
    expect(n.medo).toBeLessThan(0.4);
  });
  it('sem olhar para trás, o cordão passa a chamar', () => {
    const n = ateOAstral();
    passar(n, 20);
    expect(n.chamado).toBe(0);
    passar(n, 20);
    expect(n.chamado).toBe(1);
  });
  it('dá para encontrar as três origens do primeiro ser', () => {
    const n = new Noite();
    usar(n, 2, -1.4, 0);
    usar(n, 0.9, -1.8, 0);
    usar(n, 2.3, 2.6, Math.PI);
    expect([...n.vistos]).toEqual(['computador', 'janela', 'gancho']);
  });
  it('só vê o corpo quem olha para ele', () => {
    const o = { x: 0.5, y: 1.6, z: 1 };
    expect(vendoOCorpo(o, giroPara(o, CABECA), -0.2)).toBe(true);
    expect(vendoOCorpo(o, giroPara(o, CABECA) + Math.PI, -0.2)).toBe(false);
  });
});

describe('movimento', () => {
  it('um desnível de 2 cm não é parede, um de 20 cm é', () => {
    const anda = (topo: number) => { const c = { ...novoCorpo({ x: 0, z: 0 }), y: 1, base: 1 }; const s = [{ x0: -1, x1: 1, z0: -4, z1: -1, y0: 0, y1: topo }]; for (let i = 0; i < 180; i++) mover(c, { frente: 1, lado: 0 }, 0, 1, 12, 1 / 60, s); return c.z; };
    expect(anda(1.02)).toBeLessThan(-2); expect(anda(1.2)).toBeGreaterThan(-1);
  });
  it.each([['quarto', SOLIDOS_DO_QUARTO, { x: 0.4, z: 0.8 }], ['sonho', SOLIDOS_DO_SONHO, { x: 0, z: 0 }]] as const)('nunca entra em nada sólido: %s', (_, solidos, inicio) => {
    const c = novoCorpo(inicio);
    let acaso = 5;
    for (let i = 0; i < 6000; i++) {
      if (i % 40 === 0) acaso = (acaso * 16807) % 2147483647;
      mover(c, { frente: 1, lado: 0 }, (acaso % 628) / 100, 1.2, 14, 1 / 60, solidos);
      expect(solidos.some((s) => encosta(c, RAIO - 0.001, s))).toBe(false);
    }
  });
  it('dá para chegar andando à cama do sonho', () => {
    const c = novoCorpo({ x: 0, z: 0.5 });
    for (let i = 0; i < 60 * 25; i++) mover(c, { frente: 1, lado: 0 }, 0, 1.15, 14, 1 / 60, SOLIDOS_DO_SONHO);
    expect(new Noite().alvo(c, 0)).toBeUndefined();
    expect(Math.abs(c.z - (SONHO.cama.z + 0.8))).toBeLessThan(1.7);
  });
});
