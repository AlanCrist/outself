import { distanciaLivre, encosta, type Caixa, type Ponto } from './geometria';
import { RAIO, type Corpo } from './movimento';
import type { Olhar } from './rua';
import { Obstinado, type Dia } from './terceira';

/** A base das noites 5 a 9: um lugar do astral, com seres, coisas ao alcance, paredes que se atravessam e um fecho. */
export type NomeSimples = 'urso' | 'pato' | 'raposa' | 'corvo' | 'girafa' | 'peixe' | 'coruja' | 'baleia';
export type NomeImportante = 'polvo' | 'andorinha' | 'espelho';
export interface Lugar3 extends Ponto { y?: number }
export interface Acao extends Lugar3 { id: string; raio: number; acao: string; fala?: string }
export type Sabado = 'descansar' | 'sair' | 'ver' | 'trabalhar';
/** As quatro atitudes que o jogo conta (D-68), de 0 a 1. */
export interface Atitudes { cuidar: number; reparar: number; parar: number; tentar: number }
export const MEIO: Atitudes = { cuidar: 0.4, reparar: 0.4, parar: 0.4, tentar: 0.4 };
/** O que uma noite precisa saber de fora. */
export interface Contexto { dia: Dia; sabado?: Sabado; seres: readonly string[]; partes: readonly string[]; vistos: ReadonlySet<string>; atitudes: Atitudes }

export const limitar = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const dist = (a: Ponto, b: Ponto) => Math.hypot(a.x - b.x, a.z - b.z);
const rumo = (de: Ponto, para: Ponto) => Math.atan2(de.x - para.x, de.z - para.z);
const desvio = (g: number) => Math.abs(Math.atan2(Math.sin(g), Math.cos(g)));
const terco = (e: number) => Math.floor(e * 3 + 1e-6);

/**
 * O que cada ser pede de quem o observa: ficar parado, ir devagar, dar pausas, não dar as costas,
 * olhar só no sinal verde, acompanhar, ou apenas fazer companhia.
 */
export type Calma = 'parado' | 'devagar' | 'pausas' | 'costas' | 'sinal' | 'seguir' | 'companhia';
export interface Receita extends Lugar3 { id: NomeSimples; calma: Calma; assusta: number; tamanho: number; partes: readonly [string, string, string]; inteiro: string; dica: string; rota?: readonly Ponto[]; origem?: string }
const PERTO = [8, 5.5, 4];
export const PACIENCIA = 3, AVISO = 1.4, VERDE = 4.2, VERMELHO = 2.8;

export class Simples implements Lugar3 {
  x: number; z: number; y: number; giro = 0;
  entendimento = 0; desde = 0; andando = 0; fechado = 0; treme = 0; quieto = 0;
  /** Não assusta mais, mesmo sem ter sido entendido. */
  manso = false;
  /** Para onde vai depois de entendido. */
  destino?: Ponto;
  private no = 0;
  private relogio = 0;
  private encarado = 0;
  private dito = false;
  constructor(readonly receita: Receita, entendido = false) { this.x = receita.x; this.z = receita.z; this.y = receita.y ?? 0; if (entendido) { this.entendimento = 1; this.desde = 99; } }
  get id(): NomeSimples { return this.receita.id; }
  get entendido(): boolean { return this.entendimento >= 1; }
  /** Para quem pede o sinal: está verde? */
  get verde(): boolean { return this.relogio % (VERDE + VERMELHO) < VERDE; }
  parte(i: number): number { return limitar(this.entendimento * 3 - i); }
  longe(d: number): boolean { return d > PERTO[Math.min(2, terco(this.entendimento))]!; }
  assusta(d: number, olhado: boolean): number { return this.entendido || this.manso ? 0 : this.receita.assusta * limitar((7.5 - d) / 5.5) ** 1.2 * (1 - this.entendimento * 0.55) * (olhado ? 0.6 : 1) * (1 - this.fechado * 0.6); }
  private ir(p: Ponto, v: number, dt: number, vira = true): boolean {
    const d = dist(this, p);
    if (d < 0.05) return true;
    const k = Math.min(1, (v * dt) / d);
    if (vira) this.virar(p, dt);
    this.x += (p.x - this.x) * k; this.z += (p.z - this.z) * k; this.andando = v;
    return k === 1;
  }
  private virar(p: Ponto, dt: number, r = 3): void { const f = rumo(this, p) - this.giro; this.giro += Math.atan2(Math.sin(f), Math.cos(f)) * (1 - Math.exp(-dt * r)); }

