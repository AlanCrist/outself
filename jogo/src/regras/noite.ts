import type { Ponto } from './geometria';
import { CABECA, SONHO } from './lugares';

export type Fase = 'chegada' | 'deitando' | 'sonho' | 'lucidez' | 'astral' | 'susto' | 'manha' | 'fim';
export type Alvo = 'computador' | 'janela' | 'gancho' | 'cama' | 'camaDoSonho' | 'parede';

interface Interacao extends Ponto { id: Alvo; raio: number; acao: string; fala: string }
/** Só fatos, sem opinião: quem sente é o jogador (D-26). Os três primeiros são as origens do primeiro ser importante (D-48). */
const NOITE: readonly Interacao[] = [
  { id: 'computador', x: 2.4, z: -2.1, raio: 1.25, acao: 'Olhar o computador', fala: 'O computador do trabalho. O macaco do adesivo continua sorrindo na borda da tela.' },
  { id: 'janela', x: 0.9, z: -2.6, raio: 1.25, acao: 'Olhar pela janela', fala: 'O cachorro do vizinho está sentado no portão, esperando.' },
  { id: 'gancho', x: 2.55, z: 3.35, raio: 1.25, acao: 'Olhar o gancho', fala: 'O gancho está vazio. O guarda-chuva ficou no ônibus.' },
  { id: 'cama', x: -1.7, z: -1.3, raio: 1.6, acao: 'Deitar', fala: '' },
];
const SONHANDO: readonly Interacao[] = [
  { id: 'camaDoSonho', x: SONHO.cama.x, z: SONHO.cama.z + 0.8, raio: 1.7, acao: 'Tocar na cama', fala: 'Esta é a sua cama. Ela não deveria estar aqui.' },
];
const MANHA: readonly Interacao[] = [
  { id: 'parede', x: -1.35, z: -2.6, raio: 2.3, acao: 'Desenhar o que lembra', fala: '' },
  { id: 'janela', x: 0.9, z: -2.6, raio: 1.05, acao: 'Olhar pela janela', fala: 'A rua de sempre. O portão do vizinho está vazio.' },
  { id: 'computador', x: 2.4, z: -2.1, raio: 1.25, acao: 'Olhar o computador', fala: 'Onze mensagens não lidas.' },
];

export const DURACAO = { deitando: 5, lucidez: 5.5, susto: 4.4, desenho: 5 };
const PARA_ASSUSTAR = 1.1;
/** Sem olhar para trás, o cordão passa a chamar. */
const CHAMA = 28;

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

  constructor() { this.dizer('Quinta-feira, 23h47.', 5); }

  get controla(): boolean { return !this.desenhando && (['chegada', 'sonho', 'astral', 'manha'] as Fase[]).includes(this.fase); }
  get lugar(): 'quarto' | 'sonho' { return this.fase === 'sonho' || this.fase === 'lucidez' ? 'sonho' : 'quarto'; }
  /** De 0 a 1: quanto o cordão chama o olhar para o corpo. */
  get chamado(): number { return this.fase === 'astral' ? Math.min(1, Math.max(0, (this.tempo - CHAMA) / 6)) : 0; }

  dizer(texto: string, segundos = 4.5): void { this.fala = texto; this.falaAte = this.relogio + segundos; }
  private ir(fase: Fase): void { this.fase = fase; this.tempo = 0; }

  /** O que está ao alcance e à frente do olhar. */
  alvo(p: Ponto, giro: number): Interacao | undefined {
    if (!this.controla) return undefined;
    const lista = this.fase === 'chegada' ? NOITE : this.fase === 'sonho' ? SONHANDO : this.fase === 'manha' ? MANHA : [];
    let melhor: Interacao | undefined;
    let nota = 0.35;
    for (const i of lista) {
      const d = Math.hypot(i.x - p.x, i.z - p.z);
      if (d > i.raio) continue;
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
  }

  avancar(dt: number, vendoOCorpo: boolean): void {
    this.relogio += dt;
    const antes = this.tempo;
    this.tempo += dt;
    const passou = (t: number) => antes < t && this.tempo >= t;
    if (this.relogio > this.falaAte) this.fala = '';
    switch (this.fase) {
      case 'chegada':
        if (passou(40)) this.dizer('O corpo pesa. A cama está logo ali.');
        break;
      case 'deitando':
        if (this.tempo >= DURACAO.deitando) this.ir('sonho');
        break;
      case 'lucidez':
        if (passou(2.4)) this.dizer('Você está sonhando. E agora sabe disso.', 3.4);
        if (this.tempo >= DURACAO.lucidez) this.ir('astral');
        break;
      case 'astral':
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
      case 'manha':
        if (passou(1.5)) this.dizer('Sexta-feira, 6h30.', 4);
        if (passou(7) && !this.desenhando) this.dizer('Alguma coisa ficou na memória. Antes que suma, dá para desenhar na parede ao lado da cama.', 6);
        if (this.desenhando) {
          this.desenho = Math.min(1, this.desenho + dt / DURACAO.desenho);
          if (this.desenho === 1 && this.fala === '') this.ir('fim');
          else if (this.desenho === 1 && this.fala !== FRASE) this.dizer(FRASE, 4);
        }
        break;
      case 'fim':
    }
  }
}
const FRASE = 'Foi só um sonho. Deve ter sido.';

/** O olhar da câmera alcança a cabeça de quem dorme? */
export function vendoOCorpo(o: { x: number; y: number; z: number }, giro: number, inclinacao: number): boolean {
  const dx = CABECA.x - o.x, dy = CABECA.y - o.y, dz = CABECA.z - o.z;
  const d = Math.hypot(dx, dy, dz);
  const c = Math.cos(inclinacao);
  return d > 0 && (-Math.sin(giro) * c * dx + Math.sin(inclinacao) * dy - Math.cos(giro) * c * dz) / d > 0.9;
}
/** O giro que aponta de um lugar a outro. */
export const giroPara = (de: Ponto, para: Ponto): number => Math.atan2(de.x - para.x, de.z - para.z);
