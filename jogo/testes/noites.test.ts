import { describe, expect, it } from 'vitest';
import { encosta, type Ponto } from '../src/regras/geometria';
import { flutuar, mover, novoCorpo, RAIO, rapidez, voar } from '../src/regras/movimento';
import { CENTRO, HORAS, UltimaNoite } from '../src/regras/fim';
import { capitulo, FOLEGO, giroPara, Noite, nomeDoDia, proximoDia, type Progresso } from '../src/regras/noite';
import { ANEIS, CAMA_DO_FIM, CHAO_DO_DESTINO, Cidade, criarPlano, DESTINOS, Escritorio, NoiteDoSabado, PEDACOS, POLVO, SemLugar, TELHADOS, VIZINHOS } from '../src/regras/noites';
import { MEIO, type Atitudes, type Contexto, type Plano, type Sabado } from '../src/regras/plano';
import { SEM_DIA } from '../src/regras/terceira';

const DT = 1 / 60;
type P = Ponto & { y?: number };
class Robo<T extends Plano> {
  corpo; falas: string[] = []; avisos: string[] = []; t = 0; medoMaximo = 0;
  constructor(readonly plano: T) { this.corpo = novoCorpo(plano.chegada); this.corpo.y = this.corpo.base = plano.chegada.y ?? 0; }
  passo(para?: P, olha?: P, observa = false, sobe = false): void {
    const { corpo: c, plano } = this;
    this.t += DT;
    const giro = giroPara(c, olha ?? para ?? { x: c.x, z: c.z - 1 }), rumo = para ? giroPara(c, para) - giro : 0;
    if (!plano.parado) {
      const voando = plano.voa && sobe;
      if (!voando) mover(c, para ? { frente: Math.cos(rumo), lado: -Math.sin(rumo) } : { frente: 0, lado: 0 }, giro, plano.ritmo * (observa ? 0.42 : 1), 3.2, DT, plano.solidos);
      const a = olha ?? para;
      if (plano.voa) voar(c, sobe, giro, a ? Math.atan2((a.y ?? 0) - c.y, Math.hypot(a.x - c.x, a.z - c.z)) - 0.16 : 0, 1 - plano.medo, DT, plano.solidos); else if (plano.flutua) flutuar(c, sobe, 1 - plano.medo, DT, plano.solidos);
    }
    plano.avancar(DT, { corpo: c, rapidez: rapidez(c), giro, camera: { x: c.x + Math.sin(giro) * 2, z: c.z + Math.cos(giro) * 2 }, observando: observa });
    this.medoMaximo = Math.max(this.medoMaximo, plano.medo);
    if (plano.fala) { this.falas.push(plano.fala); plano.fala = ''; }
    for (const a of plano.avisos.splice(0)) this.avisos.push(a.tipo);
    if (!plano.passando) expect(plano.solidos.some((s) => encosta(c, RAIO - 0.02, s, c.y + 0.02))).toBe(false);
  }
  longe(p: P): number { return Math.hypot(p.x - this.corpo.x, p.z - this.corpo.z); }
  ate(fim: () => boolean, passo: () => void, max = 60): boolean { for (let t = 0; t < max; t += DT) { if (fim()) return true; if (this.plano.medo >= 1) return false; passo(); } return fim(); }
  ir(p: P, perto = 1, max = 40): boolean { return this.ate(() => this.longe(p) < perto, () => this.passo(p), max); }
  usar(id: string): void { const a = this.plano.acoes(this.corpo).find((x) => x.id === id); expect(a, `ação ${id}`).toBeDefined(); expect(this.longe(a!), `perto de ${id}`).toBeLessThan(a!.raio); expect(Math.abs((a!.y ?? 0) - this.corpo.y), `altura de ${id}`).toBeLessThan(1); this.plano.usar(a!, this.corpo); this.ate(() => !this.plano.passando, () => this.passo()); }
  /** Observa como quem aprendeu a regra do ser. */
  entender(i: number): boolean {
    const s = this.plano.seres[i]!;
    return this.ate(() => s.entendido, () => {
      const d = this.longe(s), calma = s.receita.calma, quer = 3.2;
      const anda = d > quer && !(calma === 'parado' && s.entendimento < 1 && d < 8);
      this.passo(anda ? s : undefined, s, d < 7.8 && !(calma === 'sinal' && !s.verde) && s.treme === 0);
    }, 90);
  }
  mostrar(): boolean { const i = this.plano.importante!, n = i.partes.size; return this.ate(() => i.partes.size > n, () => this.passo(this.longe(i) > 5 ? i : undefined, i, this.longe(i) < 6.5), 40); }
  subir(p: { x: number; y: number; z: number; r: number }): boolean {
    return this.ate(() => Math.abs(this.corpo.y - p.y) < 0.05 && this.longe(p) < p.r, () => { const alto = this.corpo.y > p.y + 0.05; this.passo(alto && this.longe(p) > 0.3 ? p : undefined, p, false, this.corpo.y < p.y + 0.25 && (this.corpo.y < p.y - 0.02 || this.longe(p) > p.r * 0.6)); }, 25);
  }
  acabar(): void { expect(this.ate(() => this.plano.terminou, () => this.passo(), 40)).toBe(true); }
}
const ctx = (o: Partial<Contexto> = {}): Contexto => ({ dia: { ...SEM_DIA, flutua: true }, seres: [], partes: [], vistos: new Set(), atitudes: MEIO, ...o });
const tempo = (nome: string, r: Robo<Plano>) => console.log(`${nome}: ${r.t.toFixed(0)} s, medo máximo ${r.medoMaximo.toFixed(2)}`);

