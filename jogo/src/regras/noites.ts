import { caixa, type Caixa, type Ponto } from './geometria';
import type { Corpo } from './movimento';
import { dist, Importante, limitar, Plano, Simples, type Acao, type Contexto, type Origem, type Receita, type Sabado } from './plano';
import { UltimaNoite } from './fim';
import type { Olhar } from './rua';

const muros = (x0: number, x1: number, z0: number, z1: number, a: number, teto = true): Caixa[] => {
  const x = (x0 + x1) / 2, z = (z0 + z1) / 2, l = x1 - x0 + 0.8, p = z1 - z0 + 0.8;
  return [caixa(x0 - 0.2, z, 0.4, p, a + 1), caixa(x1 + 0.2, z, 0.4, p, a + 1), caixa(x, z0 - 0.2, l, 0.4, a + 1), caixa(x, z1 + 0.2, l, 0.4, a + 1), ...(teto ? [caixa(x, z, l, p, 0.4, a)] : [])];
};

// ---------------------------------------------------------------- noite 5
/** O primeiro sábado: a escolha do dia decide o lugar, o ser e a pista (D-44). */
export const SABADOS: Record<Sabado, { ser: Receita; abertura: string; coisa: Omit<Acao, 'x' | 'z' | 'raio' | 'id'>; fim: [string, string] }> = {
  descansar: {
    ser: { id: 'urso', x: 0, z: -7, calma: 'parado', assusta: 0.35, tamanho: 0.9, partes: ['O corpo é um travesseiro. Ainda tem a marca de uma cabeça.', 'As orelhas são pantufas.', 'O focinho é de urso. Ele boceja.'], inteiro: 'O descanso que você devia a si. Não cobra juros.', dica: 'Ele se encolheu. Só se aproxima de quem fica parado.' },
    abertura: 'Um campo de cobertas. A noite está limpa, e não há pressa nela.',
    coisa: { acao: 'Deitar ao lado dele' }, fim: ['Faz meses que você não dormia até acordar.', 'O cansaço não era desta semana.'],
  },
  sair: {
    ser: { id: 'pato', x: -2, z: -6, calma: 'seguir', assusta: 0.3, tamanho: 0.7, partes: ['O corpo é um barco de papel, dobrado de um folheto.', 'Os pés são um par de tênis quase novo.', 'O bico é de pato. Ele aponta para a frente.'], inteiro: 'A vontade de ir sem saber para onde. Ela sabe nadar.', dica: '', rota: [{ x: -2, z: -6 }, { x: 4, z: -9 }, { x: 5, z: -14 }, { x: -1, z: -16 }, { x: -6, z: -12 }] },
    abertura: 'Um lago. Você passou por ele hoje à tarde, sem ter planejado.',
    coisa: { acao: 'Sentar na beira' }, fim: ['Fica a vinte minutos de casa. Você nunca tinha ido.', 'Perto de tudo o que você faz, há lugares que não têm hora.'],
  },
  ver: {
    ser: { id: 'raposa', x: 1, z: -9, calma: 'companhia', assusta: 0.25, tamanho: 0.7, partes: ['O corpo é uma chaleira de visita, com o esmalte lascado.', 'O cachecol é de quem veio almoçar.', 'A cara é de raposa. O riso é conhecido.'], inteiro: 'A companhia de hoje. Ficou um pouco dela na mesa.', dica: '' },
    abertura: 'Uma mesa comprida, no meio de um campo. Há luzes penduradas em nada.',
    coisa: { acao: 'Sentar à mesa' }, fim: ['"Você sumiu." Não era bronca.', 'Você tentou lembrar desde quando. Não conseguiu.'],
  },
  trabalhar: {
    ser: { id: 'corvo', x: 0, z: -8, calma: 'costas', assusta: 0.7, tamanho: 0.6, partes: ['As asas são planilhas. As linhas não acabam.', 'O bico é uma caneta sem tampa.', 'Os olhos são de corvo. Eles contam as horas.'], inteiro: 'O trabalho do sábado. Ele só voa em volta de quem o alimenta.', dica: 'Ele vem pelas costas. Melhor não o perder de vista.' },
    abertura: 'Névoa. No meio dela, gavetas abertas até onde dá para ver.',
    coisa: { acao: 'Fechar o computador' }, fim: ['Você respondeu a mensagem das 18h02. Ninguém a leu até segunda-feira.', 'Não era para hoje. Nunca foi.'],
  },
};
export const COISA_DO_SABADO = { x: 0, z: -19 };
/** Troncos, montes, estantes ou cadeiras, conforme o lugar. */
export const ENFEITES: readonly Ponto[] = [[-6, -2], [6.5, -4], [-7.5, -9], [8, -11], [-4.5, -17], [6, -18.5], [-9, -15], [9.5, -17.5]].map(([x, z]) => ({ x: x!, z: z! }));
export class NoiteDoSabado extends Plano {
  readonly nome = 'sabado';
  readonly tipo: Sabado;
  constructor(ctx: Contexto) {
    super(ctx);
    this.tipo = ctx.sabado ?? 'descansar';
    this.chegada = { x: 0, z: 5, giro: 0 }; this.porta = { x: 0, z: 7 };
    this.solidos = [...muros(-13, 13, -24, 7.6, 12, false), ...ENFEITES.map((e) => caixa(e.x, e.z, 1.1, 1.1, 1)), caixa(COISA_DO_SABADO.x, COISA_DO_SABADO.z - 0.8, 2.2, 0.9, 0.8), ...(this.tipo === 'ver' ? [caixa(COISA_DO_SABADO.x, -21.7, 1.9, 4.4, 0.8)] : [])];
    const { ser } = SABADOS[this.tipo], ja = ctx.seres.includes(ser.id);
    this.seres = [new Simples(ser, ja)];
    if (ja) this.levar();
    this.fala = SABADOS[this.tipo].abertura;
  }
  override get saida(): Ponto { return { x: 0, z: 6.6 }; }
  private levar(): void { this.seres[0]!.destino = { x: 1.9, z: COISA_DO_SABADO.z + 0.6 }; }
  protected override aoEntender(): void { this.levar(); }
  protected coisas(): readonly Acao[] { return this.seres[0]!.entendido ? [{ id: 'fim', ...COISA_DO_SABADO, raio: 2.7, ...SABADOS[this.tipo].coisa }] : []; }
  protected usarCoisa(): void { this.fechar(...SABADOS[this.tipo].fim); }
  override dica(c: Corpo, observa: boolean): { tecla: string; texto: string } | undefined {
    const s = this.seres[0]!, d = dist(c, s);
    if (s.entendido) return { tecla: '', texto: 'Vá com ele, mais adiante' };
    return !observa && d < 8 ? { tecla: 'mouse', texto: 'Segure o botão para observar com calma' } : observa && this.alvo && s.longe(d) ? { tecla: '', texto: 'O resto só se vê mais de perto' } : undefined;
  }
}

