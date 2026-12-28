import { describe, expect, it } from 'vitest';
import { encosta } from '../src/regras/geometria';
import { CABINE, ILHAS, PONTO_DE_ONIBUS, PORTA_DA_RUA, PORTAO, SOLIDOS_DA_RUA } from '../src/regras/lugares';
import { flutuar, mover, novoCorpo, RAIO, rapidez, SUBIDA } from '../src/regras/movimento';
import { giroPara, Noite } from '../src/regras/noite';
import { Rua } from '../src/regras/rua';
import { SEM_DIA, type Dia } from '../src/regras/terceira';

const DT = 1 / 60;
const todos = { garca: 1, caracol: 1, gato: 1, mariposa: 1 };
type P = { x: number; z: number };
class Robo {
  corpo = novoCorpo({ x: 0, z: 1 });
  falas: string[] = [];
  constructor(readonly rua: Rua) {}
  passo(para: P | undefined, olha: P | undefined, observa: boolean, sobe = false): void {
    const { corpo: c, rua } = this;
    const giro = giroPara(c, olha ?? para ?? { x: c.x, z: c.z - 1 });
    const rumo = para ? giroPara(c, para) - giro : 0;
    mover(c, para ? { frente: Math.cos(rumo), lado: -Math.sin(rumo) } : { frente: 0, lado: 0 }, giro, rua.ritmo * (observa ? 0.42 : 1), 3.2, DT, SOLIDOS_DA_RUA);
    if (rua.flutua) flutuar(c, sobe, 1 - rua.medo, DT, SOLIDOS_DA_RUA);
    rua.avancar(DT, { corpo: c, rapidez: rapidez(c), giro, camera: { x: c.x + Math.sin(giro) * 2.3, z: c.z + Math.cos(giro) * 2.3 }, observando: observa });
    if (rua.fala) { this.falas.push(rua.fala); rua.fala = ''; }
    expect(SOLIDOS_DA_RUA.some((s) => encosta(c, RAIO - 0.001, s, c.y + 0.01))).toBe(false);
  }
  longe(p: P): number { return Math.hypot(p.x - this.corpo.x, p.z - this.corpo.z); }
  ate(fim: () => boolean, passo: () => void, max = 60): boolean { for (let t = 0; t < max; t += DT) { if (fim()) return true; if (this.rua.medo >= 1) return false; passo(); } return false; }
  ir(p: P, perto = 1.2): boolean { return this.ate(() => this.longe(p) < perto, () => this.passo(p, undefined, false)); }
  mostrar(): boolean { const b = this.rua.bicho, n = b.partes.size; return this.ate(() => b.partes.size > n, () => this.passo(this.longe(b) > 4 ? b : undefined, b, this.longe(b) < 7)); }
}
const noite = (dia: Partial<Dia>) => new Robo(new Rua(todos, new Set(), { ...SEM_DIA, habito: 1, ...dia }));

describe('o cachorro-macaco', () => {
  it('sem lembrança, foge de quem chega e dá pistas a quem observa', () => {
    const r = noite({ trabalho: 'sair' });
    r.ate(() => r.falas.some((f) => f.startsWith('Quatro patas')), () => r.passo(r.longe(r.rua.bicho) > 8 ? r.rua.bicho : undefined, r.rua.bicho, r.longe(r.rua.bicho) < 9.5));
    expect(r.falas.some((f) => f.startsWith('Quatro patas'))).toBe(true);
    const vigia = () => { const d = r.longe(r.rua.bicho); r.passo(d > 8.5 ? r.rua.bicho : undefined, r.rua.bicho, d < 10); };
    r.ate(() => r.falas.some((f) => f.includes('no fim da rua')), vigia, 90);
    expect([...r.rua.bicho.sabidas].sort()).toEqual(['cachorro', 'guardachuva', 'macaco']);
    expect(r.falas.filter((f) => /começo da rua|no seu quarto|fim da rua/.test(f)).length).toBe(3);
    r.ate(() => false, () => r.passo(r.rua.bicho, undefined, false), 12);
    expect(r.longe(r.rua.bicho)).toBeGreaterThan(1.5);
    expect(r.rua.bicho.partes.size).toBe(0);
  });
  it('com as três lembranças, ensina a flutuar, e dá para subir até o telefone', () => {
    const r = noite({ trabalho: 'sair' });
    let t = 0;
    const passo = r.passo.bind(r);
    r.passo = (...a) => { t += DT; passo(...a); };
    r.rua.lembrar('macaco');
    expect(r.mostrar()).toBe(true);
    expect(r.rua.flutua).toBe(false);
    expect(r.ir({ x: PORTAO.x - 0.7, z: PORTAO.z }, 1)).toBe(true);
    r.rua.lembrar('cachorro');
    expect(r.mostrar()).toBe(true);
    expect(r.ir({ x: 2.5, z: PONTO_DE_ONIBUS.z }, 1)).toBe(true);
    r.rua.lembrar('guardachuva');
    expect(r.mostrar()).toBe(true);
    expect(r.rua.flutua).toBe(true);
    expect(r.ir({ x: 0.3, z: -46 }, 0.8)).toBe(true);
    for (const [n, i] of ILHAS.entries()) {
      const ok = r.ate(() => Math.abs(r.corpo.y - i.y) < 0.03 && r.longe(i) < i.r, () => { const alto = r.corpo.y > i.y + 0.05; r.passo(alto && r.longe(i) > 0.3 ? i : undefined, i, false, r.corpo.y < i.y - 0.02 || r.longe(i) > i.r * 0.6); }, 20);
      expect(ok, `ilha ${n}`).toBe(true);
    }
    expect(r.rua.ilha).toBe(4);
    expect(r.longe(CABINE)).toBeLessThan(2.6);
    console.log('terceira noite, sem erro:', t.toFixed(0), 's');
  });
});

