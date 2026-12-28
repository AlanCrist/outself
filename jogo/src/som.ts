import type { Fase } from './regras/noite';
import type { NomeDoSer, Ser } from './regras/rua';
import { ACALMA, ASSUSTA, type Voz } from './vozes';

/** Quem tem voz na rua além dos seres simples. `chave` separa dois que falam com a mesma voz. */
export interface Falante { id: Voz; x: number; z: number; claro: boolean; peso: number; espera?: boolean; alcance?: number; chave?: string }

type Camada = 'quarto' | 'escritorio' | 'vento' | 'manha';
/** Quatro acordes, em hertz. Cada ser entendido toca a sua parte da mesma música (D-52). */
const ACORDES = [[174.6, 220, 261.6, 329.6], [130.8, 196, 246.9, 329.6], [220, 261.6, 329.6, 392], [196, 246.9, 293.7, 329.6]] as const;
const FLAUTA: Record<number, number> = { 0: 659.3, 6: 587.3, 8: 523.3, 14: 587.3, 16: 659.3, 22: 784, 24: 587.3 };
const COLCHEIA = 60 / 76 / 2;
const MISTURA: Record<Fase, Partial<Record<Camada, number>>> = { dias: {}, induzir: { quarto: 0.6, vento: 0.5 }, final: { manha: 1 }, partida: { manha: 1 },
  trabalho: { escritorio: 0.75 }, saindo: { escritorio: 0.25 }, ligacao: { vento: 0.3 },
  chegada: { quarto: 1 }, deitando: { quarto: 0.5 }, sonho: { escritorio: 1 }, lucidez: { escritorio: 0.4, vento: 0.5 },
  astral: { vento: 1 }, susto: { vento: 1.8 }, rua: { vento: 0.75 }, puxado: { vento: 1.8 }, volta: { vento: 0.4 }, entrada: { quarto: 1 }, casa: { vento: 0.6, quarto: 0.35 }, repouso: { vento: 0.25, quarto: 0.4 }, sabado: { manha: 1 }, passeio: { manha: 0.4 }, atravessa: { vento: 0.5 }, plano: { vento: 0.65 }, manha: { manha: 1 }, fim: { manha: 0.6 },
};

/** Sons sintéticos. No escuro, só respiração, vento e sons abafados (D-52): não há música ainda. */
export class Som {
  private ctx?: AudioContext;
  private saida!: AudioNode;
  private ruido!: AudioBuffer;
  private camadas = {} as Record<Camada, GainNode>;
  private proximo = { folego: 0, coracao: 0, relogio: 0, passaro: 0, tecla: 0 };
  private fase?: Fase;
  private compasso = { colcheia: 0, quando: 0 };
  private vozes: Partial<Record<string, number>> = {};

  ligar(): void {
    if (this.ctx) { void this.ctx.resume(); return; }
    const c = (this.ctx = new AudioContext());
    const comp = new DynamicsCompressorNode(c, { threshold: -18, ratio: 4 });
    comp.connect(new GainNode(c, { gain: 0.9 })).connect(c.destination);
    this.saida = comp;
    this.ruido = c.createBuffer(1, c.sampleRate * 4, c.sampleRate);
    const d = this.ruido.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    for (const k of ['quarto', 'escritorio', 'vento', 'manha'] as const) (this.camadas[k] = new GainNode(c, { gain: 0 })).connect(comp);
    const chiado = (para: AudioNode, corte: number, volume: number, onda = 0, ritmo = 0.1) => {
      const f = new BiquadFilterNode(c, { type: 'lowpass', frequency: corte });
      const n = new AudioBufferSourceNode(c, { buffer: this.ruido, loop: true });
      n.connect(f).connect(new GainNode(c, { gain: volume })).connect(para);
      n.start();
      if (onda) { const o = new OscillatorNode(c, { frequency: ritmo }); o.connect(new GainNode(c, { gain: onda })).connect(f.frequency); o.start(); }
    };
    const tom = (para: AudioNode, hz: number, volume: number, type: OscillatorType = 'sine') => { const o = new OscillatorNode(c, { frequency: hz, type }); o.connect(new BiquadFilterNode(c, { frequency: 700 })).connect(new GainNode(c, { gain: volume })).connect(para); o.start(); };
    chiado(this.camadas.quarto, 190, 0.1);
    tom(this.camadas.quarto, 60, 0.012);
    chiado(this.camadas.escritorio, 420, 0.05);
    tom(this.camadas.escritorio, 120, 0.02, 'sawtooth');
    tom(this.camadas.escritorio, 240.7, 0.009, 'sawtooth');
    chiado(this.camadas.vento, 340, 0.17, 190, 0.09);
    tom(this.camadas.vento, 55, 0.05);
    tom(this.camadas.vento, 82.8, 0.028);
    chiado(this.camadas.manha, 900, 0.018);
    this.fase = undefined;
  }
  /** A cada noite, o relógio das vozes recomeça. */
  calar(): void { this.vozes = {}; }
  pausar(): void { void this.ctx?.suspend(); }

