import type { Ponto } from './geometria';
import { Casa, type ProgressoDaCasa } from './casa';
import { ABAJUR, CABECA, CABINE, COLEGA, ELEVADOR, IMA, MESAS_DO_ESCRITORIO, NA_CASA, PORTA, PORTA_DA_RUA, PORTA_DE_ENTRADA, PORTA_DO_QUARTO, SONHO, VASO } from './lugares';
import type { Escolha, UltimaNoite } from './fim';
import { criarPlano } from './noites';
import { MEIO, type Atitudes, type Plano, type Sabado } from './plano';
import { novoCorpo, type Corpo } from './movimento';
import { Rua, type NomeDoSer, type Olhar } from './rua';
import { LEMBRAVEIS, type Gesto, type Origem, type Trabalho } from './terceira';

export type Fase = 'trabalho' | 'saindo' | 'ligacao' | 'chegada' | 'deitando' | 'sonho' | 'lucidez' | 'astral' | 'susto' | 'rua' | 'puxado' | 'volta' | 'manha' | 'fim' | 'entrada' | 'casa' | 'repouso' | 'sabado' | 'passeio' | 'atravessa' | 'plano' | 'dias' | 'induzir' | 'final' | 'partida';
/** Os desenhos das noites 5 a 9: um por noite. */
export type DesenhoNovo = 'urso' | 'pato' | 'raposa' | 'corvo' | 'polvo' | 'coruja' | 'andorinha' | 'espelho' | 'voce' | 'peixe' | 'girafa' | 'baleia';
export type Alvo = 'computador' | 'janela' | 'gancho' | 'cama' | 'camaDoSonho' | 'parede' | 'bolsa' | 'telefone' | 'porta' | 'corpo' | 'casa' | 'mesa' | 'colega' | 'elevador' | 'cabine' | (string & {});

interface Interacao extends Ponto { id: Alvo; raio: number; acao: string; fala: string; y?: number; origem?: Origem }
/** Só fatos, sem opinião: quem sente é o jogador (D-26). Os três primeiros são as origens do primeiro ser importante (D-48). */
const NOITE: readonly Interacao[] = [
  { id: 'computador', x: 2.4, z: -2.1, raio: 1.25, acao: 'Olhar o computador', fala: 'O computador do trabalho. O macaco do adesivo continua sorrindo na borda da tela.' },
  { id: 'janela', x: 0.9, z: -2.6, raio: 1.25, acao: 'Olhar pela janela', fala: 'O cachorro do vizinho está sentado no portão, esperando.' },
  { id: 'gancho', x: 2.55, z: 3.35, raio: 1.25, acao: 'Olhar o gancho', fala: 'O gancho está vazio. O guarda-chuva ficou no ônibus.' },
  { id: 'cama', x: -1.7, z: -1.3, raio: 1.6, acao: 'Deitar', fala: '' },
];
/** Na segunda noite, o que se olha antes de dormir reaparece na rua, misturado (D-22, D-40). */
const NOITE_2: readonly Interacao[] = [
  { id: 'computador', x: 2.4, z: -2.1, raio: 1.25, acao: 'Olhar o computador', fala: 'A última mensagem é das 18h02: "Consegue ver isso ainda hoje?"' },
  { id: 'janela', x: 0.9, z: -2.6, raio: 1.25, acao: 'Olhar pela janela', fala: 'Um gato dorme no muro do vizinho. Alguém pôs água para ferver.' },
  { id: 'bolsa', x: 2.1, z: 2.95, raio: 1.3, acao: 'Olhar a bolsa', fala: 'A bolsa não fecha. Metade do trabalho veio para casa.' },
  { id: 'telefone', x: -0.55, z: -2.3, raio: 1.3, acao: 'Olhar o telefone', fala: 'Três chamadas não atendidas.' },
  { id: 'cama', x: -1.9, z: -1.2, raio: 1.6, acao: 'Deitar', fala: '' },
];
/** O dia: uma escolha que é uma ação, sem menu nem aviso (D-23, D-64). */
const NO_TRABALHO: readonly Interacao[] = [
  { id: 'mesa', x: MESAS_DO_ESCRITORIO[0]!.x, z: MESAS_DO_ESCRITORIO[0]!.z, raio: 1.5, acao: 'Responder a mensagem e ficar', fala: 'O adesivo de macaco sorri na borda da tela. Você respondeu. Saiu às 21h40.' },
  { id: 'colega', x: COLEGA.x, z: COLEGA.z, raio: 1.5, acao: 'Ajudar com a planilha', fala: 'A planilha fechou às 19h10. Vocês desceram juntos.' },
  { id: 'elevador', x: ELEVADOR.x, z: ELEVADOR.z, raio: 1.6, acao: 'Ir embora', fala: 'Você saiu às 18h04. Ainda era dia.' },
];
const DO_TRABALHO: Record<string, Trabalho> = { mesa: 'ficar', colega: 'ajudar', elevador: 'sair' };
export const CHEGADA: Record<Trabalho, string> = { ficar: '22:50', ajudar: '20:25', sair: '19:10' };
/** Da terceira noite em diante, um gesto antes de dormir. */
const GESTOS: readonly Interacao[] = [
  { id: 'telefone', x: -0.55, z: -2.3, raio: 1.3, acao: 'Retornar a ligação', fala: 'Chamou duas vezes. Vocês falaram por vinte minutos, de nada importante.' },
  { id: 'bolsa', x: 2.1, z: 2.95, raio: 1.3, acao: 'Esvaziar a bolsa', fala: 'Papel, papel, um biscoito esquecido. A bolsa ficou leve.' },
  { id: 'computador', x: 2.4, z: -2.1, raio: 1.25, acao: 'Abrir o trabalho', fala: 'Só para adiantar. Quando você olhou de novo, eram onze e meia.' },
];
const NOITE_3: readonly Interacao[] = [
  { id: 'janela', x: 0.9, z: -2.6, raio: 1.25, acao: 'Olhar pela janela', fala: 'O cachorro do vizinho está no portão, esperando.' },
  { id: 'gancho', x: 2.65, z: 3.35, raio: 1.1, acao: 'Olhar o gancho', fala: 'O gancho do guarda-chuva continua vazio.' },
  { id: 'cama', x: -1.9, z: -1.2, raio: 1.6, acao: 'Deitar', fala: '' },
];
const MACACO: Interacao = { id: 'adesivo', x: 2.4, z: -2.1, raio: 1.3, acao: 'Olhar o adesivo no computador', fala: '', origem: 'macaco' };
const ATENDER: Interacao = { id: 'cabine', x: CABINE.x, z: CABINE.z + 0.4, y: CABINE.y, raio: 2.3, acao: 'Atender', fala: '' };
const NO_QUARTO: readonly Interacao[] = [
  { id: 'porta', x: PORTA.x, z: 3.35, raio: 1.5, acao: 'Sair pela porta', fala: '' },
  { id: 'corpo', x: -1.9, z: -1.2, raio: 1.5, acao: 'Voltar ao corpo', fala: '' },
];
/** A casa acordada, antes do quarto (quarta noite). Regar é o gesto do dia; apagar uma luz não toma tempo. */
const NA_CASA_SEMPRE: readonly Interacao[] = [
  { id: 'ima', x: IMA.x, z: IMA.z, raio: 1.6, acao: 'Olhar a porta da geladeira', fala: 'Um ímã de tartaruga segura o cardápio da pizzaria. É a única coisa na porta.' },
  { id: 'pia', x: 2.7, z: -3.4, raio: 1.5, acao: 'Olhar a pia', fala: 'Louça de uma pessoa só, de vários dias.' },
  { id: 'caixas', x: NA_CASA.caixas.x, z: NA_CASA.caixas.z, raio: 1.7, acao: 'Olhar as caixas', fala: 'As caixas da mudança. A fita nunca foi cortada.' },
  { id: 'calendario', x: 5.1, z: -0.4, raio: 1.5, acao: 'Olhar o calendário', fala: 'O calendário parou em março.' },
  { id: 'mesaDaCozinha', x: NA_CASA.mesa.x, z: NA_CASA.mesa.z, raio: 1.4, acao: 'Olhar a mesa', fala: 'Quatro lugares. Só uma cadeira sem poeira.' },
];
const REPOUSO: Interacao = { id: 'repouso', x: PORTA_DO_QUARTO.x, z: PORTA_DO_QUARTO.z, raio: 1.5, acao: 'Entrar no quarto com ela', fala: '' };
const NA_RUA: readonly Interacao[] = [{ id: 'casa', x: PORTA_DA_RUA.x, z: PORTA_DA_RUA.z + 0.4, raio: 1.7, acao: 'Voltar ao corpo e acordar', fala: '' }];
const SONHANDO: readonly Interacao[] = [
  { id: 'camaDoSonho', x: SONHO.cama.x, z: SONHO.cama.z + 0.8, raio: 1.7, acao: 'Tocar na cama', fala: 'Esta é a sua cama. Ela não deveria estar aqui.' },
];
const MANHA: readonly Interacao[] = [
  { id: 'parede', x: -1.35, z: -2.6, raio: 2.3, acao: 'Desenhar o que lembra', fala: '' },
  { id: 'janela', x: 0.9, z: -2.6, raio: 1.05, acao: 'Olhar pela janela', fala: 'A rua de sempre. O portão do vizinho está vazio.' },
  { id: 'computador', x: 2.4, z: -2.1, raio: 1.25, acao: 'Olhar o computador', fala: 'Onze mensagens não lidas.' },
];

