import { encosta, type Ponto } from './geometria';
import { PORTA_DA_RUA, SOLIDOS_DA_RUA } from './lugares';
import { ILHAS } from './lugares';
import { RAIO, type Corpo } from './movimento';
import { Bicho, Obstinado, PARTES, PESO, SEM_DIA, type Dia, type Noticia, type Origem } from './terceira';

export type NomeDoSer = 'garca' | 'caracol' | 'gato' | 'mariposa';
/** O que o medo e o entendimento precisam saber de quem joga. */
export interface Olhar { corpo: Corpo; rapidez: number; giro: number; camera: Ponto; observando: boolean }
interface Receita { id: NomeDoSer; x: number; z: number; assusta: number; tamanho: number; origem: string; partes: readonly [string, string, string]; inteiro: string }

/** Cada parte vem de algo que se viveu no dia (D-40). Só fatos, sem opinião (D-26). */
export const SERES: readonly Receita[] = [
  { id: 'garca', x: 1.2, z: -14.5, assusta: 1, tamanho: 0.6, origem: 'computador', partes: ['Um relógio. Os ponteiros não saem das 18h02.', 'As pernas são cancelas, listradas de vermelho.', 'A cabeça é de garça. Ela espera.'], inteiro: 'A hora de ir embora. Ficou esperando por você.' },
  { id: 'caracol', x: -3.4, z: -24, assusta: 0.75, tamanho: 0.8, origem: 'bolsa', partes: ['Duas antenas. Elas procuram você.', 'O corpo vai devagar, porque pesa.', 'A concha é a sua bolsa, cheia de papel.'], inteiro: 'O trabalho que veio para casa, nas costas.' },
  { id: 'gato', x: 10, z: -34, assusta: 0.6, tamanho: 0.4, origem: 'janela', partes: ['Um bule. A água ainda está quente.', 'As patas e o rabo são de gato.', 'A cabeça é do gato do muro.'], inteiro: 'Uma pausa. Ela só chega perto de quem fica parado.' },
  { id: 'mariposa', x: 0, z: -46, assusta: 0.9, tamanho: 0.7, origem: 'telefone', partes: ['Um telefone. A tela pisca.', 'As asas são de mariposa.', 'As patas são fios de carregador.'], inteiro: 'Uma chamada perdida. Alguém queria saber como você está.' },
];
export const ALCANCE = 9;
/** Até onde se entende de longe: as últimas partes só se revelam a quem chega perto. */
export const PERTO = [ALCANCE, 6, 4.2] as const;
export const RAIO_DA_COR = 12.5;
const TERCO = 1 / 3;
const limitar = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const dist = (a: Ponto, b: Ponto) => Math.hypot(a.x - b.x, a.z - b.z);
const rumo = (de: Ponto, para: Ponto) => Math.atan2(de.x - para.x, de.z - para.z);

export class Ser implements Ponto {
  x: number; z: number; giro = 0;
  entendimento = 0;
  /** Segundos desde que foi entendido. */
  desde = 0;
  /** O caracol se fecha de 0 a 1. */
  fechado = 0;
  andando = 0;
  /** O blefe da garça e a investida da mariposa acontecem uma vez. */
  reagiu = false;
  destino?: Ponto;
  quieto = 0;
  constructor(readonly receita: Receita) { this.x = receita.x; this.z = receita.z; }
  get id(): NomeDoSer { return this.receita.id; }
  get entendido(): boolean { return this.entendimento >= 1; }
  /** Quanta cor tem cada parte. */
  parte(i: number): number { return limitar((this.entendimento - i * TERCO) / TERCO); }
  ir(para: Ponto, velocidade: number, dt: number): boolean {
    const d = dist(this, para);
    if (d < 0.05) return true;
    const passo = Math.min(d, velocidade * dt);
    this.x += ((para.x - this.x) / d) * passo;
    this.z += ((para.z - this.z) / d) * passo;
    this.andando = velocidade;
    return passo === d;
  }
  virar(giro: number, dt: number, rapidez = 3): void {
    const falta = giro - this.giro;
    this.giro += Math.atan2(Math.sin(falta), Math.cos(falta)) * (1 - Math.exp(-dt * rapidez));
  }
}