  /** Um sopro de ruído filtrado, com subida e descida. */
  private sopro(volume: number, hz: number, sobe: number, desce: number, tipo: BiquadFilterType = 'bandpass', ate = hz): void {
    const c = this.ctx;
    if (!c || c.state !== 'running') return;
    const t = c.currentTime;
    const n = new AudioBufferSourceNode(c, { buffer: this.ruido, loop: true });
    const f = new BiquadFilterNode(c, { type: tipo, frequency: hz, Q: 0.8 });
    f.frequency.exponentialRampToValueAtTime(ate, t + sobe + desce);
    const g = new GainNode(c, { gain: 0.0001 });
    g.gain.exponentialRampToValueAtTime(volume, t + sobe);
    g.gain.exponentialRampToValueAtTime(0.0001, t + sobe + desce);
    n.connect(f).connect(g).connect(this.saida);
    n.start(t, Math.random() * 3);
    n.stop(t + sobe + desce);
  }
  private nota(hz: number, ate: number, volume: number, dura: number, atraso = 0, type: OscillatorType = 'sine'): void {
    const c = this.ctx;
    if (!c || c.state !== 'running') return;
    const t = c.currentTime + atraso;
    const o = new OscillatorNode(c, { frequency: hz, type });
    o.frequency.setValueAtTime(hz, t);
    o.frequency.exponentialRampToValueAtTime(ate, t + dura);
    const g = new GainNode(c, { gain: 0.0001 });
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(volume, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dura);
    o.connect(g).connect(this.saida);
    o.start(t);
    o.stop(t + dura + 0.02);
  }
  passo(fase: Fase): void {
    if (['astral', 'rua', 'casa', 'repouso', 'plano', 'atravessa'].includes(fase)) this.sopro(0.05, 700, 0.05, 0.25, 'bandpass', 300);
    else { this.sopro(0.13, 260, 0.006, 0.1, 'lowpass'); this.nota(95, 50, 0.1, 0.09); }
  }
  latido(): void { for (const a of [0, 0.3]) { this.nota(420, 190, 0.05, 0.14, a, 'sawtooth'); } }
  toque(): void { this.nota(330, 330, 0.03, 0.5); }
  puxao(): void { this.sopro(0.75, 160, 1.7, 0.5, 'bandpass', 2400); this.nota(50, 200, 0.3, 2); }
  impacto(): void { this.nota(110, 28, 0.6, 0.9); this.sopro(0.3, 500, 0.01, 0.5, 'lowpass', 90); }
  despertador(): void { for (let i = 0; i < 6; i++) this.nota(880, 880, 0.035, 0.09, i * 0.17 + (i > 2 ? 0.4 : 0), 'square'); }
  /** O telefone, na última manhã. */
  telefone(): void { for (const a of [0, 0.4]) for (const k of [0, 0.06, 0.12, 0.18]) this.nota(1175, 1175, 0.03, 0.07, a + k, 'triangle'); }
  risco(): void { this.sopro(0.05, 2600, 0.03, 0.12, 'bandpass', 3400); }