// ---------------------------------------------------------------- noite 6
/** O escritório sem saída: o andar, o arquivo e a sua mesa, sem porta entre eles. */
export const ANDAR_ASTRAL = { x0: -7, x1: 7, z0: -6, z1: 6, altura: 3.2 };
export const ARQUIVO = { x0: 33, x1: 43, z0: -6, z1: 6, altura: 3.2 };
export const SUA_SALA = { x0: 74, x1: 82, z0: -4, z1: 4, altura: 3.2 };
export const AQUARIO = { x: -6.2, z: 4.4 }, PONTO = { x: -6.7, z: -2.4 }, CABOS = { x: 5.2, z: -4.6 }, MESA_ACESA = { x: 78, z: -2.8 }, POLVO = { x: 0, z: -2.2 };
export const BAIAS: readonly Ponto[] = [{ x: -3.6, z: 2.4 }, { x: 3.6, z: 2.4 }, { x: -3.6, z: -4.6 }, { x: 5.2, z: -4.9 }];
export const FICHARIOS: readonly Ponto[] = [-4.2, -1.4, 1.4, 4.2].flatMap((z) => [{ x: 35.4, z }, { x: 40.6, z }]);
const DO_POLVO: readonly Origem[] = [
  { id: 'cabos', enigma: 'Oito braços, todos ocupados. Eles zumbem.', direta: 'Os braços lembram os cabos embaixo da sua mesa.', lembra: 'Cabos, debaixo da mesa. Ninguém sabe qual é de quê, e ninguém desliga nenhum.', reconhece: 'Os braços são os cabos da mesa.' },
  { id: 'ponto', enigma: 'A cabeça bate de minuto em minuto.', direta: 'A cabeça lembra o relógio de ponto, na parede.', lembra: 'O relógio de ponto. A sua entrada está marcada. A saída, não.', reconhece: 'A cabeça é o relógio de ponto.' },
  { id: 'aquario', enigma: 'O corpo se move como quem vive na água.', direta: 'O corpo lembra o aquário da recepção.', lembra: 'O aquário da recepção. O polvo de plástico abre e fecha o baú, o dia inteiro.', reconhece: 'O corpo é do polvo do aquário.' },
];
export const COISAS_DO_POLVO = 8;
export class Escritorio extends Plano {
  readonly nome = 'escritorio';
  /** Quantas coisas ele já largou, de 0 a 8. */
  soltos = 0;
  ensinou = false;
  private voltas = 0;
  private mexeu = false;
  constructor(ctx: Contexto) {
    super(ctx);
    const a = ANDAR_ASTRAL, b = ARQUIVO, s = SUA_SALA;
    this.chegada = { x: 0, z: 4.4, giro: 0 }; this.porta = { x: 0, z: 5.9 };
    this.solidos = [...[a, b, s].flatMap((q) => muros(q.x0, q.x1, q.z0, q.z1, q.altura)), ...BAIAS.map((m) => caixa(m.x, m.z, 1.6, 0.9, 0.78)), caixa(AQUARIO.x, AQUARIO.z, 0.8, 1.3, 1.4), ...FICHARIOS.map((f) => caixa(f.x, f.z, 1.3, 0.7, 1.9)), caixa(MESA_ACESA.x, MESA_ACESA.z, 1.7, 0.8, 0.78)];
    this.importante = new Importante(POLVO.x, 0, POLVO.z, DO_POLVO, ctx.partes);
    if (ctx.partes.includes('soltou')) { this.soltos = COISAS_DO_POLVO; this.ensinou = true; }
    this.seres = [
      new Simples({ id: 'peixe', x: -3, z: 0.2, calma: 'parado', assusta: 0.36, tamanho: 0.5, partes: ['Escamas de crachá. Todas têm a mesma foto.', 'A cauda é um cordão de pescoço.', 'Os olhos são de peixe. Não piscam nunca.'], inteiro: 'O nome que usam para você aqui. Ele cabe em um bolso.', dica: 'O cardume se espalhou. Só volta para quem fica parado.' }, ctx.seres.includes('peixe')),
      new Simples({ id: 'girafa', x: 38, z: -0.4, calma: 'devagar', assusta: 0.5, tamanho: 0.8, partes: ['O corpo é uma impressora. A bandeja está vazia.', 'O pescoço é uma luminária de mesa.', 'As manchas são recados colados, e a cara é de girafa.'], inteiro: 'Tudo o que pediram "só para hoje". Já não lembram do pedido.', dica: 'Ela apitou e se dobrou. Passos rápidos a assustam.' }, ctx.seres.includes('girafa')),
    ];
    this.passagens = [
      { id: 'arquivo', x: a.x1 - 0.1, z: 0, normal: -Math.PI / 2, para: { x: b.x0 + 1, z: 0, giro: -Math.PI / 2 }, aberta: () => this.ensinou },
      { id: 'volta', x: b.x0 + 0.1, z: 0, normal: Math.PI / 2, para: { x: a.x1 - 1.1, z: 0, giro: Math.PI / 2 }, aberta: () => this.ensinou },
      { id: 'sala', x: b.x1 - 0.1, z: 0, normal: -Math.PI / 2, para: { x: s.x0 + 1, z: 1.5, giro: -0.9 }, aberta: () => this.ensinou && this.seres[1]!.entendido },
    ];
    if (this.importante.inteiro) this.seres[0]!.manso = true;
    this.fala = 'O escritório. As janelas dão para o próprio escritório.';
  }
  override get saida(): Ponto { return { x: 2.6, z: 5.2 }; }
  protected coisas(): readonly Acao[] {
    const i = this.importante!, falta = (id: string) => !i.partes.has(id) && !i.lembrancas.has(id);
    return [
      { id: 'elevador', x: 0, z: 5.9, raio: 1.9, acao: 'Chamar o elevador' },
      ...(falta('aquario') ? [{ id: 'aquario', ...AQUARIO, raio: 2.2, acao: 'Olhar o aquário' }] : []),
      ...(falta('ponto') ? [{ id: 'ponto', ...PONTO, raio: 2.1, acao: 'Olhar o relógio de ponto' }] : []),
      ...(falta('cabos') ? [{ id: 'cabos', ...CABOS, raio: 2.2, acao: 'Olhar embaixo da sua mesa' }] : []),
      { id: 'apagar', ...MESA_ACESA, raio: 2.2, acao: 'Apagar a luz da mesa' },
    ];
  }
  protected usarCoisa(id: string): void {
    if (id === 'elevador') { this.fala = ['O elevador abre. É o mesmo andar.', 'O mesmo andar, de novo.', 'Nenhum botão leva para fora.'][Math.min(2, this.voltas++)]!; this.atravessar({ x: 0, z: 4.4, giro: 0 }); }
    else if (id === 'apagar') this.fechar('A luz da sua mesa apagou. O prédio continuou de pé.', 'Eram 18h02. Agora são 18h03.', 'Por que não para?');
    else { const f = this.importante!.lembrar(id); if (f) { this.fala = f; this.avisar('lembrou'); } }
  }
  protected override aoReconhecer(): void { this.seres[0]!.manso = true; this.fala = 'Ele segura oito coisas, e não larga nenhuma. Olha para você, parado.'; }
  protected override aoEntender(s: Simples): void { if (s.id === 'girafa' && this.ensinou) this.fala = `${s.receita.inteiro} Atrás dela, a parede brilha.`; }
  protected override sempre(dt: number, o: Olhar): void {
    const i = this.importante!;
    i.virar(o.corpo, dt);
    if (!i.inteiro || this.ensinou || o.corpo.x > 20) return;
    const calmo = o.rapidez < 0.15 && dist(o.corpo, i) < 6.5, antes = Math.floor(this.soltos);
    if (calmo) { this.mexeu = false; this.soltos = Math.min(COISAS_DO_POLVO, this.soltos + dt / (this.obstinado.preso ? 2.6 : 1.7)); }
    else if (this.soltos % 1 > 0 && !this.mexeu) { this.mexeu = true; this.soltos = antes; }
    const agora = Math.floor(this.soltos);
    if (agora === antes) return;
    this.avisar('largou', agora);
    if (agora === 1) this.fala = 'Ele largou uma caneca. Nada aconteceu.';
    if (agora === 5) this.fala = 'Largou o telefone. Ninguém ligou.';
    if (agora === COISAS_DO_POLVO) { this.ensinou = true; this.avisar('inteiro'); this.fala = 'De braços vazios, ele passa pela parede como se fosse água. O lugar por onde passou ainda brilha.'; }
  }
  override dica(c: Corpo, observa: boolean): { tecla: string; texto: string } | undefined {
    const i = this.importante!, d = dist(c, i);
    if (this.alvo) return observa ? (this.alvo.longe(dist(c, this.alvo)) ? { tecla: '', texto: 'O resto só se vê mais de perto' } : undefined) : { tecla: 'mouse', texto: 'Segure o botão para observar com calma' };
    if (c.x > 20) return undefined;
    if (i.inteiro) return this.ensinou ? { tecla: '', texto: 'Procure a parede que brilha' } : { tecla: '', texto: d < 6.5 ? 'Fique parado com ele, sem fazer nada' : 'Volte para perto dele' };
    if (i.lembrancas.size) return observa && d < 7 ? undefined : d < 7 ? { tecla: 'mouse', texto: 'Segure o botão para mostrar a lembrança' } : { tecla: '', texto: 'Leve a lembrança até ele' };
    return d < 8 && !observa && i.sabidas.size < 3 ? { tecla: 'mouse', texto: 'Segure o botão para observar' } : undefined;
  }
  override guardar(): { seres: string[]; partes: string[] } { const g = super.guardar(); return { seres: g.seres, partes: [...g.partes, ...(this.ensinou ? ['soltou'] : [])] }; }
}