describe('noite 5: o sábado', () => {
  it.each(['descansar', 'sair', 'ver', 'trabalhar'] as Sabado[])('%s: do ser à pista', (sabado) => {
    const r = new Robo(new NoiteDoSabado(ctx({ sabado, dia: sabado === 'trabalhar' ? { ...SEM_DIA, trabalho: 'ficar', gesto: 'computador', habito: 1 } : SEM_DIA })));
    expect(r.plano.acoes(r.corpo)).toHaveLength(0);
    expect(r.entender(0)).toBe(true);
    expect(r.ir({ x: 0, z: -17.6 }, 0.9)).toBe(true);
    r.usar('fim'); r.acabar();
    tempo(sabado, r);
  });
  it('o corvo vem de quem lhe dá as costas', () => {
    const r = new Robo(new NoiteDoSabado(ctx({ sabado: 'trabalhar' })));
    r.ir({ x: 0, z: 0 });
    r.ate(() => r.avisos.includes('susto'), () => r.passo(undefined, { x: 0, z: 10 }), 20);
    expect(r.avisos).toContain('susto');
  });
});

describe('noite 6: o escritório sem saída', () => {
  it('do aquário à sua mesa', () => {
    const r = new Robo(new Escritorio(ctx()));
    r.ir({ x: 0, z: 5 }); r.usar('elevador');
    expect(r.corpo.z).toBeCloseTo(4.4, 0);
    for (const [id, p] of [['aquario', { x: -5, z: 3.8 }], ['ponto', { x: -5.8, z: -2.4 }], ['cabos', { x: 4.3, z: -3.7 }]] as const) {
      if (id === 'cabos') r.ir({ x: 1, z: 1 });
      expect(r.ir(p, 0.8), id).toBe(true); r.usar(id);
      r.ir({ x: 0, z: 1.8 }, 0.8);
      expect(r.mostrar(), `mostra ${id}`).toBe(true);
    }
    expect(r.plano.ensinou).toBe(false);
    expect(r.plano.passagens.some((p) => p.aberta?.())).toBe(false);
    expect(r.ate(() => r.plano.ensinou, () => r.passo(undefined, POLVO), 30)).toBe(true);
    r.ir({ x: 5.8, z: 0 }, 0.8); r.usar('passar:arquivo');
    expect(r.corpo.x).toBeGreaterThan(30);
    expect(r.plano.acoes(r.corpo).some((a) => a.id === 'passar:sala')).toBe(false);
    expect(r.ate(() => r.plano.seres[1]!.entendido, () => { const s = r.plano.seres[1]!; r.passo(r.longe(s) > 3.4 ? s : undefined, s, true); }, 60)).toBe(true);
    r.ir({ x: 38, z: 2.8 }, 0.3); r.ir({ x: 42.3, z: 2.8 }, 0.3); r.ir({ x: 42.3, z: 0.6 }, 0.4); r.usar('passar:sala');
    r.ir({ x: 78, z: -1.6 }, 0.6); r.usar('apagar'); r.acabar();
    tempo('escritório', r);
    expect(r.falas).toContain('Por que não para?');
  });
  it('quem se mexe interrompe o polvo, sem perder o que já caiu', () => {
    const r = new Robo(new Escritorio(ctx({ partes: ['cabos', 'ponto', 'aquario'] })));
    r.ir({ x: 0, z: 1.5 }, 0.5);
    r.ate(() => r.plano.soltos >= 2.4, () => r.passo(undefined, POLVO), 20);
    r.ir({ x: 2, z: 2 }, 0.4);
    expect(r.plano.soltos).toBe(2);
  });
});

