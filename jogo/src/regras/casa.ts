import { distanciaLivre, type Ponto } from './geometria';
import { ABAJUR, IMA, NA_CASA, PAREDES_DA_CASA, PORTA_DO_QUARTO, VASO } from './lugares';
import type { Olhar } from './rua';
import { Obstinado, type Dia } from './terceira';

export type OrigemDaCasa = 'vaso' | 'abajur' | 'ima';
/** O que fica da casa de uma noite para a outra (D-19). */
export interface ProgressoDaCasa { ourico?: number; partes?: OrigemDaCasa[]; regou?: boolean; apagou?: boolean }

interface Parada extends Ponto { id: OrigemDaCasa; olha: Ponto; enigma: string; direta: string; reconhece: string }
/** As partes da tartaruga, na ordem do desenho, e onde ela para diante de cada origem (D-70). */
export const PARADAS: readonly Parada[] = [
  { id: 'vaso', x: -2.7, z: -2.6, olha: VASO, enigma: 'Um casco de barro. A terra dentro dele rachou.', direta: 'O casco lembra um vaso. Há um na janela da sala.', reconhece: 'O casco é o vaso da janela.' },
  { id: 'abajur', x: 0.1, z: -2.55, olha: ABAJUR, enigma: 'A cabeça é uma luz que ninguém se lembra de apagar.', direta: 'A cabeça lembra o abajur, ao lado da parede da cozinha.', reconhece: 'A cabeça é o abajur da sala.' },
  { id: 'ima', x: 4.35, z: -2.2, olha: IMA, enigma: 'O corpo é pequeno. Passa os dias grudado no frio.', direta: 'O corpo lembra alguma coisa na porta da geladeira.', reconhece: 'O corpo é do ímã da geladeira.' },
];
/** O caminho dela, sem atravessar móveis: vaso, abajur, vão da cozinha, geladeira, e de volta. */
const CAMINHO: readonly (Ponto & { parada?: OrigemDaCasa })[] = [
  { x: -2.7, z: -2.6, parada: 'vaso' }, { x: 0.1, z: -2.55, parada: 'abajur' }, { x: 0.3, z: 0 }, { x: 2.6, z: -0.2 }, { x: 4.35, z: -2.2, parada: 'ima' }, { x: 2.6, z: -0.2 }, { x: 0.3, z: 0 }, { x: 0.1, z: -2.55, parada: 'abajur' },
];
/** Para a porta do quarto, a partir de qualquer cômodo. */
const SAIDA: readonly Ponto[] = [{ x: 2.6, z: -0.2 }, { x: 0.3, z: 0 }, { x: 0, z: 2.6 }, { x: 0, z: 5.1 }];

const limitar = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const dist = (a: Ponto, b: Ponto) => Math.hypot(a.x - b.x, a.z - b.z);
const rumo = (de: Ponto, para: Ponto) => Math.atan2(de.x - para.x, de.z - para.z);
const terco = (e: number) => Math.floor(e * 3 + 1e-6);

abstract class Andante implements Ponto {
  x = 0; z = 0; giro = 0; andando = 0;
  /** De 0 a 1: recolhido. */
  fechado = 0;
  protected ir(p: Ponto, v: number, dt: number): boolean {
    const d = dist(this, p), k = Math.min(1, (v * dt) / (d || 1));
    if (d < 0.04) return true;
    this.olhar(p, dt);
    this.x += (p.x - this.x) * k; this.z += (p.z - this.z) * k;
    this.andando = v;
    return k === 1;
  }
  protected olhar(p: Ponto, dt: number, r = 2.5): void { const f = rumo(this, p) - this.giro; this.giro += Math.atan2(Math.sin(f), Math.cos(f)) * (1 - Math.exp(-dt * r)); }
}

export type NoticiaDaCasa = 'parte' | 'entendido' | 'susto' | 'treme' | 'fechou' | 'pista' | 'inteiro';
type Resposta = { noticia?: NoticiaDaCasa; indice?: number; fala?: string };