export type Aviso = { tipo: 'parte' | 'entendido' | 'susto' | 'fechou' | Noticia; ser?: Ser; indice: number };

/** A segunda noite: seres que assustam até serem entendidos (D-18, D-41), e a cor que cada um devolve à rua (D-38). */
export class Rua {
  readonly seres = SERES.map((r) => new Ser(r));
  readonly avisos: Aviso[] = [];
  readonly bicho: Bicho;
  readonly obstinado: Obstinado;
  /** Quantas ilhas já foram pisadas. */
  ilha = 0;
  private folga = 0;
  medo = 0.12;
  tempo = 0;
  alvo?: Ser;
  tensao = 0;
  private olhos: Ponto = { x: 0, z: 0 };
  fala = '';
  /** O último ser da rua foi embora: hora de acordar. */
  terminou = false;
  private limiteDito = -1;
  private presoDito = false;
  private ditas = new Set<string>();
  /** Uma pista por ser, na primeira vez em que ele reage. */
  private pista(id: NomeDoSer, fala: string): void { if (!this.ditas.has(id)) { this.ditas.add(id); this.fala = fala; } }

  constructor(guardado: Partial<Record<NomeDoSer, number>> = {}, private origens: ReadonlySet<string> = new Set(), readonly dia: Dia = SEM_DIA) {
    for (const s of this.seres) { s.entendimento = limitar(guardado[s.id] ?? 0); s.desde = s.entendido ? 99 : 0; s.reagiu = s.entendimento > 0.5; }
    this.bicho = new Bicho(this.entendidos === 4, dia.partes);
    this.obstinado = new Obstinado(dia);
  }
  get entendidos(): number { return this.seres.filter((s) => s.entendido).length; }
  /** O cordão cede mais a quem já entendeu mais (D-11, D-14). */
  get limite(): number { return (1 - this.folga * PESO) * this.inteiro; }
  private get inteiro(): number { return 24 + this.entendidos * 9 + (this.entendidos === 4 ? 5 : 0); }
  get flutua(): boolean { return this.dia.flutua || this.bicho.inteiro; }
  get ritmo(): number { return (0.9 + this.entendidos * 0.09 + (this.dia.gesto === 'bolsa' ? 0.15 : 0)) * (1 - this.folga * 0.2); }
  /** Falta chegar mais perto para ver a próxima parte? */
  get longe(): boolean { return !!this.alvo && dist(this.olhos, this.alvo) > PERTO[Math.min(2, Math.floor(this.alvo.entendimento * 3 + 1e-6))]!; }
  guardar(): Partial<Record<NomeDoSer, number>> { return Object.fromEntries(this.seres.map((s) => [s.id, Math.floor(s.entendimento * 3 + 1e-6) / 3])); }
  /** Raio da mancha de cor em volta de um ser entendido. */
  static raio(s: Ser): number { return s.entendido ? RAIO_DA_COR * (1 - Math.exp(-s.desde * 0.75)) : 0; }
  naCor(p: Ponto): boolean { return this.seres.some((s) => s.entendido && dist(p, s.receita) < Rua.raio(s)); }

  /** Está no meio do olhar? O que é maior e está mais perto é mais fácil de encarar. */
  private vendo(s: Ser, o: Olhar, folga: number): boolean {
    const d = dist(o.camera, s);
    const desvio = rumo(o.camera, s) - o.giro;
    return Math.abs(Math.atan2(Math.sin(desvio), Math.cos(desvio))) < folga + Math.atan2(s.receita.tamanho, d);
  }