  atualizar(fase: Fase, medo: number, t: number): void {
    const c = this.ctx;
    if (!c || c.state !== 'running') return;
    if (fase !== this.fase) {
      for (const k of Object.keys(this.camadas) as Camada[]) this.camadas[k].gain.setTargetAtTime(MISTURA[fase][k] ?? 0, c.currentTime, 0.7);
      this.fase = fase;
    }
    const p = this.proximo;
    const dorme = fase === 'deitando' ||  fase === 'astral';
    if ((dorme || fase === 'susto') && t > p.folego) {
      const curto = fase === 'susto' ? 0.4 : 1;
      this.sopro(0.045 + medo * 0.05, 480, 1.1 * curto, 0.5 * curto, 'bandpass', 760);
      setTimeout(() => this.sopro(0.06 + medo * 0.05, 520, 0.4 * curto, 1.5 * curto, 'bandpass', 300), 1750 * curto);
      p.folego = t + 4.3 * curto;
    }
    if ((fase === 'rua' || fase === 'casa' || fase === 'plano') && t > p.folego) { this.sopro(0.02 + medo * 0.07, 480, 1 - medo * 0.4, 0.5, 'bandpass', 760); p.folego = t + 4.6 - medo * 2.6; }
    if (medo > 0.3 && t > p.coracao) {
      this.nota(62, 38, 0.32 * medo, 0.16);
      this.nota(54, 34, 0.24 * medo, 0.18, 0.2);
      p.coracao = t + 1.05 - medo * 0.5;
    }
    if ((fase === 'chegada' || fase === 'deitando' || fase === 'entrada') && t > p.relogio) { this.nota(2100, 1500, 0.007, 0.025); p.relogio = t + 1; }
    if (fase === 'sonho' && t > p.tecla) { this.sopro(0.03, 2200, 0.003, 0.03, 'highpass'); p.tecla = t + 0.07 + Math.random() * (Math.random() < 0.12 ? 1.1 : 0.12); }
    if ((fase === 'manha' || fase === 'final' || fase === 'partida' || fase === 'fim' || fase === 'sabado') && t > p.passaro) {
      const base = 2300 + Math.random() * 1300;
      for (let i = 0, n = 2 + Math.floor(Math.random() * 4); i < n; i++) this.nota(base * (1 + 0.12 * Math.random()), base * (0.85 + 0.4 * Math.random()), 0.013, 0.09, i * 0.13);
      p.passaro = t + 0.8 + Math.random() * 2.6;
    }
  }

  /** Uma parte ganhou cor: uma nota a mais do acorde. O ser inteiro: o acorde todo. */
  parte(i: number): void { this.nota([392, 523.3, 659.3][i]!, [392, 523.3, 659.3][i]!, 0.09, 1.6); this.nota([784, 1046.5, 1318.5][i]!, [784, 1046.5, 1318.5][i]!, 0.03, 1.1, 0.03); }
  entendido(): void { [261.6, 329.6, 392, 523.3, 659.3, 784, 1046.5].forEach((hz, i) => this.nota(hz, hz, 0.08, 2.8, i * 0.09)); this.sopro(0.12, 400, 1.2, 2, 'bandpass', 3000); }
  sobressalto(): void { this.nota(150, 60, 0.35, 0.5, 0, 'triangle'); this.sopro(0.22, 900, 0.02, 0.35, 'bandpass', 250); }
  fechou(): void { this.sopro(0.18, 700, 0.01, 0.12, 'lowpass', 200); this.nota(130, 80, 0.16, 0.12); }