const LOUCA = ['As costas são de louça suja, empilhada há dias.', 'Os espinhos são garfos.', 'O focinho é de ouriço. Ele fareja, e recua.'];
const PERTO = [5, 3.8, 2.9];
/** O ouriço de louça: um ser simples, na frente da pia. Não gosta de ser encarado sem pausa: treme antes de se fechar. */
export class Ourico extends Andante {
  entendimento: number;
  desde = 0;
  /** Quanto já foi encarado sem pausa, em segundos. */
  encarado = 0;
  /** De 0 a 1: o aviso de que vai se fechar. */
  treme = 0;
  private quieto = 0;
  private volta = 0;
  private dito = false;
  static readonly PACIENCIA = 3;
  static readonly AVISO = 1.4;
  constructor(entendimento: number) { super(); this.x = 2.7; this.z = -2.7; this.giro = Math.PI; this.entendimento = entendimento; this.desde = entendimento >= 1 ? 99 : 0; }
  get entendido(): boolean { return this.entendimento >= 1; }
  parte(i: number): number { return limitar(this.entendimento * 3 - i); }
  longe(d: number): boolean { return d > PERTO[Math.min(2, terco(this.entendimento))]!; }
  assusta(d: number, olhado: boolean): number { return this.entendido ? 0 : 0.8 * limitar((5.5 - d) / 4) * (1 - this.entendimento * 0.55) * (olhado ? 0.6 : 1) * (1 - this.fechado * 0.6); }
  avancar(dt: number, c: Ponto, olhado: boolean, lembra: boolean): Resposta {
    this.andando = 0;
    const d = dist(this, c);
    if (this.entendido) this.desde += dt;
    this.quieto -= dt;
    this.fechado = limitar(this.fechado + (this.quieto > 0 ? 5 : -0.9) * dt);
    if (this.fechado < 0.1 && !olhado) {
      this.volta += dt * 0.3;
      if (d < 3 && !this.entendido) this.olhar(c, dt); else this.ir({ x: 2.7 + Math.sin(this.volta) * 0.7, z: -2.65 + Math.cos(this.volta * 1.7) * 0.15 }, 0.35, dt);
    } else if (olhado) this.olhar(c, dt);
    if (this.entendido) return {};
    const antes = this.encarado;
    this.encarado = olhado && this.quieto <= 0 ? this.encarado + dt : Math.max(0, this.encarado - dt * 2.4);
    this.treme = limitar((this.encarado - Ourico.PACIENCIA) * 4);
    if (this.encarado > Ourico.PACIENCIA + Ourico.AVISO) {
      this.quieto = 1.6; this.encarado = 0; this.treme = 0;
      const primeira = !this.dito; this.dito = true;
      return { noticia: 'susto', fala: primeira ? 'Ele se fechou, com um barulho de pratos. Não gosta de ser encarado sem pausa.' : undefined };
    }
    if (antes <= Ourico.PACIENCIA && this.encarado > Ourico.PACIENCIA) return { noticia: 'treme' };
    if (!olhado || this.fechado > 0.3 || this.longe(d) || this.treme > 0) return {};
    const n = terco(this.entendimento);
    this.entendimento = Math.min(1, this.entendimento + (dt * (lembra ? 1.25 : 1)) / 9);
    const agora = terco(this.entendimento);
    if (agora === n) return {};
    if (agora < 3) return { noticia: 'parte', indice: n, fala: LOUCA[n] };
    this.entendimento = 1;
    return { noticia: 'entendido', indice: 2, fala: 'O que ficou para depois. Não morde: só esperava a vez.' };
  }
}

