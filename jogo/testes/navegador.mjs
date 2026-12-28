// Joga a primeira noite no Chrome, sem janela, com teclado e mouse. Fotos em testes/saida/.
// Um nome roda só uma parte: `noite` (da chegada à lucidez), `astral` (da projeção ao susto), `manha`,
// `rua` (a segunda noite até o primeiro ser), `seres` (os outros três), `cor` (a rua inteira, o bicho e a parede) `medo` (o medo vence e o cordão puxa),
// `dia` (o trabalho e o quarto da terceira noite), `bicho` (as três partes e flutuar), `mira` (o cachorro, sem corrigir a mira), `alto` (as ilhas e o telefone) ou `obstinado`. A velocidade se mede em medir.mjs.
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
const inicio = Date.now();
const confere = (nome, ok, extra = '') => { console.log(`${ok ? 'ok   ' : 'FALHA'} ${nome} ${extra}`); if (!ok) falhas++; };
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
let estado;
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
  estado = () => p.evaluate(() => { const n = astral.jogo.noite; return { fase: n.fase, tempo: n.tempo, medo: n.medo, foge: n.rua?.bicho.foge, terminou: n.rua?.terminou, ativa: astral.entrada.ativa, x: astral.jogo.corpo.x, z: astral.jogo.corpo.z }; });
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
  // a segunda noite
  const olhaPara = (id) => p.evaluate((id) => { const j = astral.jogo, s = j.noite.rua.seres.find((s) => s.id === id) ?? j.noite.rua.bicho; const c = j.olho.camera.position; if (Math.hypot(c.x - j.corpo.x, c.z - j.corpo.z) > 3) c.set(j.corpo.x, 1.6, j.corpo.z); j.olho.giro = Math.atan2(c.x - s.x, c.z - s.z); }, id);
  const naRua = (seres) => p.evaluate((seres) => { const j = astral.jogo; j.comecar(2, seres); j.noite.fase = 'astral'; j.noite.tempo = 9; j.noite.usar(j.noite.alvo({ x: 1.4, z: 2.4 }, Math.PI)); j.entrarNaFase(); }, seres);
  const vePerto = async (id, dist) => { await p.evaluate((id, dist) => { const j = astral.jogo, s = j.noite.rua.seres.find((s) => s.id === id); Object.assign(j.corpo, { x: s.x + (id === 'gato' ? -1.5 : 0.4), z: s.z + dist, vx: 0, vz: 0 }); j.olho.inclinacao = -0.08; j.noite.rua.medo = 0.1; }, id, dist); await olhaPara(id); };
  /** Segura o botão e mantém o ser à vista, como quem joga, até entender. */
  const observa = async (id, ms) => {
    await p.mouse.down();
    const fim = Date.now() + ms;
    let ok = false;
    while (!ok && Date.now() < fim) {
      await olhaPara(id);
      const longe = await p.evaluate((id) => { const j = astral.jogo, s = j.noite.rua.seres.find((s) => s.id === id); return id !== 'gato' && Math.hypot(s.x - j.corpo.x, s.z - j.corpo.z) > 3.4; }, id);
      if (longe) await p.keyboard.down('KeyW'); else await p.keyboard.up('KeyW');
      await espera(60);
      ok = await p.evaluate((id) => !!astral.jogo.noite.rua?.seres.find((s) => s.id === id).entendido, id); }
    await p.keyboard.up('KeyW');
    await p.mouse.up();
    return ok;
  };
  if (roda('rua')) {
    await p.evaluate(() => { astral.jogo.comecar(2); });
    if (!(await p.evaluate(() => astral.entrada.ativa))) await p.click('#capa');
    await espera(2500); await foto('20-segunda-chegada');
    await poe(0.9, -1.75, 0, -0.06); await espera(400); await p.keyboard.press('KeyE'); await espera(600); await foto('21-gato-no-muro');
    await poe(-0.7, -0.4, 0.7); await espera(300); await p.keyboard.press('KeyE');
    await ate('astral'); await p.waitForFunction(() => astral.jogo.noite.tempo > 3); await poe(0.6, 1, Math.PI + 0.15); await espera(500); await foto('22-porta');
    await poe(1.4, 2.2, Math.PI); await espera(300); await p.keyboard.press('KeyE'); await espera(400);
    confere('a porta leva à rua', (await fase()) === 'rua');
    await espera(3000); await foto('23-rua');
    await vePerto('garca', 7.5); await espera(700); await foto('24-garca-vulto');
    confere('o convite a observar aparece', (await p.$eval('#acao', (e) => e.textContent)).includes('observar'));
    await vePerto('garca', 3.4);
    await p.keyboard.down('ShiftLeft'); await p.waitForFunction(() => astral.jogo.noite.rua.seres[0].entendimento > 0.45, { timeout: 20000 }); await foto('25-garca-meio'); await p.keyboard.up('ShiftLeft');
    confere('observar entende o ser', await observa('garca', 25000));
    await espera(700); await foto('26-garca-cor');
    await espera(3500); await poe(-1, -6, -0.1); await espera(600); await foto('27-mancha');
  }
  if (roda('seres')) {
    await naRua({ garca: 1 }); await espera(300);
    for (const [id, perto, foto1] of [['caracol', 3, '30-caracol'], ['gato', 3.6, '32-gato'], ['mariposa', 3.4, '34-mariposa']]) {
      await vePerto(id, perto + 1.8); await espera(900); await olhaPara(id); await foto(`${foto1}-vulto`);
      await vePerto(id, perto); await espera(900);
      confere(`entende: ${id}`, await observa(id, 28000));
      await espera(1500); await olhaPara(id); await espera(100); await foto(`${foto1}-cor`);
    }
  }
  if (roda('cor')) {
    // o último ser é entendido nesta noite: o bicho aparece, mas foge
    await naRua({ garca: 1, caracol: 1, gato: 1 });
    await p.evaluate(() => { astral.jogo.noite.rua.seres[3].entendimento = 1; });
    await espera(3500); await poe(0, -24, 0.02, 0.02); await espera(500); await foto('36-rua-com-cor');
    await p.evaluate(() => Object.assign(astral.jogo.corpo, { x: 1.5, z: -54 })); await olhaPara('bicho'); await espera(900); await foto('37-bicho');
    await p.waitForFunction(() => astral.jogo.noite.rua.bicho.foge > 5, { timeout: 12000 }); await p.evaluate(() => { astral.jogo.olho.inclinacao = 0.12; }); await espera(200); await foto('38-bicho-sobe');
    await ate('manha', 25000); await espera(2200);
    await poe(-0.55, -0.95, 0.5); await espera(400); await p.keyboard.press('KeyE');
    await p.waitForFunction(() => astral.jogo.noite.desenho > 0.98, { timeout: 12000 }); await foto('39-parede');
    await ate('fim', 15000); await espera(500); await foto('40-fim');
  }
  if (roda('medo')) {
    await naRua({}); await espera(300);
    await vePerto('garca', 2.6);
    await ate('puxado', 25000); await p.waitForFunction(() => astral.jogo.noite.tempo > 1.7); await foto('41-puxado');
    await ate('manha', 9000); await espera(2200);
    await poe(-0.55, -0.95, 0.5); await espera(400); await p.keyboard.press('KeyE');
    await ate('fim', 20000); await espera(400); await foto('42-fim-medo');
    confere('grava para a próxima noite', (await p.evaluate(() => JSON.parse(localStorage.getItem('outself')).noite)) === 3);
    await espera(1500); await p.click('#proxima'); await espera(500);
    confere('dormir de novo leva à terceira noite', (await p.evaluate(() => astral.jogo.noite.numero)) === 3);
  }
  // a terceira noite
  const noite3 = async (faz) => { await p.evaluate((faz) => { const j = astral.jogo; j.comecar(3, { garca: 1, caracol: 1, gato: 1, mariposa: 1 }); if (faz) { j.noite.trabalho = faz.trabalho; j.noite.gesto = faz.gesto; j.noite.partes = faz.partes ?? []; j.noite.fase = 'astral'; j.noite.tempo = 9; j.entrarNaFase(); j.noite.avancar(0.01, false); if (faz.rua) { j.noite.usar(j.noite.alvo({ x: 1.4, z: 2.4 }, Math.PI)); j.entrarNaFase(); } } }, faz); };
  const olhaBicho = () => p.evaluate(() => { const j = astral.jogo, b = j.noite.rua.bicho, c = j.olho.camera.position; j.olho.giro = Math.atan2(c.x - b.x, c.z - b.z); });
  const poeXYZ = (x, y, z, giro, inc = -0.1) => p.evaluate((x, y, z, g, i) => { const j = astral.jogo; Object.assign(j.corpo, { x, y, z, base: y, vx: 0, vy: 0, vz: 0 }); j.olho.giro = g; j.olho.inclinacao = i; }, x, y, z, giro, inc);
  if (roda('dia')) {
    await noite3(); await espera(3200); await foto('50-trabalho');
    await poe(2, -0.6, -0.15); await espera(600); await foto('51-sua-mesa');
    await poe(-0.4, 0.1, 0.75); await espera(600); await foto('52-colega');
    await poe(0, 2.4, Math.PI); await espera(500); await foto('53-elevador'); await p.keyboard.press('KeyE');
    await ate('chegada'); await espera(2600);
    await poe(-0.4, -1.2, 0.1); await espera(400); await p.keyboard.press('KeyE'); await espera(600); await foto('54-telefone');
    confere('o gesto da noite é um só', (await p.evaluate(() => astral.jogo.noite.gesto)) === 'telefone');
    await poe(-0.7, -0.4, 0.7); await espera(300); await p.keyboard.press('KeyE');
    await ate('astral'); await espera(1500); await poe(1.9, -1.3, -0.4); await espera(400); await p.keyboard.press('KeyE'); await espera(700); await foto('55-lembranca');
    confere('a lembrança do adesivo vai junto', await p.evaluate(() => astral.jogo.noite.rua.bicho.lembrancas.has('macaco')));
  }
  if (roda('bicho')) {
    await noite3({ trabalho: 'sair', rua: true }); await espera(3000);
    await p.evaluate(() => { const j = astral.jogo; Object.assign(j.corpo, { x: j.noite.rua.bicho.x, z: j.noite.rua.bicho.z + 7 }); }); await espera(300); await olhaBicho(); await espera(300); await foto('60-bicho-vulto');
    for (const id of ['cachorro', 'macaco', 'guardachuva']) await p.evaluate((id) => astral.jogo.noite.rua.lembrar(id), id);
    await espera(1500); await p.mouse.down();
    const parte = async (n) => { for (let i = 0; i < 260; i++) { await olhaBicho(); await espera(60); if (await p.evaluate((n) => astral.jogo.noite.rua.bicho.partes.size >= n, n)) return true; } return false; };
    confere('a primeira parte ganha cor', await parte(1)); await foto('61-bicho-parte');
    confere('as três partes ganham cor', await parte(3)); await p.mouse.up(); await espera(1800); await olhaBicho(); await espera(100); await foto('62-bicho-inteiro');
    confere('o convite a flutuar aparece', (await p.$eval('#acao', (e) => e.textContent)).includes('flutuar'));
    await poe(0, -44.5, 0.4, 0.05); await espera(700); await p.keyboard.down('Space'); await p.waitForFunction(() => astral.jogo.corpo.y > 1.6, { timeout: 8000 }); await foto('63-flutuando'); await p.keyboard.up('Space');
  }
  // como uma pessoa: mira uma vez, segura o botão e não corrige mais
  if (roda('mira')) {
    await noite3({ trabalho: 'sair', rua: true }); await espera(2500);
    const chega = (d, lado) => p.evaluate((d, lado) => { const j = astral.jogo, b = j.noite.rua.bicho; Object.assign(j.corpo, { x: Math.max(-4, Math.min(4, b.x + lado)), z: b.z + d, vx: 0, vz: 0 }); }, d, lado);
    await chega(8, 1.5); await espera(250); await olhaBicho(); await espera(100);
    await p.mouse.down();
    confere('observar o vulto dá uma pista', await p.waitForFunction(() => astral.jogo.noite.fala.startsWith('Quatro patas') || astral.jogo.noite.rua.bicho.pistas > 0, { timeout: 7000 }).then(() => true, () => false));
    await foto('58-pista'); await p.mouse.up(); await espera(700);
    await p.evaluate(() => { for (const id of ['cachorro', 'macaco', 'guardachuva']) astral.jogo.noite.rua.bicho.sabidas.add(id); });
    await poe(1.5, -3.5, -0.55); await espera(1500); await foto('59-lugar-brilha');
    await p.evaluate(() => astral.jogo.noite.rua.lembrar('cachorro'));
    await chega(5, -1.5); await espera(250); await olhaBicho(); await espera(100);
    await p.mouse.down();
    confere('mostrar a lembrança funciona sem corrigir a mira', await p.waitForFunction(() => astral.jogo.noite.rua.bicho.partes.size === 1, { timeout: 9000 }).then(() => true, () => false));
    await p.mouse.up();
  }
  if (roda('alto')) {
    await noite3({ trabalho: 'sair', gesto: 'telefone', rua: true, partes: ['cachorro', 'macaco', 'guardachuva'] }); await espera(2500);
    await p.evaluate(() => { astral.jogo.noite.rua.ilha = 3; astral.jogo.noite.rua.obstinado.tempo = 0; astral.jogo.noite.rua.obstinado.solto = 9; });
    await poeXYZ(-1.9, 6.72, -54.6, -0.6); await espera(2500); await foto('64-ilhas');
    await poeXYZ(1.4, 8.92, -57.9, 0); await espera(1200); await foto('65-cabine'); await p.keyboard.press('KeyE'); await espera(300);
    confere('atende o telefone', (await fase()) === 'ligacao');
    await p.waitForFunction(() => astral.jogo.noite.tempo > 11, { timeout: 30000 }); await foto('66-pergunta');
    await ate('manha', 20000); await espera(2300); await poe(-0.55, -0.95, 0.5); await espera(400); await p.keyboard.press('KeyE');
    await ate('fim', 25000); await espera(500); await foto('67-fim');
  }
  if (roda('obstinado')) {
    await noite3({ trabalho: 'ficar', gesto: 'computador', rua: true }); await espera(2000); await poe(0, -20, 0.05);
    await p.waitForFunction(() => astral.jogo.noite.rua.obstinado.tempo > 1.5, { timeout: 15000 });
    await poe(0.6, -20, Math.PI + 0.15, -0.05); await espera(500); await foto('70-obstinado');
    await p.mouse.down(); await p.waitForFunction(() => astral.jogo.noite.rua.obstinado.visto === 1, { timeout: 12000 }); await espera(500); await foto('71-obstinado-visto'); await p.mouse.up();
    await noite3({ trabalho: 'sair', rua: true }); await espera(400); await poe(0, -12, Math.PI + 0.1, -0.12);
    await p.waitForFunction(() => astral.jogo.noite.rua.obstinado.solto > 1.2, { timeout: 40000 }); await foto('72-soltou');
    confere('solta de quem saiu na hora', true);
  }
  confere('sem erros no navegador', !erros.length, [...new Set(erros)].slice(0, 5).join(' | '));
} catch (e) { falhas++; console.log('PAROU', e.message, JSON.stringify(await estado?.().catch(() => 0))); } finally { console.log(((Date.now() - inicio) / 1000).toFixed(0), 's'); await navegador.close(); await servidor.close(); }
process.exit(falhas ? 1 : 0);
