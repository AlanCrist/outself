import { describe, expect, it } from 'vitest';
import { encosta } from '../src/regras/geometria';
import { Casa, Ourico, PARADAS, SONO, type ProgressoDaCasa } from '../src/regras/casa';
import { ABAJUR, IMA, PORTA_DO_QUARTO, SOLIDOS_DA_CASA, VASO } from '../src/regras/lugares';
import { mover, novoCorpo, RAIO, rapidez } from '../src/regras/movimento';
import { capitulo, giroPara, Noite, type Progresso } from '../src/regras/noite';
import { SEM_DIA, type Dia } from '../src/regras/terceira';

const DT = 1 / 60;
type P = { x: number; z: number };
const lado = (q: P) => (q.z > 2.6 ? 'corredor' : q.x > 1.2 ? 'cozinha' : 'sala');
class Robo {
  corpo = novoCorpo({ x: 0, z: 5.3 });
  falas: string[] = [];
  avisos: string[] = [];
  vistos = new Set<string>();
  casa: Casa;
  t = 0;
  constructor(guardado: ProgressoDaCasa = {}, dia: Partial<Dia> = {}) { this.casa = new Casa(guardado, { ...SEM_DIA, trabalho: 'sair', ...dia }, this.vistos); }
  passo(para: P | undefined, olha: P | undefined, observa: boolean): void {
    const { corpo: c, casa } = this;
    this.t += DT;
    const giro = giroPara(c, olha ?? para ?? { x: c.x, z: c.z - 1 }), rumo = para ? giroPara(c, para) - giro : 0;
    mover(c, para ? { frente: Math.cos(rumo), lado: -Math.sin(rumo) } : { frente: 0, lado: 0 }, giro, casa.ritmo * (observa ? 0.42 : 1), 3.2, DT, SOLIDOS_DA_CASA);
    casa.avancar(DT, { corpo: c, rapidez: rapidez(c), giro, camera: { x: c.x + Math.sin(giro) * 2, z: c.z + Math.cos(giro) * 2 }, observando: observa });
    if (casa.fala) { this.falas.push(casa.fala); casa.fala = ''; }
    for (const a of casa.avisos.splice(0)) this.avisos.push(a.tipo);
    expect(SOLIDOS_DA_CASA.some((s) => encosta(c, RAIO - 0.001, s, 0.01))).toBe(false);
    // nenhum dos dois atravessa móvel ou parede
    for (const s of [casa.tartaruga, casa.ourico]) expect(SOLIDOS_DA_CASA.some((k) => encosta(s, 0.2, k, 0.01)), `${s.x.toFixed(2)},${s.z.toFixed(2)}`).toBe(false);
  }
  longe(p: P): number { return Math.hypot(p.x - this.corpo.x, p.z - this.corpo.z); }
  ate(fim: () => boolean, passo: () => void, max = 60): boolean { for (let t = 0; t < max; t += DT) { if (fim()) return true; if (this.casa.medo >= 1 || this.casa.sono <= 0) return false; passo(); } return fim(); }
  /** Anda pelos cômodos: corredor, sala e cozinha têm um ponto de passagem. */
  ir(p: P, perto = 0.9): boolean {
    return this.ate(() => this.longe(p) < perto && lado(this.corpo) === lado(p), () => this.passo(this.passagem(p), undefined, false));
  }
  private passagem(p: P): P {
    const c = this.corpo, de = lado(c), para = lado(p);
    return de === para ? p : de === 'corredor' ? { x: 0, z: 1.8 } : de === 'cozinha' ? (c.x > 2.6 || Math.abs(c.z) > 0.5 ? { x: 2.4, z: 0 } : { x: 0.6, z: 0 }) : para === 'corredor' ? (Math.abs(c.x) > 0.4 ? { x: 0, z: 1.4 } : { x: 0, z: 3.4 }) : Math.abs(c.z) > 0.5 ? { x: 0.6, z: 0 } : { x: 2.4, z: 0 };
  }
  /** Segue devagar e a observa. */
  seguir(fim: () => boolean, max = 90): boolean {
    const t = this.casa.tartaruga;
    return this.ate(fim, () => { const d = this.longe(t); if (lado(t) !== lado(this.corpo)) this.passo(this.passagem(t), undefined, false); else this.passo(d > 3 ? t : undefined, t, d < 4.4); }, max);
  }
  entenderOurico(cuidadoso: boolean): boolean {
    const u = this.casa.ourico;
    let solta = 0;
    return this.ate(() => u.entendido, () => { if (u.treme > 0.3 && cuidadoso) solta = 1.4; solta -= DT; this.passo(this.longe(u) > 2.4 ? u : undefined, u, solta <= 0); }, 90);
  }
}