const PASSO_DELA = 0.55;
/** Quanto ela espera em cada parada. */
const ESPERA = 11;
/** A tartaruga: casco de vaso, cabeça de abajur e corpo de ímã. Entende-se andando no passo dela, e só fica com quem cuidou da casa (D-70). */
export class Tartaruga extends Andante {
  readonly partes: Set<OrigemDaCasa>;
  readonly sabidas = new Set<OrigemDaCasa>();
  inteiro = false;
  /** Diante de quê está parada. */
  parada?: OrigemDaCasa;
  private no = 0;
  private espera = 0;
  private quanto = 0;
  private agora?: OrigemDaCasa;
  private olhado = 0;
  private quieta = 0;
  private dito = false;
  private saida = 0;
  constructor(partes: readonly OrigemDaCasa[], private cuidado: () => { regou: boolean; apagou: boolean }) {
    super();
    this.partes = new Set(partes);
    this.x = PARADAS[0]!.x; this.z = PARADAS[0]!.z;
  }
  parte(i: number): number { const id = PARADAS[i]!.id; return this.partes.has(id) ? 1 : this.agora === id ? this.quanto : 0; }
  assusta(d: number): number { return this.partes.size ? 0 : 0.6 * limitar((4.5 - d) / 3.5); }
  /** O que falta cuidar, de dia, para ela ficar. */
  get falta(): OrigemDaCasa | undefined { const c = this.cuidado(); return !c.regou ? 'vaso' : !c.apagou ? 'abajur' : undefined; }

  avancar(dt: number, c: Ponto, rapidez: number, olhada: boolean, vistos: ReadonlySet<string>): Resposta {
    this.andando = 0;
    const d = dist(this, c);
    if (this.inteiro) {
      const alvo = SAIDA[this.saida];
      // espera por quem ficou para trás
      if (alvo && d < 4.5 && this.ir(alvo, 0.95, dt)) this.saida++;
      if (!alvo) this.olhar(PORTA_DO_QUARTO, dt); else if (d >= 4.5) this.olhar(c, dt);
      return {};
    }
    const correu = d < 2.2 && rapidez > 1.3;
    if (correu && this.quieta <= 0) { this.quieta = 2.4; if (!this.dito) { this.dito = true; return { noticia: 'fechou', fala: 'Ela se recolheu. Com ela, é devagar.' }; } return { noticia: 'fechou' }; }
    this.quieta -= dt;
    this.fechado = limitar(this.fechado + (this.quieta > 0 ? 3 : -0.8) * dt);
    if (this.fechado > 0.15) return {};
    if (this.partes.size === 3) return this.decidir(c, d, dt);
    this.andar(dt, olhada && d < 5);
    return olhada ? this.reconhecer(d, dt, vistos) : ((this.olhado = Math.min(0, this.olhado + dt)), {});
  }
  private andar(dt: number, olhada: boolean): void {
    const alvo = CAMINHO[this.no]!;
    if (!this.parada) {
      if (!this.ir(alvo, PASSO_DELA, dt)) return;
      // só para diante do que ainda não foi reconhecido
      if (alvo.parada && !this.partes.has(alvo.parada)) { this.parada = alvo.parada; this.espera = ESPERA; } else this.no = (this.no + 1) % CAMINHO.length;
      return;
    }
    this.olhar(PARADAS.find((p) => p.id === this.parada)!.olha, dt);
    // observada, ela não vai embora
    if (!olhada) this.espera -= dt;
    if (this.espera <= 0 || this.partes.has(this.parada)) { this.parada = undefined; this.no = (this.no + 1) % CAMINHO.length; }
  }
  private reconhecer(d: number, dt: number, vistos: ReadonlySet<string>): Resposta {
    const p = PARADAS.find((p) => p.id === this.parada);
    if (p && vistos.has(p.id) && d < 4.5 && !this.partes.has(p.id)) {
      if (this.agora !== p.id) { this.agora = p.id; this.quanto = 0; }
      this.quanto = Math.min(1, this.quanto + dt / 2.8);
      if (this.quanto < 1) return {};
      this.partes.add(p.id); this.agora = undefined; this.quanto = 0; this.olhado = -3;
      return { noticia: 'parte', indice: this.partes.size - 1, fala: p.reconhece };
    }
    this.olhado += dt;
    if (d > 7 || this.olhado < 0.9) return {};
    this.olhado = -4.5;
    const proxima = p ?? PARADAS.find((q) => !this.partes.has(q.id))!;
    const fala = this.sabidas.has(proxima.id) ? proxima.direta : proxima.enigma;
    this.sabidas.add(proxima.id);
    return { noticia: 'pista', fala };
  }
  /** Reconhecida, ela fica com quem cuidou. Sem cuidado, para diante do que falta. */
  private decidir(c: Ponto, d: number, dt: number): Resposta {
    const falta = this.falta;
    if (!falta) {
      this.olhar(c, dt);
      if (d > 4.5) return {};
      this.inteiro = true;
      // já está na sala: não precisa passar pela cozinha
      this.saida = this.x > 1.2 ? 0 : 1;
      return { noticia: 'inteiro', fala: 'A terra está úmida, e a luz descansa. Ela vai, devagar, para o quarto.' };
    }
    const p = PARADAS.find((q) => q.id === falta)!;
    // da cozinha, sai primeiro pelo vão
    const vao = CAMINHO[6]!;
    if (this.x <= 1.2 && (dist(this, vao) < 0.3 || this.z < -2)) this.parada = falta;
    const alvo: Ponto = this.x > 1.2 && this.z < -0.6 ? CAMINHO[5]! : this.x <= 1.2 && this.parada === falta ? p : vao;
    if (!this.ir(alvo, PASSO_DELA, dt)) return {};
    this.olhar(p.olha, dt);
    if (this.falou || d > 4.5) return {};
    this.falou = true;
    return { noticia: 'pista', fala: falta === 'vaso' ? 'O casco dela continua seco. Isso só se cuida acordado.' : 'A cabeça dela não apaga. Isso só se cuida acordado.' };
  }
  private falou = false;
}

