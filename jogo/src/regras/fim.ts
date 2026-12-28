import { caixa, type Ponto } from './geometria';
import type { Corpo } from './movimento';
import { dist, Plano, Simples, type Acao, type Atitudes, type Contexto, type NomeSimples } from './plano';
import type { Olhar } from './rua';

/** A última noite (D-46, D-72): todos os lugares, e quem ficou no automático desta vez é quem joga (S-31). */
export type Escolha = keyof Atitudes;
export interface Pedaco3 { x: number; y: number; z: number; r: number }
export const CENTRO: Pedaco3 = { x: 0, y: 8, z: 0, r: 4.4 };
export const CAMA_FINAL = { x: -1.7, y: 8, z: -1.6 };
/** Quem repete o gesto ao lado da própria cama. */
export const PARADO = { x: 1.4, y: 8, z: -1.9 };
export interface Hora extends Pedaco3 { id: Escolha; hora: string; fala: string; pega: string; coisa: string; larga: string }
/** As quatro horas da primeira quinta-feira. Cada uma guarda uma coisa que ficou de lado, e nenhuma é a certa (D-69). */
export const HORAS: readonly Hora[] = [
  { id: 'parar', x: 17, y: 9, z: -8, r: 3.4, hora: '18h02', fala: '18h02, naquela quinta. "Consegue ver isso ainda hoje?" As mãos responderam antes de você.', pega: 'Pegar o casaco', coisa: 'O casaco, nas costas da cadeira desde a segunda-feira.', larga: 'Os dedos param. Ele veste o casaco, devagar, e não olha a hora.' },
  { id: 'tentar', x: 9.5, y: 12, z: -25, r: 3.4, hora: '22h10', fala: '22h10. O ônibus passou do seu ponto. Você viu passar.', pega: 'Pegar a mala', coisa: 'A mala. A etiqueta da loja ainda está nela.', larga: 'Os dedos param. Ele arranca a etiqueta da mala e a guarda no bolso.' },
  { id: 'reparar', x: -9.5, y: 12, z: -25, r: 3.4, hora: '22h50', fala: '22h50. O cachorro esperava no portão. No bolso, o telefone tocou três vezes.', pega: 'Pegar o telefone', coisa: 'O telefone. Três chamadas, todas da mesma pessoa.', larga: 'Os dedos param. Ele vê as três chamadas, e liga de volta.' },
  { id: 'cuidar', x: -17, y: 9, z: -8, r: 3.4, hora: '23h20', fala: '23h20. Você comeu em pé, de casaco. A luz da sala ficou acesa.', pega: 'Pegar o vaso', coisa: 'O vaso da janela. A terra ainda aceita água.', larga: 'Os dedos param. Ele olha a planta, e vai buscar água.' },
];
/** Onde está cada ser que se entendeu. */
export const REUNIDOS: Record<string, readonly [number, number, number]> = {
  peixe: [15, 9.9, -5.6], girafa: [19.2, 9, -9.6], corvo: [19.2, 9, -5.6], polvo: [14.4, 9.3, -10.8],
  coruja: [11.9, 12, -26.6], baleia: [15.5, 14.5, -30], pato: [7.4, 12, -23.2], andorinha: [7.4, 12, -27],
  garca: [-11.8, 12, -26.8], caracol: [-7.4, 12, -27], gato: [-12, 12, -23.2], mariposa: [-7, 13, -23], bicho: [-9.6, 12, -27.6],
  tartaruga: [-15, 9, -10], urso: [-19.2, 9, -9.6], raposa: [-19, 9, -5.8], ourico: [-15, 9, -5.8],
};
export const SIMPLES: readonly NomeSimples[] = ['urso', 'pato', 'raposa', 'corvo', 'girafa', 'peixe', 'coruja', 'baleia'];
/** Depois que ele larga o gesto, todos vêm: uma roda em volta da cama. */
export const roda = (i: number, n: number): Ponto => { const a = (i / n) * Math.PI * 2 + 0.3; return { x: Math.sin(a) * 7.2, z: Math.cos(a) * 7.2 }; };