/** O sábado, de dia: quatro opções fortes, uma só escolha (D-44). */
const NO_SABADO: readonly Interacao[] = [
  { id: 'descansar', x: NA_CASA.sofa.x, z: NA_CASA.sofa.z, raio: 1.7, acao: 'Tirar o plástico do sofá e deitar', fala: 'Você dormiu no meio da tarde. Ninguém precisou de nada.' },
  { id: 'sair', x: PORTA_DE_ENTRADA.x, z: PORTA_DE_ENTRADA.z, raio: 1.5, acao: 'Sair sem rumo', fala: 'Você virou à esquerda, onde sempre vira à direita.' },
  { id: 'ver', x: NA_CASA.mesa.x, z: NA_CASA.mesa.z, raio: 1.6, acao: 'Chamar alguém para almoçar', fala: 'Duas cadeiras sem poeira. O almoço acabou às cinco.' },
  { id: 'trabalhar', x: NA_CASA.caixa.x, z: NA_CASA.caixa.z, raio: 1.5, acao: 'Abrir o computador do trabalho', fala: 'Era só uma resposta. Quando você olhou para fora, já era noite.' },
];
const MALA_DO_ARMARIO: Interacao = { id: 'mala', x: -2.5, z: 2.3, raio: 1.4, acao: 'Olhar em cima do armário', fala: 'A mala. A etiqueta ainda é a da loja.' };
const ANTES_DE_SAIR: Record<number, string> = { 5: 'O corpo dorme. Hoje ele não parece tão longe.', 6: 'Alguma coisa bate de minuto em minuto, do outro lado da porta.', 7: 'A parede ao lado do armário tem um brilho fraco. Dá para ouvir a rua através dela.', 8: 'A parede brilha. Do outro lado, venta.', 9: 'A parede não dá mais para a rua.', 10: 'A parede brilha inteira. Não dá para ver o que há atrás. Parece ser tudo.' };
const FRASES: Record<number, string> = { 5: 'Um sábado inteiro coube em uma folha.', 6: 'Alguma coisa largou você.', 7: 'Da janela, dá para ver quem apagou a luz.', 8: 'Tem um lugar circulado a caneta. Agora dá para ler.', 9: 'Parece com todos. Parece um pouco com você.' };
export const ULTIMA = 10;

export const DURACAO = { passeio: 6, atravessa: 1.3, deitando: 5, lucidez: 5.5, repouso: 9, susto: 4.4, desenho: 5, puxado: 3.2, volta: 2.6, saindo: 4.2, ligacao: 15, cansado: 13, partida: 5 };
/** Uma respiração, em segundos. */
export const FOLEGO = 5.4;
const PARA_ASSUSTAR = 1.1;
/** Sem olhar para trás, o cordão passa a chamar. */
const CHAMA = 28;

