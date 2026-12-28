import * as T from 'three';
import type { Entrada } from './entrada';
import { CABECA, PEITO, CABINE, PORTA_DA_RUA, PORTA_DO_QUARTO, SOLIDOS_DA_CASA, SOLIDOS_DA_RUA, SOLIDOS_DO_ESCRITORIO, SOLIDOS_DO_QUARTO, SOLIDOS_DO_SONHO } from './regras/lugares';
import { flutuar, mover, novoCorpo, rapidez, RITMO, voar, VOO } from './regras/movimento';
import type { Caixa } from './regras/geometria';
import { CHEGADA, DURACAO, FOLEGO, giroPara, Noite, vendoOCorpo, type Fase, type Progresso } from './regras/noite';
import type { Falante, Som } from './som';
import { Camera } from './visual/camera';
import { halo } from './visual/formas';
import { Cordao } from './visual/cordao';
import { Pessoa } from './visual/pessoa';
import { Quarto } from './visual/quarto';
import { Escritorio } from './visual/escritorio';
import { Casa } from './visual/casa';
import { criarMundo } from './visual/fim';
import type { Mundo } from './visual/planos';
import { Rua } from './visual/rua';
import type { NomeDoDesenho } from './visual/desenhos';
import type { NomeDoSer } from './regras/rua';
import { Sonho } from './visual/sonho';

const PASSO = 1 / 60;
const suave = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const INICIO: Partial<Record<Fase, { x: number; z: number; giro: number; inclinacao: number }>> = {
  chegada: { x: 0.7, z: 1.5, giro: 0.35, inclinacao: -0.12 },
  sonho: { x: 0, z: 0.4, giro: 0, inclinacao: -0.05 },
  // de costas para a cama: o corpo fica fora da vista até ele se virar
  astral: { x: 0.5, z: 0.7, giro: -0.55, inclinacao: -0.06 },
  trabalho: { x: 1, z: 0.6, giro: -0.45, inclinacao: -0.08 },
  rua: { x: 0, z: 1.2, giro: 0, inclinacao: -0.05 },
  entrada: { x: -4.2, z: 1.3, giro: -1.15, inclinacao: -0.1 },
  casa: { x: 0, z: 5.2, giro: 0, inclinacao: -0.08 },
  repouso: { x: 0.1, z: 0.35, giro: 0.95, inclinacao: -0.3 },
  manha: { x: -0.1, z: 0.6, giro: 0.12, inclinacao: -0.1 },
  sabado: { x: 0, z: 5.2, giro: 0, inclinacao: -0.08 },
  final: { x: -0.1, z: 0.6, giro: 0.12, inclinacao: -0.1 },
};
const RITMO_DA_FASE: Partial<Record<Fase, number>> = { trabalho: RITMO.cansado, chegada: RITMO.cansado, sonho: RITMO.sonho, astral: RITMO.inseguro, repouso: 0.7, entrada: RITMO.cansado, manha: RITMO.descansado, final: RITMO.descansado };

/** Onde a tartaruga se deita, ao lado da cama. */
const AO_LADO = { x: -1.55, z: -0.35, giro: 1.2 };

/** Liga as regras da noite ao desenho e ao som. */
export class Jogo {
  noite = new Noite();
  readonly corpo = novoCorpo({ x: 0, z: 0 });
  readonly olho = new Camera();
  readonly quarto = new Quarto();
  readonly sonho = new Sonho();
  readonly rua = new Rua();
  readonly escritorio = new Escritorio();
  readonly casa = new Casa();
  /** O lugar das noites 5 a 9: feito ao entrar, desfeito ao acordar. */
  private mundo?: Mundo;
  private antes: NomeDoDesenho[] = [];
  private noCordao = new T.Vector3();
  private flutuou = false;
  private fov = 56;
  private pessoas = { trabalho: new Pessoa('trabalho', this.quarto.tinta), luz: new Pessoa('luz', this.quarto.tinta), pijama: new Pessoa('pijama', this.quarto.tinta) };
  private cordao = new Cordao();
  private luzDoEspirito = new T.PointLight(0x6fc4ff, 2.2, 4.5, 1.6);
  private luzDoCorpo = new T.PointLight(0xffb27a, 0, 2.4, 1.6);
  private haloDoEspirito = halo(0x4fa8ff, 2.7, 0.3);
  private haloDaCorda = halo(0xcfe2ff, 0.7, 0.5);
  private fase?: Fase;
  private resto = 0;
  private t = 0;
  private passadas = 0;
  private feito = new Set<string>();
  private partida = { x: 0, z: 0, pos: new T.Vector3(), rot: new T.Quaternion() };
  /** De 0 a 1: a câmera se aproxima do desenho na parede. */
  private foco = 0;
  /** Na saída da última manhã, a tela clareia em vez de escurecer. */
  get branco(): boolean { return this.noite.fase === 'partida' || (this.noite.fase === 'fim' && !!this.noite.progresso.terminou); }
  /** Quanto a tela está coberta, de 0 a 1. */
  veu = 1;

