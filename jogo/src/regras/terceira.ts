import type { Ponto } from './geometria';
import { BANCO, CARRO, ILHAS, PONTO_DE_ONIBUS, PORTA_DA_RUA, PORTAO } from './lugares';

export type Trabalho = 'ficar' | 'ajudar' | 'sair';
export type Gesto = 'telefone' | 'bolsa' | 'computador' | 'planta';
/** O dia, e o que ficou das noites anteriores. */
export interface Dia { trabalho?: Trabalho; gesto?: Gesto; habito: number; partes: readonly Origem[]; flutua: boolean }
export const SEM_DIA: Dia = { habito: 0, partes: [], flutua: false };

export type Origem = 'cachorro' | 'macaco' | 'guardachuva';
interface Lembranca { id: Origem; pista: string; direta: string; lembra: string; reconhece: string }
/** As partes do primeiro ser importante e de onde vieram (D-48). */
export const PARTES: readonly Lembranca[] = [
  { id: 'cachorro', pista: 'Quatro patas de quem espera no portão.', direta: 'As patas lembram o cachorro do vizinho. O portão dele fica no começo da rua.', lembra: 'O cachorro do vizinho espera aqui toda noite. Você sempre passa direto.', reconhece: 'O corpo é do cachorro do portão.' },
  { id: 'macaco', pista: 'Um sorriso que já esteve colado em uma tela.', direta: 'O sorriso lembra o adesivo do computador, no seu quarto. Dá para entrar em casa.', lembra: 'O adesivo de macaco. É a única coisa sua nesta mesa.', reconhece: 'A cara é do macaco do adesivo.' },
  { id: 'guardachuva', pista: 'Um rabo que não abre. Alguém o esqueceu.', direta: 'O rabo lembra o seu guarda-chuva. O ponto de ônibus fica no fim da rua.', lembra: 'O seu guarda-chuva. Ficou no ônibus, e ninguém voltou para buscar.', reconhece: 'O rabo é o guarda-chuva perdido.' },
];
export interface Lugar extends Ponto { id: string; raio: number; acao: string; origem?: Origem; fala: string }
/** Na rua, o que se pode lembrar. O banco e o carro não são de ninguém: ajudam a pensar. */
export const LEMBRAVEIS: readonly Lugar[] = [
  { id: 'portao', ...PORTAO, x: PORTAO.x - 0.4, raio: 2, acao: 'Olhar o portão do vizinho', origem: 'cachorro', fala: PARTES[0]!.lembra },
  { id: 'ponto', x: PONTO_DE_ONIBUS.x + 0.2, z: PONTO_DE_ONIBUS.z, raio: 2, acao: 'Olhar o banco do ponto', origem: 'guardachuva', fala: PARTES[2]!.lembra },
  { id: 'banco', ...BANCO, raio: 1.7, acao: 'Olhar o banco da praça', fala: 'Um banco. Você nunca se sentou nele.' },
  { id: 'carro', ...CARRO, raio: 2.4, acao: 'Olhar o carro', fala: 'O carro do vizinho. Não lembra ninguém.' },
];

const dist = (a: Ponto, b: Ponto) => Math.hypot(a.x - b.x, a.z - b.z);
const limitar = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export type Noticia = 'pista' | 'lembrou' | 'parte' | 'inteiro' | 'agarrou' | 'desculpa' | 'soltou';

/** O cachorro com cara de macaco e rabo de guarda-chuva. Entende-se levando a ele a lembrança de cada parte (D-41). */
export class Bicho implements Ponto {
  x = 3.4; z = -60; y = 0; giro = 0;
  /** Só se deixa conhecer em uma noite que já começa com a rua entendida. Antes, foge. */
  foge = 0;
  andando = 0;
  abre = 0;
  readonly partes: Set<Origem>;
  readonly lembrancas = new Set<Origem>();
  /** Quanto da parte que está sendo reconhecida já apareceu. */
  private agora?: Origem;
  private quanto = 0;
  private volta = 0;
  private pistas = 0;
  /** As partes de que já se teve pista: o lugar de cada uma passa a brilhar. */
  readonly sabidas = new Set<Origem>();
  private olhado = 0;
  constructor(readonly ativo: boolean, partes: readonly Origem[]) { this.partes = new Set(partes); if (ativo) { this.x = 0; this.z = -19; } if (this.inteiro) this.abre = 1; }
  get inteiro(): boolean { return this.partes.size === 3; }
  parte(i: number): number { const id = PARTES[i]!.id; return this.partes.has(id) ? 1 : this.agora === id ? this.quanto : 0; }
  assusta(d: number): number { return !this.ativo || this.inteiro || this.lembrancas.size ? 0 : 0.75 * limitar((8 - d) / 6) * (1 - this.partes.size * 0.25); }