/** O que fica de uma noite para a outra. O que se aprendeu não se perde (D-19). */
export interface Progresso {
  noite: number;
  seres: Partial<Record<NomeDoSer, number>>;
  /** Partes já reconhecidas do cachorro-macaco. */
  partes?: Origem[];
  /** Quanto o hábito de trabalhar demais ainda alimenta o obstinado. */
  habito?: number;
  viuObstinado?: boolean;
  /** Atendeu o telefone no alto da rua: a noite seguinte é a da casa. */
  atendeu?: boolean;
  casa?: ProgressoDaCasa;
  /** A última noite da história já concluída, da quarta em diante. */
  feitas?: number;
  atitudes?: Atitudes;
  /** Todos os que já foram entendidos, em qualquer noite. */
  conhecidos?: string[];
  /** Vizinhos que despertaram. */
  despertos?: string[];
  /** O que já se fez na noite que ainda não terminou (D-19). */
  meio?: { capitulo: number; seres: string[]; partes: string[]; metades?: Record<string, number> };
  /** O último dia vivido. */
  data?: number;
  /** O que já se escolheu no dia que ainda não terminou: não dá para escolher de novo. */
  hoje?: { trabalho?: Trabalho; gesto?: Gesto; sabado?: Sabado; vistos: string[] };
  /** A coisa que se levou às próprias mãos, na última noite. */
  escolha?: Escolha;
  /** A história acabou: só resta a última manhã. */
  terminou?: boolean;
}
/** Em que noite da história se está. Um dia repetido não avança a história. */
export const capitulo = (p: Pick<Progresso, 'noite' | 'atendeu' | 'feitas'>): number => (p.feitas ? Math.min(ULTIMA, p.feitas + 1) : p.atendeu ? 4 : Math.min(3, p.noite));
/** O calendário corre sem saltos escondidos: o dia 0 é a quinta-feira da primeira noite. */
const NOMES = ['Quinta-feira', 'Sexta-feira', 'Sábado', 'Domingo', 'Segunda-feira', 'Terça-feira', 'Quarta-feira'];
export const nomeDoDia = (data: number): string => NOMES[data % 7]!;
const fimDeSemana = (data: number) => data % 7 === 2 || data % 7 === 3;
/** O primeiro dia, depois de `de`, em que a noite pode acontecer. As outras são puladas (D-20), e o jogo as mostra. */
export function proximoDia(de: number, cap: number): number { let d = de + 1; while (cap === 5 || cap === 8 ? d % 7 !== 2 : fimDeSemana(d)) d++; return d; }
/** Quando cada noite cai para quem não repete nenhuma. */
const PREVISTO = Array.from({ length: ULTIMA }).reduce<number[]>((l) => [...l, proximoDia(l.at(-1)!, l.length)], [-1]);

/** A primeira noite (D-08, D-09): chegar, dormir, despertar no sonho, ver o próprio corpo, assustar-se e acordar. */
export class Noite {
  fase: Fase = 'chegada';
  tempo = 0;
  medo = 0;
  desenho = 0;
  desenhando = false;
  private viu = 0;
  readonly vistos = new Set<Alvo>();
  fala = '';
  private falaAte = 0;
  private relogio = 0;

  rua?: Rua;
  /** O que foi entendido até o fim desta noite. */
  seres: Progresso['seres'];
  /** Seres entendidos nesta noite: viram desenhos ao acordar. */
  novos: (NomeDoSer | 'bicho' | 'obstinado' | 'ourico' | 'tartaruga' | DesenhoNovo)[] = [];
  trabalho?: Trabalho;
  gesto?: Gesto;
  partes: Origem[];
  habito: number;
  viuObstinado: boolean;
  /** Atendeu a ligação no alto da rua: o fim do protótipo. */
  concluiu = false;
  readonly capitulo: number;
  plano?: Plano;
  sabado?: Sabado;
  atitudes: Atitudes;
  conhecidos: string[];
  despertos: string[];
  private meio?: Progresso['meio'];
  casa?: Casa;
  /** O que se cuidou e o que se reconheceu na casa. */
  daCasa: ProgressoDaCasa;
  /** Na última cena da casa, de 0 a 1: o sono que a respiração devolve. */
  folego = 0.3;
  private respirou = 0;
  private onde: 'quarto' | 'rua' | 'casa' | 'plano' = 'quarto';
  private saiu = false;
  /** O dia desta noite, e os que passaram sem que ele saísse do corpo. */
  readonly data: number;
  readonly passaram: readonly string[];
  /** Muda a cada escolha do dia, para que ela seja gravada na hora. */
  marca = 0;
  /** Na última noite, de 0 a 1: o quanto já se saiu do corpo. */
  saida = 0;
  /** Tentou sair cansado: uma noite comum, sem sonho. */
  comum = false;
  escolha?: Escolha;
  private resto: Partial<Progresso>;
  private pronto = 0;

  constructor(readonly numero = 1, seres: Progresso['seres'] = {}, resto: Partial<Progresso> = {}) {
    this.capitulo = capitulo({ noite: numero, atendeu: resto.atendeu, feitas: resto.feitas });
    this.atitudes = { ...MEIO, ...resto.atitudes };
    this.conhecidos = [...(resto.conhecidos ?? [])];
    this.despertos = [...(resto.despertos ?? [])];
    if (resto.meio?.capitulo === this.capitulo) this.meio = resto.meio;
    this.daCasa = { ...resto.casa };
    this.seres = { ...seres };
    this.partes = [...(resto.partes ?? [])];
    // as duas primeiras noites já terminaram tarde: o hábito existe
    this.habito = resto.habito ?? 1;
    this.viuObstinado = !!resto.viuObstinado;
    this.resto = resto;
    this.data = resto.data === undefined ? PREVISTO[Math.min(numero, this.capitulo)]! : proximoDia(resto.data, this.capitulo);
    this.escolha = resto.escolha;
    this.passaram = resto.data === undefined || resto.hoje || resto.terminou ? [] : Array.from({ length: this.data - resto.data - 1 }, (_, i) => nomeDoDia(resto.data! + 1 + i));
    if (resto.terminou) { this.data = resto.data!; this.concluiu = true; this.fase = 'final'; return; }
    const { hoje } = resto;
    if (hoje) {
      Object.assign(this, { trabalho: hoje.trabalho, gesto: hoje.gesto, sabado: hoje.sabado });
      for (const v of hoje.vistos) this.vistos.add(v);
      if (hoje.trabalho || hoje.sabado) { this.fase = this.capitulo === 4 ? 'entrada' : 'chegada'; this.dizer(`${nomeDoDia(this.data)}, de noite. O dia já foi.`, 5); return; }
    }
    if (this.passaram.length) this.fase = 'dias'; else this.amanhecer();
  }
  /** O começo do dia desta noite. */
  private amanhecer(): void {
    const hoje = nomeDoDia(this.data);
    this.tempo = 0;
    if (this.deSabado) { this.fase = 'sabado'; this.dizer(this.capitulo === 5 ? 'Sábado, 10h20. O dia inteiro é seu.' : 'Outro sábado, 9h40. O sol já está na parede da cozinha.', 6); return; }
    if (this.numero >= 3) { this.fase = 'trabalho'; this.dizer(`${hoje}, 18h02. A mesma mensagem na tela: "Consegue ver isso ainda hoje?"`, 7); return; }
    this.fase = 'chegada';
    this.dizer(this.numero === 1 ? `${hoje}, 23h47.` : `${hoje}, 22h15.`, 5);
  }