describe('noite 7: a cidade e os vizinhos', () => {
  it('três vizinhos, dois seres e o telhado mais alto', () => {
    const r = new Robo(new Cidade(ctx(), false));
    for (const v of VIZINHOS) {
      expect(r.ir({ x: v.porta.x - v.porta.lado * 1, z: v.porta.z }, 0.5), v.id).toBe(true);
      r.usar(`passar:${v.id}`);
      expect(r.plano.dentro(r.corpo)?.id).toBe(v.id);
      r.ir({ x: v.sala.x, z: -0.8 }, 0.6); r.usar('gesto');
      const pega = (id: string) => { const o = v.objetos.find((x) => x.id === id)!; r.ir({ x: v.sala.x + Math.sign(o.dx) * 1.1, z: o.dz }, 0.3); expect(r.ate(() => r.longe({ x: v.sala.x + o.dx, z: o.dz }) < 1.2, () => r.passo({ x: v.sala.x + o.dx, z: o.dz }), 6), id).toBe(true); r.usar(`pegar:${id}`); r.ir({ x: v.sala.x + 0.6, z: 1.4 }, 0.5); r.ir({ x: v.sala.x, z: -0.9 }, 0.5); r.usar('por'); };
      pega(v.objetos.find((o) => o.id !== v.certo)!.id);
      expect(r.plano.despertos.has(v.id)).toBe(false);
      pega(v.certo);
      expect(r.plano.despertos.has(v.id)).toBe(true);
      r.ir({ x: v.sala.x, z: 2 }, 0.4); r.usar(`passar:${v.id}s`);
      expect(Math.abs(r.corpo.x)).toBeLessThan(5);
    }
    r.ir({ x: 0, z: -19 });
    expect(r.entender(0), 'coruja').toBe(true);
    for (const [i, t] of TELHADOS.entries()) { expect(r.subir(t), `telhado ${i}`).toBe(true); if (i === 2) { r.ir({ x: 1.7, z: -35.2 }, 0.2); expect(r.ate(() => r.plano.seres[1]!.entendido, () => r.passo(undefined, r.plano.seres[1]!, true), 60), 'baleia').toBe(true); } }
    r.ir({ x: 0, z: -47 }, 0.7); r.usar('janelas'); r.acabar();
    tempo('cidade', r);
    expect(r.falas.some((f) => f.includes('acabam de apagar'))).toBe(true);
  });
  it('sem entender ninguém, o cordão segura antes do alto', () => { const r = new Robo(new Cidade(ctx(), false)); expect(r.plano.limite).toBeLessThan(Math.hypot(TELHADOS[2]!.x, TELHADOS[2]!.z)); });
  it('a coruja se assusta no vermelho', () => {
    const r = new Robo(new Cidade(ctx(), false));
    r.ir({ x: 0, z: -17 });
    r.ate(() => r.avisos.includes('susto'), () => r.passo(undefined, r.plano.seres[0]!, true), 15);
    expect(r.avisos).toContain('susto');
  });
});