  avancar(dt: number, o: Olhar): void {
    this.tempo += dt;
    const c = (this.olhos = o.corpo);
    let ameaca = 0;
    this.alvo = undefined;
    let menor = Infinity;
    for (const s of this.seres) {
      const d = dist(c, s);
      if (!s.entendido && d < ALCANCE && d < menor && this.vendo(s, o, 0.07)) { menor = d; this.alvo = s; }
    }
    for (const s of this.seres) {
      s.andando = 0;
      if (s.entendido) { s.desde += dt; this.emPaz(s, c, dt); continue; }
      const d = dist(c, s);
      this.agir(s, d, o, dt);
      const olhado = o.observando && this.alvo === s;
      if (olhado) this.entender(s, d, dt);
      // já no alcance, cada parte entendida assusta menos
      ameaca += s.receita.assusta * limitar((ALCANCE - d) / (ALCANCE - 2)) ** 1.3 * (1 - s.entendimento * 0.55) * (olhado ? 0.6 : 1) * (1 - s.fechado * 0.6);
    }
    ameaca += this.bicho.assusta(dist(c, this.bicho));
    // quem retornou a ligação dorme mais leve
    if (this.dia.gesto === 'telefone') ameaca *= 0.7;
    const alivio = ameaca < 0.06 ? (this.naCor(c) ? 0.16 : 0.07) : this.naCor(c) ? 0.03 : 0;
    this.medo = limitar(this.medo + (ameaca * 0.17 * 0.9 ** this.entendidos - alivio) * dt, this.entendidos === 4 ? 0 : 0.08);
    this.segurarNoCordao(c);
    this.encostar(c);
    this.terceira(c, o, dt);
  }

  private entender(s: Ser, d: number, dt: number): void {
    if (s.fechado > 0.4) return;
    const antes = Math.floor(s.entendimento * 3 + 1e-6);
    // sem chegar mais perto, a próxima parte continua na sombra
    if (antes > 2 || d > PERTO[antes]!) return;
    const lembra = this.origens.has(s.receita.origem) ? 1.25 : 1;
    s.entendimento = Math.min(1, s.entendimento + dt * lembra / (9 + 8 * limitar((d - 2.5) / 6)));
    const agora = Math.floor(s.entendimento * 3 + 1e-6);
    if (agora === antes) return;
    this.fala = agora === 3 ? s.receita.inteiro : s.receita.partes[antes]!;
    if (agora === 3) { s.entendimento = 1; this.medo *= 0.35; }
    this.avisos.push({ tipo: agora === 3 ? 'entendido' : 'parte', ser: s, indice: antes });
  }