  /** Na última cena, o sono já voltou por inteiro. */
  get deSabado(): boolean { return this.capitulo === 5 || this.capitulo === 8; }
  /** O dia seguinte não tem despertador cedo. */
  get folga(): boolean { return fimDeSemana(this.data + 1); }
  get respirando(): boolean { return this.fase === 'repouso' && this.tempo > 3 && !this.respirou; }
  get controla(): boolean { return !this.desenhando && !(this.fase === 'plano' && this.plano?.parado) && (['trabalho', 'chegada', 'sonho', 'astral', 'rua', 'manha', 'entrada', 'casa', 'repouso', 'sabado', 'plano', 'final'] as Fase[]).includes(this.fase); }
  get lugar(): 'quarto' | 'sonho' | 'rua' | 'escritorio' | 'casa' | 'plano' { return this.fase === 'plano' ? 'plano' : this.fase === 'sabado' || this.fase === 'passeio' ? 'casa' : this.fase === 'trabalho' || this.fase === 'saindo' ? 'escritorio' : this.fase === 'entrada' || this.fase === 'casa' ? 'casa' : this.fase === 'puxado' || this.fase === 'volta' ? this.onde : ['rua', 'ligacao'].includes(this.fase) ? 'rua' : this.fase === 'sonho' || this.fase === 'lucidez' ? 'sonho' : 'quarto'; }
  /** De 0 a 1: quanto o cordão chama o olhar para o corpo. */
  get chamado(): number { return this.fase === 'astral' && this.numero === 1 ? Math.min(1, Math.max(0, (this.tempo - CHAMA) / 6)) : 0; }

  dizer(texto: string, segundos = 4.5): void { this.fala = texto; this.falaAte = this.relogio + segundos; }
  /** O que se diz diante do desenho pronto. */
  private get frase(): string { return this.capitulo >= 5 ? (this.concluiu ? FRASES[this.capitulo]! : this.novos.length ? 'Agora tem forma. Ainda falta alguma coisa.' : 'Ainda falta alguma coisa. Ela continua lá.') : this.capitulo === 4 ? this.fraseDaCasa : this.concluiu ? 'Desta vez, não parece que foi só um sonho.' : this.numero === 1 ? 'Foi só um sonho. Deve ter sido.' : this.novos.length ? 'Agora eles têm forma.' : Object.values(this.seres).filter((v) => v === 1).length === 4 ? 'O bicho do guarda-chuva ainda anda por lá.' : 'Um vulto. Ainda não dá para dizer o que era.'; }
  private get fraseDaCasa(): string { return this.concluiu ? 'Você dormiu a noite inteira.' : this.novos.length ? 'Morava aqui o tempo todo.' : this.daCasa.partes?.length ? 'Alguma coisa anda pela casa, bem devagar.' : 'Um vulto na sala. Ainda não dá para dizer o que era.'; }
  private ir(fase: Fase): void { this.fase = fase; this.tempo = 0; }