  constructor(private entrada: Entrada, private som: Som) {
    entrada.aoMoverMouse = (dx, dy) => { if (this.noite.controla) this.olho.olhar(dx, dy); };
    this.quarto.cena.add(this.pessoas.pijama.grupo, this.luzDoCorpo);
    this.luzDoCorpo.position.set(CABECA.x + 0.5, 1.5, CABECA.z + 0.2);
    this.entrarNaFase();
  }
  get cena(): T.Scene { return this.noite.lugar === 'sonho' ? this.sonho.cena : this.noite.lugar === 'rua' ? this.rua.cena : this.noite.lugar === 'escritorio' ? this.escritorio.cena : this.noite.lugar === 'casa' ? this.casa.cena : this.noite.lugar === 'plano' && this.mundo ? this.mundo.cena : this.quarto.cena; }
  private get solidos(): readonly Caixa[] { const l = this.noite.lugar; return l === 'sonho' ? SOLIDOS_DO_SONHO : l === 'rua' ? SOLIDOS_DA_RUA : l === 'escritorio' ? SOLIDOS_DO_ESCRITORIO : l === 'casa' ? SOLIDOS_DA_CASA : l === 'plano' && this.noite.plano ? this.noite.plano.solidos : SOLIDOS_DO_QUARTO; }
  get acao(): { tecla: string; texto: string } | undefined {
    const a = this.noite.alvo(this.corpo, this.olho.giro);
    if (a) return { tecla: 'E', texto: a.acao };
    if (this.noite.fase === 'manha') return !this.noite.desenhando && this.noite.tempo > 6 ? { tecla: '', texto: 'Desenhe na parede, perto da cama' } : undefined;
    if (this.noite.fase === 'induzir') { if (this.noite.cansado || this.noite.tempo < 1.5) return undefined; const cresce = Math.sin((this.noite.tempo / FOLEGO) * Math.PI * 2) > 0; return cresce === this.entrada.observando ? undefined : { tecla: 'mouse', texto: cresce ? 'Segure enquanto a luz cresce' : 'Solte enquanto ela diminui' }; }
    if (this.noite.fase === 'casa') return this.dica();
    if (this.noite.fase === 'plano') return this.noite.plano!.parado ? undefined : this.entrada.flutuando && this.noite.medo > 0.6 ? { tecla: '', texto: 'Com medo, os pés não saem do chão' } : this.noite.plano!.dica(this.corpo, this.entrada.observando);
    if (this.noite.respirando) return this.entrada.observando && rapidez(this.corpo) < 0.25 ? undefined : { tecla: 'mouse', texto: 'Fique parado, segure o botão e respire com ela' };
    const r = this.noite.fase === 'rua' ? this.noite.rua : undefined;
    if (r?.flutua) {
      if (this.entrada.flutuando && r.medo > 0.6) return { tecla: '', texto: 'Com medo, os pés não saem do chão' };
      if (!this.flutuou) return { tecla: 'Espaço', texto: 'Segure para flutuar' };
    }
    if (r?.bicho.ativo && !r.bicho.inteiro) {
      const d = Math.hypot(r.bicho.x - this.corpo.x, r.bicho.z - this.corpo.z), observa = this.entrada.observando;
      if (r.bicho.lembrancas.size) return observa && d < 6 ? undefined : d < 6 ? { tecla: 'mouse', texto: 'Segure o botão para mostrar a lembrança' } : { tecla: '', texto: 'Leve a lembrança até ele' };
      if (d < 11 && !observa && r.bicho.sabidas.size < 3) return { tecla: 'mouse', texto: 'Segure o botão para observar, sem chegar perto demais' };
    }
    // só até o primeiro ser: depois, já se sabe
    if (!r?.alvo || r.entendidos) return undefined;
    if (!this.entrada.observando) return { tecla: 'mouse', texto: 'Segure o botão para observar com calma' };
    return r.longe ? { tecla: '', texto: 'O resto só se vê mais de perto' } : undefined;
  }
  /** Na casa, o próximo passo, só para quem está diante dele. */
  private dica(): { tecla: string; texto: string } | undefined {
    const { ourico: u, tartaruga: t, medo } = this.noite.casa!, observa = this.entrada.observando;
    const longe = (p: { x: number; z: number }) => Math.hypot(p.x - this.corpo.x, p.z - this.corpo.z);
    if (this.entrada.flutuando && medo > 0.6) return { tecla: '', texto: 'Com medo, os pés não saem do chão' };
    if (t.inteiro) return { tecla: '', texto: 'Vá com ela até o quarto' };
    if (observa && u.treme > 0) return { tecla: '', texto: 'Ele está tremendo. Solte o botão um instante' };
    if (!u.entendido && u.fechado < 0.1 && longe(u) < 5 && u.longe(longe(u)) && this.noite.casa!.olhaOOurico) return { tecla: '', texto: 'O resto só se vê mais de perto' };
    if (observa || t.partes.size === 3) return undefined;
    if (longe(t) < 4.5 && this.noite.casa!.aVista(this.corpo, t) && (!t.sabidas.size || (t.parada && this.noite.vistos.has(t.parada) && !t.partes.has(t.parada)))) return { tecla: 'mouse', texto: 'Segure o botão para observar com calma' };
    return !u.entendido && longe(u) < 5 && this.noite.casa!.aVista(this.corpo, u) ? { tecla: 'mouse', texto: 'Segure o botão para observar' } : undefined;
  }
  get progresso(): Progresso { return this.noite.progresso; }
  private get pessoa(): Pessoa { return ['astral', 'susto', 'rua', 'ligacao', 'puxado', 'volta', 'casa', 'repouso', 'atravessa', 'plano'].includes(this.fase!) ? this.pessoas.luz : ['manha', 'fim', 'final', 'partida', 'induzir'].includes(this.fase!) || this.noite.deSabado ? this.pessoas.pijama : this.pessoas.trabalho; }

