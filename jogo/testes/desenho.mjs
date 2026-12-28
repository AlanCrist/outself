// Acorda em cada noite, vai à parede e desenha, como quem joga: a noite tem de terminar. `1` ou `2` roda metade das noites.
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';
import { createServer } from 'vite';
const raiz = fileURLToPath(new URL('..', import.meta.url));
const servidor = await createServer({ root: raiz, server: { port: 5699 + Number(process.argv[2] ?? 0) }, logLevel: 'error' });
await servidor.listen();
const b = await puppeteer.launch({ executablePath: process.env.CHROME ?? '/bin/google-chrome', headless: true, ignoreDefaultArgs: ['--disable-gpu'], args: ['--use-angle=gl-egl', '--ignore-gpu-blocklist', '--no-first-run'] });
const metade = Number(process.argv[2] ?? 0), casos = [2, 3, 4, 5, 6, 7, 8, 9].filter((_, i) => !metade || i % 2 === metade - 1);
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
let falhas = 0;
try {
  const p = await b.newPage(); const erros = [];
  p.on('pageerror', (e) => erros.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') erros.push(m.text()); });
  await p.setViewport({ width: 960, height: 540 }); await p.goto(servidor.resolvedUrls.local[0]); await p.waitForFunction('window.astral'); await p.click('#capa'); await espera(300);
  for (const cap of casos) for (const fez of [true, false]) {
    erros.length = 0;
    await p.evaluate((cap, fez) => { document.getElementById('fim').hidden = true; const j = astral.jogo; j.comecar(cap, cap > 2 ? { garca: 1, caracol: 1, gato: 1, mariposa: 1 } : {}, { partes: cap > 3 ? ['cachorro', 'macaco', 'guardachuva'] : [], atendeu: cap > 3, viuObstinado: true, feitas: cap > 4 ? cap - 1 : undefined, casa: { regou: true, apagou: true, ourico: cap > 4 ? 1 : 0, partes: cap > 4 ? ['vaso', 'abajur', 'ima'] : [] }, conhecidos: cap > 5 ? ['urso'] : [] }); const n = j.noite;
      if (cap === 5 || cap === 8) n.sabado = 'descansar'; else n.trabalho = 'sair';
      if (cap > 4) { n.fase = 'atravessa'; n.tempo = 1.25; } else { n.fase = 'astral'; n.tempo = 9; n.avancar(0.02, false); n.usar(n.alvo({ x: 1.4, z: 2.4 }, Math.PI)); }
      window.fez = fez; }, cap, fez);
    if (!(await p.evaluate(() => astral.entrada.ativa))) { await p.evaluate(() => { document.getElementById('capa').classList.remove('oculta'); }); await p.click('#capa'); await espera(400); }
    await p.waitForFunction(() => ['plano', 'rua', 'casa'].includes(astral.jogo.noite.fase), { timeout: 6000 }); await espera(700);
    await p.evaluate(() => { const n = astral.jogo.noite; n.concluiu = window.fez; n.acordar('volta'); });
    await p.waitForFunction(() => astral.jogo.noite.fase === 'manha', { timeout: 9000 }); await espera(1500);
    // quem joga vai à parede onde estão os desenhos
    await p.evaluate(() => { const j = astral.jogo; Object.assign(j.corpo, { x: -0.55, z: -0.95 }); j.olho.giro = 0.5; }); await espera(300);
    const norte = await p.$eval('#acao', (e) => e.textContent);
    await p.keyboard.press('KeyE'); await espera(200);
    let desenha = await p.evaluate(() => astral.jogo.noite.desenhando);
    if (!desenha) { await p.evaluate(() => { const j = astral.jogo; Object.assign(j.corpo, { x: -1.6, z: 0.5 }); j.olho.giro = Math.PI / 2; }); await espera(300); await p.keyboard.press('KeyE'); await espera(200); desenha = await p.evaluate(() => astral.jogo.noite.desenhando); }
    await espera(2500);
    const papel = await p.evaluate(() => { const q = astral.jogo.quarto.papeis; return Object.keys(q).filter((k) => q[k].feito > 0 && q[k].feito < 1 && q[k].malha.visible); });
    const fim = await p.waitForFunction(() => !document.getElementById('fim').hidden, { timeout: 14000 }).then(() => true, () => false);
    const ok = norte.includes('Desenhar') && desenha && papel.length > 0 && fim && !erros.length; if (!ok) falhas++;
    console.log(ok ? 'ok   ' : 'FALHA', `noite ${cap}`, fez ? 'concluída' : 'interrompida', '| na parede da cama:', norte || '(nada)', '| desenhando:', desenha, '| papel:', papel.join() || '(nenhum)', '| fim:', fim, erros.slice(0, 2).join(' / '), JSON.stringify(await p.evaluate(() => ({ f: astral.jogo.noite.fase, a: astral.entrada.ativa }))));
  }
} finally { await b.close(); await servidor.close(); }
process.exit(falhas ? 1 : 0);