  /** O que está ao alcance e à frente do olhar. */
  private get opcoes(): readonly Interacao[] {
    const b = this.rua?.bicho;
    switch (this.fase) {
      case 'trabalho': return NO_TRABALHO;
      case 'chegada': return this.numero === 1 ? NOITE : this.numero === 2 ? NOITE_2 : [...NOITE_3, ...(this.gesto || this.deSabado ? [] : GESTOS), ...(this.capitulo === 8 ? [MALA_DO_ARMARIO] : []), ...(this.capitulo === 4 ? [{ id: 'paraASala', x: PORTA.x, z: 3.35, raio: 1.2, acao: 'Voltar para a sala', fala: '' }] : [])];
      case 'sabado': return [
        ...NO_SABADO,
        this.capitulo === 8 ? { id: 'mapa', x: NA_CASA.caixas.x, z: NA_CASA.caixas.z, raio: 1.6, acao: this.vistos.has('mapa') ? 'Olhar o mapa' : 'Abrir uma caixa da mudança', fala: 'Um mapa dobrado. Três lugares estão circulados a caneta.' } : NA_CASA_SEMPRE[2]!,
        { id: 'abajur', x: ABAJUR.x, z: ABAJUR.z, raio: 1.2, acao: 'Olhar o abajur', fala: 'Apagado. De dia, a sala é maior.' },
        { id: 'vaso', x: VASO.x, z: VASO.z, raio: 1.4, acao: 'Regar a planta', fala: 'Um broto novo. Você não o tinha visto.' },
      ];
      case 'plano': return this.plano!.fecho ? [] : [...this.plano!.acoes(this.ultimo).map((a) => ({ fala: '', ...a })), ...(this.plano!.saida ? [{ id: 'acordar', ...this.plano!.saida, raio: 1.3, acao: 'Seguir o cordão e acordar', fala: '' }] : [])];
      case 'entrada': return [
        ...NA_CASA_SEMPRE,
        { id: 'vaso', x: VASO.x, z: VASO.z, raio: 1.6, ...(this.daCasa.regou ? { acao: 'Olhar a planta', fala: 'A terra está úmida. Há um broto.' } : this.gesto ? { acao: 'Olhar a planta', fala: 'A terra rachou. Uma folha ainda está verde. Hoje não dá mais tempo.' } : { acao: 'Regar a planta', fala: 'A terra estava dura. Levou um tempo para beber.' }) },
        { id: 'abajur', x: ABAJUR.x, z: ABAJUR.z, raio: 1.5, ...(this.daCasa.apagou ? { acao: 'Olhar o abajur', fala: 'Apagado. A sala descansa.' } : { acao: 'Apagar o abajur', fala: 'Estava aceso desde a manhã. Talvez desde ontem.' }) },
        { id: 'entraNoQuarto', x: PORTA_DO_QUARTO.x, z: PORTA_DO_QUARTO.z, raio: 1.5, acao: 'Ir para o quarto', fala: '' },
        { id: 'daRua', x: PORTA_DE_ENTRADA.x, z: PORTA_DE_ENTRADA.z, raio: 1.3, acao: 'Olhar a porta', fala: 'A correspondência ficou no chão. Quase tudo é conta.' },
      ];
      case 'casa': return this.casa!.tartaruga.inteiro ? [REPOUSO] : [
        ...NA_CASA_SEMPRE,
        { id: 'vaso', x: VASO.x, z: VASO.z, raio: 1.6, acao: 'Olhar o vaso', fala: this.daCasa.regou ? 'O vaso da janela. A terra ainda está úmida.' : 'O vaso da janela. A terra rachou de tão seca.' },
        { id: 'abajur', x: ABAJUR.x, z: ABAJUR.z, raio: 1.5, acao: 'Olhar o abajur', fala: this.daCasa.apagou ? 'O abajur está apagado. Ainda está morno.' : 'O abajur ficou aceso. Daqui, a luz dele chega até a cama.' },
        { id: 'voltaAoQuarto', x: PORTA_DO_QUARTO.x, z: PORTA_DO_QUARTO.z, raio: 1.5, acao: 'Voltar ao quarto', fala: '' },
        { id: 'daRua', x: PORTA_DE_ENTRADA.x, z: PORTA_DE_ENTRADA.z, raio: 1.3, acao: 'Abrir a porta da rua', fala: 'O cordão não vai. Hoje, alguma coisa ficou em casa.' },
      ];
      case 'sonho': return SONHANDO;
      case 'final': return this.ultimaManha;
      // da quinta noite em diante, o papel fica na parede ao lado; a da cama também vale
      case 'manha': return this.capitulo >= 5 ? [{ ...MANHA[0]!, x: -3.1, z: 0.35, raio: 2.4 }, { ...MANHA[0]!, raio: 2.6 }, ...this.manhaNova] : this.concluiu && this.capitulo === 3 ? [...MANHA, { id: 'telefone', x: -0.55, z: -2.3, raio: 1.1, acao: 'Ligar de volta', fala: 'Chama uma vez. "Oi. Eu ia ligar para você."' }] : MANHA;
      case 'astral': return this.numero === 1 ? [] : this.capitulo >= 7 ? [...NO_QUARTO, { id: 'paredeDoQuarto', x: -3.1, z: 0.35, raio: 1.7, acao: 'Atravessar a parede', fala: '' }] : b?.ativo && !b.partes.has('macaco') && !b.lembrancas.has('macaco') ? [...NO_QUARTO, MACACO] : NO_QUARTO;
      case 'rua': {
        const casa = b?.ativo ? { ...NA_RUA[0]!, acao: 'Entrar em casa' } : NA_RUA[0]!;
        if (!b?.ativo) return [casa];
        const lembraveis = LEMBRAVEIS.filter((l) => !b.inteiro && !(l.origem && (b.partes.has(l.origem) || b.lembrancas.has(l.origem))));
        return [casa, ...lembraveis, ...(b.inteiro ? [ATENDER] : [])];
      }
      default: return [];
    }
  }
  /** O que mudou de dia, por causa da noite (D-79). */
  private get manhaNova(): readonly Interacao[] {
    const n = this.despertos.length, janela = n ? ['O vizinho do violão deixou a janela aberta. Dá para ouvir.', 'Alguém passa correndo, de tênis sujos. Acena.', 'Na janela em frente, há uma fotografia de pé.'][Math.min(n, 3) - 1]! : 'A rua de sempre. As mesmas luzes acesas, de manhã.';
    return [{ id: 'janela', x: 0.9, z: -2.6, raio: 1.05, acao: 'Olhar pela janela', fala: janela }, { id: 'computador', x: 2.4, z: -2.1, raio: 1.25, acao: 'Olhar o computador', fala: this.folga ? 'Nenhuma mensagem é para hoje.' : 'Onze mensagens. A primeira pode esperar.' }];
  }
  /** Uma atitude aparece no quarto quando foi frequente, ou quando foi a última escolha. */
  forte(k: Escolha): boolean { return this.escolha === k || this.atitudes[k] >= 0.5; }
  /** A cena final (D-46): a mesma para todos. O que há nela vem das quatro atitudes, sem comentário. */
  private get ultimaManha(): readonly Interacao[] {
    const f = (k: Escolha) => this.forte(k), n = this.despertos.length;
    return [
      ...(this.desenho < 1 ? [{ ...MANHA[0]!, x: -3.1, z: 0.35, raio: 2.2 }] : []),
      { id: 'planta', x: 2.85, z: -0.75, raio: 1.4, acao: 'Olhar a planta', fala: f('cuidar') ? 'Três folhas novas. A terra está úmida.' : 'A terra está seca. O broto ainda está lá.' },
      { id: 'telefone', x: -0.55, z: -2.3, raio: 1.3, acao: f('reparar') ? 'Atender' : 'Olhar o telefone', fala: f('reparar') ? '"Já estou aqui na porta. Trouxe pão."' : 'Três chamadas não atendidas. O número é o mesmo.' },
      { id: 'computador', x: 2.4, z: -2.1, raio: 1.25, acao: 'Olhar o computador', fala: f('parar') ? 'Desligado. O relógio da cabeceira anda.' : 'A mensagem das 18h02 continua aberta. O relógio da cabeceira também parou nela.' },
      { id: 'janela', x: 0.9, z: -2.6, raio: 1.05, acao: 'Olhar pela janela', fala: n ? `${f('tentar') ? 'A janela está aberta. ' : ''}${['Alguém toca violão, do outro lado da rua.', 'Alguém toca violão. Outra pessoa passa correndo, e acena.', 'Violão, passos na calçada, e uma fotografia de pé na janela em frente.'][Math.min(n, 3) - 1]}` : f('tentar') ? 'A janela está aberta. Venta, e o cachorro do vizinho late para uma andorinha.' : 'A janela está fechada. Do outro lado do vidro, uma andorinha.' },
      f('tentar') ? { id: 'mala', x: 0.62, z: 2.95, raio: 1.2, acao: 'Olhar a mala', fala: 'A mala está perto da porta. Sem etiqueta.' } : { id: 'mala', x: -2.5, z: 2.3, raio: 1.4, acao: 'Olhar em cima do armário', fala: 'A mala continua em cima do armário. Dá para alcançar.' },
      { id: 'sair', x: PORTA.x, z: 3.35, raio: 1.3, acao: f('tentar') ? 'Sair' : 'Abrir a porta e sair', fala: '' },
    ];
  }
  private ultimo: Corpo = novoCorpo({ x: 0, z: 0 });
  alvo(p: Ponto & { y?: number }, giro: number): Interacao | undefined {
    if (!this.controla) return undefined;
    Object.assign(this.ultimo, p);
    const lista = this.opcoes;
    let melhor: Interacao | undefined;
    let nota = 0.35;
    for (const i of lista) {
      const d = Math.hypot(i.x - p.x, i.z - p.z);
      if (d > i.raio || Math.abs((p.y ?? 0) - (i.y ?? 0)) > 1) continue;
      const frente = d < 0.3 ? 1 : (-(i.x - p.x) * Math.sin(giro) - (i.z - p.z) * Math.cos(giro)) / d;
      if (frente > nota) { nota = frente; melhor = i; }
    }
    return melhor;
  }
  usar(i: Interacao, corpo: Corpo = this.ultimo): void {
    if (this.fase === 'plano') { if (i.id === 'acordar') this.acordar('volta'); else this.plano!.usar(i, corpo); return; }
    this.vistos.add(i.id);
    if (i.fala) this.dizer(i.fala);
    if (i.id === 'cama') { this.fala = ''; this.ir('deitando'); }
    if (i.id === 'camaDoSonho') this.ir('lucidez');
    if (i.id === 'parede') { this.desenhando = true; this.pronto = 0; if (this.fase === 'final') this.fala = ''; }
    if (this.fase === 'final') { if (i.id === 'sair') { this.fala = ''; this.ir('partida'); } return; }
    if (['trabalho', 'sabado', 'entrada', 'chegada'].includes(this.fase)) this.marca++;
    if (this.fase === 'trabalho') { this.trabalho = DO_TRABALHO[i.id]!; this.dizer(i.fala, 4); this.ir('saindo'); return; }
    if (this.fase === 'chegada' && this.numero >= 3 && GESTOS.some((g) => g.id === i.id)) this.gesto = i.id as Gesto;
    if (this.fase === 'sabado') {
      if (i.id === 'vaso') this.daCasa.regou = true;
      if (NO_SABADO.some((o) => o.id === i.id)) { this.sabado = i.id as Sabado; if (this.sabado === 'trabalhar') { this.trabalho = 'ficar'; this.gesto = 'computador'; } this.dizer(i.fala, 5); this.ir('passeio'); }
      return;
    }
    if (this.capitulo >= 5 && (i.id === 'porta' || i.id === 'paredeDoQuarto')) { this.fala = ''; this.ir('atravessa'); return; }
    if (this.fase === 'entrada') {
      if (i.id === 'vaso' && !this.gesto && !this.daCasa.regou) { this.gesto = 'planta'; this.daCasa.regou = true; }
      if (i.id === 'abajur') this.daCasa.apagou = true;
      if (i.id === 'entraNoQuarto') { this.fala = ''; this.ir('chegada'); }
      return;
    }
    if (i.id === 'paraASala') { this.fala = ''; this.ir('entrada'); return; }
    if (i.id === 'voltaAoQuarto') { this.ir('astral'); return; }
    if (i.id === 'repouso') { this.fala = ''; this.folego = Math.min(0.3, this.casa!.sono); this.ir('repouso'); return; }
    if (i.id === 'porta' && this.capitulo === 4) { this.saiu = true; this.ir('casa'); return; }
    if (i.id === 'porta') { this.abrirRua(); this.saiu = true; this.ir('rua'); }
    if (i.origem) this.rua!.lembrar(i.origem);
    if (i.id === 'casa' && this.rua!.bicho.ativo) this.ir('astral'); else if (i.id === 'corpo' || i.id === 'casa') this.acordar('volta');
    if (i.id === 'cabine') { this.fala = ''; this.ir('ligacao'); }
  }

