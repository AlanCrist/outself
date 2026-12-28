import type { NomeDoSer } from './regras/rua';

/** Onde e quando uma voz soa. Serve tanto ao jogo quanto à medição dos testes. */
export interface Boca { c: BaseAudioContext; saida: AudioNode; ruido: AudioBuffer; quando: number; volume: number }
type Curva = readonly [tempo: number, valor: number][];

function curva(p: AudioParam, quando: number, pontos: Curva, vezes = 1): void {
  p.setValueAtTime(Math.max(0.0001, pontos[0]![1] * vezes), quando + pontos[0]![0]);
  for (const [t, v] of pontos.slice(1)) p.exponentialRampToValueAtTime(Math.max(0.0001, v * vezes), quando + t);
}
interface Tom { hz: Curva; forca: Curva; tipo?: OscillatorType; corte?: number; treme?: [hz: number, quanto: number]; desafina?: number }
function tom(b: Boca, o: Tom): void {
  const fim = b.quando + o.forca.at(-1)![0] + 0.03;
  const osc = new OscillatorNode(b.c, { type: o.tipo ?? 'sine', detune: o.desafina ?? 0 });
  curva(osc.frequency, b.quando, o.hz);
  const g = new GainNode(b.c, { gain: 0 });
  curva(g.gain, b.quando, o.forca, b.volume);
  osc.connect(new BiquadFilterNode(b.c, { type: 'lowpass', frequency: o.corte ?? 6000, Q: 1.5 })).connect(g).connect(b.saida);
  if (o.treme) {
    const lfo = new OscillatorNode(b.c, { frequency: o.treme[0] });
    lfo.connect(new GainNode(b.c, { gain: o.treme[1] })).connect(osc.detune);
    lfo.start(b.quando); lfo.stop(fim);
  }
  osc.start(b.quando); osc.stop(fim);
}
function sopro(b: Boca, hz: Curva, forca: Curva, q = 2): void {
  const n = new AudioBufferSourceNode(b.c, { buffer: b.ruido, loop: true });
  const f = new BiquadFilterNode(b.c, { type: 'bandpass', Q: q });
  curva(f.frequency, b.quando, hz);
  const g = new GainNode(b.c, { gain: 0 });
  curva(g.gain, b.quando, forca, b.volume);
  n.connect(f).connect(g).connect(b.saida);
  n.start(b.quando, Math.random() * 2); n.stop(b.quando + forca.at(-1)![0] + 0.03);
}
const depois = (b: Boca, s: number, forca = 1): Boca => ({ ...b, quando: b.quando + s, volume: b.volume * forca });
const golpe = (dura: number, forca = 1): Curva => [[0, 0], [0.008, forca], [dura, 0]];
const onda = (sobe: number, dura: number, forca = 1): Curva => [[0, 0], [sobe, forca], [dura, 0]];

/**
 * A voz do vulto: grave, desafinada e fora de ritmo, para dar medo. Lembra o ser sem dizer o que ele é.
 * Devolve os segundos até ela soar de novo. `aflito` vai de 0 a 1: quanto mais perto, menos pausa.
 */