  comecar(numero = 1, seres: Progresso['seres'] = {}, resto: Partial<Progresso> = {}): void {
    this.noite = new Noite(numero, seres, resto);
    this.antes = (Object.keys(seres) as NomeDoSer[]).filter((k) => seres[k]! >= 1);
    if (resto.partes?.length === 3) this.antes.push('bicho');
    if (resto.viuObstinado) this.antes.push('obstinado');
    if ((resto.casa?.ourico ?? 0) >= 1) this.antes.push('ourico');
    if (resto.casa?.partes?.length === 3) this.antes.push('tartaruga');
    const feitas = resto.feitas ?? 0, sabado = (resto.conhecidos ?? []).find((c) => ['urso', 'pato', 'raposa', 'corvo'].includes(c));
    if (feitas >= 5 && sabado) this.antes.push(sabado as NomeDoDesenho);
    (['polvo', 'coruja', 'andorinha', 'espelho'] as const).forEach((d, i) => { if (feitas >= 6 + i) this.antes.push(d); });
    for (const c of ['peixe', 'girafa', 'coruja', 'baleia'] as const) if (resto.conhecidos?.includes(c) && !this.antes.includes(c)) this.antes.push(c);
    this.foco = 0;
    this.largarMundo();
    this.mural(0);
    this.entrarNaFase();
  }
  /** O desenho de hoje está na parede ao lado do armário. */
  private outra = false;
  private mural(quanto: number): void {
    const primeira = this.noite.numero === 1;
    // sem nada novo, o papel não fica em branco: o ser desta noite aparece pela metade
    const { rascunho } = this.noite, meio = this.antes.includes(rascunho as NomeDoDesenho) ? 'vulto' : rascunho;
    const hoje: NomeDoDesenho[] = this.noite.fase === 'final' || this.noite.fase === 'partida' || this.noite.progresso.terminou ? ['voce'] : primeira ? ['corpo'] : this.noite.novos.length ? this.noite.novos : [meio];
    this.outra = hoje.some((n) => this.quarto.naOutra(n));
    this.quarto.mural(primeira ? [] : (['corpo', ...this.antes] as NomeDoDesenho[]).filter((n) => !hoje.includes(n)), hoje, hoje[0] === meio && !this.noite.novos.length && meio !== 'vulto' && !primeira ? quanto * 0.45 : quanto);
  }

