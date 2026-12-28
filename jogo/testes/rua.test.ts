import { describe, expect, it } from 'vitest';
import { encosta } from '../src/regras/geometria';
import { PORTA_DA_RUA, SOLIDOS_DA_RUA } from '../src/regras/lugares';
import { mover, novoCorpo, RAIO, rapidez } from '../src/regras/movimento';
import { giroPara, Noite } from '../src/regras/noite';
import { Rua, SERES, type NomeDoSer, type Ser } from '../src/regras/rua';

const DT = 1 / 60;
const todos = { garca: 1, caracol: 1, gato: 1, mariposa: 1 };
interface Ordem { para?: { x: number; z: number }; olha?: { x: number; z: number }; observa?: boolean }
/** Um jogador simulado: anda, olha e observa. */
class Robo {
  corpo = novoCorpo({ x: 0, z: 1 });
  constructor(readonly rua: Rua) {}
  ser(id: NomeDoSer): Ser { return this.rua.seres.find((s) => s.id === id)!; }
  passo(o: Ordem): void {
    const giro = giroPara(this.corpo, o.olha ?? o.para ?? this.corpo);
    const rumo = o.para ? giroPara(this.corpo, o.para) - giro : 0;
    mover(this.corpo, o.para ? { frente: Math.cos(rumo), lado: -Math.sin(rumo) } : { frente: 0, lado: 0 }, giro, this.rua.ritmo * (o.observa ? 0.42 : 1), 3.2, DT, SOLIDOS_DA_RUA);
    const camera = { x: this.corpo.x + Math.sin(giro) * 2.3, z: this.corpo.z + Math.cos(giro) * 2.3 };
    this.rua.avancar(DT, { corpo: this.corpo, rapidez: rapidez(this.corpo), giro, camera, observando: !!o.observa });
  }
  /** Repete até acabar, e devolve os segundos (ou Infinity). */
  ate(fim: () => boolean, o: () => Ordem, max = 90): number {
    for (let t = 0; t < max; t += DT) { if (fim()) return t; if (this.rua.medo >= 1) return Infinity; this.passo(o()); }
    return Infinity;
  }
  longe(p: { x: number; z: number }): number { return Math.hypot(p.x - this.corpo.x, p.z - this.corpo.z); }
}
const perto = (id: NomeDoSer, d: number, sabe: Partial<Record<NomeDoSer, number>> = {}) => {
  const r = new Robo(new Rua(sabe));
  const s = r.ser(id);
  Object.assign(r.corpo, { x: s.x * 0.6, z: s.z + d });
  return { r, s };
};
/** Aproxima-se observando, até a distância dada, e fica. */
const observar = (r: Robo, s: Ser, d: number) => r.ate(() => s.entendido, () => ({ para: r.longe(s) > d ? s : undefined, olha: s, observa: true }));

describe('medo e entendimento', () => {
  it('a garça se entende com calma, sem o medo vencer, mas com ele alto', () => {
    const { r, s } = perto('garca', 8.5);
    let pico = 0;
    const t = r.ate(() => s.entendido, () => { pico = Math.max(pico, r.rua.medo); return { para: r.longe(s) > 3.2 ? s : undefined, olha: s, observa: true }; });
    console.log('garça', t.toFixed(1), 's, medo máximo', pico.toFixed(2));
    expect(t).toBeLessThan(30);
    expect(pico).toBeGreaterThan(0.45);
    expect(pico).toBeLessThan(0.95);
  });
  it('de longe, ela não se revela inteira', () => {
    const { r, s } = perto('garca', 7.5);
    r.ate(() => false, () => ({ olha: s, observa: true }), 25);
    expect(s.entendimento).toBeCloseTo(1 / 3, 1);
  });
  it('ficar perto sem observar faz o medo vencer', () => {
    const { r, s } = perto('garca', 3);
    r.ate(() => false, () => ({ olha: s }), 25);
    expect(r.rua.medo).toBe(1);
    expect(s.entendimento).toBe(0);
  });
  it('afastar-se acalma', () => {
    const { r } = perto('garca', 12);
    r.rua.medo = 0.8;
    r.ate(() => false, () => ({}), 10);
    expect(r.rua.medo).toBeLessThan(0.2);
  });
});

describe('cada ser pede uma calma', () => {
  it('o caracol se fecha para quem corre e se abre para quem vai devagar', () => {
    const { r, s } = perto('caracol', 8, { garca: 1 });
    r.ate(() => s.fechado > 0.9, () => ({ para: s }), 8);
    expect(s.fechado).toBeGreaterThan(0.9);
    const t = observar(r, s, 2.6);
    console.log('caracol', t.toFixed(1), 's, medo', r.rua.medo.toFixed(2));
    expect(t).toBeLessThan(40);
  });
  it('o gato foge de quem vai até ele e vem para quem fica parado', () => {
    const { r, s } = perto('gato', 0, { garca: 1, caracol: 1 });
    Object.assign(r.corpo, { x: 6.5, z: -31 });
    r.ate(() => s.entendido, () => ({ para: s, olha: s }), 8);
    expect(r.longe(s)).toBeGreaterThan(1.5);
    const t = r.ate(() => s.entendido, () => ({ olha: s, observa: true }), 60);
    console.log('gato', t.toFixed(1), 's, medo', r.rua.medo.toFixed(2));
    expect(t).toBeLessThan(40);
  });
  it('a mariposa persegue quem dá as costas e para quando é encarada', () => {
    const { r, s } = perto('mariposa', 7, { garca: 1, caracol: 1, gato: 1 });
    r.corpo.x = -4;
    const costas = () => ({ olha: { x: 2 * r.corpo.x - s.x, z: 2 * r.corpo.z - s.z } });
    r.ate(() => false, costas, 2);
    expect(r.longe(s)).toBeLessThan(5);
    const d = r.longe(s);
    r.ate(() => false, () => ({ olha: s }), 1);
    expect(r.longe(s)).toBeCloseTo(d, 1);
    const t = observar(r, s, 2.5);
    console.log('mariposa', t.toFixed(1), 's, medo', r.rua.medo.toFixed(2));
    expect(t).toBeLessThan(40);
  });
});

