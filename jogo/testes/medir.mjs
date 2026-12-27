// Mede o tempo de quadro em cada lugar e o peso das sombras.
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';
import { createServer } from 'vite';
const servidor = await createServer({ root: fileURLToPath(new URL('..', import.meta.url)), server: { port: 5399 }, logLevel: 'error' });
await servidor.listen();
const b = await puppeteer.launch({ executablePath: process.env.CHROME ?? '/bin/google-chrome', headless: true, ignoreDefaultArgs: ['--disable-gpu'], args: ['--use-angle=gl-egl', '--ignore-gpu-blocklist', '--no-first-run'] });
try {
  const p = await b.newPage();
  await p.setViewport({ width: 1280, height: 720 });
  await p.goto(servidor.resolvedUrls.local[0]);
  await p.waitForFunction('window.astral');
  await p.click('#capa');
  await p.evaluate(() => astral.fixar());
  console.log(await p.evaluate(() => { const g = astral.renderer.getContext(); const e = g.getExtension('WEBGL_debug_renderer_info'); return e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : '?'; }));
  const mede = () => p.evaluate(() => new Promise((r) => { let n = 0; const i = performance.now(); const f = () => (performance.now() - i < 1500 ? (n++, requestAnimationFrame(f)) : r(Math.round(n / 1.5))); f(); }));
  const caso = async (nome, faz) => { await p.evaluate(faz); await new Promise((r) => setTimeout(r, 500)); console.log(nome.padEnd(34), await mede(), 'quadros/s'); };
  const info = () => p.evaluate(() => { const r = astral.renderer.info.render; return `${r.calls} chamadas, ${Math.round(r.triangles / 1000)} mil triângulos`; });
  await caso('noite', () => {});
  console.log(await info());
  await caso('noite, sem sombras', () => { astral.jogo.quarto.cena.traverse((o) => { if (o.isLight) { o.userData.s = o.castShadow; o.castShadow = false; } }); });
  await caso('astral', () => { const j = astral.jogo; j.quarto.cena.traverse((o) => { if (o.isLight) o.castShadow = o.userData.s; }); j.noite.fase = 'astral'; j.noite.tempo = 0; j.entrarNaFase(); });
  await caso('sonho', () => { const j = astral.jogo; j.noite.fase = 'sonho'; j.entrarNaFase(); });
  await caso('manhã', () => { const j = astral.jogo; j.noite.fase = 'manha'; j.noite.tempo = 0; j.entrarNaFase(); });
} finally { await b.close(); await servidor.close(); }