  private largarMundo(): void {
    if (!this.mundo) return;
    this.mundo.cena.remove(this.pessoas.luz.grupo, this.cordao.malha, this.luzDoEspirito, this.haloDoEspirito, this.haloDaCorda);
    this.mundo.desfazer();
    this.mundo = undefined;
  }
  private entrarNaFase(): void {
    const vinha = this.fase;
    const f = (this.fase = this.noite.fase);
    this.feito.clear();
    const i = INICIO[f];
    if (i) {
      Object.assign(this.corpo, { x: i.x, z: i.z, vx: 0, vz: 0, y: 0, vy: 0, base: 0, folego: 1 });
      // quem volta da rua entra pela porta
      if (f === 'astral' && vinha === 'rua') Object.assign(this.corpo, { x: 1.4, z: 2.5 });
      if (f === 'astral' && vinha === 'casa') Object.assign(this.corpo, { x: 1.4, z: 2.5 });
      if (f === 'chegada' && this.noite.capitulo === 4) Object.assign(this.corpo, { x: 1.5, z: 2.5 });
      if (f === 'entrada' && vinha === 'chegada') Object.assign(this.corpo, { x: 0, z: 5.2 });
      this.olho.giro = f === 'entrada' && vinha === 'chegada' ? 0 : i.giro;
      this.olho.inclinacao = i.inclinacao;
      this.pessoa.grupo.rotation.y = i.giro;
    }
    if (f === 'chegada') this.quarto.preparar('noite', this.noite.numero, this.noite.deSabado ? undefined : this.noite.trabalho && CHEGADA[this.noite.trabalho]);
    if (f === 'astral') { this.quarto.preparar('astral', this.noite.numero, undefined, false, this.noite.capitulo >= 7); this.cordao.reiniciar(); }
    if (f === 'sabado') this.casa.preparar(false, this.noite.daCasa, true);
    if (f === 'atravessa') this.som.atravessar();
    if (f === 'plano') {
      const { plano } = this.noite, c = plano!.chegada, y = c.y ?? 0;
      this.largarMundo();
      this.mundo = criarMundo(plano!);
      Object.assign(this.corpo, { x: c.x, z: c.z, y, base: y, vx: 0, vy: 0, vz: 0, folego: 1 });
      this.olho.giro = this.pessoas.luz.grupo.rotation.y = c.giro;
      this.olho.inclinacao = -0.08;
      this.cordao.reiniciar();
      this.som.calar();
    }
    if (f === 'entrada') this.casa.preparar(false, this.noite.daCasa);
    if (f === 'casa') { this.casa.preparar(true, this.noite.daCasa); this.cordao.reiniciar(); this.som.calar(); }
    if (f === 'repouso') { this.quarto.preparar('astral', 4); this.quarto.tinta.value = 1; this.quarto.cena.add(this.casa.tartaruga.grupo); this.cordao.reiniciar(); }
    if (f === 'rua') { this.cordao.reiniciar(); this.som.calar(); }
    if (f === 'manha') { this.largarMundo(); this.quarto.preparar('manha', this.noite.numero, undefined, this.noite.folga); if (!this.noite.folga || this.noite.capitulo < 5) this.som.despertador(); }
    if (f === 'induzir') { this.quarto.apagar(1); this.quarto.dormindo.grupo.visible = true; this.quarto.arrumada(false); }
    if (f === 'final') { const n = this.noite, q = { cuidar: n.forte('cuidar'), reparar: n.forte('reparar'), parar: n.forte('parar'), tentar: n.forte('tentar') }; this.largarMundo(); this.quarto.preparar('manha', n.numero, q.parar ? '07:10' : '18:02', true); this.quarto.ultimaManha(q); this.mural(0); }
    if (f === 'lucidez') this.som.toque();
    if (f === 'susto' || f === 'puxado') {
      this.olho.tranco(1);
      this.som.impacto();
      this.partida.x = this.corpo.x;
      this.partida.z = this.corpo.z;
    }
    const astral = this.pessoa === this.pessoas.luz, naRua = this.noite.lugar === 'rua', naCasa = this.noite.lugar === 'casa';
    if (astral) this.cena.add(this.pessoas.luz.grupo, this.cordao.malha, this.luzDoEspirito, this.haloDoEspirito, this.haloDaCorda);
    if (this.noite.lugar === 'plano') this.ancorar(); else if (naRua) this.haloDaCorda.position.set(PORTA_DA_RUA.x, 1.15, PORTA_DA_RUA.z + 0.2); else if (naCasa) this.haloDaCorda.position.set(PORTA_DO_QUARTO.x, 1.15, PORTA_DO_QUARTO.z + 0.05); else this.haloDaCorda.position.set(PEITO.x, PEITO.y, PEITO.z);
    this.cordao.malha.visible = this.luzDoEspirito.visible = this.luzDoCorpo.visible = this.haloDoEspirito.visible = this.haloDaCorda.visible = astral;
    for (const p of Object.values(this.pessoas)) p.grupo.visible = p === this.pessoa;
    if (!astral) this.cena.add(this.pessoa.grupo);
  }
  /** O cordão sai da porta do lugar, ou da parede da casa em que se entrou. */
  private ancorar(): void {
    const p = this.noite.plano!, y = (p.nome === 'todos' ? 0.86 : 1.15) + p.chao, h = this.haloDaCorda.position;
    if (Math.hypot(h.x - p.porta.x, h.z - p.porta.z) > 5) this.cordao.reiniciar();
    h.set(p.porta.x, y, p.porta.z);
  }
  private umaVez(nome: string, quando: boolean, faz: () => void): void { if (quando && !this.feito.has(nome)) { this.feito.add(nome); faz(); } }