// ---------------------------------------------------------------- noites 7 e 8
export interface Predio { x: number; z: number; y: number; r: number }
/** Telhados soltos, do mais baixo ao mais alto: cada um se alcança flutuando do anterior. */
export const TELHADOS: readonly Predio[] = [{ x: 0, z: -26, y: 2, r: 2 }, { x: 4.6, z: -30.5, y: 4.2, r: 2 }, { x: 0.4, z: -35, y: 6.4, r: 2.1 }, { x: -4.2, z: -39.5, y: 8.6, r: 2 }, { x: 0, z: -46, y: 10.6, r: 4 }];
const TOPO = TELHADOS[4]!;
export interface Vizinho { id: string; porta: Ponto & { lado: -1 | 1 }; sala: Ponto; gesto: 'prato' | 'teclado' | 'ferro'; certo: string; muda: boolean; olha: string; objetos: readonly { id: string; dx: number; dz: number; acao: string; fala: string }[]; larga: string; depois: string }
/** Os vizinhos no automático (D-77 a D-80). Cada sala tem três coisas: só uma ficou de lado. */
export const VIZINHOS: readonly Vizinho[] = [
  { id: 'v1', porta: { x: -5.4, z: -4, lado: -1 }, sala: { x: 40, z: 0 }, gesto: 'prato', certo: 'violao', muda: true, olha: 'Lava o mesmo prato. Os dedos da outra mão marcam um compasso na pia.', objetos: [{ id: 'violao', dx: -2.3, dz: 1.9, acao: 'Pegar o violão atrás da porta', fala: 'O violão atrás da porta. Tem uma corda nova, ainda no pacote.' }, { id: 'conta', dx: 2.3, dz: 1.6, acao: 'Pegar as contas', fala: 'Contas pagas, em ordem.' }, { id: 'jarra', dx: 2.2, dz: -0.6, acao: 'Pegar a jarra', fala: 'Uma jarra limpa. Muito limpa.' }], larga: 'O prato para no ar. Ela olha o violão, seca as mãos e passa o dedo na corda.', depois: 'A água parou de correr. No quarto, a respiração dela ficou funda.' },
  { id: 'v2', porta: { x: 5.4, z: -10.5, lado: 1 }, sala: { x: 60, z: 0 }, gesto: 'teclado', certo: 'tenis', muda: true, olha: 'Digita em uma mesa sem teclado. Debaixo dela, os pés correm.', objetos: [{ id: 'tenis', dx: -2.2, dz: -1.2, acao: 'Pegar os tênis', fala: 'Tênis de corrida. O barro da sola secou faz tempo.' }, { id: 'caneca', dx: 2.2, dz: 1.8, acao: 'Pegar a caneca', fala: 'Café frio.' }, { id: 'agenda', dx: 2.3, dz: -0.8, acao: 'Pegar a agenda', fala: 'Uma agenda cheia até dezembro.' }], larga: 'As mãos param. Ele olha os tênis, e os pés param também, um de cada vez.', depois: 'Ele se deitou. Os tênis ficaram ao lado da cama, virados para a porta.' },
  { id: 'v3', porta: { x: -5.4, z: -17, lado: -1 }, sala: { x: 80, z: 0 }, gesto: 'ferro', certo: 'foto', muda: false, olha: 'Passa a mesma camisa. A cada volta, olha para um prego vazio na parede.', objetos: [{ id: 'foto', dx: 2.2, dz: 1.7, acao: 'Pegar a fotografia', fala: 'Uma fotografia virada para baixo. Duas pessoas, rindo de alguma coisa fora do quadro.' }, { id: 'cabide', dx: -2.3, dz: 1.8, acao: 'Pegar um cabide', fala: 'Um cabide. Há muitos.' }, { id: 'radio', dx: -2.2, dz: -0.8, acao: 'Pegar o rádio', fala: 'O rádio está ligado, sem som.' }], larga: 'O ferro para. Ele olha a fotografia por um tempo. Depois, volta à camisa.', depois: 'A fotografia agora está de pé. Hoje, foi isso.' },
];
const CORUJA: Receita = { id: 'coruja', x: 2.6, z: -22.5, calma: 'sinal', assusta: 0.6, tamanho: 0.7, partes: ['As asas são jornais de ontem.', 'O corpo é um poste, com adesivos de mudança e de cartomante.', 'Os olhos são um semáforo, e a cara é de coruja.'], inteiro: 'A pressa da cidade. Ela também espera a vez de atravessar.', dica: 'Olho vermelho: ela não quer ser olhada. Espere o verde.' };
const BALEIA: Receita = { id: 'baleia', x: 4.4, y: 6.4, z: -37.5, calma: 'seguir', assusta: 0.4, tamanho: 2, partes: ['As costas são de ônibus, com o letreiro apagado.', 'As janelas estão cheias de gente dormindo sentada.', 'A cauda é de baleia. Ela não faz barulho.'], inteiro: 'A volta para casa. Tanta gente no mesmo lugar, sem se ver.', dica: '', rota: [{ x: 4.4, z: -37.5 }, { x: 4.8, z: -33.6 }, { x: 5.6, z: -36 }] };
export const NINHO = TELHADOS[1]!, MALA = { x: 3.9, z: -13.5 }, CAIXA_DO_MAPA = TELHADOS[3]!;
const DA_ANDORINHA: readonly Origem[] = [
  { id: 'mala', enigma: 'O corpo tem fecho e alça. Nunca foi aberto.', direta: 'O corpo lembra a sua mala. Ela está no ponto de ônibus, na rua.', lembra: 'A mala. A etiqueta ainda é a da loja.', reconhece: 'O corpo é a mala de cima do armário.' },
  { id: 'mapa', enigma: 'As asas estão dobradas em oito.', direta: 'As asas lembram um mapa. Há uma caixa da mudança em um telhado.', lembra: 'Um mapa dobrado. Três lugares estão circulados a caneta.', reconhece: 'As asas são o mapa da caixa.' },
  { id: 'ninho', enigma: 'A cabeça se vira sempre para o mesmo beiral.', direta: 'A cabeça lembra o ninho, no segundo telhado.', lembra: 'Um ninho no beiral. Elas voltam todo ano, e vão embora todo ano.', reconhece: 'A cabeça é da andorinha do beiral.' },
];
export type Destino = 'mar' | 'montanha' | 'luzes';
export const DESTINOS: readonly { id: Destino; dx: number; acao: string; fala: string; fim: string }[] = [
  { id: 'mar', dx: -2.2, acao: 'Apontar o mar no mapa', fala: 'O mar. O papel está gasto nesse ponto.', fim: 'O mar, às três da manhã. Ele fazia isso todas as noites, sem você.' },
  { id: 'montanha', dx: 0, acao: 'Apontar a montanha no mapa', fala: 'A montanha. Há uma data ao lado, já passada.', fim: 'O alto da montanha. Daqui, o escritório cabe na unha.' },
  { id: 'luzes', dx: 2.2, acao: 'Apontar a festa no mapa', fala: 'Uma festa, em uma cidade pequena. Alguém escreveu: "vamos".', fim: 'A festa ainda não acabou. Ninguém pergunta por que você demorou.' },
];
export const CHAO_DO_DESTINO = { x: 0, y: 16, z: -170, r: 11 };
export const ANEIS: readonly { x: number; y: number; z: number }[] = Array.from({ length: 9 }, (_, i) => ({ x: Math.sin(i * 0.9) * 7, y: 14 + Math.sin(i * 0.7) * 4 + i * 0.5, z: -58 - i * 11.5 }));