  /** Cada ser pede um tipo de calma: aguentar, ir devagar, ficar parado e não dar as costas. */
  private agir(s: Ser, d: number, o: Olhar, dt: number): void {
    const c = o.corpo;
    if (s.id === 'garca') {
      if (d < 12) s.virar(rumo(s, c), dt, 2);
      if (s.entendimento > 0.5 && !s.reagiu) { s.reagiu = true; this.avisos.push({ tipo: 'susto', ser: s, indice: 0 }); this.medo += 0.12; s.quieto = 0.9; }
      if (s.quieto > 0) { s.quieto -= dt; if (d > 2) s.ir(c, 1.5, dt); }
    } else if (s.id === 'caracol') {
      if (d < 6.5 && o.rapidez > 1.05) { if (s.quieto <= 0) this.avisos.push({ tipo: 'fechou', ser: s, indice: 0 }); this.pista('caracol', 'Ele se fechou com o barulho dos seus passos.'); s.quieto = 2.6; }
      s.quieto -= dt;
      s.fechado = limitar(s.fechado + (s.quieto > 0 ? 4 : -0.7) * dt);
      if (s.fechado < 0.1) { s.virar(rumo(s, c), dt, 0.8); if (d > 5) this.vagar(s, 1.6, 0.16, dt); }
    } else if (s.id === 'gato') {
      s.quieto = o.rapidez < 0.2 ? s.quieto + dt : 0;
      if (s.quieto > 1.2 && d < 10) {
        s.destino = undefined;
        if (d > 1.7) s.ir(c, 0.95, dt);
        s.virar(rumo(s, c), dt, 4);
      } else if (d < 4.4 && o.rapidez > 0.5) { s.destino ??= this.fuga(s, c); this.pista('gato', 'Correu. Parou adiante e ficou olhando.'); }
      if (s.destino) { s.virar(rumo(s, s.destino), dt, 8); if (s.ir(s.destino, 3.6, dt)) s.destino = undefined; }
      else if (s.quieto <= 1.2) this.vagar(s, 2, 0.5, dt);
    } else {
      const casa = dist(c, s.receita) < 13 && !this.naCor(c);
      if (s.entendimento > 0.5 && !s.reagiu) {
        // atravessa para o outro lado: é preciso reencontrá-la
        s.reagiu = true;
        s.destino = { x: limitar(2 * c.x - s.x, -4.4, 4.4), z: 2 * c.z - s.z };
        this.avisos.push({ tipo: 'susto', ser: s, indice: 1 });
      }
      if (s.destino) { if (s.ir(s.destino, 7, dt)) s.destino = undefined; }
      else if (casa && !this.vendo(s, o, 0.42)) {
        s.ir(c, 2.3, dt);
        if (d < 1.1) {
          this.medo += 0.3;
          this.avisos.push({ tipo: 'susto', ser: s, indice: 2 });
          this.pista('mariposa', 'Ela só vem quando você não está olhando.');
          s.destino = { x: limitar(c.x * 0.5, -3, 3), z: Math.max(-56, c.z - 7) };
        }
      } else if (!casa) s.ir(s.receita, 1.2, dt);
      s.virar(rumo(s, c), dt, 5);
    }
  }
  private vagar(s: Ser, raio: number, velocidade: number, dt: number): void {
    const f = this.tempo * 0.35 + s.receita.x;
    const alvo = { x: s.receita.x + Math.sin(f) * raio * 0.6, z: s.receita.z + Math.cos(f * 0.8) * raio };
    if (dist(s, alvo) > 0.3) { s.virar(rumo(s, alvo), dt, 2); s.ir(alvo, velocidade, dt); }
  }
  private fuga(s: Ser, c: Ponto): Ponto {
    const cantos = [{ x: 7, z: -30 }, { x: 12, z: -33 }, { x: 10, z: -36 }, { x: 6.6, z: -35.5 }];
    return cantos.filter((p) => dist(p, s) > 1).sort((a, b) => dist(b, c) - dist(a, c))[0]!;
  }
  /** Entendido, cada um segue a sua vida. O gato acompanha quem o entendeu. */
  private emPaz(s: Ser, c: Ponto, dt: number): void {
    s.fechado = Math.max(0, s.fechado - dt);
    if (s.id === 'gato' && s.desde > 3 && s.desde < 99) {
      const d = dist(s, c);
      // pela abertura da praça, sem cruzar a cerca
      const dentro = (p: Ponto) => p.x > 5.2;
      const porta = { x: 5, z: limitar(c.z, -35, -29) };
      const alvo = dentro(s) !== dentro(c) && dist(s, porta) > 0.4 && s.x > 5.05 ? porta : dentro(c) && !dentro(s) && (s.z < -36 || s.z > -28) ? { x: 4.9, z: limitar(s.z, -35, -29) } : c;
      if (d > 2.4) { s.virar(rumo(s, alvo), dt, 5); s.ir(alvo, Math.min(3, d * 0.7), dt); }
      return;
    }
    if (dist(s, c) < 3.5) s.virar(rumo(s, c), dt, 2);
    else this.vagar(s, 2.4, s.id === 'mariposa' ? 0.9 : s.id === 'garca' ? 0.6 : 0.2, dt);
  }