export type Voz = NomeDoSer | 'bicho' | 'obstinado' | 'ourico' | 'tartaruga' | 'urso' | 'pato' | 'raposa' | 'corvo' | 'girafa' | 'peixe' | 'coruja' | 'baleia' | 'polvo' | 'andorinha' | 'espelho';
export const ASSUSTA: Record<Voz, (b: Boca, aflito: number) => number> = {
  // um mecanismo pesado que falha, e um gemido de ferro
  garca(b, aflito) {
    for (const [s, f] of [[0, 1], [0.62 + Math.random() * 0.25, 0.7]] as const) { const d = depois(b, s, f); tom(d, { hz: [[0, 120], [0.12, 45]], forca: golpe(0.35, 0.9), tipo: 'triangle' }); sopro(d, [[0, 2400], [0.06, 900]], golpe(0.09, 0.8), 6); }
    for (const c of [0, 95]) tom(depois(b, 0.2), { hz: [[0, 146], [1.3, 98]], forca: onda(0.7, 1.9, 0.32), tipo: 'sawtooth', corte: 420, treme: [5.5, 45], desafina: c });
    return 2.7 - aflito * 1.1;
  },
  // algo grande que se arrasta e respira
  caracol(b, aflito) {
    sopro(b, [[0, 130], [0.9, 420], [1.6, 110]], onda(0.8, 1.7, 1.5), 3);
    for (const c of [0, 110]) tom(depois(b, 0.15), { hz: [[0, 52], [0.8, 74], [1.7, 41]], forca: onda(0.7, 1.8, 0.75), tipo: 'sawtooth', corte: 430, treme: [9, 60], desafina: c });
    return 3.1 - aflito * 1.1;
  },
  // rosnado que vira chiado
  gato(b, aflito) {
    tom(b, { hz: [[0, 58], [0.6, 88], [1.3, 50]], forca: onda(0.5, 1.4, 0.95), tipo: 'sawtooth', corte: 520, treme: [27, 260] });
    tom(b, { hz: [[0, 61], [0.6, 96], [1.3, 53]], forca: onda(0.5, 1.4, 0.6), tipo: 'square', corte: 340, treme: [23, 220] });
    if (Math.random() < 0.3 + aflito * 0.4) sopro(depois(b, 1.05), [[0, 5200], [0.7, 2600]], onda(0.08, 0.75, 0.8), 1);
    return 2.6 - aflito * 1;
  },
  // o vibrar do aparelho, com um agudo que não se resolve
  mariposa(b, aflito) {
    for (let i = 0; i < 3; i++) for (const c of [0, 100]) tom(depois(b, i * 0.24), { hz: [[0, 92], [0.2, 84]], forca: [[0, 0], [0.02, 0.45], [0.17, 0.4], [0.21, 0]], tipo: 'square', corte: 620, treme: [38, 180], desafina: c });
    for (const hz of [1174, 1244]) tom(depois(b, 0.3), { hz: [[0, hz], [1.2, hz * 0.9]], forca: onda(0.7, 1.3, 0.1), treme: [6, 30] });
    return 2.3 - aflito * 1.2;
  },
  // um riso baixo que não combina com o corpo, e um uivo por baixo
  bicho(b, aflito) {
    for (let i = 0; i < 4; i++) for (const c of [0, 100]) tom(depois(b, i * 0.17, 1 - i * 0.16), { hz: [[0, 150 - i * 9], [0.05, 205 - i * 12], [0.14, 108 - i * 6]], forca: golpe(0.16, 0.5), tipo: 'sawtooth', corte: 560, desafina: c });
    for (const c of [0, 90]) tom(depois(b, 0.8), { hz: [[0, 82], [0.6, 123], [1.5, 78]], forca: onda(0.5, 1.6, 0.42), tipo: 'sawtooth', corte: 380, treme: [4.5, 50], desafina: c });
    return 3.4 - aflito;
  },
  // uma pilha de louça que quase cai, e um bufo
  ourico(b, aflito) {
    for (let i = 0; i < 5; i++) { const d = depois(b, i * 0.11 + Math.random() * 0.05, 0.75 + Math.random() * 0.3); for (const hz of [310, 437, 566]) tom(d, { hz: [[0, hz], [0.1, hz * 0.94]], forca: golpe(0.13, 0.2), tipo: 'triangle', corte: 900 }); tom(d, { hz: [[0, 120], [0.06, 70]], forca: golpe(0.12, 0.5) }); }
    sopro(depois(b, 0.65), [[0, 620], [0.5, 240]], onda(0.12, 0.7, 1), 2);
    return 2.9 - aflito;
  },
  // barro que se arrasta, e uma lâmpada que zumbe
  tartaruga(b, aflito) {
    sopro(b, [[0, 160], [0.8, 340], [1.7, 120]], onda(0.7, 1.8, 1.3), 4);
    for (const c of [0, 115]) tom(depois(b, 0.3), { hz: [[0, 60], [1.6, 57]], forca: onda(0.6, 1.8, 0.6), tipo: 'sawtooth', corte: 380, treme: [7, 30], desafina: c });
    return 3.6 - aflito;
  },
  // um ronco que para no meio
  urso(b, aflito) {
    for (const c of [0, 90]) tom(b, { hz: [[0, 66], [0.9, 92], [1.5, 60]], forca: onda(0.8, 1.6, 0.8), tipo: 'sawtooth', corte: 360, treme: [19, 190], desafina: c });
    sopro(depois(b, 1.7), [[0, 300], [0.5, 170]], onda(0.2, 0.6, 1), 2);
    return 3.6 - aflito;
  },
  // papel molhado, e uma buzina ao longe, grave
  pato(b, aflito) {
    sopro(b, [[0, 700], [0.4, 260]], onda(0.05, 0.5, 0.9), 3);
    for (const s of [0.3, 0.75]) for (const c of [0, 100]) tom(depois(b, s), { hz: [[0, 118], [0.3, 92]], forca: onda(0.05, 0.36, 0.55), tipo: 'sawtooth', corte: 520, desafina: c });
    return 3.2 - aflito;
  },
  // água que nunca chega a ferver, e uma tampa que bate
  raposa(b, aflito) {
    sopro(b, [[0, 240], [1.1, 520], [1.7, 200]], onda(0.9, 1.8, 1.1), 3);
    for (let i = 0; i < 5; i++) tom(depois(b, 0.5 + i * 0.13), { hz: [[0, 190], [0.06, 120]], forca: golpe(0.09, 0.5), tipo: 'triangle', corte: 700 });
    return 3 - aflito;
  },
  // folhas que se viram depressa, e um grasnado baixo
  corvo(b, aflito) {
    for (let i = 0; i < 5; i++) sopro(depois(b, i * 0.1), [[0, 900], [0.07, 420]], golpe(0.09, 0.8), 2);
    for (const s of [0.6, 1]) for (const c of [0, 110]) tom(depois(b, s), { hz: [[0, 168], [0.1, 190], [0.3, 104]], forca: onda(0.03, 0.32, 0.55), tipo: 'sawtooth', corte: 640, treme: [31, 300], desafina: c });
    return 2.7 - aflito * 1.2;
  },
  // uma impressora com o papel preso
  girafa(b, aflito) {
    for (let i = 0; i < 4; i++) { const d = depois(b, i * 0.27); tom(d, { hz: [[0, 98], [0.12, 132], [0.22, 96]], forca: onda(0.04, 0.24, 0.6), tipo: 'square', corte: 420 }); sopro(d, [[0, 1100], [0.18, 500]], golpe(0.2, 0.5), 4); }
    tom(depois(b, 1.2), { hz: [[0, 233], [0.5, 220]], forca: onda(0.02, 0.5, 0.22), tipo: 'square', corte: 700 });
    return 3.2 - aflito;
  },
  // plástico que se esbarra, em cardume
  peixe(b, aflito) {
    for (let i = 0; i < 9; i++) tom(depois(b, i * 0.08 + Math.random() * 0.05), { hz: [[0, 330 - (i % 3) * 50], [0.04, 190]], forca: golpe(0.06, 0.34), tipo: 'triangle', corte: 800 });
    for (const c of [0, 100]) tom(b, { hz: [[0, 110], [1, 98]], forca: onda(0.5, 1.2, 0.3), tipo: 'sawtooth', corte: 340, desafina: c });
    return 2.8 - aflito;
  },
  // um pio grave e o zumbido de um semáforo
  coruja(b, aflito) {
    for (const s of [0, 0.7]) for (const c of [0, 90]) tom(depois(b, s), { hz: [[0, 146], [0.2, 164], [0.55, 110]], forca: onda(0.12, 0.6, 0.6), tipo: 'triangle', corte: 480, desafina: c });
    tom(b, { hz: [[0, 100], [1.4, 100]], forca: onda(0.2, 1.5, 0.3), tipo: 'sawtooth', corte: 420, treme: [12, 40] });
    return 3 - aflito;
  },
  // um motor que canta, muito embaixo
  baleia(b) {
    for (const c of [0, 80]) tom(b, { hz: [[0, 48], [1.2, 82], [2.6, 44]], forca: onda(1, 2.8, 0.95), tipo: 'sawtooth', corte: 330, treme: [3, 60], desafina: c });
    return 5;
  },
  // relé, cabo e um minuto que bate
  polvo(b, aflito) {
    tom(b, { hz: [[0, 150], [0.05, 58]], forca: golpe(0.3, 1), tipo: 'triangle', corte: 600 });
    for (const c of [0, 100]) tom(depois(b, 0.2), { hz: [[0, 100], [1.2, 102]], forca: onda(0.3, 1.4, 0.4), tipo: 'sawtooth', corte: 420, treme: [8, 40], desafina: c });
    return 3 - aflito;
  },
  // couro que range, e asas que não abrem
  andorinha(b, aflito) {
    for (let i = 0; i < 5; i++) sopro(depois(b, i * 0.15), [[0, 520], [0.1, 230]], golpe(0.13, 1), 2);
    for (const c of [0, 95]) tom(depois(b, 0.8), { hz: [[0, 196], [0.3, 233], [0.7, 156]], forca: onda(0.15, 0.75, 0.4), tipo: 'triangle', corte: 620, desafina: c });
    return 3 - aflito;
  },
  // todos ao mesmo tempo, muito baixo
  espelho(b) {
    for (const hz of [73, 98, 131]) tom(b, { hz: [[0, hz], [2.4, hz * 0.97]], forca: onda(1, 2.6, 0.4), tipo: 'sawtooth', corte: 340, treme: [4, 40] });
    return 4;
  },
  // o grampeador que mastiga
  obstinado(b) {
    for (const s of [0, 0.21, 0.42, 0.7]) { const d = depois(b, s); tom(d, { hz: [[0, 170], [0.05, 62]], forca: golpe(0.12, 0.8), tipo: 'square', corte: 480 }); sopro(depois(b, s + 0.02), [[0, 1500], [0.05, 700]], golpe(0.06, 0.55), 4); }
    return 5;
  },
};