  /** Uma voz vinda de um lugar: no lado certo do ouvido, e abafada de longe. */
  private falar(id: Voz, claro: boolean, s: { x: number; z: number }, o: { x: number; z: number; giro: number }, longe: number, peso: number, d: number): number {
    const c = this.ctx!, dx = s.x - o.x, dz = s.z - o.z;
    const pan = new StereoPannerNode(c, { pan: Math.max(-0.85, Math.min(0.85, (dx * Math.cos(o.giro) - dz * Math.sin(o.giro)) / (d || 1))) });
    pan.connect(this.saida);
    const abafa = new BiquadFilterNode(c, { type: 'lowpass', frequency: 900 + 7000 * (1 - d / longe) ** 2 });
    abafa.connect(pan);
    const boca = { c, saida: abafa, ruido: this.ruido, quando: c.currentTime + 0.02, volume: (1 - d / longe) ** 1.5 * (claro ? 0.16 : 0.3 * peso) };
    return claro ? ACALMA[id](boca) : ASSUSTA[id](boca, Math.max(0, 1 - d / 9));
  }
  /** Uma voz solta, perto do ouvido: o obstinado falando, ou soltando o cordão. */
  dizer(id: Voz, claro: boolean): void { if (this.ctx?.state === 'running') this.falar(id, claro, { x: 0, z: 1.5 }, { x: 0, z: 0, giro: 0 }, 20, 0.8, 1.5); }
  chacoalho(): void { for (let i = 0; i < 9; i++) this.nota(900 + ((i * 7) % 5) * 170, 850, 0.035, 0.06, i * 0.09, 'triangle'); }
  agua(): void { this.sopro(0.1, 900, 0.2, 0.9, 'bandpass', 500); [0, 0.2, 0.35, 0.6].forEach((a, i) => this.nota(520 + i * 60, 760 + i * 60, 0.03, 0.09, a)); }
  interruptor(): void { this.sopro(0.12, 2600, 0.003, 0.03, 'highpass'); this.nota(180, 120, 0.06, 0.05); }
  /** Um passarinho ao longe: o sono está acabando. */
  passarinho(): void { for (let i = 0; i < 3; i++) this.nota(2500 + i * 180, 2300, 0.01, 0.09, i * 0.13); }
  /** Uma respiração inteira: sobe por dois segundos e desce por três. */
  respiro(): void { this.sopro(0.07, 420, 2, 0.4, 'bandpass', 800); setTimeout(() => this.sopro(0.08, 560, 0.5, 2.4, 'bandpass', 260), 2300); this.nota(196, 196, 0.05, 4.2); this.nota(294, 294, 0.025, 4.2, 0.4); }
  lembranca(): void { [523.3, 784, 1046.5].forEach((hz, i) => this.nota(hz, hz * 1.003, 0.06, 1.8, i * 0.13)); }
  /** Atravessar: o som do outro lado chega abafado, e se abre. */
  atravessar(): void { this.sopro(0.3, 180, 0.8, 0.9, 'lowpass', 2600); this.nota(98, 196, 0.14, 1.6); this.nota(294, 588, 0.03, 1.5, 0.2); }
  /** Alguma coisa largada, sem estrago. A cada uma, uma nota mais alta. */
  cair(n: number): void { this.sopro(0.14, 420, 0.005, 0.12, 'lowpass', 160); this.nota(150, 80, 0.14, 0.14); const hz = [261.6, 293.7, 329.6, 392, 440, 523.3, 587.3, 659.3][(n - 1) % 8]!; this.nota(hz, hz, 0.07, 1.8, 0.12); }
  decolar(): void { this.sopro(0.3, 300, 1.4, 2.2, 'bandpass', 2200); [261.6, 392, 523.3, 784].forEach((hz, i) => this.nota(hz, hz * 1.003, 0.07, 2.4, i * 0.16)); }
  anel(n: number): void { const hz = [523.3, 587.3, 659.3, 784, 880, 1046.5, 1174.7, 1318.5, 1568][n % 9]!; this.nota(hz, hz, 0.08, 1.3); this.nota(hz * 1.5, hz * 1.5, 0.03, 1, 0.05); }
  /** O vento de quem voa: só enquanto a tecla está segura. */
  vento(forca: number): void { if (forca > 0.1) this.sopro(0.05 * forca, 500, 0.4, 0.7, 'bandpass', 900 + forca * 900); }
  subir(): void { this.sopro(0.07, 380, 0.5, 0.9, 'bandpass', 1300); this.nota(261.6, 392, 0.03, 0.9); }