describe('noite 8: a andorinha', () => {
  it.each(DESTINOS.map((d) => d.id))('as três partes, e o voo até: %s', (destino) => {
    const r = new Robo(new Cidade(ctx({ sabado: 'sair', vistos: new Set(['mapa']) }), true));
    expect(r.plano.importante!.lembrancas.has('mapa')).toBe(true);
    expect(r.plano.voa).toBe(false);
    r.ir({ x: 3.2, z: -12.6 }, 0.8); r.usar('mala');
    r.ir({ x: 0, z: -23 });
    for (const [i, t] of TELHADOS.entries()) { expect(r.subir(t), `telhado ${i}`).toBe(true); if (i === 1) r.usar('ninho'); }
    for (let i = 0; i < 3; i++) expect(r.mostrar()).toBe(true);
    const d = DESTINOS.find((x) => x.id === destino)!;
    r.ir({ x: d.dx, z: TELHADOS[4]!.z + 1.4 }, 0.6); r.usar(destino);
    expect(r.plano.voa).toBe(true);
    for (const a of ANEIS) expect(r.ate(() => r.corpo.z < a.z, () => r.passo(undefined, { ...a, y: a.y - 1 }, false, true), 15)).toBe(true);
    expect(r.avisos.filter((a) => a === 'anel').length).toBeGreaterThan(6);
    const c = CHAO_DO_DESTINO;
    expect(r.ate(() => r.corpo.y === c.y && r.longe(c) < 6, () => r.passo(undefined, { x: 0, y: c.y + 1.5, z: c.z }, false, r.longe(c) > 4), 40)).toBe(true);
    r.ir({ x: 0, z: c.z - 2 }, 0.8); r.usar('sentar'); r.acabar();
    tempo(`voo, ${destino}`, r);
    expect(r.falas.at(-1)).toBe('O que você queria ter feito?');
  });
  it('quem cai no vazio volta ao telhado', () => {
    const r = new Robo(new Cidade(ctx({ partes: ['mala', 'mapa', 'ninho'] }), true));
    Object.assign(r.corpo, { x: 0, y: 10.6, base: 10.6, z: -45 }); r.usar('montanha');
    r.ate(() => r.corpo.z < -56, () => r.passo(undefined, { x: 0, y: 11, z: -80 }, false, true), 10);
    r.ate(() => !!r.plano.passando, () => r.passo(), 30); r.ate(() => !r.plano.passando, () => r.passo(), 3);
    expect(r.corpo.y).toBeCloseTo(10.6, 0);
  });
});