  private abrirRua(): void { this.rua ??= new Rua(this.seres, this.vistos, { trabalho: this.trabalho, gesto: this.gesto, habito: this.habito, partes: this.partes, flutua: false }); }
  private abrirCasa(): void { this.casa ??= new Casa(this.daCasa, { trabalho: this.trabalho, gesto: this.gesto, habito: this.habito, partes: [], flutua: true }, this.vistos); }
  private guardarCasa(casa: Casa): void {
    const antes = this.daCasa;
    this.daCasa = casa.guardar();
    if (casa.ourico.entendido && (antes.ourico ?? 0) < 1) this.novos.push('ourico');
    if (casa.tartaruga.partes.size === 3 && (antes.partes?.length ?? 0) < 3) this.novos.push('tartaruga');
    if (casa.obstinado.visto === 1 && !this.viuObstinado) { this.novos.push('obstinado'); this.viuObstinado = true; }
    if (casa.obstinado.tempo > 0) this.habito = casa.obstinado.habito;
  }
  private abrirPlano(): Plano {
    if (this.plano) return this.plano;
    this.plano = criarPlano(this.capitulo, { dia: { trabalho: this.trabalho, gesto: this.gesto, habito: this.habito, partes: [], flutua: true }, sabado: this.sabado, seres: [...(this.meio?.seres ?? []), ...(this.capitulo >= 8 ? this.conhecidos : [])], partes: this.meio?.partes ?? [], vistos: this.vistos, atitudes: this.atitudes }, this.despertos);
    this.plano.retomar(this.meio?.metades);
    return this.plano;
  }
  private guardarPlano(p: Plano): void {
    const g = p.guardar();
    const entendidos = g.seres.filter((s) => !this.conhecidos.includes(s));
    this.conhecidos.push(...entendidos);
    this.meio = { capitulo: this.capitulo, ...g, metades: p.metades };
    // cada ser entendido vira um desenho, mesmo quando a noite acaba antes do fim
    for (const id of this.capitulo === 6 ? ['peixe', 'girafa'] as const : this.capitulo === 7 ? ['coruja', 'baleia'] as const : []) if (entendidos.includes(id)) this.novos.push(id);
    const novos = (p as Plano & { despertos?: ReadonlyMap<string, number> }).despertos;
    const acordou = [...(novos?.keys() ?? [])].filter((v) => !this.despertos.includes(v));
    this.despertos.push(...acordou);
    if (this.concluiu && this.capitulo === ULTIMA) { this.escolha = (p as unknown as UltimaNoite).escolha; this.contar(true, false); if (this.escolha) this.atitudes[this.escolha] = Math.min(1, this.atitudes[this.escolha] + 0.3); return; }
    if (this.concluiu) {
      const dela = this.capitulo === 5 ? p.seres[0]!.id as DesenhoNovo : ({ 6: 'polvo', 7: 'coruja', 8: 'andorinha', 9: 'espelho' } as const)[this.capitulo as 6 | 7 | 8 | 9];
      if (!this.novos.includes(dela) && !(this.capitulo === 7 && this.novos.length)) this.novos.push(dela);
      if (this.capitulo === 6 || this.capitulo === 8) this.conhecidos.push(this.capitulo === 6 ? 'polvo' : 'andorinha');
    }
    if (p.obstinado.visto === 1 && !this.viuObstinado) { this.novos.push('obstinado'); this.viuObstinado = true; }
    if (p.obstinado.tempo > 0) this.habito = p.obstinado.habito; else if (this.sabado && this.sabado !== 'trabalhar') this.habito = 0;
    this.contar(entendidos.length > 0, acordou.length > 0);
  }
  /** As quatro atitudes (D-68): o que se fez hoje pesa mais do que o de antes (D-69). */
  private contar(entendeu: boolean, despertou: boolean): void {
    const { trabalho: t, gesto: g, sabado: s } = this, hoje: Atitudes = {
      cuidar: s === 'descansar' || g === 'planta' || g === 'bolsa' ? 1 : g === 'computador' ? 0 : this.daCasa.regou ? 0.6 : 0.3,
      reparar: despertou || g === 'telefone' || s === 'ver' || t === 'ajudar' ? 1 : entendeu ? 0.7 : 0.1,
      parar: s === 'trabalhar' || t === 'ficar' ? 0 : t === 'ajudar' ? 0.6 : 1,
      tentar: s === 'sair' ? 1 : this.concluiu ? 0.8 : 0.2,
    };
    for (const k of Object.keys(hoje) as (keyof Atitudes)[]) this.atitudes[k] = this.atitudes[k] * 0.62 + hoje[k] * 0.38;
  }
  private acordar(como: 'volta' | 'puxado'): void {
    if (this.plano) this.guardarPlano(this.plano); else if (this.capitulo < 5) this.contar(true, false);
    if (this.casa) this.guardarCasa(this.casa);
    if (this.rua) {
      const agora = this.rua.guardar();
      this.novos = this.rua.seres.filter((s) => s.entendido && (this.seres[s.id] ?? 0) < 1).map((s) => s.id);
      this.seres = agora;
      const { bicho, obstinado } = this.rua;
      if (bicho.inteiro && this.partes.length < 3) this.novos.push('bicho');
      if (obstinado.visto === 1 && !this.viuObstinado) { this.novos.push('obstinado'); this.viuObstinado = true; }
      this.partes = [...bicho.partes];
      if (obstinado.tempo > 0) this.habito = obstinado.habito;
    }
    this.onde = this.fase === 'plano' ? 'plano' : this.fase === 'casa' ? 'casa' : this.fase === 'rua' || this.fase === 'ligacao' ? 'rua' : 'quarto';
    this.fala = '';
    this.ir(como);
  }