/** Quanto dura uma noite na casa, em segundos, antes de o sono ficar leve demais. */
export const SONO = 260;
/** A quarta noite: a casa inteira, no astral. O sono fica mais leve com o tempo, e quem deixou coisas por cuidar dorme pior. */
export class Casa {
  readonly ourico: Ourico;
  readonly tartaruga: Tartaruga;
  readonly obstinado: Obstinado;
  readonly avisos: (Resposta & { tipo: string })[] = [];
  medo = 0.1;
  sono = 1;
  tempo = 0;
  fala = '';
  /** O que está sendo observado: a câmera o mantém no centro. */
  visto?: Ponto;
  olhaOOurico = false;
  olhaATartaruga = false;
  private ditos = 0;
  constructor(readonly guardado: ProgressoDaCasa, readonly dia: Dia, readonly vistos: ReadonlySet<string>) {
    this.ourico = new Ourico(guardado.ourico ?? 0);
    this.tartaruga = new Tartaruga(guardado.partes ?? [], () => ({ regou: !!guardado.regou, apagou: !!guardado.apagou }));
    this.obstinado = new Obstinado(dia);
  }
  get ritmo(): number { return 0.95 + (this.dia.gesto === 'bolsa' ? 0.12 : 0) - (this.obstinado.preso ? 0.12 : 0); }
  /** Quanto o sono pesa menos: o abajur aceso e o obstinado. */
  get gasto(): number { return (this.guardado.apagou ? 1 : 1.25) * (this.obstinado.preso ? 1.3 : 1); }
  /** Quanto da casa já tem cor. */
  get cor(): number { return this.tartaruga.inteiro ? 1 : 0.14 + this.tartaruga.partes.size * 0.19 + (this.ourico.entendido ? 0.2 : 0); }
  guardar(): ProgressoDaCasa { return { ...this.guardado, ourico: terco(this.ourico.entendimento) / 3, partes: [...this.tartaruga.partes] }; }

  private encara(p: Ponto & { y?: number }, o: Olhar, folga: number, maximo: number): boolean {
    if (!o.observando || dist(o.corpo, p) > maximo) return false;
    const f = rumo(o.camera, p) - o.giro;
    if (Math.abs(Math.atan2(Math.sin(f), Math.cos(f))) > folga) return false;
    return this.aVista(o.corpo, p);
  }
  /** Sem parede no meio. Conta de quem joga, e não da câmera. */
  aVista(c: Ponto, p: Ponto): boolean {
    const d = dist(c, p) || 1;
    return distanciaLivre({ x: c.x, y: 1.2, z: c.z }, { x: (p.x - c.x) / d, y: 0, z: (p.z - c.z) / d }, d, PAREDES_DA_CASA) >= d - 0.01;
  }
  private conta(r: Resposta | { noticia?: string; fala?: string }): void { if (r.fala) this.fala = r.fala; if (r.noticia) this.avisos.push({ ...(r as Resposta), tipo: r.noticia }); }

