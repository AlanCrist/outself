// Joga a primeira noite no Chrome, sem janela, com teclado e mouse. Fotos em testes/saida/.
// Um nome roda só uma parte: `noite` (da chegada à lucidez), `astral` (da projeção ao susto), `manha`,
// `rua` (a segunda noite até o primeiro ser), `seres` (os outros três), `cor` (a rua inteira, o bicho e a parede) `medo` (o medo vence e o cordão puxa),
// `dia` (o trabalho e o quarto da terceira noite), `bicho` (as três partes e flutuar), `mira` (o cachorro, sem corrigir a mira), `alto` (as ilhas e o telefone) `obstinado`,
// `casa` (a quarta noite, acordado: chegar, regar e apagar), `ourico` (a cozinha no astral), `tartaruga` (as três partes) `repouso` (a última cena).
// Noites 5 a 9: `sabado` (o dia e a parede oeste), `sabados` (os quatro lugares), `escritorio`, `arquivo`, `cidade`, `vizinhos`, `andorinha`, `voo` (os três destinos) `sem`.
// Noite 10: `induzir`, `ultima`, `manhas` (a cena final com outras atitudes) ou `historia` (gravar e recomeçar). A velocidade se mede em medir.mjs.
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
  confere('não há volta a noites passadas', !(await p.$('[data-noite]')) && !(await p.$('#denovo')));
  await p.click('#proxima'); await espera(700);
  confere('só dá para continuar', (await fase()) === 'chegada' && (await p.evaluate(() => astral.jogo.noite.numero)) === 2 && (await p.evaluate(() => astral.entrada.ativa)));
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
  // a quarta noite
  const noite4 = (o = {}) => p.evaluate((o) => { const j = astral.jogo; j.comecar(4, { garca: 1, caracol: 1, gato: 1, mariposa: 1 }, { partes: ['cachorro', 'macaco', 'guardachuva'], atendeu: true, habito: 0, viuObstinado: true, casa: o.casa }); j.noite.trabalho = o.trabalho ?? 'sair'; if (o.fase === 'entrada') { j.noite.fase = 'saindo'; j.noite.tempo = 4; } if (o.fase === 'casa') { j.noite.fase = 'astral'; j.noite.tempo = 9; j.entrarNaFase(); j.noite.avancar(0.01, false); j.noite.usar(j.noite.alvo({ x: 1.4, z: 2.4 }, Math.PI)); j.entrarNaFase(); } }, o);
  const mira = (id) => p.evaluate((id) => { const j = astral.jogo, s = j.noite.casa[id], c = j.olho.camera.position; j.olho.giro = Math.atan2(c.x - s.x, c.z - s.z); }, id);
  if (roda('casa')) {
    await noite4({ fase: 'entrada' }); await ate('entrada'); await espera(3300); await foto('80-entrada');
    await poe(-0.6, 1.9, 0.75, -0.1); await espera(700); await foto('81-sala');
    await poe(2.2, 1.6, -0.55, -0.1); await espera(700); await foto('82-cozinha');
    await poe(4.55, -2.4, -0.15, -0.1); await espera(700); await p.keyboard.press('KeyE'); await espera(700); await foto('83-ima');
    await poe(0.45, -2.6, 0, -0.25); await espera(500); await p.keyboard.press('KeyE'); await espera(700); await foto('84-abajur-apagado');
    await poe(-2.6, -2.7, 0.05, -0.2); await espera(500); await p.keyboard.press('KeyE'); await espera(700); await foto('85-vaso-regado');
    confere('cuidou das duas coisas', await p.evaluate(() => astral.jogo.noite.daCasa.regou && astral.jogo.noite.daCasa.apagou));
    await poe(0, 4.9, Math.PI); await espera(500); await foto('86-corredor'); await p.keyboard.press('KeyE');
    await ate('chegada'); await espera(400);
    confere('entra no quarto pela porta', (await estado()).z > 2);
  }
  if (roda('ourico')) {
    await noite4({ fase: 'casa' }); await espera(3500); await foto('87-casa-astral');
    await poe(-0.6, 1.9, 0.75, -0.1); await espera(900); await foto('88-sala-astral');
    await poe(2.8, 0.3, 0, -0.18); await espera(700); await mira('ourico'); await espera(400); await foto('89-ourico-vulto');
    const vai = async (ms) => { const fim = Date.now() + ms; let ok = false, segura = false; while (!ok && Date.now() < fim) { await mira('ourico'); const e = await p.evaluate(() => { const c = astral.jogo.noite.casa, u = c.ourico; return { ok: u.entendido, e: u.encarado, longe: Math.hypot(u.x - astral.jogo.corpo.x, u.z - astral.jogo.corpo.z) }; }); ok = e.ok; if (segura ? e.e > 2.9 : e.e < 0.1) { segura = !segura; await (segura ? p.mouse.down() : p.mouse.up()); } await (e.longe > 2.4 ? p.keyboard.down('KeyW') : p.keyboard.up('KeyW')); await espera(50); } await p.mouse.up(); await p.keyboard.up('KeyW'); return ok; };
    confere('com pausas, entende o ouriço', await vai(40000)); await espera(900); await mira('ourico'); await espera(100); await foto('90-ourico-cor');
  }
  if (roda('tartaruga')) {
    await noite4({ fase: 'casa', casa: { regou: true, apagou: true } }); await espera(2500);
    const perto = (d) => p.evaluate((d) => { const j = astral.jogo, t = j.noite.casa.tartaruga; Object.assign(j.corpo, { x: Math.min(4.7, t.x + 0.3), z: t.z + d, vx: 0, vz: 0 }); j.olho.inclinacao = -0.16; }, d);
    await perto(3); await espera(300); await mira('tartaruga'); await espera(300); await foto('91-tartaruga-vulto');
    await p.mouse.down();
    confere('observá-la dá uma pista', await p.waitForFunction(() => astral.jogo.noite.casa.tartaruga.sabidas.size > 0, { timeout: 8000 }).then(() => true, () => false));
    await espera(900); await foto('92-pista'); await p.mouse.up();
    await p.evaluate(() => { astral.jogo.noite.vistos.add('vaso'); });
    await perto(2.7); await espera(300); await mira('tartaruga'); await p.mouse.down();
    confere('diante do vaso, o casco ganha cor sem corrigir a mira', await p.waitForFunction(() => astral.jogo.noite.casa.tartaruga.partes.has('vaso'), { timeout: 12000 }).then(() => true, () => false)); await foto('93-casco'); await p.mouse.up();
    await p.evaluate(() => { const c = astral.jogo.noite.casa; for (const id of ['abajur', 'ima']) c.tartaruga.partes.add(id); c.ourico.entendimento = 1; });
    await espera(1800); await perto(2.6); await espera(200); await mira('tartaruga'); await espera(500); await foto('94-tartaruga-inteira');
    confere('ela vai para o quarto', await p.evaluate(() => astral.jogo.noite.casa.tartaruga.inteiro));
    await espera(1500); await poe(-0.6, 1.9, 0.6, -0.12); await espera(900); await foto('95-casa-com-cor');
  }
  if (roda('repouso')) {
    await noite4({ fase: 'casa', casa: { regou: true, apagou: true, ourico: 1, partes: ['vaso', 'abajur', 'ima'] } }); await espera(1000);
    await p.evaluate(() => { const j = astral.jogo, t = j.noite.casa.tartaruga; t.inteiro = true; Object.assign(t, { x: 0, z: 4.6 }); Object.assign(j.corpo, { x: 0.3, z: 5.4 }); j.olho.giro = Math.PI; });
    await espera(400); await p.keyboard.press('KeyE'); await ate('repouso', 3000); await espera(3400); await foto('96-repouso');
    confere('a dica de respirar aparece', await p.waitForFunction(() => document.getElementById('acao').textContent.includes('respire'), { timeout: 5000 }).then(() => true, () => false));
    await p.mouse.down(); await p.waitForFunction(() => astral.jogo.noite.folego >= 1, { timeout: 25000 }); await p.mouse.up(); await foto('97-ficar');
    await p.waitForFunction(() => astral.jogo.noite.fala.startsWith('Do que'), { timeout: 12000 }); await espera(700); await foto('98-pergunta');
    await ate('manha', 15000); await espera(2300); await poe(-0.55, -0.95, 0.5); await espera(400); await p.keyboard.press('KeyE');
    await ate('fim', 25000); await espera(500); await foto('99-fim');
    confere('a noite conclui', (await p.$eval('#fim-titulo', (e) => e.textContent)) === 'Ela ficou');
  }
  // as noites 5 a 9
  const TUDO = { atendeu: true, partes: ['cachorro', 'macaco', 'guardachuva'], habito: 0, casa: { regou: true, apagou: true, ourico: 1, partes: ['vaso', 'abajur', 'ima'] } };
  /** Entra direto no lugar astral de uma noite. */
  const entra = async (cap, faz = {}) => { await p.evaluate((cap, faz, TUDO) => { const j = astral.jogo; j.comecar(cap, { garca: 1, caracol: 1, gato: 1, mariposa: 1 }, { ...TUDO, feitas: cap - 1, conhecidos: faz.conhecidos ?? [], despertos: [], atitudes: faz.atitudes, meio: faz.partes || faz.seres ? { capitulo: cap, partes: faz.partes ?? [], seres: faz.seres ?? [] } : undefined }); j.noite.sabado = faz.sabado; j.noite.trabalho = faz.trabalho; j.noite.gesto = faz.gesto; j.noite.fase = 'atravessa'; j.noite.tempo = 1.25; }, cap, faz, TUDO); await ate('plano', 8000); await espera(faz.espera ?? 3000); };
  const no = (x, y, z, giro, inc = -0.1) => p.evaluate((x, y, z, g, i) => { const j = astral.jogo; Object.assign(j.corpo, { x, y, z, base: y, vx: 0, vy: 0, vz: 0 }); j.olho.giro = g; j.olho.inclinacao = i; }, x, y, z, giro, inc);
  const plano = (faz, ...a) => p.evaluate(faz, ...a);
  /** Aponta a câmera para um ser do lugar, sem mexer no corpo. */
  const miraEm = (i) => p.evaluate((i) => { const j = astral.jogo, n = j.noite.plano, s = i < 0 ? n.importante : n.seres[i], c = j.olho.camera.position; j.olho.giro = Math.atan2(c.x - s.x, c.z - s.z); }, i);
  const diante = async (i, d, lado = 0.3) => { await p.evaluate((i, d, lado) => { const j = astral.jogo, n = j.noite.plano, s = i < 0 ? n.importante : n.seres[i]; Object.assign(j.corpo, { x: s.x + lado, z: s.z + d, vx: 0, vz: 0 }); j.olho.inclinacao = -0.1; n.medo = 0.1; }, i, d, lado); await espera(120); await miraEm(i); await espera(250); await miraEm(i); };
  /** Observa como quem aprendeu a regra: solta no vermelho e no tremor, acompanha quem anda. */
  const entende = async (i, ms = 30000) => { const fim = Date.now() + ms; let ok = false, preso = false; while (!ok && Date.now() < fim) { await miraEm(i); const e = await p.evaluate((i) => { const j = astral.jogo, s = j.noite.plano?.seres[i]; return s && { ok: s.entendido, pode: s.receita.calma !== 'sinal' || s.verde, longe: Math.hypot(s.x - j.corpo.x, s.z - j.corpo.z), e: s.entendimento, calma: s.receita.calma }; }, i); if (!e) return false; ok = e.ok; if (e.pode !== preso) { preso = e.pode; await (preso ? p.mouse.down() : p.mouse.up()); } await (e.longe > 3.3 && !(e.calma === 'parado' && e.longe < 7) ? p.keyboard.down('KeyW') : p.keyboard.up('KeyW')); await espera(50); } await p.mouse.up(); await p.keyboard.up('KeyW'); return ok; };
  if (roda('sabado')) {
    await p.evaluate((TUDO) => astral.jogo.comecar(5, { garca: 1, caracol: 1, gato: 1, mariposa: 1 }, { ...TUDO, feitas: 4 }), TUDO);
    await espera(3200); confere('a quinta noite começa de dia, em casa', (await fase()) === 'sabado'); await foto('100-sabado-de-dia');
    await poe(-0.6, 1.9, 0.75, -0.1); await espera(700); await foto('101-sala-de-dia');
    await poe(3.2, 0.2, 0, -0.1); await espera(700); await foto('102-cozinha-de-dia');
    await poe(-3.4, -1.1, Math.PI / 2, -0.1); await espera(600); await foto('103-escolha');
    await p.keyboard.press('KeyE'); await ate('chegada', 9000); await espera(2600);
    await poe(-0.7, -0.4, 0.7); await espera(300); await p.keyboard.press('KeyE'); await ate('astral', 9000); await espera(1500);
    await poe(1.4, 2.4, Math.PI); await espera(300); await p.keyboard.press('KeyE');
    await ate('plano', 6000); await espera(3000); await foto('104-campo-de-cobertas');
    confere('as cobertas são o sábado de quem descansou', await plano(() => astral.jogo.noite.plano.tipo === 'descansar'));
    await diante(0, 6); await espera(500); confere('parado, entende o urso', await entende(0)); await espera(1500); await miraEm(0); await espera(100); await foto('105-urso-cor');
    await no(0.6, 0, -16.6, 0.1, -0.15); await espera(2500); await foto('106-deitar'); await p.keyboard.press('KeyE'); await espera(3000); await foto('107-pista');
    await ate('manha', 20000); await espera(2400); await poe(-1.9, 0.4, Math.PI / 2); await espera(500); await foto('108-parede-oeste'); await p.keyboard.press('KeyE');
    await p.waitForFunction(() => astral.jogo.noite.desenho > 0.98, { timeout: 12000 }); await espera(300); await foto('109-desenho-do-urso');
    await ate('fim', 15000); await espera(500); await foto('110-fim'); confere('o botão continua', (await p.$eval('#proxima', (e) => e.textContent)) === 'Continuar');
    await espera(1500); await p.click('#proxima'); await espera(1600); await foto('111-dias'); confere('o domingo aparece', (await p.$eval('#dias', (e) => e.textContent)).startsWith('Domingo')); await ate('trabalho', 6000); confere('a sexta começa no trabalho', (await p.evaluate(() => [astral.jogo.noite.capitulo, astral.jogo.noite.fase].join())) === '6,trabalho');
  }
  if (roda('sabados')) for (const [i, [tipo, dist]] of [['descansar', 5], ['sair', 4], ['ver', 4], ['trabalhar', 4]].entries()) {
    await entra(5, { sabado: tipo, trabalho: tipo === 'trabalhar' ? 'ficar' : undefined, gesto: tipo === 'trabalhar' ? 'computador' : undefined }); await no(0, 0, 3, 0, -0.06); await espera(700); await foto(`11${i}-${tipo}`);
    await diante(0, dist); await foto(`11${i}-${tipo}-vulto`);
    await plano(() => { astral.jogo.noite.plano.seres[0].entendimento = 0.99; }); confere(`entende: ${tipo}`, await entende(0, 12000)); await espera(1600); await diante(0, 2.8, 0.9); await foto(`11${i}-${tipo}-cor`);
    await espera(3000); await no(0.4, 0, -14, 0.03, -0.1); await espera(900); await foto(`11${i}-${tipo}-fim`);
  }
  if (roda('escritorio')) {
    await entra(6, { trabalho: 'sair' }); await foto('120-escritorio');
    await no(-4.5, 0, 4.4, 1.5); await espera(600); await foto('121-aquario'); await p.keyboard.press('KeyE'); await espera(500); confere('o aquário vira lembrança', await plano(() => astral.jogo.noite.plano.importante.lembrancas.has('aquario')));
    await no(-4.9, 0, -2.4, 1.5); await espera(600); await foto('122-ponto'); await p.keyboard.press('KeyE'); await espera(300);
    await no(4.3, 0, -3, -0.5, -0.25); await espera(600); await foto('123-cabos'); await p.keyboard.press('KeyE'); await espera(300);
    await diante(-1, 4.4); await foto('124-polvo-vulto'); await p.mouse.down(); const meio = await p.waitForFunction(() => astral.jogo.noite.plano.importante.inteiro, { timeout: 30000 }).then(() => true, () => false); await p.mouse.up(); confere('as três lembranças revelam o polvo', meio);
    await espera(900); await miraEm(-1); await espera(100); await foto('125-polvo-cor'); await p.waitForFunction(() => astral.jogo.noite.plano.soltos > 4.5, { timeout: 20000 }); await foto('126-larga');
    confere('parado com ele, ele larga tudo', await p.waitForFunction(() => astral.jogo.noite.plano.ensinou, { timeout: 20000 }).then(() => true, () => false)); await espera(1700); await foto('127-atravessa');
    await no(3.6, 0, 0.2, -Math.PI / 2, -0.05); await espera(3200); await foto('128-parede-que-brilha'); await no(5.6, 0, 0, -Math.PI / 2, -0.05); await espera(200); await p.keyboard.press('KeyE'); await espera(700); await foto('129-no-meio'); await espera(1500);
    confere('atravessar leva ao arquivo', await plano(() => astral.jogo.corpo.x > 30));
  }
  if (roda('arquivo')) {
    await entra(6, { trabalho: 'sair', partes: ['cabos', 'ponto', 'aquario', 'soltou'] }); await no(34, 0, 0, -Math.PI / 2, -0.05); await espera(900); await foto('130-arquivo');
    await plano(() => Object.assign(astral.jogo.corpo, { x: 34.6, z: 0 })); await miraEm(1); await espera(300); await foto('131-girafa-vulto'); confere('devagar, entende a girafa', await entende(1)); await espera(1200); await miraEm(1); await espera(100); await foto('132-girafa-cor');
    await plano(() => { astral.jogo.noite.plano.medo = 0.05; }); await no(42, 0, 0, -Math.PI / 2, -0.05); await espera(900); await p.keyboard.press('KeyE'); await espera(2600); await foto('133-sua-sala');
    await no(78, 0, -0.9, 0, -0.15); await espera(700); await foto('134-sua-mesa'); await p.keyboard.press('KeyE'); await espera(3500); await foto('135-apagada'); await ate('manha', 25000); confere('a noite conclui', await plano(() => astral.jogo.noite.concluiu));
    await entra(6, { trabalho: 'sair', partes: [] }); await diante(0, 3.4); await foto('136-peixe-vulto'); await plano(() => { astral.jogo.noite.plano.seres[0].entendimento = 1; }); await espera(1800); await diante(0, 2.6); await foto('137-peixe-cor');
  }
  if (roda('cidade')) {
    await p.evaluate((TUDO) => { const j = astral.jogo; j.comecar(7, { garca: 1, caracol: 1, gato: 1, mariposa: 1 }, { ...TUDO, feitas: 6, conhecidos: ['urso'] }); j.noite.fase = 'astral'; j.noite.tempo = 5; }, TUDO); await espera(2600);
    await poe(-0.6, 0.6, Math.PI / 2 - 0.1, -0.05); await espera(900); await foto('140-parede-do-quarto'); await poe(-1.9, 0.35, Math.PI / 2); await espera(300); await p.keyboard.press('KeyE'); await ate('plano', 5000); await espera(3000); await foto('141-cidade');
    await no(0, 0, -12, 0, 0.05); await espera(700); await foto('142-rua-e-telhados'); await diante(0, 4.2, 0.6); await foto('143-coruja-vulto'); confere('no verde, entende a coruja', await entende(0, 45000)); await espera(1500); await diante(0, 3, 0.4); await foto('144-coruja-cor');
    await no(0, 0, -23.2, 0, 0.15); await espera(300); await foto('145-telhado'); await no(1.7, 6.4, -35, -1.2, 0); await plano(() => { astral.jogo.noite.plano.medo = 0.05; }); await espera(700); await miraEm(1); await espera(300); await foto('146-baleia-vulto'); await plano(() => { astral.jogo.noite.plano.seres[1].entendimento = 1; }); await espera(1700); await miraEm(1); await espera(100); await foto('147-baleia-cor');
    await no(0, 10.6, -44.5, 0, -0.06); await espera(900); await foto('148-topo'); await no(0, 10.6, -46.5, 0, -0.12); await espera(400); await p.keyboard.press('KeyE'); await espera(6500); await foto('149-janelas'); await ate('manha', 30000); confere('a noite conclui', await plano(() => astral.jogo.noite.concluiu));
  }
  if (roda('vizinhos')) {
    await entra(7); let n = 0;
    for (const [id, sala, px, pz, lado, dx, dz] of [['v1', 40, -5.4, -4, -1, -2.3, 1.9], ['v2', 60, 5.4, -10.5, 1, -2.2, -1.2], ['v3', 80, -5.4, -17, -1, 2.2, 1.7]]) {
      await no(px - lado * 3.4, 0, pz + 1.4, -lado * (lado < 0 ? -1.2 : 1.2) * lado, -0.05); await plano((l) => { astral.jogo.olho.giro = l < 0 ? 1.2 : -1.2; }, lado); await espera(600); await foto(`15${n}-porta-${id}`);
      await no(px - lado * 1.1, 0, pz, lado < 0 ? Math.PI / 2 : -Math.PI / 2, -0.05); await espera(300); await p.keyboard.press('KeyE'); await espera(3000); confere(`entra na casa: ${id}`, await plano((x) => Math.abs(astral.jogo.corpo.x - x) < 3, sala)); await foto(`15${n}-sala-${id}`);
      await no(sala + 0.9, 0, -0.5, 0.45, -0.1); await espera(700); await foto(`15${n}-gesto-${id}`); await p.keyboard.press('KeyE'); await espera(300);
      await plano((id) => { const q = astral.jogo.noite.plano; q.leva = { vizinho: id, objeto: { v1: 'violao', v2: 'tenis', v3: 'foto' }[id] }; }, id); await no(sala + 1, 0, 1.2, 0.6, -0.12); await espera(600); await foto(`15${n}-leva-${id}`);
      await no(sala + 0.7, 0, -0.7, 0.5, -0.14); await espera(500); await p.keyboard.press('KeyE'); await espera(2600); confere(`desperta: ${id}`, await plano((id) => astral.jogo.noite.plano.despertos.has(id), id)); await foto(`15${n}-desperta-${id}`);
      await espera(4000); await no(sala + 1.2, 0, 1.6, 0.7, -0.2); await espera(700); await foto(`15${n}-depois-${id}`);
      await no(sala, 0, 1.6, Math.PI, -0.05); await espera(300); await p.keyboard.press('KeyE'); await espera(2200); confere(`sai da casa: ${id}`, await plano(() => Math.abs(astral.jogo.corpo.x) < 6)); n++;
    }
  }
  if (roda('andorinha')) {
    await entra(8, { sabado: 'ver' }); await foto('160-cidade-de-novo'); await no(1.6, 0, -11.6, -0.9, -0.1); await espera(600); await foto('161-mala');
    await no(3.4, 4.2, -29.6, -1.1, -0.2); await espera(600); await foto('162-ninho'); await no(-3.7, 8.6, -38.4, 0.7, -0.2); await espera(600); await foto('163-caixa');
    await no(0, 10.6, -43.6, 0, -0.05); await espera(700); await miraEm(-1); await espera(200); await foto('164-andorinha-vulto');
    await plano(() => { for (const id of ['mala', 'mapa', 'ninho']) astral.jogo.noite.plano.importante.lembrar(id); }); await p.mouse.down(); confere('as três lembranças revelam a andorinha', await p.waitForFunction(() => astral.jogo.noite.plano.importante.inteiro, { timeout: 30000 }).then(() => true, () => false)); await p.mouse.up(); await espera(2500); await foto('165-andorinha-cor');
    await no(0, 10.6, -44, 0, -0.1); await espera(500); confere('dá para apontar um lugar', (await p.$eval('#acao', (e) => e.textContent)).includes('no mapa')); await p.keyboard.press('KeyE'); await espera(1600); await foto('166-salta');
    await p.keyboard.down('Space'); await p.evaluate(() => { astral.jogo.olho.inclinacao = 0.1; }); await espera(1500); const alto = await plano(() => [astral.jogo.corpo.y, astral.jogo.corpo.z]); await foto('167-voa'); await p.keyboard.up('Space'); confere('segurar o espaço voa para onde se olha', alto[1] < -48 && alto[0] > 10.6, alto.map((x) => x.toFixed(1)).join(' '));
  }
  if (roda('voo')) for (const [i, d] of ['mar', 'montanha', 'luzes'].entries()) {
    await entra(8, { sabado: 'descansar', partes: ['mala', 'mapa', 'ninho'], espera: 700 }); await no(0, 10.6, -45, 0, 0); await plano((d) => { const q = astral.jogo.noite.plano; q.usar({ id: d, x: 0, z: 0, raio: 1, acao: '' }, astral.jogo.corpo); }, d); await p.keyboard.down('Space');
    let chegou = false; const fim = Date.now() + 45000;
    while (!chegou && Date.now() < fim) { chegou = await plano(() => { const j = astral.jogo, q = j.noite.plano, c = j.corpo, A = [[0, 14], [5.48, 16.99]], n = q.anel, a = n < 9 ? { x: Math.sin(n * 0.9) * 7, y: 14 + Math.sin(n * 0.7) * 4 + n * 0.5 - 1, z: -58 - n * 11.5 } : { x: 0, y: 17.6, z: -170 }; const d = Math.hypot(a.x - c.x, a.z - c.z); j.olho.giro = Math.atan2(c.x - a.x, c.z - a.z); j.olho.inclinacao = Math.max(-0.7, Math.min(0.6, Math.atan2(a.y - c.y, d) - 0.16)); return n >= 9 && d < 5; }); await espera(50); if (i === 0 && (await plano(() => astral.jogo.noite.plano.anel)) === 3) await foto('170-aneis'); }
    await p.keyboard.up('Space'); confere(`voa até: ${d}`, chegou); await espera(2600); await plano(() => { astral.jogo.olho.giro = 0; astral.jogo.olho.inclinacao = 0; }); await espera(500); await foto(`171-${d}`);
    confere(`pousa: ${d}`, await plano(() => Math.abs(astral.jogo.corpo.y - 16) < 0.1)); if (i === 2) { await plano(() => { astral.jogo.corpo.z = -170; }); await espera(300); await p.keyboard.press('KeyE'); await espera(11500); await foto('172-pergunta'); await ate('manha', 25000); }
  }
  if (roda('ultima')) {
    await entra(10, { conhecidos: ['urso', 'peixe', 'girafa', 'polvo', 'coruja', 'baleia', 'andorinha', 'espelho'], atitudes: { cuidar: 0.7, reparar: 0.7, parar: 0.7, tentar: 0.7 } }); await foto('200-todos');
    await no(1.4, 8, 0.4, 0, -0.1); await espera(500); await foto('201-gesto'); await p.keyboard.press('KeyE'); await espera(300); confere('repara no gesto', await plano(() => astral.jogo.noite.plano.reparou));
    for (const [i, [id, x, y, z]] of [['parar', 17, 9, -8], ['tentar', 9.5, 12, -25], ['reparar', -9.5, 12, -25], ['cuidar', -17, 9, -8]].entries()) { await no(x, y, z + 1.4, 0, -0.08); await espera(1100); await foto(`20${2 + i}-${id}`); await p.keyboard.press('KeyE'); await espera(200); }
    confere('viu as quatro horas', (await plano(() => astral.jogo.noite.plano.vistas.size)) === 4);
    await no(-16.1, 9, -7.2, -0.7, -0.1); await espera(400); await p.keyboard.press('KeyE'); await espera(500); await foto('206-leva'); confere('leva o vaso', (await plano(() => astral.jogo.noite.plano.leva)) === 'cuidar');
    await no(1.4, 8, -0.4, 0, -0.12); await espera(700); await p.keyboard.press('KeyE'); await espera(2200); await foto('207-larga'); await no(1.6, 8, 2.6, 0.35, 0.02); await espera(11500); await foto('208-todos-vieram');
    await no(0.2, 8, -0.4, 0.9, -0.2); confere('todos vieram, e a cama espera', await p.waitForFunction(() => { const j = astral.jogo; return !!j.noite.alvo(j.corpo, j.olho.giro); }, { timeout: 9000 }).then(() => true, () => false)); await espera(200); await p.keyboard.press('KeyE'); await ate('final', 25000); await espera(3200); await foto('210-final'); await poe(0.6, 0.6, -2.4); await espera(700); await foto('211-final-porta');
    await poe(-1.6, 0.5, Math.PI / 2); await espera(400); await p.keyboard.press('KeyE'); await espera(6500); await foto('212-desenho'); await p.waitForFunction(() => !astral.jogo.noite.desenhando, { timeout: 9000 }); confere('desenha e continua na manhã', (await fase()) === 'final');
    await poe(1.5, 2.3, Math.PI); await espera(1500); await p.keyboard.press('KeyE'); await ate('fim', 9000); await espera(500); await foto('213-fim'); confere('a história acaba', (await p.$eval('#fim-titulo', (e) => e.textContent)) === 'Outself');
  }
  if (roda('manhas')) for (const [i, a] of [{ cuidar: 0, reparar: 0, parar: 0, tentar: 0 }, { cuidar: 1, reparar: 0, parar: 1, tentar: 0 }].entries()) {
    await p.evaluate((a) => astral.jogo.comecar(10, { garca: 1, caracol: 1, gato: 1, mariposa: 1 }, { feitas: 10, atendeu: true, data: 19, terminou: true, atitudes: a, despertos: ['v1'], conhecidos: ['urso', 'peixe'] }), a); await espera(3500); await foto(`22${i}-manha`); await poe(0.4, 0.2, -2.3); await espera(600); await foto(`22${i}-manha-porta`); await poe(1.6, 1.2, -0.6); await espera(600); await foto(`22${i}-manha-planta`);
  }
  if (roda('induzir')) {
    for (const trabalho of ['ficar', 'sair']) {
      await p.evaluate((TUDO, t) => { document.getElementById('fim').hidden = true; const j = astral.jogo; j.comecar(10, { garca: 1, caracol: 1, gato: 1, mariposa: 1 }, { ...TUDO, feitas: 9, data: 18 }); j.noite.trabalho = t; j.noite.fase = 'deitando'; j.noite.tempo = 4.5; }, TUDO, trabalho); await ate('induzir'); await espera(3200); await foto(`230-induzir-${trabalho}`);
      if (trabalho === 'sair') { const fim = Date.now() + 45000; let preso = false; while (Date.now() < fim && (await fase()) === 'induzir') { const cresce = await p.evaluate(() => Math.sin((astral.jogo.noite.tempo / 5.4) * Math.PI * 2) > 0); if (cresce !== preso) { preso = cresce; await (preso ? p.mouse.down() : p.mouse.up()); } await espera(60); } await p.mouse.up(); confere('respirar leva para fora', (await fase()) === 'astral'); await espera(3200); await foto('232-fora'); }
      else { await ate('fim', 18000); await espera(500); await foto('231-comum'); confere('cansado, a noite é comum', (await p.$eval('#fim-titulo', (e) => e.textContent)) === 'Uma noite comum'); await p.click('#proxima'); await espera(600); }
    }
  }
  if (roda('historia')) {
    const le = () => p.evaluate(() => JSON.parse(localStorage.getItem('outself')));
    await p.evaluate((TUDO) => astral.jogo.comecar(6, { garca: 1, caracol: 1, gato: 1, mariposa: 1 }, { ...TUDO, feitas: 5, data: 9 }), TUDO); await ate('trabalho', 6000); await poe(0, 2.4, Math.PI); await espera(400); await p.keyboard.press('KeyE'); await espera(300);
    confere('a escolha é gravada na hora', (await le())?.hoje?.trabalho === 'sair');
    await p.reload({ waitUntil: 'load' }); await p.waitForFunction('window.astral'); await espera(500); await foto('240-capa'); confere('ao voltar, a escolha está feita', (await p.evaluate(() => [astral.jogo.noite.fase, astral.jogo.noite.trabalho].join())) === 'chegada,sair');
    await p.click('#recomecar'); await espera(200); await foto('241-certeza'); confere('recomeçar pede confirmação', !!(await le())); await p.click('#recomecar'); await espera(500); confere('e só então apaga', !(await le()) && (await p.evaluate(() => astral.jogo.noite.numero)) === 1);
  }
  if (roda('sem')) {
    await entra(9, { atitudes: { cuidar: 1, reparar: 1, parar: 0, tentar: 0.7 } }); await foto('180-sem-lugar'); await no(0, 1, 2, 0, 0.12); await espera(600); await foto('181-pedacos');
    await no(2, 5.4, -8.6, 0, -0.05); await espera(800); await foto('182-parede-solta'); await no(2, 5.4, -10.2, 0, -0.05); await espera(200); await p.keyboard.press('KeyE'); await espera(2600); await foto('183-rua-sem-rua');
    await no(0, 5.4, -35.6, 0, -0.12); await espera(500); await p.mouse.down(); await espera(5000); await foto('184-ponte'); confere('a respiração faz a ponte', await p.waitForFunction(() => astral.jogo.noite.plano.ponte === 1, { timeout: 15000 }).then(() => true, () => false)); await p.mouse.up(); await espera(500); await foto('185-ponte-inteira');
    await p.keyboard.down('KeyW'); confere('a ponte se atravessa andando', await p.waitForFunction(() => astral.jogo.corpo.z < -48.4 && astral.jogo.corpo.y > 5.3, { timeout: 20000 }).then(() => true, () => false), JSON.stringify(await plano(() => { const j = astral.jogo; return [j.corpo, j.olho.giro, j.noite.plano.solidos.length, j.noite.plano.ritmo]; }))); await p.keyboard.up('KeyW'); await no(0, 5.4, -50, 0, 0.12); await espera(700); await foto('186-o-alto');
    await no(0.6, 15, -80.6, 0, -0.05); await espera(900); await miraEm(-1); await espera(600); await foto('187-espelho'); await p.mouse.down(); await espera(2300); await foto('188-se-esconde'); await p.mouse.up();
    confere('parado, ele olha', await p.waitForFunction(() => astral.jogo.noite.plano.olhar >= 2, { timeout: 25000 }).then(() => true, () => false)); await foto('189-olhar'); await p.waitForFunction(() => astral.jogo.noite.plano.olhar === 4, { timeout: 20000 }); await espera(600); await foto('190-quatro-olhares');
    await no(1.9, 15, -86.9, 0.75, -0.25); await espera(800); await foto('191-primeira-noite'); await p.keyboard.press('KeyE'); await espera(16500); await foto('192-e-agora'); await ate('manha', 25000); await espera(2400);
    await poe(-1.9, 0.4, Math.PI / 2); await espera(400); await p.keyboard.press('KeyE'); await ate('fim', 25000); await espera(500); await foto('193-fim'); confere('o fim da nona', (await p.$eval('#fim-titulo', (e) => e.textContent)) === 'Ele viu você');
  }
  confere('sem erros no navegador', !erros.length, [...new Set(erros)].slice(0, 5).join(' | '));
} catch (e) { falhas++; console.log('PAROU', e.message, JSON.stringify(await estado?.().catch(() => 0))); } finally { console.log(((Date.now() - inicio) / 1000).toFixed(0), 's'); await navegador.close(); await servidor.close(); }
process.exit(falhas ? 1 : 0);