  quadro(dt: number): void {
    this.t += dt;
    const { noite, corpo, olho, quarto } = this;
    const alvo = noite.alvo(corpo, olho.giro);
    if (this.entrada.tocou('usar') && alvo) {
      noite.usar(alvo, corpo);
      if (noite.fase === 'entrada') this.casa.cuidar(noite.daCasa, false);
      if (noite.fase === 'entrada' && alvo.acao.startsWith('Regar')) this.som.agua();
      else if (noite.fase === 'entrada' && alvo.acao.startsWith('Apagar')) this.som.interruptor();
      else if (alvo.id === 'janela' && noite.fase === 'chegada') this.som.latido(); else if (alvo.fala) this.som.toque();
    }
    if (noite.fase !== this.fase) this.entrarNaFase();
    const cmd = noite.controla ? this.entrada.comando() : { frente: 0, lado: 0 };
    const observando = ['rua', 'casa', 'repouso', 'plano', 'induzir'].includes(noite.fase) && this.entrada.observando;
    this.resto += dt;
    while (this.resto >= PASSO) {
      this.resto -= PASSO;
      const { solidos } = this, voando = noite.voa && noite.controla && this.entrada.flutuando;
      const ritmo = noite.fase === 'plano' ? noite.plano!.ritmo * (observando ? 0.42 : 1) : noite.fase === 'rua' || noite.fase === 'casa' ? (noite.fase === 'rua' ? noite.rua! : noite.casa!).ritmo * (observando ? 0.42 : 1) : RITMO_DA_FASE[noite.fase] ?? 1;
      if (noite.fase !== 'susto' && noite.fase !== 'puxado' && !voando) mover(corpo, noite.controla ? cmd : { frente: 0, lado: 0 }, olho.giro, ritmo, ['astral', 'rua', 'casa', 'repouso', 'plano'].includes(noite.fase) ? 3.2 : 12, PASSO, solidos);
      if (noite.voa && !noite.plano!.passando) voar(corpo, voando, olho.giro, olho.inclinacao, 1 - noite.medo, PASSO, solidos);
      if (noite.flutua && !noite.plano?.passando) {
        const solto = corpo.y > corpo.base + 0.05;
        flutuar(corpo, this.entrada.flutuando, 1 - noite.medo, PASSO, solidos);
        if (!solto && corpo.y > corpo.base + 0.05 && corpo.vy > 0) { this.som.subir(); this.flutuou = true; }
      }
      noite.avancar(PASSO, vendoOCorpo(olho.camera.position, olho.giro, olho.inclinacao), { corpo, rapidez: rapidez(corpo), giro: olho.giro, camera: olho.camera.position, observando });
      if (noite.plano?.rumoNovo !== undefined) { olho.giro = this.pessoa.grupo.rotation.y = noite.plano.rumoNovo; olho.inclinacao = -0.08; noite.plano.rumoNovo = undefined; this.cordao.reiniciar(); }
      if (noite.fase !== this.fase) this.entrarNaFase();
    }
    if (noite.chamado > 0) olho.puxarOlhar(giroPara(olho.camera.position, CABECA), -0.25, noite.chamado * (1 - Math.exp(-dt * 0.9)));
    // a câmera vai para o ombro: sem esta ajuda, o que se observa sairia do centro
    const visto = !observando ? undefined : noite.fase === 'repouso' ? AO_LADO : noite.fase === 'casa' ? noite.casa?.visto : noite.fase === 'plano' ? noite.plano!.visto : noite.rua?.visto;
    if (visto) {
      // em outro andar, o olhar também sobe ou desce
      const c = olho.camera.position, alto = (visto as { y?: number }).y ?? 0, d = Math.hypot(c.x - visto.x, c.z - visto.z);
      olho.puxarOlhar(giroPara(c, visto), noite.fase === 'plano' && Math.abs(alto - corpo.y) > 0.8 ? Math.atan2(alto + 1 - c.y, d) : olho.inclinacao, 1 - Math.exp(-dt * 3));
    }
    for (const a of [...(noite.rua?.avisos.splice(0) ?? []), ...(noite.casa?.avisos.splice(0).map((a) => ({ tipo: a.tipo as string, indice: a.indice ?? 0 })) ?? []), ...(noite.plano?.avisos.splice(0) ?? [])]) {
      if (a.tipo === 'parte') this.som.parte(a.indice);
      else if (a.tipo === 'entendido') this.som.entendido();
      else if (a.tipo === 'fechou') this.som.fechou();
      else if (a.tipo === 'treme') this.som.chacoalho();
      else if (a.tipo === 'pista') this.som.toque();
      else if (a.tipo === 'lembrou') this.som.lembranca();
      else if (a.tipo === 'inteiro') this.som.entendido();
      else if (a.tipo === 'atravessa') this.som.atravessar();
      else if (a.tipo === 'largou') this.som.cair(a.indice);
      else if (a.tipo === 'voa') this.som.decolar();
      else if (a.tipo === 'anel') this.som.anel(a.indice);
      else if (a.tipo === 'desculpa') this.som.dizer('obstinado', false);
      else if (a.tipo === 'soltou') this.som.dizer('obstinado', true);
      else { this.som.sobressalto(); olho.tranco(0.7); }
    }
    if (['astral', 'rua', 'casa', 'plano'].includes(noite.fase)) olho.tranco(noite.medo > 0.4 ? (noite.medo - 0.3) * 0.5 : 0);

    const p = this.pessoa;
    const v = rapidez(corpo);
    p.atualizar(corpo.x, corpo.z, v > 0.15 ? Math.atan2(-corpo.vx, -corpo.vz) : p.grupo.rotation.y, v, dt, corpo.y, corpo.y > corpo.base + 0.05);
    p.forca.value += (1.05 - noite.medo * 0.75 - p.forca.value) * (1 - Math.exp(-dt * 5));
    if (p.passadas !== this.passadas) { this.passadas = p.passadas; this.som.passo(noite.fase); }
    const perto = olho.atualizar(corpo.x, corpo.z, this.solidos, dt, corpo.y);
    p.grupo.visible = perto >= 0.75;

    this.foco = noite.desenhando || noite.fase === 'fim' ? Math.min(1, this.foco + dt / 1.4) : noite.fase === 'final' ? Math.max(0, this.foco - dt / 1.2) : 0;
    olho.ombro += ((observando ? 0.95 : 0.42) - olho.ombro) * (1 - Math.exp(-dt * 3.5));
    this.fov += ((observando ? 41 : 56) - this.fov) * (1 - Math.exp(-dt * 3.5));
    if (noite.fase === 'ligacao') this.veu = 0; else this.enquadrar();
    // no alto da rua, o olhar se volta para baixo, para tudo o que ganhou cor
    if (noite.fase === 'ligacao' && noite.tempo > 4.5) olho.puxarOlhar(giroPara(corpo, { x: -1, z: -20 }), -0.3, 1 - Math.exp(-dt * 0.8));
    if (noite.lugar === 'plano') this.noPlano(dt);
    else if (noite.lugar === 'casa') this.naCasa(dt);
    else if (noite.lugar === 'escritorio') this.escritorio.atualizar(this.t, dt, corpo);
    else if (noite.lugar === 'sonho') this.sonho.atualizar(corpo.z, this.t);
    else if (noite.lugar === 'rua') { if (noite.rua) { 
      const r = noite.rua, b = r.bicho;
      this.rua.atualizar(r, corpo, this.cordao.aDistancia(2.4, this.noCordao), noite.fala.startsWith('"'), dt);
      const outros: Falante[] = [];
      if (b.ativo || r.entendidos === 4) outros.push({ id: 'bicho', x: b.x, z: b.z, claro: b.inteiro, peso: 1 - b.partes.size * 0.25 });
      // o telefone do alto da rua toca até alguém atender
      if (b.inteiro && noite.fase === 'rua') outros.push({ id: 'mariposa', x: CABINE.x, z: CABINE.z, claro: true, peso: 1, alcance: 45, chave: 'cabine' });
      this.som.rua(r.seres, { x: corpo.x, z: corpo.z, giro: olho.giro }, this.t, outros);
    } }
    if (noite.fase === 'astral' && noite.rua) { const b = noite.rua.bicho; quarto.lembrar(b.sabidas.has('macaco') && !b.partes.has('macaco') && !b.lembrancas.has('macaco'), this.t); }
    if (noite.fase === 'repouso' && noite.casa) {
      const ciclo = (this.t % FOLEGO) / FOLEGO;
      this.casa.tartaruga.mover(noite.casa.tartaruga, noite.daCasa, 0.5 - 0.5 * Math.cos(ciclo * Math.PI * 2), dt, AO_LADO);
      this.umaVez(`respiro${Math.floor(this.t / FOLEGO)}`, noite.tempo > 2, () => this.som.respiro());
    }
    if (noite.fase === 'final') this.umaVez(`toca${Math.floor(this.t / 4)}`, noite.tempo > 9 && noite.forte('reparar') && !noite.vistos.has('telefone'), () => this.som.telefone());
    if (noite.lugar === 'quarto') quarto.atualizar(this.t, noite.fase === 'susto' ? 7 : 1.45 + noite.medo * 2);
    if (noite.desenhando || noite.fase === 'fim') {
      this.mural(noite.desenho);
      if (noite.desenhando) this.umaVez(`risco${Math.floor(noite.desenho * 26)}`, noite.desenho < 1, () => this.som.risco());
    }
    if (this.cordao.malha.visible) {
      const costas = new T.Vector3();
      const tensao = noite.fase === 'susto' || noite.fase === 'puxado' ? suave(0.4, 1.1, noite.tempo) : noite.rua && noite.fase === 'rua' ? Math.max(noite.rua.tensao * 0.7, noite.rua.obstinado.preso ? 0.25 : 0) : noite.fase === 'plano' ? Math.max(noite.plano!.tensao * 0.7, noite.plano!.obstinado.preso ? 0.25 : 0) : noite.fase === 'casa' ? Math.max((1 - noite.casa!.sono) * 0.45, noite.casa!.obstinado.preso ? 0.25 : 0) : noite.chamado * 0.6;
      p.grupo.updateMatrixWorld();
      this.cordao.atualizar(this.haloDaCorda.position, p.costas(costas), tensao, dt);
      this.luzDoEspirito.position.set(corpo.x, corpo.y + 1.2, corpo.z);
      this.luzDoEspirito.intensity = 2.2 * p.forca.value;
      this.haloDoEspirito.position.set(corpo.x, corpo.y + 1.05, corpo.z);
      this.haloDoEspirito.material.opacity = 0.3 * p.forca.value * (p.grupo.visible ? 1 : 0);
      this.luzDoCorpo.intensity = 0.7 + noite.medo * 1.6;
    }
    this.som.atualizar(noite.fase, noite.medo, this.t);
  }