  /** O papel de quem acorda sem ter entendido nada novo: o ser desta noite, pela metade. */
  get rascunho(): DesenhoNovo | 'bicho' | 'tartaruga' | 'vulto' {
    const c = this.capitulo;
    if (c === 5) return ({ descansar: 'urso', sair: 'pato', ver: 'raposa', trabalhar: 'corvo' } as const)[this.sabado ?? 'descansar'];
    return ({ 3: 'bicho', 4: 'tartaruga', 6: 'polvo', 7: 'coruja', 8: 'andorinha', 9: 'espelho' } as const)[c as 3] ?? 'vulto';
  }
  /** O cansaço não deixa sair: induzir pede descanso (D-72). */
  get cansado(): boolean { return this.trabalho === 'ficar' || this.gesto === 'computador'; }
  /** O dia em curso, para quem fecha o jogo antes de dormir. */
  get agora(): Progresso { return { ...this.resto, noite: this.numero, seres: this.seres, casa: this.daCasa, hoje: { trabalho: this.trabalho, gesto: this.gesto, sabado: this.sabado, vistos: [...this.vistos] } }; }
  get progresso(): Progresso { if (this.capitulo === ULTIMA && this.concluiu) return { ...this.resto, noite: this.numero, seres: this.seres, partes: this.partes, viuObstinado: this.viuObstinado, atendeu: true, casa: this.daCasa, feitas: ULTIMA, atitudes: this.atitudes, conhecidos: this.conhecidos, despertos: this.despertos, data: this.data, escolha: this.escolha, terminou: true, hoje: undefined, meio: undefined }; return { data: this.data, noite: this.numero + 1, seres: this.seres, partes: this.partes, habito: this.habito, viuObstinado: this.viuObstinado, atendeu: this.capitulo >= 4 || (this.capitulo === 3 && this.concluiu), casa: this.daCasa, feitas: this.concluiu && this.capitulo >= 4 ? this.capitulo : this.capitulo > 4 ? this.capitulo - 1 : undefined, atitudes: this.atitudes, conhecidos: this.conhecidos, despertos: this.despertos, meio: this.concluiu ? undefined : this.meio }; }
  /** Sabe flutuar, e está onde isso serve. */
  get flutua(): boolean { return this.fase === 'rua' ? !!this.rua?.flutua : this.fase === 'plano' ? this.plano!.flutua && !this.voa : this.fase === 'casa'; }
  get voa(): boolean { return this.fase === 'plano' && this.plano!.voa; }

  /** O desenho se faz, a frase fica quatro segundos, e a noite termina: nada mais pode segurá-la. */
  private riscar(dt: number): void {
    this.desenho = Math.min(1, this.desenho + dt / DURACAO.desenho);
    if (this.desenho < 1) return;
    if (!this.pronto) this.dizer(this.fase === 'final' ? 'O primeiro desenho era você, visto de cima. Este está de pé.' : this.frase, 4);
    this.pronto += dt;
    if (this.pronto < 4) return;
    this.desenhando = false;
    this.fala = '';
    if (this.fase === 'manha') this.ir('fim');
  }