  avancar(dt: number, o: Olhar): void {
    this.tempo += dt;
    const c = o.corpo, { ourico: u, tartaruga: t, obstinado: ob } = this;
    const du = dist(c, u), dt_ = dist(c, t);
    const vaiO = !u.entendido && this.encara(u, o, this.olhaOOurico ? 0.5 : 0.36, 5.5), vaiT = !t.inteiro && this.encara(t, o, this.olhaATartaruga ? 0.5 : 0.36, 7);
    // um de cada vez: o que já se olhava, ou o mais perto
    this.olhaOOurico = vaiO && (!vaiT || this.olhaOOurico || (!this.olhaATartaruga && du < dt_));
    this.olhaATartaruga = vaiT && !this.olhaOOurico;
    const preso = ob.preso ? ob.onde(c, PORTA_DO_QUARTO) : undefined;
    const olhaOb = !!preso && !this.olhaOOurico && !this.olhaATartaruga && this.encara(preso, o, 0.36, 5);
    this.visto = this.olhaOOurico ? u : this.olhaATartaruga ? t : olhaOb ? preso : undefined;
    const ru = u.avancar(dt, c, this.olhaOOurico, this.vistos.has('pia'));
    if (ru.noticia === 'susto') this.medo += 0.22;
    if (ru.noticia === 'entendido') this.medo *= 0.4;
    this.conta(ru);
    this.conta(t.avancar(dt, c, o.rapidez, this.olhaATartaruga, this.vistos));
    const rob = ob.avancar(dt, olhaOb);
    this.conta(rob.noticia === 'agarrou' ? { ...rob, fala: 'Alguma coisa se agarrou ao cordão. O sono ficou mais leve.' } : rob);
    this.encostar(o.corpo, u, 0.6); this.encostar(o.corpo, t, 0.75);

    const ameaca = ((this.aVista(c, u) ? u.assusta(du, this.olhaOOurico) : 0) + (this.aVista(c, t) ? t.assusta(dt_) : 0)) * (this.dia.gesto === 'telefone' ? 0.7 : 1);
    this.medo = limitar(this.medo + (ameaca * 0.125 - (ameaca < 0.06 ? 0.08 : 0)) * dt, t.inteiro ? 0 : 0.06);
    // quem já está indo com ela não acorda no caminho
    this.sono = Math.max(t.inteiro ? 0.12 : 0, this.sono - (dt * this.gasto) / SONO);
    for (const [i, [quando, fala]] of ([[0.45, 'O sono está ficando leve. A beira das coisas clareia.'], [0.18, 'Um passarinho, lá fora. Falta pouco para acordar.']] as const).entries()) if (this.ditos === i && this.sono < quando && !t.inteiro) { this.ditos++; this.fala = fala; }
  }
  /** Ninguém atravessa ninguém, nem empurra para dentro da parede. */
  private encostar(c: Olhar['corpo'], s: Ponto, r: number): void {
    const d = dist(c, s);
    if (c.y > 0.9 || d < 0.01 || d >= r) return;
    const p = { x: s.x + ((c.x - s.x) / d) * r, z: s.z + ((c.z - s.z) / d) * r };
    if (!SOLIDOS_FIXOS.some((k) => p.x > k.x0 - 0.26 && p.x < k.x1 + 0.26 && p.z > k.z0 - 0.26 && p.z < k.z1 + 0.26)) { c.x = p.x; c.z = p.z; }
  }
}
const SOLIDOS_FIXOS = [...PAREDES_DA_CASA.filter((p) => p.y0 === 0), ...Object.values(NA_CASA).map((m) => ({ x0: m.x - m.l / 2, x1: m.x + m.l / 2, z0: m.z - m.p / 2, z1: m.z + m.p / 2 }))];