  private noPlano(dt: number): void {
    const { noite, corpo } = this, p = noite.plano;
    if (!p || !this.mundo) return;
    this.ancorar();
    this.mundo.atualizar(corpo, this.cordao.aDistancia(2.4, this.noCordao), noite.fala.startsWith('"'), this.olho.camera.position, dt);
    if (noite.fase !== 'plano') return;
    const i = p.importante, perto = (s: { x: number; y?: number; z: number }) => Math.abs((s.y ?? 0) - corpo.y) < 6;
    const outros: Falante[] = p.seres.filter(perto).map((s) => ({ id: s.id, x: s.x, z: s.z, claro: s.entendido, peso: 1 - s.entendimento * 0.6, espera: s.entendido && s.desde < 1.9, alcance: s.id === 'baleia' ? 26 : 16 }));
    if (i && perto(i)) { const nome = p.nome === 'escritorio' ? 'polvo' : p.nome === 'sem' ? 'espelho' : 'andorinha'; if (!(nome === 'polvo' && (p as { ensinou?: boolean }).ensinou)) outros.push({ id: nome, x: i.x, z: i.z, claro: nome === 'espelho' || i.inteiro, peso: 1 - i.partes.size * 0.25, alcance: nome === 'andorinha' ? 60 : 18 }); }
    const longe = { x: 999, z: 999 };
    this.som.rua(Object.entries(noite.seres).map(([id, v]) => ({ id: id as NomeDoSer, ...longe, entendido: v === 1, entendimento: 1, fechado: 0, desde: 99 })), { x: corpo.x, z: corpo.z, giro: this.olho.giro }, this.t, outros);
    if (noite.voa) this.umaVez(`vento${Math.floor(this.t / 0.6)}`, true, () => this.som.vento(Math.hypot(rapidez(corpo), corpo.vy) / VOO));
    // a respiração do corpo que dorme, no lugar que não existe
    if (p.nome === 'sem') this.umaVez(`respiro${Math.floor(this.t / FOLEGO)}`, corpo.y > 4, () => this.som.respiro());
  }