export class UltimaNoite extends Plano {
  readonly nome = 'todos';
  readonly vistas = new Set<Escolha>();
  reparou = false;
  /** O que se leva na mão. */
  leva?: Escolha;
  /** O que se pôs no caminho das mãos dele. */
  escolha?: Escolha;
  /** Segundos desde que ele largou o gesto. */
  desperto = 0;
  readonly convidados: readonly string[];
  constructor(ctx: Contexto) {
    super(ctx);
    const c = CENTRO;
    this.chegada = { x: 0.2, y: c.y, z: 2.4, giro: 0 }; this.porta = { x: CAMA_FINAL.x, z: CAMA_FINAL.z };
    this.solidos = [
      caixa(-34, -12, 1, 80, 60), caixa(34, -12, 1, 80, 60), caixa(0, 18, 70, 1, 60), caixa(0, -46, 70, 1, 60),
      ...[c, ...HORAS].map((p) => caixa(p.x, p.z, p.r * 1.8, p.r * 1.8, 0.8, p.y - 0.8)),
      caixa(CAMA_FINAL.x, CAMA_FINAL.z, 2.2, 1.4, 0.55, c.y), caixa(PARADO.x, PARADO.z, 0.5, 0.4, 1.7, c.y),
      ...HORAS.map((h) => caixa(h.x, h.z - 0.9, 0.5, 0.4, 1.7, h.y)),
    ];
    this.convidados = Object.keys(REUNIDOS).filter((id) => !SIMPLES.includes(id as NomeSimples) || ctx.seres.includes(id));
    this.seres = SIMPLES.filter((id) => ctx.seres.includes(id)).map((id) => { const [x, y, z] = REUNIDOS[id]!; return new Simples({ id, x, y, z, calma: 'companhia', assusta: 0, tamanho: 0.5, partes: ['', '', ''], inteiro: '', dica: '' }, true); });
    this.fala = 'Todos os lugares, ao mesmo tempo. Desta vez, foi você que quis vir.';
  }
  override get voa(): boolean { return true; }
  override get chao(): number { return CENTRO.y; }
  protected coisas(): readonly Acao[] {
    if (this.escolha) return this.desperto > 11 ? [{ id: 'voltar', ...CAMA_FINAL, raio: 2.6, acao: 'Voltar ao corpo' }] : [];
    const mao = { ...PARADO, raio: 2.6 };
    return [
      ...(!this.reparou ? [{ id: 'gesto', ...mao, acao: 'Reparar no gesto' }] : this.leva && this.vistas.size === HORAS.length ? [{ id: 'por', ...mao, acao: 'Pôr no caminho das mãos' }] : []),
      ...HORAS.filter((h) => this.leva !== h.id).map((h) => (this.vistas.has(h.id) ? { id: `pegar:${h.id}`, x: h.x + 1.3, y: h.y, z: h.z - 0.2, raio: 1.7, acao: h.pega } : { id: `ver:${h.id}`, x: h.x, y: h.y, z: h.z - 0.6, raio: 2.3, acao: 'Olhar aquela quinta-feira' })),
    ];
  }
  protected usarCoisa(id: string): void {
    const h = HORAS.find((x) => id.endsWith(`:${x.id}`));
    if (id === 'gesto') { this.reparou = true; this.fala = 'É você. Digita uma resposta, sem telefone na mão. A cama está logo atrás.'; this.avisar('pista'); }
    else if (id.startsWith('ver:')) {
      this.vistas.add(h!.id); this.avisar('parte', Math.min(2, this.vistas.size - 1)); this.fala = h!.fala;
    } else if (id.startsWith('pegar:')) { this.leva = h!.id; this.fala = h!.coisa; this.avisar('lembrou'); }
    else if (id === 'por') { const e = HORAS.find((x) => x.id === this.leva)!; this.escolha = e.id; this.leva = undefined; this.fala = e.larga; this.avisar('inteiro'); this.seres.forEach((s) => { s.destino = roda(this.convidados.indexOf(s.id), this.convidados.length); }); }
    else if (id === 'voltar') this.fechar('O cordão não puxa. Ele só mostra o caminho.', 'E agora?');
  }
  protected override sempre(dt: number, o: Olhar): void {
    this.medo = 0;
    if (this.escolha) {
      const antes = this.desperto;
      this.desperto += dt;
      const passou = (t: number) => antes < t && this.desperto >= t;
      if (passou(5.5)) this.fala = 'Depois, ele se deita. Desta vez, dorme.';
      if (passou(11)) this.fala = 'Todos vieram. Ninguém tem pressa.';
      for (const s of this.seres) s.y += (CENTRO.y + 0.2 - s.y) * (1 - Math.exp(-dt * 0.5));
    }
    if (this.vistas.size === HORAS.length && !this.contou && !this.fala && this.desde > 5) { this.contou = true; this.fala = 'Em nenhuma dessas horas ele está dormindo. Também não está acordado.'; }
    if (this.vistas.size === HORAS.length) this.desde += dt;
    // aqui ninguém cai: volta-se para a cama
    if (o.corpo.y < 3 && !this.passando) { this.fala = 'Você desce, e chega de novo ao lado da cama.'; this.atravessar(this.chegada); }
  }
  private contou = false;
  private desde = 0;
  override dica(c: Corpo): { tecla: string; texto: string } | undefined {
    const falta = HORAS.length - this.vistas.size;
    if (this.escolha) return this.desperto > 11 ? { tecla: '', texto: 'Quando quiser, volte à cama' } : undefined;
    if (!this.reparou) return dist(c, CENTRO) < 6 ? { tecla: '', texto: 'Alguém está de pé ao lado da cama' } : undefined;
    if (falta) return { tecla: 'Espaço', texto: falta === HORAS.length ? 'Voe até os quatro lugares daquele dia' : `Falta${falta > 1 ? 'm' : ''} ${falta} ${falta > 1 ? 'horas' : 'hora'} daquela quinta-feira` };
    return this.leva ? { tecla: '', texto: 'Leve até as mãos dele, ao lado da cama' } : { tecla: '', texto: 'Uma coisa ficou de lado em cada lugar. Leve uma' };
  }
}