describe('a rua inteira', () => {
  it('um jogador calmo atravessa a noite e vê o bicho subir', () => {
    const r = new Robo(new Rua());
    let total = 0;
    for (const s of r.rua.seres) {
      const chega = s.id === 'gato' ? { x: 7.2, z: -32 } : undefined;
      const via = () => (chega && r.corpo.x < 4.5 && r.corpo.z > -31 ? { x: 3.4, z: -32 } : chega ?? s);
      total += r.ate(() => (chega ? r.longe(chega) < 0.6 : r.longe(s) < 7.4), () => ({ para: r.corpo.x > 4.9 && !chega ? { x: 3.5, z: -32 } : via() }));
      total += s.id === 'gato' ? r.ate(() => s.entendido, () => ({ olha: s, observa: true })) : observar(r, s, 2.8);
      expect(s.entendido, s.id).toBe(true);
    }
    total += r.ate(() => r.rua.terminou, () => ({ para: r.corpo.x > 4.9 ? { x: 3.5, z: -32 } : r.longe(r.rua.bicho) > 5 ? r.rua.bicho : undefined, olha: r.rua.bicho }));
    console.log('rua inteira, sem erro:', total.toFixed(0), 's');
    expect(total).toBeLessThan(400);
  });
  it('o cordão cede a cada ser entendido', () => {
    for (const [sabe, z] of [[{}, -21.4], [{ garca: 1 }, -30.4]] as const) {
      const r = new Robo(new Rua(sabe));
      for (const s of r.rua.seres) if (!s.entendido) Object.assign(s, { entendimento: 1 }), Object.assign(s, { entendimento: 0 });
      r.corpo.z = z + 3;
      for (let i = 0; i < 300; i++) { r.rua.medo = 0; r.passo({ para: { x: 0, z: -60 } }); }
      expect(Math.hypot(r.corpo.x - PORTA_DA_RUA.x, r.corpo.z - PORTA_DA_RUA.z)).toBeLessThanOrEqual(r.rua.limite + 0.1);
      expect(r.rua.tensao).toBeGreaterThan(0.9);
    }
  });
  it('ninguém entra em nada sólido, nem empurrado pelos seres ou pelo cordão', () => {
    const r = new Robo(new Rua(todos));
    let acaso = 9;
    let destino = { x: 0, z: -20 };
    const dentro: number[] = [];
    for (let i = 0; i < 20000; i++) {
      if (i % 120 === 0) { acaso = (acaso * 16807) % 2147483647; destino = { x: (acaso % 19) - 5, z: -(acaso % 64) }; }
      r.passo({ para: destino });
      if (SOLIDOS_DA_RUA.some((s) => encosta(r.corpo, RAIO - 0.001, s))) dentro.push(i);
    }
    expect(dentro).toEqual([]);
  });
});

describe('segunda noite', () => {
  const ateARua = (n: Noite) => {
    if (n.fase === 'trabalho') { n.usar(n.alvo({ x: 0, z: 2.6 }, Math.PI)!); for (let i = 0; i < 60 * 4.4; i++) n.avancar(DT, false); expect(n.fase).toBe('chegada'); }
    n.usar(n.alvo({ x: -1, z: -0.4 }, Math.PI / 4)!);
    for (let i = 0; i < 60 * 5.2; i++) n.avancar(DT, false);
    expect(n.fase).toBe('astral');
    const porta = n.alvo({ x: 1.4, z: 2.3 }, Math.PI)!;
    expect(porta.id).toBe('porta');
    n.usar(porta);
    expect(n.fase).toBe('rua');
  };
  it('quando o medo vence, acorda e guarda o que aprendeu', () => {
    const n = new Noite(2);
    ateARua(n);
    n.rua!.seres[0]!.entendimento = 1;
    n.rua!.seres[1]!.entendimento = 0.5;
    n.rua!.medo = 1;
    n.avancar(DT, false);
    expect(n.fase).toBe('puxado');
    for (let i = 0; i < 60 * 4; i++) n.avancar(DT, false);
    expect(n.fase).toBe('manha');
    expect(n.novos).toEqual(['garca']);
    expect(n.seres).toMatchObject({ garca: 1, caracol: 1 / 3, gato: 0 });
    const outra = new Noite(3, n.seres);
    ateARua(outra);
    expect(outra.rua!.entendidos).toBe(1);
  });
  it('as origens dos quatro seres estão no quarto', () => {
    const n = new Noite(2);
    for (const [x, z, giro] of [[2, -1.4, 0], [0.9, -1.8, 0], [1.9, 2.2, Math.PI], [-0.5, -1.4, 0]] as const) { const a = n.alvo({ x, z }, giro); expect(a).toBeDefined(); n.usar(a!); }
    expect(SERES.every((s) => n.vistos.has(s.origem as never))).toBe(true);
  });
});