  private naCasa(dt: number): void {
    const { noite, corpo } = this, c = noite.casa;
    this.casa.atualizar(c, corpo, this.cordao.aDistancia(2.4, this.noCordao), noite.fala.startsWith('"'), dt, this.t);
    if (!c || noite.fase !== 'casa') return;
    const { ourico: u, tartaruga: b } = c;
    const longe = { x: 999, z: 999 };
    // a música da rua continua com quem a despertou
    this.som.rua(Object.entries(noite.seres).map(([id, v]) => ({ id: id as NomeDoSer, ...longe, entendido: v === 1, entendimento: 1, fechado: 0, desde: 99 })), { x: corpo.x, z: corpo.z, giro: this.olho.giro }, this.t, [
      { id: 'ourico', x: u.x, z: u.z, claro: u.entendido, peso: 1 - u.entendimento * 0.6, alcance: 9 },
      { id: 'tartaruga', x: b.x, z: b.z, claro: b.inteiro || b.partes.size === 3, peso: 1 - b.partes.size * 0.25, alcance: 13 },
    ]);
    this.umaVez(`ave${Math.floor(this.t / 6)}`, c.sono < 0.25, () => this.som.passarinho());
  }

  /** Quanto o sono já clareia as beiras da tela, de 0 a 1. */
  get clarear(): number { const { noite } = this, s = noite.fase === 'repouso' ? noite.folego : noite.fase === 'casa' ? noite.casa?.sono ?? 1 : 1; return Math.min(1, Math.max(0, (0.6 - s) / 0.55)); }