describe('noite 9: o que não existe acordado', () => {
  const joga = (atitudes: Atitudes) => {
    const r = new Robo(new SemLugar(ctx({ atitudes })));
    expect(r.subir(PEDACOS[1]!)).toBe(true); expect(r.subir(PEDACOS[2]!)).toBe(true);
    r.ir({ x: 2, z: -10.6 }, 0.5); r.usar('passar:solta');
    expect(r.ate(() => r.plano.ponte === 1, () => r.passo(undefined, undefined, true), 20)).toBe(true);
    expect(r.plano.voa).toBe(false);
    r.ir({ x: 0, z: -49 }, 0.6);
    expect(r.corpo.y).toBeCloseTo(5.4, 1);
    expect(r.plano.voa).toBe(true);
    const f = PEDACOS[5]!;
    expect(r.ate(() => Math.abs(r.corpo.y - f.y) < 0.05 && r.longe(f) < 6, () => r.passo(undefined, { x: 0, y: f.y + 1.5, z: f.z + 1 }, false, r.longe(f) > 3.5), 30)).toBe(true);
    // encarado, ele se esconde
    const antes = r.plano.olhar;
    r.ate(() => false, () => r.passo(undefined, r.plano.importante, true), 6);
    expect(r.plano.olhar).toBe(antes);
    expect(r.ate(() => r.plano.olhar === 4, () => r.passo(undefined, r.plano.importante), 40)).toBe(true);
    r.ir({ x: 3, z: -86 }, 0.5); r.ir({ x: 1.6, z: CAMA_DO_FIM.z + 0.5 }, 0.8); r.usar('primeira'); r.acabar();
    return r;
  };
  it('usa tudo o que se aprendeu, e termina na primeira noite', () => { const r = joga(MEIO); tempo('sem lugar', r); expect(r.falas.at(-1)).toBe('E agora?'); expect(r.medoMaximo).toBeLessThan(0.3); });
  it('o que ele vê depende das atitudes', () => {
    const a = joga({ cuidar: 1, reparar: 1, parar: 0, tentar: 0 }).falas;
    expect(a.some((f) => f.includes('broto'))).toBe(true); expect(a.some((f) => f.includes('acenam'))).toBe(true); expect(a.some((f) => f.includes('Depois, 18h02'))).toBe(true); expect(a.some((f) => f.includes('etiqueta'))).toBe(true);
  });
});

describe('noite 10: a última', () => {
  const voa = (r: Robo<UltimaNoite>, p: { x: number; y: number; z: number }, perto = 1.2) => r.ate(() => Math.abs(r.corpo.y - p.y) < 0.06 && r.longe(p) < perto, () => { const d = r.longe(p); const alto = p.y + (d > 6 ? 3 : 1); if (d > 1) r.passo(undefined, { x: p.x, y: alto, z: p.z }, false, true); else { r.corpo.vx *= 0.8; r.corpo.vz *= 0.8; r.passo(undefined, p); } }, 60);
  it.each(HORAS.map((h) => h.id))('ver as quatro horas, levar uma coisa e voltar: %s', (id) => {
    const r = new Robo(new UltimaNoite(ctx({ seres: ['urso', 'peixe', 'girafa', 'coruja', 'baleia'] })));
    r.ir({ x: 1.4, z: -0.6 }, 0.4); r.usar('gesto');
    for (const h of HORAS) { expect(voa(r, { x: h.x, y: h.y, z: h.z + 0.6 }), h.id).toBe(true); r.usar(`ver:${h.id}`); expect(r.plano.acoes(r.corpo).some((a) => a.id === 'por')).toBe(false); }
    const h = HORAS.find((x) => x.id === id)!;
    expect(voa(r, { x: h.x, y: h.y, z: h.z + 0.6 })).toBe(true); r.ir({ x: h.x + 1.1, z: h.z + 0.6 }, 0.3); r.usar(`pegar:${id}`);
    expect(voa(r, { x: 1.4, y: CENTRO.y, z: 0.2 })).toBe(true); r.ir({ x: 1.4, z: -0.5 }, 0.3); r.usar('por');
    expect(r.plano.escolha).toBe(id);
    r.ate(() => false, () => r.passo(), 12); r.ir({ x: 0.2, z: -0.5 }, 0.3); r.usar('voltar'); r.acabar();
    expect(r.falas.at(-1)).toBe('E agora?'); expect(r.medoMaximo).toBeLessThan(0.1); tempo(id, r);
  });
  it('quem cai volta para a cama', () => { const r = new Robo(new UltimaNoite(ctx())); r.corpo.x = 8; r.corpo.z = 12; r.ate(() => false, () => r.passo(), 8); expect(r.corpo.y).toBe(CENTRO.y); });
});

