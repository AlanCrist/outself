import type { Ponto } from './geometria';
import { CABECA, CABINE, COLEGA, ELEVADOR, MESAS_DO_ESCRITORIO, PORTA, PORTA_DA_RUA, SONHO } from './lugares';
import { Rua, type NomeDoSer, type Olhar } from './rua';
import { LEMBRAVEIS, type Gesto, type Origem, type Trabalho } from './terceira';

export type Fase = 'trabalho' | 'saindo' | 'ligacao' | 'chegada' | 'deitando' | 'sonho' | 'lucidez' | 'astral' | 'susto' | 'rua' | 'puxado' | 'volta' | 'manha' | 'fim';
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
const NA_RUA: readonly Interacao[] = [{ id: 'casa', x: PORTA_DA_RUA.x, z: PORTA_DA_RUA.z + 0.4, raio: 1.7, acao: 'Voltar ao corpo e acordar', fala: '' }];
const SONHANDO: readonly Interacao[] = [
  { id: 'camaDoSonho', x: SONHO.cama.x, z: SONHO.cama.z + 0.8, raio: 1.7, acao: 'Tocar na cama', fala: 'Esta é a sua cama. Ela não deveria estar aqui.' },
];
const MANHA: readonly Interacao[] = [
  { id: 'parede', x: -1.35, z: -2.6, raio: 2.3, acao: 'Desenhar o que lembra', fala: '' },
  { id: 'janela', x: 0.9, z: -2.6, raio: 1.05, acao: 'Olhar pela janela', fala: 'A rua de sempre. O portão do vizinho está vazio.' },
  { id: 'computador', x: 2.4, z: -2.1, raio: 1.25, acao: 'Olhar o computador', fala: 'Onze mensagens não lidas.' },
];

