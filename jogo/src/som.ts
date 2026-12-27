import type { Fase } from './regras/noite';

type Camada = 'quarto' | 'escritorio' | 'vento' | 'manha';
const MISTURA: Record<Fase, Partial<Record<Camada, number>>> = {
  chegada: { quarto: 1 }, deitando: { quarto: 0.5 }, sonho: { escritorio: 1 }, lucidez: { escritorio: 0.4, vento: 0.5 },
  astral: { vento: 1 }, susto: { vento: 1.8 }, manha: { manha: 1 }, fim: { manha: 0.6 },
};

/** Sons sintéticos. No escuro, só respiração, vento e sons abafados (D-52): não há música ainda. */
export class Som {
  private ctx?: AudioContext;
  private saida!: AudioNode;
  private ruido!: AudioBuffer;
  private camadas = {} as Record<Camada, GainNode>;
  private proximo = { folego: 0, coracao: 0, relogio: 0, passaro: 0, tecla: 0 };
  private fase?: Fase;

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
    if (fase === 'astral') this.sopro(0.05, 700, 0.05, 0.25, 'bandpass', 300);
    else { this.sopro(0.13, 260, 0.006, 0.1, 'lowpass'); this.nota(95, 50, 0.1, 0.09); }
  }
  latido(): void { for (const a of [0, 0.3]) { this.nota(420, 190, 0.05, 0.14, a, 'sawtooth'); } }
  toque(): void { this.nota(330, 330, 0.03, 0.5); }
  puxao(): void { this.sopro(0.75, 160, 1.7, 0.5, 'bandpass', 2400); this.nota(50, 200, 0.3, 2); }
  impacto(): void { this.nota(110, 28, 0.6, 0.9); this.sopro(0.3, 500, 0.01, 0.5, 'lowpass', 90); }
  despertador(): void { for (let i = 0; i < 6; i++) this.nota(880, 880, 0.035, 0.09, i * 0.17 + (i > 2 ? 0.4 : 0), 'square'); }
  risco(): void { this.sopro(0.05, 2600, 0.03, 0.12, 'bandpass', 3400); }

  atualizar(fase: Fase, medo: number, t: number): void {
    const c = this.ctx;
    if (!c || c.state !== 'running') return;
    if (fase !== this.fase) {
      for (const k of Object.keys(this.camadas) as Camada[]) this.camadas[k].gain.setTargetAtTime(MISTURA[fase][k] ?? 0, c.currentTime, 0.7);
      this.fase = fase;
    }
    const p = this.proximo;
    const dorme = fase === 'deitando' || fase === 'astral';
    if ((dorme || fase === 'susto') && t > p.folego) {
      const curto = fase === 'susto' ? 0.4 : 1;
      this.sopro(0.045 + medo * 0.05, 480, 1.1 * curto, 0.5 * curto, 'bandpass', 760);
      setTimeout(() => this.sopro(0.06 + medo * 0.05, 520, 0.4 * curto, 1.5 * curto, 'bandpass', 300), 1750 * curto);
      p.folego = t + 4.3 * curto;
    }
    if (medo > 0.3 && t > p.coracao) {
      this.nota(62, 38, 0.32 * medo, 0.16);
      this.nota(54, 34, 0.24 * medo, 0.18, 0.2);
      p.coracao = t + 1.05 - medo * 0.5;
    }
    if ((fase === 'chegada' || fase === 'deitando') && t > p.relogio) { this.nota(2100, 1500, 0.007, 0.025); p.relogio = t + 1; }
    if (fase === 'sonho' && t > p.tecla) { this.sopro(0.03, 2200, 0.003, 0.03, 'highpass'); p.tecla = t + 0.07 + Math.random() * (Math.random() < 0.12 ? 1.1 : 0.12); }
    if ((fase === 'manha' || fase === 'fim') && t > p.passaro) {
      const base = 2300 + Math.random() * 1300;
      for (let i = 0, n = 2 + Math.floor(Math.random() * 4); i < n; i++) this.nota(base * (1 + 0.12 * Math.random()), base * (0.85 + 0.4 * Math.random()), 0.013, 0.09, i * 0.13);
      p.passaro = t + 0.8 + Math.random() * 2.6;
    }
  }
}