describe('uma história só, para a frente', () => {
  const todos = { garca: 1, caracol: 1, gato: 1, mariposa: 1 };
  const base: Progresso = { noite: 5, seres: todos, atendeu: true, feitas: 4, habito: 0, partes: ['cachorro', 'macaco', 'guardachuva'], casa: { regou: true, apagou: true } };
  const passar = (n: Noite, s: number, respira = false) => { const c = novoCorpo({ x: 0, z: 0 }); for (let i = 0; i < s * 60; i++) n.avancar(DT, false, { corpo: c, rapidez: 0, giro: 0, camera: { x: 0, z: 2 }, observando: respira && Math.sin((n.tempo / FOLEGO) * Math.PI * 2) > 0 }); };
  it('os dias que passam aparecem, e o calendário nunca salta calado', () => {
    let data = 0; const dias = [nomeDoDia(0)];
    for (const cap of [2, 3, 4, 5, 6, 7, 8, 9, 10]) { data = proximoDia(data, cap); dias.push(nomeDoDia(data)); }
    expect(dias).toEqual(['Quinta-feira', 'Sexta-feira', 'Segunda-feira', 'Terça-feira', 'Sábado', 'Segunda-feira', 'Terça-feira', 'Sábado', 'Segunda-feira', 'Terça-feira']);
    const n = new Noite(5, todos, { ...base, data: 5 });
    expect(n.fase).toBe('dias'); expect(n.passaram).toEqual(['Quarta-feira', 'Quinta-feira', 'Sexta-feira']);
    passar(n, 5.6); expect(n.fase).toBe('sabado'); expect(n.fala).toContain('Sábado');
    // um dia repetido também anda: do sábado que não acabou, ao sábado seguinte
    const m = new Noite(6, todos, { ...base, data: 9 }); expect(m.passaram).toHaveLength(6); expect(m.data).toBe(16);
    // de um dia para o outro, sem passagem
    expect(new Noite(7, todos, { ...base, feitas: 6, data: 11 }).fase).toBe('trabalho');
  });
  it('a escolha do dia não se desfaz ao fechar o jogo', () => {
    const n = new Noite(6, todos, { ...base, feitas: 5, data: 9 }); passar(n, 4);
    n.usar(n.alvo({ x: 0, z: 2.6 }, Math.PI)!); expect(n.marca).toBe(1);
    const p = JSON.parse(JSON.stringify(n.agora)) as Progresso, m = new Noite(p.noite, p.seres, p);
    expect([m.fase, m.trabalho, m.data, m.numero]).toEqual(['chegada', 'sair', n.data, 6]); expect(m.passaram).toHaveLength(0);
  });
  it('cansado, a noite é comum; descansado, a respiração leva para fora, e tudo acaba na última manhã', () => {
    const c = new Noite(10, todos, { ...base, feitas: 9, data: 18 }); c.trabalho = 'ficar'; c.fase = 'deitando'; passar(c, 19);
    expect([c.fase, c.comum, c.concluiu]).toEqual(['fim', true, false]); expect(capitulo(c.progresso)).toBe(10);
    const n = new Noite(10, todos, { ...base, feitas: 9, data: 18 }); n.trabalho = 'sair'; n.fase = 'deitando'; passar(n, 5.1); expect(n.fase).toBe('induzir');
    let s = 0; while ((n.fase as string) === 'induzir' && s < 60) { passar(n, 1, true); s++; } expect(n.fase).toBe('astral'); expect(s).toBeLessThan(30);
    n.usar(n.alvo({ x: -2.2, z: 0.35 }, Math.PI / 2)!); passar(n, 1.6); expect(n.plano!.nome).toBe('todos');
    (n.plano as UltimaNoite).escolha = 'cuidar'; n.plano!.terminou = true; passar(n, 3.2); expect(n.fase).toBe('final'); expect(n.forte('cuidar')).toBe(true);
    const p = JSON.parse(JSON.stringify(n.progresso)) as Progresso; expect(p.terminou).toBe(true); expect(new Noite(p.noite, p.seres, p).fase).toBe('final');
    n.usar(n.alvo({ x: -2.2, z: 0.35 }, Math.PI / 2)!); passar(n, 9.4); expect(n.fase).toBe('final'); expect(n.desenhando).toBe(false);
    n.usar(n.alvo({ x: 1.5, z: 2.4 }, Math.PI)!); passar(n, 5.1); expect(n.fase).toBe('fim');
  });
});

