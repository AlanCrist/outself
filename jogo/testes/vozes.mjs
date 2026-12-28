// Mede as vozes dos seres sem ouvi-las: volume, pico e altura do timbre (centro do espectro).
// O vulto deve soar mais grave que o ser entendido, e nenhum pode estourar.
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';
import { createServer } from 'vite';
const servidor = await createServer({ root: fileURLToPath(new URL('..', import.meta.url)), server: { port: 5499 }, logLevel: 'error' });
await servidor.listen();
const b = await puppeteer.launch({ executablePath: process.env.CHROME ?? '/bin/google-chrome', headless: true, args: ['--no-first-run'] });
let falhas = 0;
try {
  const p = await b.newPage();
  await p.goto(servidor.resolvedUrls.local[0]);
  const r = await p.evaluate(async () => {
    const { ASSUSTA, ACALMA } = await import('/src/vozes.ts');
    const saida = [];
    for (const id of Object.keys(ASSUSTA)) for (const [tipo, vozes, volume] of [['vulto', ASSUSTA, 0.3], ['entendido', ACALMA, 0.16]]) {
      const c = new OfflineAudioContext(1, 48000 * 2.6, 48000);
      const ruido = c.createBuffer(1, 48000 * 4, 48000), d = ruido.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      vozes[id]({ c, saida: c.destination, ruido, quando: 0.01, volume }, 0.5);
      const x = (await c.startRendering()).getChannelData(0);
      let pico = 0, soma = 0;
      for (const v of x) { pico = Math.max(pico, Math.abs(v)); soma += v * v; }
      // energia por faixa, por correlação com senos
      let peso = 0, total = 0;
      for (let hz = 40; hz < 8000; hz *= 1.06) {
        let e = 0;
        for (let k = 0; k + 4096 < x.length; k += 8192) { let re = 0, im = 0; for (let i = 0; i < 4096; i++) { const a = (2 * Math.PI * hz * i) / 48000; re += x[k + i] * Math.cos(a); im += x[k + i] * Math.sin(a); } e += re * re + im * im; }
        peso += e * Math.log2(hz); total += e;
      }
      saida.push({ id, tipo, pico, volume: 20 * Math.log10(Math.sqrt(soma / x.length)), centro: 2 ** (peso / total) });
    }
    return saida;
  });
  for (const v of r) console.log(v.id.padEnd(9), v.tipo.padEnd(10), `pico ${v.pico.toFixed(2)}  volume ${v.volume.toFixed(0)} dB  centro ${v.centro.toFixed(0)} Hz`);
  for (let i = 0; i < r.length; i += 2) {
    const ok = r[i].centro < r[i + 1].centro && r[i].pico < 0.9 && r[i + 1].pico < 0.4 && r[i + 1].volume > -50;
    if (!ok) falhas++;
    console.log(ok ? 'ok   ' : 'FALHA', r[i].id);
  }
} finally { await b.close(); await servidor.close(); }
process.exit(falhas ? 1 : 0);