  /** `vendo`: está no campo de visão. `olhado`: quem joga o observa com calma. */
  avancar(dt: number, c: Ponto, d: number, rapidez: number, vendo: boolean, olhado: boolean, lembra: boolean): { tipo?: string; indice?: number; fala?: string; medo?: number } {
    this.andando = 0; this.relogio += dt;
    if (this.entendido) {
      this.desde += dt; this.fechado = this.treme = 0;
      if (this.destino) { if (this.ir(this.destino, 1.7, dt)) this.virar(c, dt); } else if (d < 5) this.virar(c, dt, 1.5); else this.passear(dt, 0.5);
      return {};
    }
    const r = this.reagir(dt, c, d, rapidez, vendo, olhado);
    if (r) return r;
    if (!olhado || this.fechado > 0.35 || this.treme > 0 || this.longe(d)) return {};
    if (this.receita.calma === 'parado' && rapidez > 0.25) return {};
    if (this.receita.calma === 'sinal' && !this.verde) return {};
    const n = terco(this.entendimento);
    this.entendimento = Math.min(1, this.entendimento + (dt * (lembra ? 1.25 : 1)) / 10);
    const agora = terco(this.entendimento);
    if (agora === n) return {};
    if (agora < 3) return { tipo: 'parte', indice: n, fala: this.receita.partes[n] };
    this.entendimento = 1;
    return { tipo: 'entendido', indice: 2, fala: this.receita.inteiro };
  }
  private passear(dt: number, v: number): void { const f = this.relogio * 0.3 + this.receita.x; this.ir({ x: this.receita.x + Math.sin(f) * 1.5, z: this.receita.z + Math.cos(f * 0.8) * 1.2 }, v, dt); }
  private avisar(tipo: string, medo = 0): { tipo: string; fala?: string; medo: number } { const primeira = !this.dito; this.dito = true; return { tipo, medo, fala: primeira ? this.receita.dica : undefined }; }

  private reagir(dt: number, c: Ponto, d: number, rapidez: number, vendo: boolean, olhado: boolean): { tipo?: string; fala?: string; medo?: number } | undefined {
    this.quieto -= dt;
    switch (this.receita.calma) {
      case 'parado':
        if (rapidez > 0.6 && d < 3.6) { if (this.quieto <= 0) { this.quieto = 2; return this.avisar('fechou'); } this.quieto = Math.max(this.quieto, 1); }
        this.fechado = limitar(this.fechado + (this.quieto > 0 ? 4 : -0.8) * dt);
        if (d < 9) this.virar(c, dt, 1.5);
        if (rapidez < 0.2 && d > 2.6 && d < 9 && this.fechado < 0.1) this.ir(c, 0.7, dt);
        return;
      case 'devagar':
        if (d < 6 && rapidez > 1.1) { const novo = this.quieto <= 0; this.quieto = 2.4; if (novo) return this.avisar('fechou'); }
        this.fechado = limitar(this.fechado + (this.quieto > 0 ? 4 : -0.7) * dt);
        this.virar(c, dt, 1);
        return;
      case 'pausas': {
        const antes = this.encarado;
        this.encarado = olhado && this.quieto <= 0 ? this.encarado + dt : Math.max(0, this.encarado - dt * 2.4);
        this.treme = limitar((this.encarado - PACIENCIA) * 4);
        this.fechado = limitar(this.fechado + (this.quieto > 0 ? 5 : -0.9) * dt);
        this.virar(c, dt, 1.5);
        if (this.encarado > PACIENCIA + AVISO) { this.quieto = 1.6; this.encarado = this.treme = 0; return this.avisar('susto', 0.2); }
        return antes <= PACIENCIA && this.encarado > PACIENCIA ? { tipo: 'treme' } : undefined;
      }
      case 'costas':
        if (this.destino) { if (this.ir(this.destino, 6, dt)) this.destino = undefined; return; }
        if (vendo || d > 12) { this.virar(c, dt); if (d > 12) this.passear(dt, 0.8); return; }
        this.ir(c, 1.9, dt);
        if (d < 2.4) { const k = 6 / (dist(this, this.receita) + 1); this.destino = { x: this.receita.x + (this.receita.x - c.x) * k * 0.3, z: this.receita.z + (this.receita.z - c.z) * k * 0.3 }; return this.avisar('susto', 0.26); }
        return;
      case 'sinal':
        this.virar(c, dt, 2);
        this.encarado = olhado && !this.verde ? this.encarado + dt : 0;
        if (this.encarado > 1.1) { this.encarado = -1.5; return this.avisar('susto', 0.18); }
        return;
      case 'seguir': {
        const rota = this.receita.rota!;
        if (this.ir(rota[this.no]!, olhado ? 0.55 : 0.8, dt)) this.no = (this.no + 1) % rota.length;
        return;
      }
      case 'companhia':
        if (d > 2.6 && d < 14) this.ir(c, 1.1, dt); else this.virar(c, dt);
    }
    return;
  }
}

