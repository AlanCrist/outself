// Joga a primeira noite no Chrome, sem janela, com teclado e mouse. Fotos em testes/saida/.
// `noite` (da chegada à lucidez) ou `astral` (da projeção ao susto) ou `manha` roda só uma parte. A velocidade se mede em medir.mjs.
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';
import { createServer } from 'vite';

const parte = process.argv[2];
const roda = (n) => !parte || parte === n;
const raiz = fileURLToPath(new URL('..', import.meta.url));
const saida = `${raiz}testes/saida`;
mkdirSync(saida, { recursive: true });
const servidor = await createServer({ root: raiz, server: { port: 5299, strictPort: false }, logLevel: 'error' });
await servidor.listen();
const navegador = await puppeteer.launch({ executablePath: process.env.CHROME ?? '/bin/google-chrome', headless: true, ignoreDefaultArgs: ['--disable-gpu'], args: ['--use-angle=gl-egl', '--ignore-gpu-blocklist', '--no-first-run'] });
let falhas = 0;
const confere = (nome, ok, extra = '') => { console.log(`${ok ? 'ok   ' : 'FALHA'} ${nome} ${extra}`); if (!ok) falhas++; };
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
try {
  const p = await navegador.newPage();
  const erros = [];
  p.on('pageerror', (e) => erros.push(e.message));
  p.on('console', (m) => { if (['error', 'warn'].includes(m.type())) erros.push(m.text()); });
  await p.setViewport({ width: 960, height: 540 });
  await p.goto(servidor.resolvedUrls.local[0], { waitUntil: 'load' });
  await p.waitForFunction('window.astral');
  await espera(600);
  const foto = (n) => p.screenshot({ path: `${saida}/${n}.jpg`, type: 'jpeg', quality: 88 });
  const fase = () => p.evaluate(() => astral.jogo.noite.fase);
  const ate = (f, ms = 15000) => p.waitForFunction((f) => astral.jogo.noite.fase === f, { timeout: ms }, f);
  const poe = (x, z, giro, inc = -0.12) => p.evaluate((x, z, g, i) => { const j = astral.jogo; Object.assign(j.corpo, { x, z, vx: 0, vz: 0 }); j.olho.giro = g; j.olho.inclinacao = i; }, x, z, giro, inc);
  const segura = async (t, ms) => { await p.keyboard.down(t); await espera(ms); await p.keyboard.up(t); };
  await foto('0-capa');
  await p.click('#capa');
  await espera(300);
  confere('clicar na capa começa', await p.evaluate(() => astral.entrada.ativa));
  await p.evaluate(() => astral.fixar());
  if (roda('noite')) {
  await espera(3000);
  await foto('1-chegada');
  const antes = await p.evaluate(() => astral.jogo.corpo.z);
  await p.keyboard.down('KeyW');
  confere('W anda para a frente', await p.waitForFunction((z) => astral.jogo.corpo.z < z - 0.3, { timeout: 5000 }, antes).then(() => true, () => false));
  await p.keyboard.up('KeyW');
  const g0 = await p.evaluate(() => astral.jogo.olho.giro);
  await p.mouse.move(500, 200); await p.mouse.move(700, 200); await espera(200);
  confere('o mouse gira a câmera', (await p.evaluate(() => astral.jogo.olho.giro)) !== g0);
  await poe(1.9, -1.3, -0.45); await espera(500); await p.keyboard.press('KeyE'); await espera(700); await foto('2-computador');
  await poe(0.9, -1.75, 0, -0.06); await espera(500); await p.keyboard.press('KeyE'); await espera(700); await foto('3-janela');
  await poe(2.2, 2.4, Math.PI + 0.2); await espera(500); await p.keyboard.press('KeyE'); await espera(700); await foto('4-gancho');
  confere('achou as três origens', (await p.evaluate(() => astral.jogo.noite.vistos.size)) === 3);
  await poe(-0.7, -0.4, 0.7); await espera(400); await p.keyboard.press('KeyE');
  await p.waitForFunction(() => astral.jogo.noite.fase === 'deitando' && astral.jogo.noite.tempo > 2, { timeout: 9000 }); await foto('5-dormindo');
  await ate('sonho'); await espera(2200); await foto('6-sonho');
  await segura('KeyW', 1500);
  await poe(0, -28.6, 0); await espera(900); await foto('7-cama-no-sonho');
  await segura('KeyW', 700); await p.keyboard.press('KeyE');
  await espera(500);
  confere('tocar na cama traz a lucidez', (await fase()) === 'lucidez');
  }
  if (parte === 'astral') await p.evaluate(() => { astral.jogo.noite.fase = 'lucidez'; astral.jogo.noite.tempo = 4; });
  if (roda('astral')) {
  await ate('astral'); await espera(3500); await foto('8-astral');
  await poe(0.4, 0.5, -2.2); await espera(700); await foto('9-astral-cordao');
  await poe(0.9, 0.9, 1.25, -0.2); await espera(500); await foto('10-ve-o-corpo');
  await ate('susto'); await p.waitForFunction(() => astral.jogo.noite.tempo > 0.6); await foto('11-susto'); await p.waitForFunction(() => astral.jogo.noite.tempo > 2.1); await foto('12-puxao');
  await ate('manha');
  }
  if (parte === 'manha') await p.evaluate(() => { astral.jogo.noite.fase = 'susto'; astral.jogo.noite.tempo = 4; });
  if (roda('manha')) {
  await ate('manha'); await espera(2300); await foto('13-manha');
  await poe(-0.55, -0.95, 0.5); await espera(400); await p.keyboard.press('KeyE');
  await p.waitForFunction(() => astral.jogo.noite.desenho > 0.95, { timeout: 12000 }); await foto('14-desenho');
  await ate('fim', 15000); await espera(500); await foto('15-fim');
  confere('a tela final solta o mouse', !(await p.evaluate(() => astral.entrada.ativa)));
  await espera(1500);
  await p.click('#denovo'); await espera(700);
  confere('dá para jogar de novo', (await fase()) === 'chegada' && (await p.evaluate(() => astral.entrada.ativa)));
  }
  confere('sem erros no navegador', !erros.length, [...new Set(erros)].slice(0, 5).join(' | '));
} finally { await navegador.close(); await servidor.close(); }
process.exit(falhas ? 1 : 0);