  /** Cenas em que a câmera deixa o ombro, e o véu entre uma cena e outra. */
  private enquadrar(): void {
    const { noite, quarto } = this;
    const { camera } = this.olho;
    const t = noite.tempo;
    let fov = this.fov;
    if (noite.fase === 'dias') this.veu = 1;
    else if (noite.fase === 'induzir') {
      // a luz no peito cresce e diminui com a respiração; quanto mais dela, mais longe se está do colchão
      const onda = 0.5 - 0.5 * Math.cos((t / FOLEGO) * Math.PI * 2), k = noite.cansado ? 0.25 : 1, h = this.haloDaCorda;
      this.pessoa.grupo.visible = false;
      h.visible = true; if (h.parent !== quarto.cena) quarto.cena.add(h);
      h.position.set(PEITO.x, PEITO.y + 0.1 + noite.saida * 0.5, PEITO.z);
      h.scale.setScalar(0.5 + onda * 1.7 * k + noite.saida * 1.2); h.material.opacity = 0.25 + onda * 0.6 * k;
      camera.position.set(-0.8 + Math.sin(t * 0.2) * 0.02, 1.5 + noite.saida * 0.7, -0.52 + noite.saida * 0.3);
      camera.lookAt(-2.2, 0.72, -1.75);
      this.umaVez(`ar${Math.floor(t / FOLEGO)}`, true, () => this.som.respiro());
      this.veu = Math.max(1 - suave(0, 1.6, t), suave(0.93, 1, noite.saida), noite.cansado ? suave(DURACAO.cansado - 3, DURACAO.cansado - 0.3, t) : 0);
      fov = 56 - noite.saida * 8;
    } else if (noite.fase === 'partida') this.veu = suave(0.2, 3.4, t);
    else if (noite.fase === 'deitando') {
      const deitou = t > 0.9;
      quarto.dormindo.grupo.visible = deitou;
      if (deitou) {
        this.pessoa.grupo.visible = false;
        camera.position.set(-0.55 - t * 0.05, 1.62 - t * 0.02, -0.35 - t * 0.04);
        camera.lookAt(-2.35, 0.62, -1.75);
        quarto.apagar(suave(1.8, 3.4, t));
      }
      quarto.arrumada(!deitou);
      this.veu = Math.max(1 - Math.min(1, Math.abs(t - 0.9) / 0.75), suave(3.6, DURACAO.deitando - 0.2, t));
    } else if (noite.fase === 'susto') {
      this.umaVez('guarda', true, () => { this.partida.pos.copy(camera.position); this.partida.rot.copy(camera.quaternion); });
      this.umaVez('puxao', t > 0.75, () => this.som.puxao());
      this.umaVez('batida', t > 3.05, () => this.som.impacto());
      const k = suave(1.1, 3, t) ** 1.6;
      this.corpo.x = T.MathUtils.lerp(this.partida.x, CABECA.x + 0.7, k);
      this.corpo.z = T.MathUtils.lerp(this.partida.z, CABECA.z + 0.1, k);
      const fim = new T.Vector3(CABECA.x + 0.34, CABECA.y + 0.5, CABECA.z + 0.22);
      camera.position.lerpVectors(this.partida.pos, fim, k);
      const olha = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().lookAt(camera.position, new T.Vector3(CABECA.x, CABECA.y, CABECA.z), new T.Vector3(0, 1, 0)));
      const treme = Math.sin(t * 57) * 0.012 * Math.min(1, t * 2);
      camera.quaternion.slerpQuaternions(this.partida.rot, olha, suave(0.2, 1.4, t));
      camera.rotateZ(treme);
      fov = 56 - suave(0, 0.8, t) * 12 + k * 48;
      if (k > 0.45) this.pessoa.grupo.visible = this.cordao.malha.visible = this.haloDoEspirito.visible = false;
      this.veu = suave(2.75, 3.05, t);
    } else if (noite.fase === 'puxado') {
      // o cordão recolhe tudo de uma vez, rua acima
      this.umaVez('guarda', true, () => { this.partida.pos.copy(camera.position); this.partida.rot.copy(camera.quaternion); });
      this.umaVez('puxao', t > 0.4, () => this.som.puxao());
      const k = suave(0.7, 2.8, t) ** 1.7;
      const chao = noite.lugar === 'plano' ? noite.plano?.chao ?? 0 : 0;
      const de = noite.lugar === 'plano' && noite.plano ? noite.plano.porta : noite.lugar === 'casa' ? { x: PORTA_DO_QUARTO.x, z: PORTA_DO_QUARTO.z } : PORTA_DA_RUA;
      const porta = new T.Vector3(de.x, 1.4 + chao, de.z - 0.6);
      if (noite.lugar === 'plano') this.corpo.y = T.MathUtils.lerp(this.corpo.y, chao, k * 0.2); else this.corpo.y *= 1 - k * 0.2;
      this.corpo.x = T.MathUtils.lerp(this.partida.x, porta.x, Math.min(1, k * 1.15));
      this.corpo.z = T.MathUtils.lerp(this.partida.z, porta.z, Math.min(1, k * 1.15));
      camera.position.lerpVectors(this.partida.pos, porta, k);
      camera.position.y += Math.sin(k * Math.PI) * (noite.lugar === 'casa' || noite.plano?.nome === 'escritorio' ? 0.6 : 2.2);
      const olha = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().lookAt(camera.position, new T.Vector3(porta.x, 1.2 + chao, porta.z + 3), new T.Vector3(0, 1, 0)));
      camera.quaternion.slerpQuaternions(this.partida.rot, olha, suave(0.2, 1.2, t));
      camera.rotateZ(Math.sin(t * 57) * 0.012);
      fov = 56 + k * 45;
      this.veu = suave(2.3, 2.75, t);
    } else if (noite.fase === 'passeio') this.veu = suave(0.3, 1.5, t);
    else if (noite.fase === 'atravessa') this.veu = suave(0.1, 1.05, t);
    else if (noite.fase === 'saindo') this.veu = suave(1.6, 3.4, t);
    else if (noite.fase === 'volta') this.veu = suave(0.4, 2.2, t);
    else if (noite.fase === 'lucidez') this.veu = suave(3.2, DURACAO.lucidez - 0.3, t);
    else this.veu = 1 - suave(0.2, ['chegada', 'astral', 'rua', 'trabalho', 'entrada', 'casa', 'repouso', 'sabado', 'plano', 'final'].includes(noite.fase) ? 2.8 : 1.8, noite.fase === 'fim' ? 9 : t);
    if (noite.fase === 'fim' && (noite.comum || noite.progresso.terminou)) this.veu = 1;
    if (noite.fase === 'plano') this.veu = Math.max(this.veu, noite.plano!.veu);
    if (this.foco > 0) {
      const k = suave(0, 1, this.foco);
      // da segunda noite em diante, a parede inteira
      const [de, para] = noite.numero === 1 ? [new T.Vector3(-1.2, 1.55, -1.3), new T.Vector3(-1.32, 1.46, -2.6)] : this.outra ? [new T.Vector3(-0.95, 1.62, 0.36), new T.Vector3(-3.2, 1.62, 0.36)] : [new T.Vector3(-1.5, 1.55, -0.75), new T.Vector3(-1.58, 1.43, -2.6)];
      camera.position.lerp(de, k);
      const olha = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().lookAt(de, para, new T.Vector3(0, 1, 0)));
      camera.quaternion.slerp(olha, k);
      if (k > 0.35) this.pessoa.grupo.visible = false;
    }
    if (Math.abs(camera.fov - fov) > 0.01) { camera.fov = fov; camera.updateProjectionMatrix(); }
  }
}