export interface Origem { id: string; enigma: string; direta: string; lembra: string; reconhece: string }
/** Um ser importante: observá-lo dá pistas; quem traz a lembrança de uma parte a mostra, observando (D-41). */
export class Importante implements Lugar3 {
  giro = 0; andando = 0;
  readonly partes: Set<string>;
  readonly lembrancas = new Set<string>();
  readonly sabidas = new Set<string>();
  private agora?: string;
  private quanto = 0;
  private olhado = 0;
  constructor(public x: number, public y: number, public z: number, readonly origens: readonly Origem[], partes: readonly string[] = []) { this.partes = new Set(partes.filter((p) => origens.some((o) => o.id === p))); }
  get inteiro(): boolean { return this.partes.size === this.origens.length; }
  parte(i: number): number { const id = this.origens[i]!.id; return this.partes.has(id) ? 1 : this.agora === id ? this.quanto : 0; }
  lembrar(id: string): string | undefined { if (this.partes.has(id) || this.lembrancas.has(id)) return undefined; this.lembrancas.add(id); return this.origens.find((o) => o.id === id)!.lembra; }
  virar(p: Ponto, dt: number): void { const f = rumo(this, p) - this.giro; this.giro += Math.atan2(Math.sin(f), Math.cos(f)) * (1 - Math.exp(-dt * 1.5)); }
  avancar(dt: number, d: number, olhado: boolean): { tipo?: string; indice?: number; fala?: string } {
    if (!olhado || this.inteiro) { this.olhado = Math.min(0, this.olhado + dt); return {}; }
    if (this.lembrancas.size && d < 7) {
      this.agora ??= [...this.lembrancas][0]!;
      this.quanto = Math.min(1, this.quanto + dt / 2.6);
      if (this.quanto < 1) return {};
      const id = this.agora; this.partes.add(id); this.lembrancas.delete(id); this.agora = undefined; this.quanto = 0; this.olhado = -3;
      return { tipo: this.inteiro ? 'inteiro' : 'parte', indice: this.partes.size - 1, fala: this.origens.find((o) => o.id === id)!.reconhece };
    }
    this.olhado += dt;
    if (d > 11 || this.olhado < 0.9) return {};
    this.olhado = -4.5;
    const faltam = this.origens.filter((o) => !this.partes.has(o.id) && !this.lembrancas.has(o.id));
    // primeiro o que ainda não teve enigma
    const o = faltam.find((f) => !this.sabidas.has(f.id)) ?? faltam[Math.floor(this.volta++ % (faltam.length || 1))];
    if (!o) return {};
    const fala = this.sabidas.has(o.id) ? o.direta : o.enigma;
    this.sabidas.add(o.id);
    return { tipo: 'pista', fala };
  }
  private volta = 0;
}

export const TRAVESSIA = 1.5;
export interface Chegada extends Ponto { y?: number; giro: number }
/** Um trecho de parede que se atravessa: tem luz fraca e som abafado (D-76). */
export interface Passagem extends Lugar3 { id: string; para: Chegada; aberta?: () => boolean; normal: number }

export abstract class Plano {
  abstract readonly nome: string;
  solidos: Caixa[] = [];
  chegada: Chegada = { x: 0, z: 0, giro: 0 };
  /** De onde sai o cordão. */
  porta: Ponto = { x: 0, z: 0 };
  seres: Simples[] = [];
  importante?: Importante;
  passagens: Passagem[] = [];
  medo = 0.08; tempo = 0; fala = ''; tensao = 0;
  readonly avisos: { tipo: string; indice: number }[] = [];
  visto?: Lugar3;
  alvo?: Simples;
  olhaOImportante = false;
  readonly obstinado: Obstinado;
  /** Uma travessia em curso: a tela escurece enquanto o outro lado se abre. */
  passando?: { t: number; para: Chegada; feito: boolean };
  /** O rumo novo de quem acabou de atravessar. */
  rumoNovo?: number;
  /** O fecho da noite: falas com hora marcada. */
  fecho?: { t: number; falas: readonly (readonly [number, string])[]; dura: number };
  terminou = false;
  /** Onde se segue o cordão de volta, para acordar. */
  get saida(): Ponto | undefined { return undefined; }
  private limiteDito = false;
  constructor(readonly ctx: Contexto) { this.obstinado = new Obstinado(ctx.dia); }