describe('o ouriço de louça', () => {
  it('quem dá pausas o entende sem susto', () => {
    const r = new Robo();
    expect(r.ir({ x: 2.7, z: 0.2 })).toBe(true);
    expect(r.entenderOurico(true)).toBe(true);
    expect(r.avisos.filter((a) => a === 'susto')).toHaveLength(0);
    expect(r.avisos.filter((a) => a === 'treme').length).toBeGreaterThan(1);
    expect(r.casa.guardar().ourico).toBe(1);
  });
  it('encarado sem pausa, ele se fecha e assusta', () => {
    const r = new Robo();
    r.ir({ x: 2.7, z: 0.2 });
    r.ate(() => r.avisos.includes('susto'), () => r.passo(undefined, r.casa.ourico, true), 12);
    expect(r.avisos).toContain('susto');
    r.passo(undefined, r.casa.ourico, true);
    expect(r.casa.ourico.fechado).toBeGreaterThan(0);
    expect(Ourico.AVISO).toBeGreaterThan(1);
  });
  it('não se vê através da parede da cozinha', () => {
    const r = new Robo();
    r.ir({ x: 0.2, z: -2.4 });
    r.ate(() => false, () => r.passo(undefined, r.casa.ourico, true), 3);
    expect(r.casa.olhaOOurico).toBe(false);
  });
});

describe('a tartaruga', () => {
  const inteira = (cuidado: ProgressoDaCasa, dia: Partial<Dia> = {}) => {
    const r = new Robo(cuidado, dia), t = r.casa.tartaruga;
    // como quem não sabe: observa, recebe a pista, vai olhar a coisa e volta a segui-la
    for (const p of [PARADAS[0]!, PARADAS[1]!, PARADAS[2]!]) {
      if (p.id === 'ima') { r.ir({ x: 2.7, z: 0.2 }); expect(r.entenderOurico(true)).toBe(true); }
      expect(r.ir(p.olha, 1.4), `chega: ${p.id}`).toBe(true);
      r.vistos.add(p.id);
      const ok = r.seguir(() => t.partes.has(p.id)); if (!ok) console.log(p.id, r.t, r.corpo, t.x, t.z, t.parada, t.fechado, r.casa.medo, r.casa.sono, r.falas, r.avisos);
      expect(r.seguir(() => t.partes.has(p.id)), `reconhece: ${p.id}`).toBe(true);
    }
    return r;
  };
  it('com a casa cuidada, dá para terminar em uma noite, com sobra', () => {
    const r = inteira({ regou: true, apagou: true }), t = r.casa.tartaruga;
    expect(r.seguir(() => t.inteiro, 20)).toBe(true);
    expect(r.ate(() => Math.hypot(t.x - PORTA_DO_QUARTO.x, t.z - PORTA_DO_QUARTO.z) < 1.2, () => r.passo(r.longe(t) > 2 ? t : undefined, t, false), 60)).toBe(true);
    console.log('quarta noite, sem erro:', r.t.toFixed(0), 's; sono restante', r.casa.sono.toFixed(2));
    expect(r.casa.sono).toBeGreaterThan(0.2);
    expect(r.casa.medo).toBeLessThan(0.5);
  });
  it.each([['regou', 'apagou', 'abajur', ABAJUR], ['apagou', 'regou', 'vaso', VASO]] as const)('só com %s, ela espera diante do que falta', (feito, _falta, id, onde) => {
    const r = inteira({ [feito]: true }), t = r.casa.tartaruga;
    expect(t.falta).toBe(id);
    r.ate(() => Math.hypot(t.x - onde.x, t.z - onde.z) < 1.4, () => r.passo(undefined, undefined, false), 40);
    expect(r.ir({ x: t.x, z: t.z }, 2.5)).toBe(true);
    r.ate(() => false, () => r.passo(undefined, t, false), 2);
    expect(r.falas.at(-1)).toContain('Isso só se cuida acordado');
    expect(t.inteiro).toBe(false);
  });
  it('quem corre para perto dela a faz se recolher', () => {
    const r = new Robo();
    r.ir({ x: 0, z: 1 });
    r.ate(() => r.avisos.includes('fechou'), () => r.passo(r.casa.tartaruga, undefined, false), 20);
    expect(r.avisos).toContain('fechou');
  });
  it('sem ter visto a origem, observar só dá pistas: um enigma, depois o lugar', () => {
    const r = new Robo();
    r.ir({ x: -1, z: 0 });
    r.seguir(() => r.falas.some((f) => f.includes('lembra')), 60);
    expect(r.falas.some((f) => f.startsWith('Um casco de barro'))).toBe(true);
    expect(r.falas.some((f) => f.includes('lembra'))).toBe(true);
    expect(r.casa.tartaruga.partes.size).toBe(0);
  });
  it('o que se reconheceu fica para a outra noite', () => {
    const r = new Robo({ partes: ['vaso', 'abajur', 'ima'], ourico: 1, regou: true, apagou: true });
    r.ir({ x: -1, z: 0 });
    expect(r.seguir(() => r.casa.tartaruga.inteiro, 20)).toBe(true);
  });
});