describe('o fluxo das noites 5 a 9', () => {
  const base: Partial<Progresso> = { atendeu: true, feitas: 4, partes: ['cachorro', 'macaco', 'guardachuva'], habito: 0, casa: { regou: true, apagou: true } };
  const todos = { garca: 1, caracol: 1, gato: 1, mariposa: 1 };
  const passar = (n: Noite, s: number) => { const c = novoCorpo(n.plano?.chegada ?? { x: 0, z: 0 }); for (let i = 0; i < s * 60; i++) n.avancar(DT, false, { corpo: c, rapidez: 0, giro: 0, camera: { x: c.x, z: c.z + 2 }, observando: false }); };
  const usar = (n: Noite, x: number, z: number, giro: number, id: string) => { const a = n.alvo({ x, z }, giro); expect(a?.id).toBe(id); n.usar(a!); };
  it('cinco noites seguidas, cada uma abrindo a próxima', () => {
    let p: Progresso = { noite: 5, seres: todos, ...base } as Progresso;
    for (const cap of [5, 6, 7, 8, 9]) {
      expect(capitulo(p)).toBe(cap);
      const n = new Noite(p.noite, p.seres, p);
      if (n.fase === 'dias') passar(n, 3 + n.passaram.length);
      if (cap === 5 || cap === 8) { expect(n.fase).toBe('sabado'); expect(n.lugar).toBe('casa'); if (cap === 5) usar(n, -3.4, -1.1, Math.PI / 2, 'descansar'); else usar(n, -4, 1.4, Math.PI / 2, 'sair'); passar(n, 6.2); }
      else { expect(n.fase).toBe('trabalho'); usar(n, 0, 2.6, Math.PI, 'elevador'); passar(n, 4.4); }
      expect(n.fase).toBe('chegada');
      usar(n, -1, -0.4, Math.PI / 4, 'cama'); passar(n, 5.2);
      if (cap >= 7) usar(n, -2.2, 0.35, Math.PI / 2, 'paredeDoQuarto'); else usar(n, 1.4, 2.4, Math.PI, 'porta');
      passar(n, 1.6);
      expect(n.fase).toBe('plano'); expect(n.plano!.nome).toBe({ 5: 'sabado', 6: 'escritorio', 7: 'cidade', 8: 'cidade', 9: 'sem' }[cap]);
      n.plano!.terminou = true; passar(n, 3.2);
      expect(n.fase).toBe('manha'); expect(n.concluiu).toBe(true); expect(n.novos).toHaveLength(1);
      expect(n.alvo({ x: -2.2, z: 0.35 }, Math.PI / 2)?.id).toBe('parede');
      p = JSON.parse(JSON.stringify(n.progresso)) as Progresso;
      expect(p.feitas).toBe(cap);
    }
    expect(p.conhecidos).toEqual(expect.arrayContaining(['polvo', 'andorinha']));
  });
  it('acordar antes do fim não avança a história e guarda o que se fez', () => {
    const n = new Noite(6, todos, { ...base, feitas: 5 });
    usar(n, 0, 2.6, Math.PI, 'elevador'); passar(n, 4.4); usar(n, -1, -0.4, Math.PI / 4, 'cama'); passar(n, 5.2); usar(n, 1.4, 2.4, Math.PI, 'porta'); passar(n, 1.6);
    n.plano!.importante!.partes.add('ponto');
    n.plano!.medo = 1; passar(n, 0.1);
    expect(n.fase).toBe('puxado'); passar(n, 3.4); expect(n.fase).toBe('manha');
    const p = n.progresso;
    expect(capitulo(p)).toBe(6);
    const m = new Noite(p.noite, p.seres, p);
    usar(m, 0, 2.6, Math.PI, 'elevador'); passar(m, 4.4); usar(m, -1, -0.4, Math.PI / 4, 'cama'); passar(m, 5.2); usar(m, 1.4, 2.4, Math.PI, 'porta'); passar(m, 1.6);
    expect(m.plano!.importante!.partes.has('ponto')).toBe(true);
  });
  it('as atitudes recentes pesam mais', () => {
    let p: Progresso = { noite: 6, seres: todos, ...base, feitas: 5, atitudes: { cuidar: 0, reparar: 0, parar: 0, tentar: 0 } } as Progresso;
    for (let i = 0; i < 2; i++) { const n = new Noite(p.noite, p.seres, p); usar(n, 0, 2.6, Math.PI, 'elevador'); passar(n, 4.4); usar(n, -0.5, -1.3, 0, 'telefone'); usar(n, -1, -0.4, Math.PI / 4, 'cama'); passar(n, 5.2); usar(n, 1.4, 2.4, Math.PI, 'porta'); passar(n, 1.6); n.plano!.medo = 1; passar(n, 0.1); p = n.progresso; }
    expect(p.atitudes!.parar).toBeGreaterThan(0.5); expect(p.atitudes!.reparar).toBeGreaterThan(0.5); expect(p.atitudes!.tentar).toBeLessThan(0.5);
  });
  it('o que se viu pela metade fica para a noite seguinte', () => {
    const n = new Noite(6, todos, { ...base, feitas: 5 });
    usar(n, 0, 2.6, Math.PI, 'elevador'); passar(n, 4.4); usar(n, -1, -0.4, Math.PI / 4, 'cama'); passar(n, 5.2); usar(n, 1.4, 2.4, Math.PI, 'porta'); passar(n, 1.6);
    const girafa = n.plano!.seres.find((x) => x.id === 'girafa')!, peixe = n.plano!.seres.find((x) => x.id === 'peixe')!;
    girafa.entendimento = 0.7; peixe.entendimento = 1; n.usar({ id: 'acordar', x: 0, z: 0, raio: 1, acao: '', fala: '' }); passar(n, 3.4);
    expect(n.novos).toContain('peixe');
    const p = JSON.parse(JSON.stringify(n.progresso)) as Progresso, m = new Noite(p.noite, p.seres, p);
    usar(m, 0, 2.6, Math.PI, 'elevador'); passar(m, 4.4); usar(m, -1, -0.4, Math.PI / 4, 'cama'); passar(m, 5.2); usar(m, 1.4, 2.4, Math.PI, 'porta'); passar(m, 1.6);
    expect(m.plano!.seres.find((x) => x.id === 'girafa')!.entendimento).toBeCloseTo(2 / 3); expect(m.plano!.seres.find((x) => x.id === 'peixe')!.entendido).toBe(true);
  });
  it('desenhar sempre termina a noite', () => {
    for (const cap of [5, 6, 7, 8, 9]) for (const [x, z, giro] of [[-2.2, 0.35, Math.PI / 2], [-0.55, -0.95, 0.5]] as const) {
      const n = new Noite(cap, todos, { ...base, feitas: cap - 1 }); n.sabado = 'descansar'; n.trabalho = 'sair'; n.fase = 'manha'; passar(n, 3);
      usar(n, x, z, giro, 'parede'); passar(n, 9.4); expect(n.fase).toBe('fim');
    }
  });
  it('cada número leva à sua noite', () => { for (const c of [6, 7, 8, 9, 10]) expect(criarPlano(c, ctx(), []).nome).toBeTruthy(); });
});