export class Cidade extends Plano {
  readonly nome = 'cidade';
  readonly voo: boolean;
  /** O que se leva na mão, na casa de um vizinho. */
  leva?: { vizinho: string; objeto: string };
  readonly despertos = new Map<string, number>();
  readonly observados = new Set<string>();
  /** Casas em que já se entrou: ganham luz, por dentro e na rua. */
  readonly visitados: Set<string>;
  destino?: Destino;
  /** Quantos anéis já foram cruzados. */
  anel = 0;
  private voando = false;
  constructor(ctx: Contexto, voo: boolean, despertos: readonly string[] = []) {
    super(ctx);
    this.voo = voo;
    for (const v of despertos) this.despertos.set(v, 99);
    this.visitados = new Set(despertos);
    this.chegada = { x: 0, z: 2, giro: 0 }; this.porta = { x: 0, z: 3.6 };
    this.solidos = [
      caixa(0, 5.2, 34, 3, 14), caixa(-24, -100, 1, 220, 60), caixa(24, -100, 1, 220, 60), caixa(0, -200, 50, 1, 60),
      caixa(-8.4, -8, 6, 24, 7), caixa(8.4, -8, 6, 24, 7),
      ...TELHADOS.map((t) => caixa(t.x, t.z, t.r * 1.8, t.r * 1.8, 0.6, t.y - 0.6)),
      ...VIZINHOS.flatMap((v) => [...muros(v.sala.x - 3.2, v.sala.x + 3.2, -3, 3, 2.8), caixa(v.sala.x, -2.4, 2.2, 0.8, 0.85), ...(this.despertos.get(v.id) && v.muda ? [] : [caixa(v.sala.x, -1.75, 0.5, 0.34, 1.7)]), caixa(v.sala.x - 2.2, 0.4, 1, 1.9, 0.5)]),
      ...(voo ? [caixa(CHAO_DO_DESTINO.x, CHAO_DO_DESTINO.z, 20, 20, 1, CHAO_DO_DESTINO.y - 1)] : []),
    ];
    this.passagens = VIZINHOS.flatMap((v) => [
      { id: v.id, x: v.porta.x, z: v.porta.z, normal: v.porta.lado < 0 ? Math.PI / 2 : -Math.PI / 2, para: { x: v.sala.x, z: 2.1, giro: 0 }, aberta: () => !voo },
      { id: `${v.id}s`, x: v.sala.x, z: 2.9, normal: Math.PI, para: { x: v.porta.x - v.porta.lado * 1.1, z: v.porta.z, giro: v.porta.lado < 0 ? -Math.PI / 2 : Math.PI / 2 } },
    ]);
    const tem = (id: string) => voo || ctx.seres.includes(id);
    this.seres = [new Simples(CORUJA, tem('coruja')), new Simples(BALEIA, tem('baleia'))];
    // no segundo sábado, a escolha do dia traz quem a representa
    if (voo && ctx.sabado === 'ver') this.seres.push(new Simples({ ...SABADOS.ver.ser, x: 2, z: -5 }, true));
    if (voo && ctx.sabado === 'trabalhar') this.seres.push(new Simples({ ...SABADOS.trabalhar.ser, x: -1, z: -16 }, ctx.seres.includes('corvo')));
    if (voo) {
      this.importante = new Importante(TOPO.x, TOPO.y, TOPO.z - 1.6, DA_ANDORINHA, ctx.partes);
      // o que se achou acordado já vai junto
      for (const id of ['mala', 'mapa']) if (ctx.vistos.has(id)) this.importante.lembrar(id);
      this.fala = 'A cidade, de novo. Em algum lugar no alto, alguma coisa bate contra o vento e não sai do lugar.';
    } else this.fala = 'Do lado de fora da parede, a cidade. Ela se soltou do chão.';
  }
  override get limite(): number { const n = this.seres.filter((s) => s.entendido && (s.id === 'coruja' || s.id === 'baleia')).length; return this.voo ? Infinity : 32 + n * 13; }
  override get saida(): Ponto | undefined { return this.fecho ? undefined : { x: 0, z: 3.2 }; }
  override get voa(): boolean { return this.voo && !!this.destino; }
  /** Dentro da casa de alguém, o cordão atravessa a parede com ele. */
  dentro(c: Ponto): Vizinho | undefined { return VIZINHOS.find((v) => Math.abs(c.x - v.sala.x) < 3.4); }
  protected override ameacas(): number { return 0; }
  protected coisas(c: Corpo): readonly Acao[] {
    const v = this.dentro(c);
    if (v) {
      if (this.despertos.has(v.id)) return [];
      const leva = this.leva?.vizinho === v.id ? this.leva : undefined;
      return [
        ...(leva ? [{ id: 'por', x: v.sala.x, z: -1.5, raio: 1.9, acao: 'Pôr no caminho das mãos' }] : [{ id: 'gesto', x: v.sala.x, z: -1.6, raio: 1.9, acao: 'Reparar no gesto', fala: v.olha }]),
        ...v.objetos.filter((o) => o.id !== leva?.objeto).map((o) => ({ id: `pegar:${o.id}`, x: v.sala.x + o.dx, z: o.dz, raio: 1.3, acao: o.acao, fala: o.fala })),
      ];
    }
    if (!this.voo) return [{ id: 'janelas', x: TOPO.x, y: TOPO.y, z: TOPO.z - 2, raio: 2.4, acao: 'Olhar as janelas acesas' }];
    const i = this.importante!, falta = (id: string) => !i.partes.has(id) && !i.lembrancas.has(id);
    if (this.destino) return [{ id: 'sentar', x: CHAO_DO_DESTINO.x, y: CHAO_DO_DESTINO.y, z: CHAO_DO_DESTINO.z - 3, raio: 5, acao: 'Ficar um pouco' }];
    if (i.inteiro) return DESTINOS.map((d) => ({ id: d.id, x: TOPO.x + d.dx, y: TOPO.y, z: TOPO.z + 1.2, raio: 1.5, acao: d.acao, fala: d.fala }));
    return [
      ...(falta('mala') ? [{ id: 'mala', ...MALA, raio: 2.1, acao: 'Olhar a mala no ponto de ônibus' }] : []),
      ...(falta('ninho') ? [{ id: 'ninho', x: NINHO.x + 1, y: NINHO.y, z: NINHO.z, raio: 1.9, acao: 'Olhar o ninho' }] : []),
      ...(falta('mapa') ? [{ id: 'mapa', x: CAIXA_DO_MAPA.x - 0.8, y: CAIXA_DO_MAPA.y, z: CAIXA_DO_MAPA.z, raio: 1.9, acao: 'Abrir a caixa da mudança' }] : []),
    ];
  }
  protected usarCoisa(id: string, c: Corpo): void {
    const v = this.dentro(c);
    if (v) {
      if (id === 'gesto') { this.observados.add(v.id); this.avisar('pista'); }
      else if (id === 'por') {
        if (this.leva!.objeto === v.certo) { this.despertos.set(v.id, 0.001); this.fala = v.larga; this.avisar('inteiro'); } else { this.fala = 'As mãos passam por cima, e o gesto continua. Não era isso.'; this.avisar('fechou'); }
        this.leva = undefined;
      } else { this.leva = { vizinho: v.id, objeto: id.slice(6) }; this.avisar('pista'); }
      return;
    }
    if (id === 'janelas') { this.fechar('São três da manhã. Há luz em dezenas de janelas.', 'Cada uma acha que é a única.', this.despertos.size ? 'Algumas, lá embaixo, acabam de apagar.' : 'De quem são, você não sabe. Moram na sua rua.'); return; }
    if (id === 'sentar') { this.fechar(DESTINOS.find((d) => d.id === this.destino)!.fim, 'Ela fecha as asas. Não parece com pressa de voltar.', 'O que você queria ter feito?'); return; }
    const d = DESTINOS.find((x) => x.id === id);
    if (d) { this.destino = d.id; this.avisar('voa'); this.voando = true; return; }
    const f = this.importante!.lembrar(id);
    if (f) { this.fala = f; this.avisar('lembrou'); }
  }
  protected override aoReconhecer(): void { this.fala = 'O mapa se abre, e são asas. Há três lugares circulados. Ela espera você apontar um.'; }
  protected override sempre(dt: number, o: Olhar): void {
    for (const [id, t] of this.despertos) {
      this.despertos.set(id, t + dt);
      if (t < 5.5 && t + dt >= 5.5) this.fala = VIZINHOS.find((v) => v.id === id)!.depois;
    }
    const v = this.dentro(o.corpo);
    if (v) { this.visitados.add(v.id); this.tensao = 0; if (this.leva && this.leva.vizinho !== v.id) this.leva = undefined; }
    const i = this.importante;
    if (!i) return;
    if (!this.destino) { i.virar(o.corpo, dt); return; }
    if (this.voando) { this.voando = false; this.fala = 'Ela salta do telhado. O ar segura.'; }
    // vai um anel à frente, e espera
    const alvo = ANEIS[Math.min(this.anel, ANEIS.length - 1)]!, fim = this.anel >= ANEIS.length;
    const p = fim ? { x: 3, y: CHAO_DO_DESTINO.y, z: CHAO_DO_DESTINO.z - 1 } : alvo;
    const d = Math.hypot(p.x - i.x, p.y - i.y, p.z - i.z), k = Math.min(1, (Math.min(13, 2 + d * 1.4) * dt) / (d || 1));
    i.x += (p.x - i.x) * k; i.y += (p.y - i.y) * k; i.z += (p.z - i.z) * k; i.andando = d > 0.4 ? 5 : 0;
    i.virar(d > 1 ? p : o.corpo, dt);
    while (this.anel < ANEIS.length && o.corpo.z < ANEIS[this.anel]!.z + 1.5) { const a = ANEIS[this.anel]!; if (Math.hypot(o.corpo.x - a.x, o.corpo.y + 1 - a.y) < 4) this.avisar('anel', this.anel); this.anel++; }
    // quem cai no vazio sem chão volta ao telhado
    if (o.corpo.y < 1 && o.corpo.z < -52) { this.fala = 'Ela desce e busca você.'; this.anel = 0; this.atravessar({ x: TOPO.x, y: TOPO.y, z: TOPO.z, giro: 0 }); }
  }
  /** Na casa de alguém, o limite do cordão não conta. */
  override avancar(dt: number, o: Olhar): void { const p = this.porta; if (this.dentro(o.corpo)) this.porta = { x: this.dentro(o.corpo)!.sala.x, z: 2.9 }; super.avancar(dt, o); this.porta = this.dentro(o.corpo) ? { x: this.dentro(o.corpo)!.sala.x, z: 2.9 } : p.x > 20 ? { x: 0, z: 3.6 } : p; }
  override dica(c: Corpo, observa: boolean): { tecla: string; texto: string } | undefined {
    const v = this.dentro(c);
    if (v) return this.despertos.has(v.id) ? undefined : this.leva ? { tecla: '', texto: 'Leve até as mãos' } : this.observados.has(v.id) ? { tecla: '', texto: 'O que ficou de lado nesta casa?' } : undefined;
    if (this.voa) return { tecla: 'Espaço', texto: c.y > 1 && c.z < CHAO_DO_DESTINO.z + 12 ? 'Solte para pousar' : 'Segure para voar na direção do olhar' };
    if (this.alvo) return observa ? (this.alvo.id === 'coruja' && !this.alvo.verde ? { tecla: '', texto: 'Olhos vermelhos. Solte o botão' } : this.alvo.longe(dist(c, this.alvo)) ? { tecla: '', texto: 'O resto só se vê mais de perto' } : undefined) : { tecla: 'mouse', texto: 'Segure o botão para observar com calma' };
    const i = this.importante;
    if (i && !i.inteiro && Math.abs(c.y - i.y) < 3) { const d = dist(c, i); if (i.lembrancas.size && d < 7 && !observa) return { tecla: 'mouse', texto: 'Segure o botão para mostrar a lembrança' }; if (d < 8 && !observa && i.sabidas.size < 3) return { tecla: 'mouse', texto: 'Segure o botão para observar' }; }
    if (i?.lembrancas.size) return { tecla: '', texto: 'Leve as lembranças ao telhado mais alto' };
    return undefined;
  }
}