describe('o sono', () => {
  const dura = (g: ProgressoDaCasa, dia: Partial<Dia> = {}) => { const r = new Robo(g, dia); r.ate(() => false, () => r.passo(undefined, undefined, false), 400); return r.t; };
  it('acaba com avisos, e o que se cuidou o faz durar', () => {
    const cuidou = dura({ apagou: true }), aceso = dura({}), preso = dura({}, { trabalho: 'ficar' });
    expect(cuidou).toBeGreaterThan(SONO - 2);
    expect(aceso).toBeLessThan(cuidou);
    expect(preso).toBeLessThan(aceso);
    expect(preso).toBeGreaterThan(140);
  });
});

describe('quarta noite', () => {
  const todos = { garca: 1, caracol: 1, gato: 1, mariposa: 1 };
  const antes: Partial<Progresso> = { partes: ['cachorro', 'macaco', 'guardachuva'], atendeu: true, habito: 0 };
  const parado = (x: number, z: number, observando = false) => ({ corpo: novoCorpo({ x, z }), rapidez: 0, giro: 0, camera: { x, z: z + 2 }, observando });
  const passar = (n: Noite, s: number, o = parado(0, 5.3)) => { for (let i = 0; i < s * 60; i++) n.avancar(DT, false, o); };
  const usar = (n: Noite, x: number, z: number, giro: number, id: string) => { const a = n.alvo({ x, z }, giro); expect(a?.id).toBe(id); n.usar(a!); };
  const ateACasa = (n: Noite) => { usar(n, 0, 2.6, Math.PI, 'elevador'); passar(n, 4.4); expect(n.fase).toBe('entrada'); };
  const dormir = (n: Noite) => { usar(n, 0, 5.2, Math.PI, 'entraNoQuarto'); usar(n, -1, -0.4, Math.PI / 4, 'cama'); passar(n, 5.2); usar(n, 1.4, 2.4, Math.PI, 'porta'); expect(n.fase).toBe('casa'); };
  it('do trabalho à tartaruga ao lado da cama', () => {
    const n = new Noite(4, todos, antes);
    expect(n.capitulo).toBe(4);
    ateACasa(n);
    usar(n, -2.7, -2.8, 0, 'vaso');
    usar(n, 0.4, -2.6, 0, 'abajur');
    expect(n.daCasa).toMatchObject({ regou: true, apagou: true });
    expect(n.gesto).toBe('planta');
    dormir(n);
    for (const p of PARADAS) n.casa!.tartaruga.partes.add(p.id);
    Object.assign(n.casa!.tartaruga, { x: 0, z: 4, giro: 0 });
    passar(n, 1);
    expect(n.casa!.tartaruga.inteiro).toBe(true);
    usar(n, 0, 5.2, Math.PI, 'repouso');
    // sem respirar com ela, a cena espera
    passar(n, 25);
    expect(n.fase).toBe('repouso');
    passar(n, 28, parado(0, 0, true));
    expect(n.concluiu).toBe(true);
    passar(n, 3);
    expect(n.fase).toBe('manha');
    expect(n.novos).toContain('tartaruga');
    expect(n.lugar).toBe('quarto');
  });
  it('um gesto por dia: quem ligou não rega, e apagar a luz não conta', () => {
    const n = new Noite(4, todos, antes);
    ateACasa(n);
    usar(n, 0, 5.2, Math.PI, 'entraNoQuarto');
    usar(n, -0.5, -1.3, 0, 'telefone');
    usar(n, 1.5, 2.6, Math.PI, 'paraASala');
    usar(n, -2.7, -2.8, 0, 'vaso');
    expect(n.daCasa.regou).toBeFalsy();
    usar(n, 0.4, -2.6, 0, 'abajur');
    expect(n.daCasa.apagou).toBe(true);
    expect(n.gesto).toBe('telefone');
  });
  it('quando o sono acaba, ele acorda sem susto e guarda o que reconheceu', () => {
    const n = new Noite(4, todos, antes);
    ateACasa(n); dormir(n);
    n.casa!.tartaruga.partes.add('vaso');
    n.casa!.sono = 0.001;
    passar(n, 1);
    expect(n.fase).toBe('volta');
    expect(n.lugar).toBe('casa');
    passar(n, 3);
    expect(n.fase).toBe('manha');
    expect(n.progresso).toMatchObject({ noite: 5, atendeu: true, casa: { partes: ['vaso'] } });
    const m = new Noite(5, n.seres, n.progresso);
    expect(m.capitulo).toBe(4);
  });
  it('só chega à casa quem atendeu o telefone', () => {
    expect(capitulo({ noite: 4 })).toBe(3);
    expect(capitulo({ noite: 7, atendeu: true })).toBe(4);
    expect(new Noite(4, todos, { ...antes, atendeu: false }).capitulo).toBe(3);
  });
  it('a geladeira se alcança', () => { expect(new Noite(4, todos, antes) && Math.hypot(IMA.x - 4.4, IMA.z + 2.5)).toBeLessThan(1.6); });
});