  get entendidos(): number { return this.seres.filter((s) => s.entendido).length; }
  get flutua(): boolean { return true; }
  get voa(): boolean { return false; }
  /** A altura do chão de onde sai o cordão. */
  get chao(): number { return 0; }
  get limite(): number { return Infinity; }
  get ritmo(): number { return 1.1 + (this.ctx.dia.gesto === 'bolsa' ? 0.12 : 0) - (this.obstinado.preso ? 0.15 : 0); }
  /** Está em uma cena sem controle? */
  get parado(): boolean { return !!this.passando || !!this.fecho; }
  /** Quanto a tela está coberta. */
  get veu(): number { return this.passando ? limitar(1.35 - Math.abs(this.passando.t / TRAVESSIA - 0.5) * 2.7) : 0; }
  protected abstract coisas(c: Corpo): readonly Acao[];
  protected abstract usarCoisa(id: string, c: Corpo): void;
  /** O próximo passo, para quem está diante dele. */
  dica(_c: Corpo, _observa: boolean): { tecla: string; texto: string } | undefined { return undefined; }
  protected sempre(_dt: number, _o: Olhar): void {}
  protected ameacas(_c: Corpo): number { return 0; }

  acoes(c: Corpo): readonly Acao[] {
    if (this.parado) return [];
    return [...this.coisas(c), ...this.passagens.filter((p) => p.aberta?.() ?? true).map((p) => ({ id: `passar:${p.id}`, x: p.x, y: p.y, z: p.z, raio: 2, acao: 'Atravessar a parede' }))];
  }
  usar(a: Acao, c: Corpo): void {
    if (a.fala) this.fala = a.fala;
    if (a.id.startsWith('passar:')) { this.atravessar(this.passagens.find((p) => p.id === a.id.slice(7))!.para); return; }
    this.usarCoisa(a.id, c);
  }
  atravessar(para: Chegada): void { this.passando = { t: 0, para, feito: false }; this.avisar('atravessa'); }
  avisar(tipo: string, indice = 0): void { this.avisos.push({ tipo, indice }); }
  protected fechar(...falas: string[]): void { this.fecho = { t: 0, falas: falas.map((f, i) => [0.8 + i * 5, f] as const), dura: 1.5 + falas.length * 5 }; }
  /** Sem parede no meio, a partir de quem joga. */
  aVista(c: Corpo, p: Lugar3): boolean {
    const d = dist(c, p) || 1;
    return distanciaLivre({ x: c.x, y: c.y + 1.2, z: c.z }, { x: (p.x - c.x) / d, y: 0, z: (p.z - c.z) / d }, d, this.solidos.filter((s) => s.y1 - s.y0 > 2.2)) >= d - 0.6;
  }
  private vendo(p: Lugar3, o: Olhar, folga: number): boolean { return desvio(rumo(o.camera, p) - o.giro) < folga && Math.abs((p.y ?? 0) - o.corpo.y) < 4.5 && this.aVista(o.corpo, p); }