  /** Os sons dos vultos, que se ouvem antes de vê-los, e a música de quem já foi entendido. */
  rua(seres: readonly Pick<Ser, 'id' | 'x' | 'z' | 'entendido' | 'entendimento' | 'fechado' | 'desde'>[], o: { x: number; z: number; giro: number }, t: number, outros: readonly Falante[] = []): void {
    const c = this.ctx;
    if (!c || c.state !== 'running') return;
    // logo depois do acorde da descoberta vem a voz verdadeira
    const todos: Falante[] = [...seres.map((s) => ({ id: s.id, x: s.x, z: s.z, claro: s.entendido, peso: (1 - s.entendimento * 0.6) * (1 - s.fechado * 0.6), espera: s.entendido && s.desde < 1.9 })), ...outros];
    for (const s of todos) {
      const chave = s.chave ?? s.id;
      if (s.espera) { this.vozes[chave] = 0; continue; }
      if (t < (this.vozes[chave] ?? 0)) continue;
      const d = Math.hypot(s.x - o.x, s.z - o.z), longe = s.alcance ?? (s.claro ? 16 : 22);
      if (d > longe) continue;
      this.vozes[chave] = t + this.falar(s.id, s.claro, s, o, longe, s.peso, d);
    }
    const tem = (id: NomeDoSer) => seres.some((s) => s.id === id && s.entendido);
    const m = this.compasso;
    if (m.quando < c.currentTime) m.quando = c.currentTime + 0.05;
    while (m.quando < c.currentTime + 0.12) {
      const n = m.colcheia++ % 32, em = m.quando - c.currentTime;
      m.quando += COLCHEIA;
      const acorde = ACORDES[Math.floor(n / 8)]!;
      if (tem('garca')) { const hz = acorde[[0, 2, 1, 3, 2, 1, 3, 2][n % 8]!]! * 2; this.nota(hz, hz, n % 4 ? 0.028 : 0.045, 0.7, em, 'triangle'); }
      if (tem('caracol') && [0, 3, 4].includes(n % 8)) { const hz = acorde[0] / (acorde[0] > 180 ? 2 : 1) / (n % 8 === 3 ? 0.667 : 1); this.nota(hz, hz, 0.15, 1.1, em); this.nota(hz * 2, hz * 2, 0.03, 0.7, em, 'triangle'); }
      const flauta = FLAUTA[n];
      if (tem('gato') && flauta) { this.nota(flauta, flauta * 1.004, 0.05, 1.9, em); this.nota(flauta * 2, flauta * 2, 0.008, 1.2, em); }
      // o cachorro-macaco traz o compasso
      if (outros.some((s) => s.id === 'bicho' && s.claro)) { if (n % 8 === 0 || n % 8 === 5) this.nota(120, 52, 0.16, 0.22, em); if (n % 4 === 2) this.nota(1900, 1500, 0.012, 0.05, em, 'triangle'); }
      if (tem('mariposa') && n % 8 === 0) { for (const hz of acorde) this.tapete(hz, em); }
      if (tem('mariposa') && n % 8 === 5) this.nota(acorde[3] * 4, acorde[3] * 4, 0.014, 1.8, em);
    }
  }
  private tapete(hz: number, atraso: number): void {
    const c = this.ctx!, t = c.currentTime + atraso, dura = COLCHEIA * 8;
    const g = new GainNode(c, { gain: 0 });
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.022, t + 0.9);
    g.gain.setValueAtTime(0.022, t + dura - 0.3);
    g.gain.linearRampToValueAtTime(0, t + dura + 0.7);
    const f = new BiquadFilterNode(c, { type: 'lowpass', frequency: 950 });
    f.connect(g).connect(this.saida);
    for (const d of [-5, 5]) { const o = new OscillatorNode(c, { frequency: hz, type: 'sawtooth', detune: d }); o.connect(f); o.start(t); o.stop(t + dura + 0.8); }
  }
}
