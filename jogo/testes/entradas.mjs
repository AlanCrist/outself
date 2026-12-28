// Mede o maior quadro ao entrar em cada lugar (o tempo em que a imagem fica parada). Um número roda só uma noite.
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';
import { createServer } from 'vite';
const servidor = await createServer({ root: fileURLToPath(new URL('..', import.meta.url)), server: { port: 5899 }, logLevel: 'error' });
await servidor.listen();
const b = await puppeteer.launch({ executablePath: process.env.CHROME ?? '/bin/google-chrome', headless: true, ignoreDefaultArgs: ['--disable-gpu'], args: ['--use-angle=gl-egl', '--ignore-gpu-blocklist', '--no-first-run'] });
try {
  for (const cap of process.argv[2] ? [Number(process.argv[2])] : [5, 6, 7, 8, 9, 10]) {
    const p = await b.newPage();
    await p.setViewport({ width: 1280, height: 720 });
    await p.goto(servidor.resolvedUrls.local[0]);
    await p.waitForFunction('window.astral');
    await p.click('#capa');
    await p.evaluate((cap) => {
      astral.fixar();
      window.q = []; let a = performance.now(); const f = () => { const t = performance.now(); q.push([Math.round(t - a), astral.jogo.noite.fase]); a = t; requestAnimationFrame(f); }; requestAnimationFrame(f);
      const j = astral.jogo; j.comecar(cap, { garca: 1, caracol: 1, gato: 1, mariposa: 1 }, { feitas: cap - 1, conhecidos: [], despertos: [], atendeu: true, casa: { ourico: 1, partes: ['vaso', 'abajur', 'ima'] }, meio: { capitulo: cap, partes: [], seres: [] } });
      j.noite.sabado = 'descansar'; j.noite.fase = 'atravessa'; j.noite.tempo = 1.25;
    }, cap);
    await p.waitForFunction(() => astral.jogo.noite.fase === 'plano' && astral.jogo.noite.tempo > 2, { timeout: 40000 }).catch(() => console.log('não andou em 40 s'));
    const r = await p.evaluate(() => ({ q: q.filter((x) => x[0] > 80), programas: astral.renderer.info.programs.length }));
    console.log(`noite ${cap}`, r.q.map((x) => `${x[1]} ${x[0]} ms`).join(', '), `| ${r.programas} programas`);
    await p.close();
  }
} finally { await b.close(); await servidor.close(); }