// ---------------------------------------------------------------- noite 9
export interface Pedaco { x: number; y: number; z: number; r: number }
/** O que não existe acordado: pedaços de todos os lugares, soltos no vazio. */
export const PEDACOS: readonly Pedaco[] = [{ x: 0, y: 1, z: 4, r: 4 }, { x: -1.5, y: 3.2, z: -4.5, r: 2.2 }, { x: 2, y: 5.4, z: -9.5, r: 2.4 }, { x: 0, y: 5.4, z: -34, r: 3 }, { x: 0, y: 5.4, z: -50, r: 3 }, { x: 0, y: 15, z: -84, r: 8 }];
export const PAREDE_SOLTA = { x: 2, y: 5.4, z: -11.3 };
export const DEGRAUS = 7;
export const CAMA_DO_FIM = { x: 0, y: 15, z: -89 };
/** O que ele vê em quem joga: um olhar por atitude, sem dizer qual é a certa (D-31, D-69). */
export const OLHARES: readonly { id: keyof Contexto['atitudes']; muito: string; pouco: string }[] = [
  { id: 'cuidar', muito: 'Ele vê uma planta com broto, e uma luz que alguém apagou.', pouco: 'Ele vê um vaso seco. Ainda há terra nele.' },
  { id: 'reparar', muito: 'Ele vê rostos. Alguns acenam.', pouco: 'Ele vê costas, todas indo para o mesmo lado.' },
  { id: 'parar', muito: 'Ele vê um relógio que anda.', pouco: 'Ele vê 18h02. Depois, 18h02.' },
  { id: 'tentar', muito: 'Ele vê uma porta aberta, e pegadas do outro lado.', pouco: 'Ele vê uma mala. A etiqueta é da loja.' },
];
export class SemLugar extends Plano {
  readonly nome = 'sem';
  /** A ponte que a respiração faz aparecer, de 0 a 1. */
  ponte = 0;
  /** Quanto ele já viu de quem joga, de 0 a 4. */
  olhar = 0;
  private ultimo = 0;
  private ditos = new Set<string>();
  private escondido = 0;
  /** Onde ele está escondido de quem o encara. */
  get recolhido(): number { return limitar(this.escondido); }
  constructor(ctx: Contexto) {
    super(ctx);
    this.chegada = { x: 0, y: 1, z: 4.2, giro: 0 }; this.porta = { x: 0, z: 7.4 };
    this.solidos = [caixa(-26, -45, 1, 130, 60), caixa(26, -45, 1, 130, 60), caixa(0, 9, 54, 1, 60), caixa(0, -100, 54, 1, 60), ...PEDACOS.map((p) => caixa(p.x, p.z, p.r * 1.8, p.r * 1.8, 0.8, p.y - 0.8)), caixa(PAREDE_SOLTA.x, PAREDE_SOLTA.z - 0.2, 4.4, 0.3, 3.4, PAREDE_SOLTA.y)];
    this.passagens = [{ id: 'solta', ...PAREDE_SOLTA, normal: 0, para: { x: 0, y: 5.4, z: -32.4, giro: 0 } }];
    this.importante = new Importante(0, 15, -87, [], []);
    if (ctx.partes.includes('ponte')) this.ponte = 1;
    this.porAPonte();
    this.fala = 'Este lugar não existe acordado. Mesmo assim, você conhece cada pedaço.';
  }
  private porAPonte(): void {
    if (this.ponte < 1 || this.solidos.some((s) => s.y1 === 5.38)) return;
    for (let i = 0; i < DEGRAUS; i++) this.solidos.push(caixa(0, -37.4 - i * 1.65, 1.9, 1.5, 0.3, 5.08));
  }
  override get saida(): Ponto { return { x: 0, z: 6.6 }; }
  private onde(c: Corpo): number { return PEDACOS.findIndex((p) => Math.abs(c.y - p.y) < 0.6 && Math.abs(c.x - p.x) < p.r + 0.4 && Math.abs(c.z - p.z) < p.r + 0.4); }
  override get voa(): boolean { return this.ultimo >= 4; }
  override get chao(): number { return 1; }
  protected coisas(): readonly Acao[] { return this.olhar >= 4 ? [{ id: 'primeira', ...CAMA_DO_FIM, raio: 3.2, acao: 'Ver a primeira noite' }] : []; }
  protected usarCoisa(): void { this.fechar('Quinta-feira, 23h47. O corpo na cama não dormiu: parou.', 'E você ficou de pé, porque alguém precisava ver.', 'Desta vez, foi você que quis olhar. Agora sabe sair, e sabe voltar.', 'E agora?'); }
  protected override sempre(dt: number, o: Olhar): void {
    const c = o.corpo, onde = this.onde(c);
    if (onde > this.ultimo) this.ultimo = onde;
    const diz = (id: string, fala: string) => { if (!this.ditos.has(id)) { this.ditos.add(id); this.fala = fala; } };
    if (onde === 2) diz('parede', 'Uma parede do seu quarto, sem quarto em volta. Ela brilha.');
    if (onde === 3 && this.ponte < 1) {
      diz('ponte', 'Não há mais chão. A respiração do corpo, longe, vai e volta.');
      this.ponte = o.observando && o.rapidez < 0.25 ? Math.min(1, this.ponte + dt / 9) : Math.max(0, this.ponte - dt * 0.03);
      if (this.ponte === 1) { this.porAPonte(); this.avisar('inteiro'); this.fala = 'A cada respiração, um degrau. Eles ficam.'; }
    }
    if (onde === 4) diz('voo', 'O último pedaço está longe, no alto. Ninguém fez um caminho.');
    // ninguém cai: o vazio devolve
    if (c.y < 0.4 && !this.passando) { const p = PEDACOS[Math.max(0, this.ultimo)]!; this.fala = 'O vazio devolve você.'; this.atravessar({ x: p.x, y: p.y, z: p.z, giro: 0 }); return; }
    const i = this.importante!;
    i.virar(c, dt);
    if (onde !== 5 || this.olhar >= 4) return;
    diz('ele', 'Ele é feito de todos os que você entendeu. Desta vez, não é você que observa.');
    // a regra se inverte: encarado, ele se esconde; diante de quem fica quieto, olha
    this.escondido = limitar(this.escondido + (o.observando ? 3 : -0.8) * dt);
    if (o.observando || this.escondido > 0.2) { if (o.observando) diz('inverte', 'Ele se escondeu. Quem olha, agora, é ele.'); return; }
    if (o.rapidez > 0.2 || dist(c, i) > 9) return;
    const antes = Math.floor(this.olhar);
    this.olhar = Math.min(4, this.olhar + dt / 5.2);
    const agora = Math.floor(this.olhar);
    if (agora === antes) return;
    const v = OLHARES[agora - 1]!;
    this.fala = this.ctx.atitudes[v.id] >= 0.5 ? v.muito : v.pouco;
    this.avisar(agora === 4 ? 'inteiro' : 'parte', Math.min(2, agora - 1));
  }
  override dica(c: Corpo, observa: boolean): { tecla: string; texto: string } | undefined {
    const onde = this.onde(c);
    if (onde === 3 && this.ponte < 1) return observa ? undefined : { tecla: 'mouse', texto: 'Fique parado, segure o botão e respire' };
    if (onde === 5) return this.olhar >= 4 ? { tecla: '', texto: 'Atrás dele, há uma cama' } : { tecla: '', texto: observa ? 'Solte o botão' : 'Fique parado, e deixe que ele olhe' };
    if (this.voa) return { tecla: 'Espaço', texto: 'Segure para voar na direção do olhar' };
    return onde === 0 ? { tecla: 'Espaço', texto: 'Segure para flutuar' } : undefined;
  }
  override guardar(): { seres: string[]; partes: string[] } { return { seres: [], partes: this.ponte === 1 ? ['ponte'] : [] }; }
}

export function criarPlano(capitulo: number, ctx: Contexto, despertos: readonly string[]): Plano {
  return capitulo === 5 ? new NoiteDoSabado(ctx) : capitulo === 6 ? new Escritorio(ctx) : capitulo === 9 ? new SemLugar(ctx) : capitulo === 10 ? new UltimaNoite(ctx) : new Cidade(ctx, capitulo === 8, despertos);
}