describe('flutuar', () => {
  const sobe = (calma: number, s: number) => { const c = novoCorpo({ x: 0, z: -20 }); let max = 0; for (let t = 0; t < s; t += DT) { flutuar(c, true, calma, DT, SOLIDOS_DA_RUA); max = Math.max(max, c.y); } return { c, max }; };
  it('sobe quem está calmo, até um limite', () => {
    const { max } = sobe(1, 5);
    expect(max).toBeGreaterThan(SUBIDA - 0.1);
    expect(max).toBeLessThan(SUBIDA + 0.5);
  });
  it('pousar devolve o fôlego, mesmo com a tecla ainda apertada', () => {
    const c = novoCorpo({ x: 0, z: -20 });
    let subidas = 0, antes = 0;
    for (let t = 0; t < 30; t += DT) { flutuar(c, true, 1, DT, SOLIDOS_DA_RUA); if (antes < 2 && c.y >= 2) subidas++; antes = c.y; }
    expect(subidas).toBeGreaterThan(1);
  });
  it('com medo, os pés não saem do chão', () => { expect(sobe(0.3, 3).max).toBe(0); });
});

describe('o obstinado', () => {
  it('fica a noite toda com quem trabalhou até tarde, e o fim da rua sai do alcance', () => {
    const r = noite({ trabalho: 'ficar' });
    r.ir({ x: 2.5, z: PONTO_DE_ONIBUS.z }, 1);
    expect(r.rua.obstinado.preso).toBe(true);
    expect(r.rua.obstinado.habito).toBe(1);
    expect(Math.hypot(r.corpo.x - PORTA_DA_RUA.x, r.corpo.z - PORTA_DA_RUA.z)).toBeLessThan(45);
    expect(r.falas.some((f) => f.startsWith('"'))).toBe(true);
  });
  it('abrir o trabalho em casa também o alimenta', () => {
    const r = noite({ trabalho: 'sair', gesto: 'computador' });
    r.ate(() => false, () => r.passo(undefined, undefined, false), 70);
    expect(r.rua.obstinado.preso).toBe(true);
  });
  it.each([['sair', 20], ['ajudar', 68]] as const)('solta quando a atitude muda: %s', (trabalho, s) => {
    const r = noite({ trabalho });
    r.ate(() => false, () => r.passo(undefined, undefined, false), 8);
    expect(r.rua.obstinado.preso).toBe(true);
    r.ate(() => false, () => r.passo(undefined, undefined, false), s - 8);
    expect(r.rua.obstinado.preso).toBe(false);
    expect(r.rua.obstinado.habito).toBe(0);
    expect(r.rua.limite).toBeGreaterThan(63);
  });
  it('sem hábito e sem hora extra, ele não vem', () => { expect(noite({ trabalho: 'sair', habito: 0 }).rua.obstinado.existe).toBe(false); });
  it('ninguém fica preso na porta por causa dele', () => { const r = new Robo(new Rua({}, new Set(), { ...SEM_DIA, habito: 1, trabalho: 'ficar' })); r.ate(() => false, () => r.passo(undefined, undefined, false), 12); expect(r.rua.limite).toBeGreaterThan(14); });
});

describe('terceira noite', () => {
  const passar = (n: Noite, s: number) => { for (let i = 0; i < s * 60; i++) n.avancar(DT, false); };
  const usar = (n: Noite, x: number, z: number, giro: number, id: string, y = 0) => { const a = n.alvo({ x, z, y }, giro); expect(a?.id).toBe(id); n.usar(a!); };
  it('vai do trabalho ao telefone, e o que se aprendeu fica', () => {
    const n = new Noite(3, todos);
    expect(n.fase).toBe('trabalho');
    usar(n, 0, 2.6, Math.PI, 'elevador');
    passar(n, 4.4);
    usar(n, -0.5, -1.3, 0, 'telefone');
    expect(n.gesto).toBe('telefone');
    expect(n.alvo({ x: 1.9, z: 2.2 }, Math.PI)?.id).not.toBe('bolsa');
    usar(n, -1, -0.4, Math.PI / 4, 'cama');
    passar(n, 5.2);
    expect(n.fase).toBe('astral');
    usar(n, 2, -1.3, 0, 'adesivo');
    expect(n.rua!.bicho.lembrancas.has('macaco')).toBe(true);
    usar(n, 1.4, 2.4, Math.PI, 'porta');
    usar(n, 0, 1.6, Math.PI, 'casa');
    expect(n.fase).toBe('astral');
    expect(n.rua!.bicho.lembrancas.has('macaco')).toBe(true);
    usar(n, 1.4, 2.4, Math.PI, 'porta');
    usar(n, PORTAO.x - 1.2, PORTAO.z, -Math.PI / 2, 'portao');
    usar(n, PONTO_DE_ONIBUS.x - 1, PONTO_DE_ONIBUS.z, -Math.PI / 2, 'ponto');
    for (const id of ['cachorro', 'macaco', 'guardachuva'] as const) n.rua!.bicho.partes.add(id);
    expect(n.alvo({ x: CABINE.x, z: CABINE.z + 1 }, 0)).toBeUndefined();
    usar(n, CABINE.x, CABINE.z + 1, 0, 'cabine', CABINE.y);
    passar(n, 18.2);
    expect(n.fase).toBe('manha');
    expect(n.concluiu).toBe(true);
    expect(n.novos).toContain('bicho');
    expect(n.progresso).toMatchObject({ noite: 4, partes: ['cachorro', 'macaco', 'guardachuva'] });
  });
});