  private segurarNoCordao(c: Corpo): void {
    const d = dist(c, PORTA_DA_RUA);
    this.tensao = limitar((d - this.limite + 5) / 5);
    if (d <= this.limite) return;
    if (this.obstinado.preso) {
      if (!this.presoDito) { this.presoDito = true; this.fala = this.obstinado.firme ? 'O que se agarrou ao cordão não deixa ir além. Hoje, ele não vai soltar.' : 'O que se agarrou ao cordão não deixa ir além. Ele parece cansado.'; }
    } else if (this.limiteDito !== this.entendidos) { this.limiteDito = this.entendidos; this.fala = 'O cordão está no limite. Ele cede um pouco a cada coisa que você entende.'; }
    const k = this.limite / d;
    this.mudar(c, { x: PORTA_DA_RUA.x + (c.x - PORTA_DA_RUA.x) * k, z: PORTA_DA_RUA.z + (c.z - PORTA_DA_RUA.z) * k });
  }
  private encostar(c: Corpo): void {
    for (const s of this.seres) {
      if (c.y > 1.2) break;
      const d = dist(c, s), r = s.receita.tamanho + 0.25;
      if (d > 0.01 && d < r) this.mudar(c, { x: s.x + ((c.x - s.x) / d) * r, z: s.z + ((c.z - s.z) / d) * r });
    }
  }
  private mudar(c: Corpo, p: Ponto): void { if (!SOLIDOS_DA_RUA.some((k) => encosta(p, RAIO, k, c.y))) { c.x = p.x; c.z = p.z; } }

  /** O primeiro ser importante ainda não se deixa entender: abre o guarda-chuva e sobe (gancho da etapa 3). */
  private terceira(c: Corpo, o: Olhar, dt: number): void {
    const conta = (r: { noticia?: Noticia; fala?: string }) => { if (r.fala) this.fala = r.fala; if (r.noticia) this.avisos.push({ tipo: r.noticia, indice: Math.max(0, this.bicho.partes.size - 1) }); };
    const encara = (p: Ponto, folga = 0.36) => { const g = rumo(o.camera, p) - o.giro; return o.observando && Math.abs(Math.atan2(Math.sin(g), Math.cos(g))) < folga; };
    const ob = this.obstinado;
    const preso = ob.preso ? ob.onde(c) : undefined;
    const olhaObstinado = !!preso && encara(preso);
    conta(ob.avancar(dt, olhaObstinado));
    this.visto = this.alvo ?? (olhaObstinado ? preso : undefined);
    this.folga += ((ob.preso ? 1 : 0) - this.folga) * (1 - Math.exp(-dt * 1.5));
    if (this.bicho.ativo) {
      const pisada = ILHAS.findIndex((i) => Math.abs(c.y - i.y) < 0.05 && dist(c, i) < i.r * 1.4);
      if (pisada >= 0) this.ilha = Math.max(this.ilha, pisada + 1);
      this.olhaOBicho = !this.alvo && dist(c, this.bicho) < 11 && encara(this.bicho, this.olhaOBicho ? 0.5 : 0.36);
      if (this.olhaOBicho) this.visto = this.bicho;
      conta(this.bicho.avancar(dt, c, this.olhaOBicho, this.ilha));
    } else if (this.entendidos === 4) this.verOBicho(c, dt);
  }
  olhaOBicho = false;
  /** O que está sendo observado, seja o que for: a câmera o mantém no centro. */
  visto?: Ponto;
  /** Guarda a lembrança de uma parte, para levar a ele. */
  lembrar(id: Origem): void {
    if (this.bicho.partes.has(id) || this.bicho.lembrancas.has(id)) return;
    this.bicho.lembrancas.add(id);
    this.fala = PARTES.find((p) => p.id === id)!.lembra;
    this.avisos.push({ tipo: 'lembrou', indice: 0 });
  }
  private verOBicho(c: Ponto, dt: number): void {
    const b = this.bicho;
    if (b.foge === 0 && dist(c, b) < 7) { b.foge = 0.001; this.fala = 'Este é feito de coisas que você já viu. Ainda não sabe quais.'; }
    if (b.foge > 0) b.foge += dt;
    if (b.foge > 9) this.terminou = true;
  }
}