export const DURACAO = { deitando: 5, lucidez: 5.5, susto: 4.4, desenho: 5, puxado: 3.2, volta: 2.6, saindo: 4.2, ligacao: 15 };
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
}
/** Só noites depois do trabalho: as outras são puladas (D-20). */
const DIAS = ['Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado'];
const dia = (noite: number) => (noite + 2) % 5;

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
  novos: (NomeDoSer | 'bicho' | 'obstinado')[] = [];
  trabalho?: Trabalho;
  gesto?: Gesto;
  partes: Origem[];
  habito: number;
  viuObstinado: boolean;
  /** Atendeu a ligação no alto da rua: o fim do protótipo. */
  concluiu = false;
  private onde: 'quarto' | 'rua' = 'quarto';
  private saiu = false;

  constructor(readonly numero = 1, seres: Progresso['seres'] = {}, resto: Partial<Progresso> = {}) {
    this.seres = { ...seres };
    this.partes = [...(resto.partes ?? [])];
    // as duas primeiras noites já terminaram tarde: o hábito existe
    this.habito = resto.habito ?? 1;
    this.viuObstinado = !!resto.viuObstinado;
    if (numero >= 3) { this.fase = 'trabalho'; this.dizer(`${DIAS[dia(numero)]}, 18h02. A mesma mensagem na tela: "Consegue ver isso ainda hoje?"`, 7); return; }
    this.dizer(numero === 1 ? 'Quinta-feira, 23h47.' : `${DIAS[dia(numero)]}, 22h15.`, 5);
  }

  get controla(): boolean { return !this.desenhando && (['trabalho', 'chegada', 'sonho', 'astral', 'rua', 'manha'] as Fase[]).includes(this.fase); }
  get lugar(): 'quarto' | 'sonho' | 'rua' | 'escritorio' { return this.fase === 'trabalho' || this.fase === 'saindo' ? 'escritorio' : ['rua', 'puxado', 'ligacao'].includes(this.fase) || (this.fase === 'volta' && this.onde === 'rua') ? 'rua' : this.fase === 'sonho' || this.fase === 'lucidez' ? 'sonho' : 'quarto'; }
  /** De 0 a 1: quanto o cordão chama o olhar para o corpo. */
  get chamado(): number { return this.fase === 'astral' && this.numero === 1 ? Math.min(1, Math.max(0, (this.tempo - CHAMA) / 6)) : 0; }

  dizer(texto: string, segundos = 4.5): void { this.fala = texto; this.falaAte = this.relogio + segundos; }
  /** O que se diz diante do desenho pronto. */
  private get frase(): string { return this.concluiu ? 'Desta vez, não parece que foi só um sonho.' : this.numero === 1 ? 'Foi só um sonho. Deve ter sido.' : this.novos.length ? 'Agora eles têm forma.' : Object.values(this.seres).filter((v) => v === 1).length === 4 ? 'O bicho do guarda-chuva ainda anda por lá.' : 'Um vulto. Ainda não dá para dizer o que era.'; }
  private ir(fase: Fase): void { this.fase = fase; this.tempo = 0; }

  /** O que está ao alcance e à frente do olhar. */
  private get opcoes(): readonly Interacao[] {
    const b = this.rua?.bicho;
    switch (this.fase) {
      case 'trabalho': return NO_TRABALHO;
      case 'chegada': return this.numero === 1 ? NOITE : this.numero === 2 ? NOITE_2 : this.gesto ? NOITE_3 : [...NOITE_3, ...GESTOS];
      case 'sonho': return SONHANDO;
      case 'manha': return this.concluiu ? [...MANHA, { id: 'telefone', x: -0.55, z: -2.3, raio: 1.1, acao: 'Ligar de volta', fala: 'Chama uma vez. "Oi. Eu ia ligar para você."' }] : MANHA;
      case 'astral': return this.numero === 1 ? [] : b?.ativo && !b.partes.has('macaco') && !b.lembrancas.has('macaco') ? [...NO_QUARTO, MACACO] : NO_QUARTO;
      case 'rua': {
        const casa = b?.ativo ? { ...NA_RUA[0]!, acao: 'Entrar em casa' } : NA_RUA[0]!;
        if (!b?.ativo) return [casa];
        const lembraveis = LEMBRAVEIS.filter((l) => !b.inteiro && !(l.origem && (b.partes.has(l.origem) || b.lembrancas.has(l.origem))));
        return [casa, ...lembraveis, ...(b.inteiro ? [ATENDER] : [])];
      }
      default: return [];
    }
  }
  alvo(p: Ponto & { y?: number }, giro: number): Interacao | undefined {
    if (!this.controla) return undefined;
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
  usar(i: Interacao): void {
    this.vistos.add(i.id);
    if (i.fala) this.dizer(i.fala);
    if (i.id === 'cama') { this.fala = ''; this.ir('deitando'); }
    if (i.id === 'camaDoSonho') this.ir('lucidez');
    if (i.id === 'parede') this.desenhando = true;
    if (this.fase === 'trabalho') { this.trabalho = DO_TRABALHO[i.id]!; this.dizer(i.fala, 4); this.ir('saindo'); return; }
    if (this.fase === 'chegada' && this.numero >= 3 && GESTOS.some((g) => g.id === i.id)) this.gesto = i.id as Gesto;
    if (i.id === 'porta') { this.abrirRua(); this.saiu = true; this.ir('rua'); }
    if (i.origem) this.rua!.lembrar(i.origem);
    if (i.id === 'casa' && this.rua!.bicho.ativo) this.ir('astral'); else if (i.id === 'corpo' || i.id === 'casa') this.acordar('volta');
    if (i.id === 'cabine') { this.fala = ''; this.ir('ligacao'); }
  }

  private abrirRua(): void { this.rua ??= new Rua(this.seres, this.vistos, { trabalho: this.trabalho, gesto: this.gesto, habito: this.habito, partes: this.partes, flutua: false }); }
  private acordar(como: 'volta' | 'puxado'): void {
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
    this.onde = this.fase === 'rua' || this.fase === 'ligacao' ? 'rua' : 'quarto';
    this.fala = '';
    this.ir(como);
  }

  get progresso(): Progresso { return { noite: this.numero + 1, seres: this.seres, partes: this.partes, habito: this.habito, viuObstinado: this.viuObstinado }; }

  avancar(dt: number, vendoOCorpo: boolean, olhar?: Olhar): void {
    this.relogio += dt;
    const antes = this.tempo;
    this.tempo += dt;
    const passou = (t: number) => antes < t && this.tempo >= t;
    if (this.relogio > this.falaAte) this.fala = '';
    switch (this.fase) {
      case 'chegada':
        if (passou(40)) this.dizer('O corpo pesa. A cama está logo ali.');
        break;
      case 'saindo':
        if (this.tempo >= DURACAO.saindo) { this.ir('chegada'); this.dizer(`Em casa, ${CHEGADA[this.trabalho!].replace(':', 'h')}. Dá tempo de uma coisa antes de dormir.`, 6); }
        break;
      case 'ligacao':
        if (passou(1)) this.dizer(this.gesto === 'telefone' ? '"Que bom que você ligou hoje."' : '"Oi. Só queria saber como você está."', 4);
        if (passou(6)) this.dizer('Lá embaixo, a rua inteira está acesa.', 3.4);
        if (passou(10)) this.dizer('De quem mais você passou direto?', 4.6);
        if (this.tempo >= DURACAO.ligacao) { this.concluiu = true; this.acordar('volta'); }
        break;
      case 'deitando':
        if (this.tempo >= DURACAO.deitando) this.ir(this.numero === 1 ? 'sonho' : 'astral');
        break;
      case 'lucidez':
        if (passou(2.4)) this.dizer('Você está sonhando. E agora sabe disso.', 3.4);
        if (this.tempo >= DURACAO.lucidez) this.ir('astral');
        break;
      case 'astral':
        if (this.numero > 1) {
          this.medo = 0.08;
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
      case 'puxado':
      case 'volta':
        if (this.tempo >= DURACAO[this.fase]) { this.medo = 0; this.rua = undefined; this.ir('manha'); }
        break;
      case 'manha':
        if (passou(1.5)) this.dizer(this.numero === 1 ? 'Sexta-feira, 6h30.' : `${DIAS[dia(this.numero) + 1]}, ${dia(this.numero) === 4 ? '8h10' : '6h30'}.`, 4);
        if (passou(7) && !this.desenhando) this.dizer('Alguma coisa ficou na memória. Antes que suma, dá para desenhar na parede ao lado da cama.', 6);
        if (this.desenhando) {
          this.desenho = Math.min(1, this.desenho + dt / DURACAO.desenho);
          if (this.desenho === 1 && this.fala === '') this.ir('fim');
          else if (this.desenho === 1 && this.fala !== this.frase) this.dizer(this.frase, 4);
        }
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