  avancar(dt: number, vendoOCorpo: boolean, olhar?: Olhar): void {
    this.relogio += dt;
    const antes = this.tempo;
    this.tempo += dt;
    const passou = (t: number) => antes < t && this.tempo >= t;
    if (this.relogio > this.falaAte) this.fala = '';
    switch (this.fase) {
      case 'dias':
        if (this.tempo >= 2.6 + this.passaram.length * 0.9) this.amanhecer();
        break;
      case 'induzir': {
        // a respiração leva para fora: segurar enquanto a luz cresce, soltar enquanto ela diminui
        this.medo = 0;
        if (this.cansado) {
          if (passou(2)) this.dizer('A luz mal cresce. O corpo pesa.', 4);
          if (passou(7)) this.dizer('Hoje, ele só quer dormir.', 4.5);
          if (this.tempo >= DURACAO.cansado) { this.comum = true; this.contar(false, false); this.fala = ''; this.ir('fim'); }
          break;
        }
        if (passou(0.6)) this.dizer('Ninguém puxa. Ninguém chama. Só a respiração.', 5);
        const onda = Math.sin((this.tempo / FOLEGO) * Math.PI * 2), certo = Math.abs(onda) < 0.35 || !!olhar?.observando === onda > 0, meio = this.saida < 0.5;
        if (this.tempo > 1.5) this.saida = Math.min(1, Math.max(0, this.saida + (certo ? dt / 20 : -dt / 45)));
        if (meio && this.saida >= 0.5) this.dizer('O colchão já não encosta em você.', 4);
        if (this.saida === 1) { this.fala = ''; this.ir('astral'); }
        break;
      }
      case 'partida':
        if (this.tempo >= DURACAO.partida) this.ir('fim');
        break;
      case 'final':
        if (passou(1.5)) this.dizer(`${nomeDoDia(this.data + 1)}, ${this.forte('parar') ? '7h10. O relógio anda.' : 'de manhã. O relógio marca 18h02.'}`, 5);
        if (passou(9)) this.dizer(this.forte('reparar') ? 'O telefone toca.' : 'O quarto está quieto.', 4);
        if (this.desenhando) this.riscar(dt);
        break;
      case 'chegada':
        if (passou(40)) this.dizer('O corpo pesa. A cama está logo ali.');
        break;
      case 'saindo':
        if (this.tempo >= DURACAO.saindo) { this.ir(this.capitulo === 4 ? 'entrada' : 'chegada'); this.dizer(`Em casa, ${CHEGADA[this.trabalho!].replace(':', 'h')}. Dá tempo de uma coisa antes de dormir.`, 6); }
        break;
      case 'passeio':
        if (this.tempo >= DURACAO.passeio) { this.ir('chegada'); this.dizer(`${nomeDoDia(this.data)}, 22h15.`, 5); }
        break;
      case 'atravessa':
        if (this.tempo >= DURACAO.atravessa) { this.abrirPlano(); this.ir('plano'); }
        break;
      case 'plano': {
        const plano = this.plano!;
        if (olhar) plano.avancar(dt, olhar);
        this.medo = plano.medo;
        if (plano.fala) { this.dizer(plano.fala, 5.5); plano.fala = ''; }
        if (plano.terminou) { this.concluiu = true; this.acordar('volta'); } else if (plano.medo >= 1) { this.acordar('puxado'); this.medo = 1; }
        break;
      }
      case 'ligacao':
        if (passou(1)) this.dizer(this.gesto === 'telefone' ? '"Que bom que você ligou hoje."' : '"Oi. Só queria saber como você está."', 4);
        if (passou(6)) this.dizer('Lá embaixo, a rua inteira está acesa.', 3.4);
        if (passou(10)) this.dizer('De quem mais você passou direto?', 4.6);
        if (this.tempo >= DURACAO.ligacao) { this.concluiu = true; this.acordar('volta'); }
        break;
      case 'deitando':
        if (this.tempo >= DURACAO.deitando) this.ir(this.numero === 1 ? 'sonho' : this.capitulo === ULTIMA ? 'induzir' : 'astral');
        break;
      case 'lucidez':
        if (passou(2.4)) this.dizer('Você está sonhando. E agora sabe disso.', 3.4);
        if (this.tempo >= DURACAO.lucidez) this.ir('astral');
        break;
      case 'astral':
        if (this.numero > 1) {
          this.medo = 0.08;
          if (this.capitulo >= 5) {
            if (passou(1.5)) this.dizer(this.capitulo === ULTIMA ? 'Fora do corpo. Desta vez, foi você que saiu.' : 'Fora do corpo, mais uma vez.');
            if (passou(6)) this.dizer(ANTES_DE_SAIR[this.capitulo]!, 6);
            break;
          }
          if (this.capitulo === 4) {
            this.abrirCasa();
            if (this.saiu) break;
            if (passou(1.5)) this.dizer('Fora do corpo, mais uma vez.');
            if (passou(8)) this.dizer('Do outro lado da porta, alguma coisa anda pela casa. Bem devagar.');
            break;
          }
          this.abrirRua();
          if (this.rua!.fala) { this.dizer(this.rua!.fala, 6); this.rua!.fala = ''; }
          if (this.saiu) break;
          if (passou(1.5)) this.dizer(this.numero === 2 ? 'Aconteceu de novo. Desta vez, o corpo na cama não assusta.' : 'Fora do corpo, mais uma vez.');
          if (passou(8)) this.dizer('A porta do quarto está entreaberta.');
          break;
        }
        if (passou(2)) this.dizer('Você está de pé. Não se lembra de ter levantado.');
        if (passou(14)) this.dizer('Há alguma coisa presa às suas costas.');
        if (passou(CHAMA)) this.dizer('Ela puxa, de leve, na direção da cama.');
        this.viu = vendoOCorpo && this.tempo > 3 ? this.viu + dt : Math.max(0, this.viu - dt);
        this.medo = Math.max(0.15 + Math.min(0.2, this.tempo / 150), Math.min(1, this.viu / PARA_ASSUSTAR));
        if (this.viu >= PARA_ASSUSTAR) { this.medo = 1; this.dizer('É você.', 2.2); this.ir('susto'); }
        break;
      case 'susto':
        if (this.tempo >= DURACAO.susto) { this.medo = 0; this.ir('manha'); }
        break;
      case 'rua': {
        const rua = this.rua!;
        if (olhar) rua.avancar(dt, olhar);
        this.medo = rua.medo;
        if (rua.fala) { this.dizer(rua.fala, 5.5); rua.fala = ''; }
        if (passou(1.5) && this.numero === 2) this.dizer('A rua de casa, sem cor. Há vultos nela.');
        if (rua.medo >= 1) { this.acordar('puxado'); this.medo = 1; } else if (rua.terminou) this.acordar('volta');
        break;
      }
      case 'casa': {
        const casa = this.casa!;
        if (olhar) casa.avancar(dt, olhar);
        this.medo = casa.medo;
        if (casa.fala) { this.dizer(casa.fala, 5.5); casa.fala = ''; }
        if (passou(1.5) && casa.tempo < 3) this.dizer('A sua casa. No escuro, parece de outra pessoa.');
        if (casa.medo >= 1) { this.acordar('puxado'); this.medo = 1; } else if (casa.sono <= 0) { this.acordar('volta'); this.dizer('O sono acabou antes de você.', 3); }
        break;
      }
      case 'repouso': {
        // respirar com ela: parado e atento, o sono volta (D-14, D-70)
        this.medo = 0;
        const calmo = !!olhar && olhar.observando && olhar.rapidez < 0.25;
        if (passou(1.8)) this.dizer('Ela se deita ao lado da cama. A luz dela acende e apaga, no ritmo do corpo que dorme.', 6);
        if (this.respirou) {
          this.respirou += dt;
          if (this.respirou > 5.5 && this.respirou - dt <= 5.5) this.dizer('Do que você cuida?', 5);
          if (this.respirou > DURACAO.repouso + 2) { this.concluiu = true; this.acordar('volta'); }
          break;
        }
        if (this.tempo < 3) break;
        const metade = this.folego < 0.65;
        this.folego = calmo ? Math.min(1, this.folego + dt * 0.075) : Math.max(0.12, this.folego - dt * 0.012);
        if (metade && this.folego >= 0.65) this.dizer('A noite ficou mais funda.', 4);
        if (this.folego === 1) { this.respirou = 0.001; this.dizer('Agora você sabe ficar.', 4.5); }
        break;
      }
      case 'puxado':
      case 'volta':
        if (this.tempo >= DURACAO[this.fase]) { this.medo = 0; this.rua = undefined; this.casa = undefined; this.plano = undefined; this.ir(this.capitulo === ULTIMA && this.concluiu ? 'final' : 'manha'); }
        break;
      case 'manha':
        if (passou(1.5)) this.dizer(`${nomeDoDia(this.data + 1)}, ${this.folga ? '8h10' : '6h30'}.`, 4);
        if (passou(7) && !this.desenhando) this.dizer('Alguma coisa ficou na memória. Antes que suma, dá para desenhar na parede.', 6);
        if (this.desenhando) this.riscar(dt);
        break;
      case 'fim':
    }
  }
}

/** O olhar da câmera alcança a cabeça de quem dorme? */
export function vendoOCorpo(o: { x: number; y: number; z: number }, giro: number, inclinacao: number): boolean {
  const dx = CABECA.x - o.x, dy = CABECA.y - o.y, dz = CABECA.z - o.z;
  const d = Math.hypot(dx, dy, dz);
  const c = Math.cos(inclinacao);
  return d > 0 && (-Math.sin(giro) * c * dx + Math.sin(inclinacao) * dy - Math.cos(giro) * c * dz) / d > 0.9;
}
/** O giro que aponta de um lugar a outro. */
export const giroPara = (de: Ponto, para: Ponto): number => Math.atan2(de.x - para.x, de.z - para.z);