/** A voz verdadeira, depois de entendido (D-55): curta, macia e no tom da música. */
export const ACALMA: Record<Voz, (b: Boca) => number> = {
  // relógio de cuco
  garca(b) {
    for (const [s, hz] of [[0, 659.3], [0.34, 523.3]] as const) { const d = depois(b, s); tom(d, { hz: [[0, hz], [0.3, hz * 0.995]], forca: onda(0.04, 0.42, 0.5) }); tom(d, { hz: [[0, hz * 2], [0.3, hz * 2]], forca: onda(0.03, 0.2, 0.07) }); }
    return 5.5 + Math.random() * 4;
  },
  // bolhas preguiçosas
  caracol(b) {
    for (const [s, hz] of [[0, 196], [0.26, 261.6], [0.46, 329.6]] as const) tom(depois(b, s), { hz: [[0, hz * 0.72], [0.11, hz * 1.25], [0.24, hz]], forca: onda(0.05, 0.3, 0.75) });
    return 5 + Math.random() * 4;
  },
  // miado curto, e o ronronar
  gato(b) {
    tom(b, { hz: [[0, 480], [0.12, 784], [0.42, 587]], forca: onda(0.09, 0.46, 0.34), tipo: 'triangle', corte: 2300 });
    for (let i = 0; i < 16; i++) tom(depois(b, 0.6 + i * 0.075, 0.6 + 0.4 * Math.sin((i / 15) * Math.PI)), { hz: [[0, 176], [0.05, 128]], forca: golpe(0.07, 0.34), tipo: 'triangle' });
    return 4.5 + Math.random() * 3.5;
  },
  // um toque de telefone que dá vontade de atender
  mariposa(b) {
    [784, 1046.5, 1318.5, 1046.5].forEach((hz, i) => { const d = depois(b, i * 0.15); tom(d, { hz: [[0, hz], [0.5, hz]], forca: golpe(0.75, 0.3) }); tom(d, { hz: [[0, hz * 2], [0.3, hz * 2]], forca: golpe(0.35, 0.06) }); });
    return 5.5 + Math.random() * 4;
  },
  // um latido curto, com riso
  bicho(b) {
    for (const [s, hz] of [[0, 392], [0.2, 523.3], [0.62, 659.3], [0.74, 784], [0.86, 659.3]] as const) tom(depois(b, s), { hz: [[0, hz * 0.7], [0.05, hz * 1.12], [0.16, hz]], forca: onda(0.03, 0.2, 0.42), tipo: 'triangle', corte: 2400 });
    return 5 + Math.random() * 4;
  },
  // xícaras que se tocam, e uma fungada
  ourico(b) {
    for (const [s, hz] of [[0, 1318.5], [0.13, 1568], [0.3, 1046.5]] as const) { const d = depois(b, s); tom(d, { hz: [[0, hz], [0.4, hz]], forca: golpe(0.45, 0.3) }); tom(d, { hz: [[0, hz * 2.76], [0.1, hz * 2.76]], forca: golpe(0.14, 0.05) }); }
    for (const s of [0.75, 0.9]) sopro(depois(b, s), [[0, 1500], [0.08, 2400]], onda(0.04, 0.1, 0.25), 2);
    return 5 + Math.random() * 4;
  },
  // um sino de barro, sem pressa
  tartaruga(b) {
    for (const [s, hz] of [[0, 392], [0.7, 523.3]] as const) { const d = depois(b, s); tom(d, { hz: [[0, hz], [1, hz]], forca: golpe(1.4, 0.5) }); tom(d, { hz: [[0, hz * 2.4], [0.3, hz * 2.4]], forca: golpe(0.35, 0.05) }); }
    return 6 + Math.random() * 4;
  },
  // um bocejo, e um ronco leve
  urso(b) {
    for (const hz of [196, 293.7]) tom(b, { hz: [[0, hz * 0.8], [0.4, hz * 1.2], [1.2, hz * 0.75]], forca: onda(0.4, 1.3, 0.45), tipo: 'triangle', corte: 1300 });
    sopro(depois(b, 1.5), [[0, 420], [0.7, 260]], onda(0.4, 0.9, 0.3), 1);
    return 6 + Math.random() * 4;
  },
  // dois grasnidos contentes
  pato(b) {
    for (const [s, hz] of [[0, 392], [0.22, 440], [0.38, 523.3]] as const) tom(depois(b, s), { hz: [[0, hz * 0.85], [0.05, hz], [0.14, hz * 0.8]], forca: onda(0.02, 0.17, 0.4), tipo: 'sawtooth', corte: 1500 });
    return 5 + Math.random() * 4;
  },
  // a chaleira apita, e alguém ri
  raposa(b) {
    tom(b, { hz: [[0, 784], [0.5, 1046.5], [0.9, 1046.5]], forca: onda(0.4, 1, 0.16) });
    for (const [s, hz] of [[1.05, 659.3], [1.18, 587.3], [1.31, 659.3], [1.44, 523.3]] as const) tom(depois(b, s), { hz: [[0, hz * 1.12], [0.1, hz]], forca: onda(0.02, 0.13, 0.32), tipo: 'triangle', corte: 2200 });
    return 5.5 + Math.random() * 4;
  },
  // um crocitar manso, e o clique da caneta
  corvo(b) {
    for (const [s, hz] of [[0, 329.6], [0.3, 392]] as const) tom(depois(b, s), { hz: [[0, hz * 1.1], [0.2, hz]], forca: onda(0.03, 0.24, 0.34), tipo: 'triangle', corte: 1700, treme: [22, 60] });
    for (const s of [0.8, 0.92]) tom(depois(b, s), { hz: [[0, 1568], [0.03, 1318.5]], forca: golpe(0.05, 0.2) });
    return 6 + Math.random() * 4;
  },
  // a impressora termina, enfim
  girafa(b) {
    [523.3, 659.3, 784].forEach((hz, i) => tom(depois(b, i * 0.16), { hz: [[0, hz], [0.3, hz]], forca: golpe(0.5, 0.32) }));
    sopro(depois(b, 0.6), [[0, 1800], [0.4, 900]], onda(0.1, 0.5, 0.2), 2);
    return 5.5 + Math.random() * 4;
  },
  // bolhas miúdas
  peixe(b) {
    [659.3, 784, 880, 1046.5, 784].forEach((hz, i) => tom(depois(b, i * 0.1), { hz: [[0, hz * 0.7], [0.07, hz]], forca: onda(0.02, 0.12, 0.3) }));
    return 5 + Math.random() * 4;
  },
  // dois pios redondos
  coruja(b) {
    for (const [s, hz] of [[0, 392], [0.42, 329.6]] as const) tom(depois(b, s), { hz: [[0, hz * 0.95], [0.1, hz], [0.36, hz * 0.94]], forca: onda(0.08, 0.4, 0.6) });
    return 6 + Math.random() * 4;
  },
  // um canto comprido
  baleia(b) {
    for (const hz of [220, 330]) tom(b, { hz: [[0, hz], [0.8, hz * 1.33], [2.2, hz * 0.9]], forca: onda(0.7, 2.4, 0.42), treme: [4, 18] });
    return 8 + Math.random() * 4;
  },
  // um minuto que bate, sem pressa, dentro da água
  polvo(b) {
    for (const [s, hz] of [[0, 261.6], [0.3, 392], [0.5, 523.3]] as const) tom(depois(b, s), { hz: [[0, hz * 0.8], [0.1, hz * 1.1], [0.3, hz]], forca: onda(0.05, 0.4, 0.5) });
    return 6 + Math.random() * 4;
  },
  // o trissar de quem voltou
  andorinha(b) {
    [1318.5, 1568, 1396.9, 1760, 1568].forEach((hz, i) => tom(depois(b, i * 0.09), { hz: [[0, hz * 0.85], [0.05, hz], [0.08, hz * 0.92]], forca: onda(0.015, 0.1, 0.24) }));
    return 5 + Math.random() * 4;
  },
  // um pouco de cada um
  espelho(b) {
    [329.6, 523.3, 392, 659.3, 784].forEach((hz, i) => tom(depois(b, i * 0.24), { hz: [[0, hz], [0.8, hz]], forca: onda(0.06, 1, 0.24), tipo: i % 2 ? 'sine' : 'triangle', corte: 2000 }));
    return 7 + Math.random() * 4;
  },
  // um suspiro, enfim
  obstinado(b) {
    sopro(b, [[0, 900], [1.1, 420]], onda(0.35, 1.2, 0.9), 1);
    for (const hz of [329.6, 392]) tom(b, { hz: [[0, hz * 1.12], [1, hz]], forca: onda(0.3, 1.3, 0.28), tipo: 'triangle', corte: 1500 });
    return 60;
  },
};