  private ir(p: Ponto, v: number, dt: number): void {
    const d = dist(this, p);
    if (d < 0.1) return;
    const k = Math.min(1, (v * dt) / d);
    this.x += (p.x - this.x) * k; this.z += (p.z - this.z) * k;
    this.andando = v;
    this.olhar(p, dt);
  }
  private olhar(p: Ponto, dt: number): void {
    const falta = Math.atan2(this.x - p.x, this.z - p.z) - this.giro;
    this.giro += Math.atan2(Math.sin(falta), Math.cos(falta)) * (1 - Math.exp(-dt * 5));
  }
  /** Devolve uma notícia, se algo aconteceu, e o que dizer. */
  avancar(dt: number, c: Ponto & { y: number }, observando: boolean, ilha: number): { noticia?: Noticia; fala?: string } {
    this.andando = 0;
    const d = dist(this, c);
    if (this.inteiro) {
      // de guarda-chuva aberto, mostra o caminho: espera sobre a próxima ilha
      this.abre = Math.min(1, this.abre + dt / 0.8);
      const alvo = ILHAS[Math.min(ilha, ILHAS.length - 1)]!;
      const perto = dist(c, ILHAS[0]!) < 14 || ilha > 0;
      const lado = perto ? { x: alvo.x + alvo.r * 0.72, z: alvo.z - 0.3 } : { x: c.x + 1.4, z: c.z - 1.6 };
      if (dist(this, lado) > 0.3) this.ir(lado, Math.min(4.5, 0.6 + dist(this, lado) * 0.9), dt); else this.olhar(c, dt);
      const y = perto ? alvo.y + 0.3 : c.y + 0.45;
      this.y += (y - this.y) * (1 - Math.exp(-dt * 1.4));
      return {};
    }
    if (this.lembrancas.size) {
      // quem traz uma lembrança desperta a curiosidade dele
      if (d > 3 && d < 16) this.ir(c, 1.9, dt); else if (d >= 16) this.rondar(dt); else this.olhar(c, dt);
      if (observando && d < 6) {
        this.agora ??= [...this.lembrancas][0];
        this.quanto = Math.min(1, this.quanto + dt / 2.6);
        if (this.quanto === 1) {
          const id = this.agora!;
          this.partes.add(id); this.lembrancas.delete(id);
          this.agora = undefined; this.quanto = 0;
          return this.inteiro ? { noticia: 'inteiro', fala: 'Ele abre o guarda-chuva, sobe um pouco e espera por você.' } : { noticia: 'parte', fala: PARTES.find((p) => p.id === id)!.reconhece };
        }
      }
      return {};
    }
    if (d < 5.5) { this.ir({ x: limitar(this.x + (this.x - c.x), -3.5, 3.5), z: limitar(this.z + (this.z < c.z ? -4 : 4), -52, -5) }, 2, dt); }
    else if (d < 9) this.olhar(c, dt); else this.rondar(dt);
    // observado, dá uma pista por vez do que ele é feito
    this.olhado = observando && d < 10 ? this.olhado + dt : 0;
    if (this.olhado > 0.9) {
      this.olhado = -4.2;
      const faltam = PARTES.filter((p) => !this.partes.has(p.id));
      const p = faltam[this.pistas++ % faltam.length]!;
      // na primeira vez, um enigma; depois, o lugar
      const fala = this.sabidas.has(p.id) ? p.direta : p.pista;
      this.sabidas.add(p.id);
      return { noticia: 'pista', fala };
    }
    return {};
  }
  private rondar(dt: number): void {
    this.volta += dt * 0.11;
    this.ir({ x: Math.sin(this.volta * 2.7) * 2.6, z: -27 + Math.cos(this.volta) * 17 }, 1.5, dt);
  }
}

const DESCULPAS = ['"Só mais uma hora."', '"Amanhã você descansa."', '"Se você parar, quem faz?"', '"É só responder esta."', '"Todo mundo fica até tarde."'];
/** Quanto do cordão ele toma. */
export const PESO = 0.35;
/** Um obstinado: vive do hábito de trabalhar demais e gruda no cordão. Só solta quando a atitude do dia muda (D-63). */
export class Obstinado {
  /** Segundos desde que agarrou o cordão; negativo, ainda a caminho. */
  tempo = -5;
  solto = 0;
  visto = 0;
  private ditas = 0;
  private proxima = 7;
  readonly firme: boolean;
  private readonly segura: number;
  readonly existe: boolean;
  constructor(dia: Dia) {
    this.firme = dia.trabalho === 'ficar' || dia.gesto === 'computador';
    this.existe = !!dia.trabalho && (dia.habito > 0 || this.firme);
    this.segura = dia.trabalho === 'ajudar' ? 60 : 13;
  }
  get preso(): boolean { return this.existe && this.tempo >= 0 && !this.solto; }
  /** O hábito depois desta noite. */
  get habito(): number { return this.existe && !this.solto ? 1 : 0; }
  avancar(dt: number, encarado: boolean): { noticia?: Noticia; fala?: string } {
    if (!this.existe) return {};
    if (this.solto) { this.solto += dt; return {}; }
    const antes = this.tempo;
    this.tempo += dt;
    if (antes < 0 && this.tempo >= 0) return { noticia: 'agarrou', fala: 'Alguma coisa se agarrou ao cordão. Ele ficou mais curto.' };
    if (this.tempo < 0) return {};
    if (!this.firme && this.tempo > this.segura) { this.solto = 0.001; return { noticia: 'soltou', fala: 'Hoje ele não teve do que se alimentar. Soltou o cordão.' }; }
    if (encarado && this.visto < 1) {
      this.visto = Math.min(1, this.visto + dt / 3);
      if (this.visto === 1) return { fala: this.firme ? 'Um grampeador com mãos de gravata. Ser visto não o incomoda: ele se alimenta das suas horas.' : 'Um grampeador com mãos de gravata. Está magro. Mal consegue segurar.' };
    }
    if (this.tempo > this.proxima) { this.proxima = this.tempo + 15; return { noticia: 'desculpa', fala: DESCULPAS[this.ditas++ % DESCULPAS.length]! }; }
    return {};
  }
  /** Agarrado ao cordão, logo atrás de quem joga. */
  onde(c: Ponto, porta: Ponto = PORTA_DA_RUA): Ponto {
    const dx = porta.x - c.x, dz = porta.z - c.z, d = Math.hypot(dx, dz) || 1, k = Math.min(2.4, d * 0.6) / d;
    return { x: c.x + dx * k, z: c.z + dz * k };
  }
}