  avancar(dt: number, o: Olhar): void {
    this.tempo += dt;
    const c = o.corpo;
    if (this.passando) {
      const p = this.passando;
      p.t += dt;
      if (!p.feito && p.t > TRAVESSIA / 2) { p.feito = true; Object.assign(c, { x: p.para.x, z: p.para.z, y: p.para.y ?? 0, base: p.para.y ?? 0, vx: 0, vy: 0, vz: 0 }); this.rumoNovo = p.para.giro; }
      if (p.t >= TRAVESSIA) this.passando = undefined;
      return;
    }
    if (this.fecho) {
      const antes = this.fecho.t;
      this.fecho.t += dt;
      for (const [t, f] of this.fecho.falas) if (antes < t && this.fecho.t >= t) this.fala = f;
      if (this.fecho.t >= this.fecho.dura) this.terminou = true;
    }
    this.medo = limitar(this.medo);
    let melhor = Infinity;
    const antes = this.alvo;
    this.alvo = undefined;
    for (const s of this.seres) {
      const d = dist(c, s) * (s === antes ? 0.7 : 1);
      if (!s.entendido && dist(c, s) < 9 && d < melhor && this.vendo(s, o, (s === antes ? 0.3 : 0.12) + Math.atan2(s.receita.tamanho, dist(o.camera, s)))) { melhor = d; this.alvo = s; }
    }
    // quem traz uma lembrança e olha para o ser importante quer mostrá-la: ninguém rouba a mira
    const imp = this.importante, mostra = !!imp?.lembrancas.size && dist(c, imp) < 7 && this.vendo(imp, o, 0.2);
    if (mostra) this.alvo = undefined;
    let ameaca = this.ameacas(c);
    for (const s of this.seres) {
      const d = dist(c, s), perto = Math.abs(s.y - c.y) < 4.5, olhado = o.observando && this.alvo === s && !this.fecho;
      const r = s.avancar(dt, c, perto ? d : 99, o.rapidez, this.vendo(s, o, 0.6), olhado, !!s.receita.origem && this.ctx.vistos.has(s.receita.origem));
      if (r.fala) this.fala = r.fala;
      if (r.tipo) this.avisar(r.tipo, r.indice);
      if (r.medo) this.medo += r.medo;
      if (r.tipo === 'entendido') { this.medo *= 0.35; this.aoEntender(s); }
      if (perto && this.aVista(c, s)) ameaca += s.assusta(d, olhado) * (mostra && o.observando ? 0.3 : 1);
      this.encostar(c, s, s.receita.tamanho * 0.6 + 0.3);
    }
    const i = this.importante;
    if (i) {
      this.olhaOImportante = o.observando && !this.alvo && !this.fecho && dist(c, i) < 11 && this.vendo(i, o, this.olhaOImportante ? 0.55 : 0.4);
      const r = i.avancar(dt, dist(c, i), this.olhaOImportante);
      if (r.fala) this.fala = r.fala;
      if (r.tipo) this.avisar(r.tipo, r.indice);
      if (r.tipo === 'inteiro') this.aoReconhecer();
      if (i.origens.length && !i.partes.size && !(mostra && o.observando) && Math.abs(i.y - c.y) < 4 && this.aVista(c, i)) ameaca += 0.5 * limitar((6 - dist(c, i)) / 5);
      this.encostar(c, i, 0.9);
    }
    const ob = this.obstinado, preso = ob.preso ? ob.onde(c, this.porta) : undefined;
    const olhaOb = !!preso && o.observando && !this.alvo && !this.olhaOImportante && desvio(rumo(o.camera, preso) - o.giro) < 0.36;
    if (!this.fecho) { const r = ob.avancar(dt, olhaOb); if (r.fala) this.fala = r.noticia === 'agarrou' ? 'Alguma coisa se agarrou ao cordão. Andar ficou mais pesado.' : r.fala; if (r.noticia) this.avisar(r.noticia); }
    this.visto = o.observando ? this.alvo ?? (this.olhaOImportante ? i : olhaOb ? preso : undefined) : undefined;
    this.sempre(dt, o);
    if (this.ctx.dia.gesto === 'telefone') ameaca *= 0.7;
    this.medo = this.fecho ? Math.max(0, this.medo - dt * 0.3) : limitar(this.medo + (ameaca * 0.13 - (ameaca < 0.06 ? 0.09 : 0)) * dt, 0.05);
    this.segurar(c);
  }
  protected aoEntender(_s: Simples): void {}
  protected aoReconhecer(): void {}

  private segurar(c: Corpo): void {
    const d = dist(c, this.porta), L = this.limite;
    this.tensao = L === Infinity ? 0 : limitar((d - L + 5) / 5);
    if (d <= L) return;
    if (!this.limiteDito) { this.limiteDito = true; this.fala = 'O cordão está no limite. Ele cede a cada coisa que você entende.'; }
    this.mudar(c, { x: this.porta.x + ((c.x - this.porta.x) * L) / d, z: this.porta.z + ((c.z - this.porta.z) * L) / d });
  }
  private encostar(c: Corpo, s: Lugar3, r: number): void {
    const d = dist(c, s);
    if (Math.abs(c.y - (s.y ?? 0)) > 1 || d < 0.01 || d >= r) return;
    this.mudar(c, { x: s.x + ((c.x - s.x) / d) * r, z: s.z + ((c.z - s.z) / d) * r });
  }
  private mudar(c: Corpo, p: Ponto): void { if (!this.solidos.some((k) => encosta(p, RAIO, k, c.y))) { c.x = p.x; c.z = p.z; } }
  /** O que já se reconheceu, para a noite seguinte (D-19). */
  /** O que se viu pela metade também fica: volta-se de onde parou. */
  get metades(): Record<string, number> { return Object.fromEntries(this.seres.filter((s) => !s.entendido && s.entendimento >= 1 / 3).map((s) => [s.id, terco(s.entendimento) / 3])); }
  retomar(m: Record<string, number> = {}): void { for (const s of this.seres) if (!s.entendido) s.entendimento = Math.max(s.entendimento, m[s.id] ?? 0); }
  guardar(): { seres: string[]; partes: string[] } { return { seres: this.seres.filter((s) => s.entendido).map((s) => s.id), partes: [...(this.importante?.partes ?? [])] }; }
}
