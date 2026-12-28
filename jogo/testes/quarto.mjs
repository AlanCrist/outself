// Fotos do quarto e dele, de ângulos fixos, em testes/saida/q-*.jpg. Um nome roda só uma foto.
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';
import { createServer } from 'vite';
const raiz = fileURLToPath(new URL('..', import.meta.url)), saida = `${raiz}testes/saida`; mkdirSync(saida, { recursive: true });
const s = await createServer({ root: raiz, server: { port: 5499 }, logLevel: 'error' }); await s.listen();
const b = await puppeteer.launch({ executablePath: process.env.CHROME ?? '/bin/google-chrome', headless: true, ignoreDefaultArgs: ['--disable-gpu'], args: ['--use-angle=gl-egl', '--ignore-gpu-blocklist', '--no-first-run'] });
const VISTAS = { // fase, noite, câmera, alvo, corpo (x, z, giro)
  chegada: ['chegada', 1, [1.55, 1.75, 2.35], [-0.75, 0.82, -2.1], [-0.05, -0.55, 1]], rosto: ['chegada', 1, [0.5, 1.6, -0.62], [0.05, 1.48, 0.4], [0, 0.4, 0]], frente: ['chegada', 1, [0.5, 1.4, -1.9], [0, 0.95, 0.4], [0, 0.4, -0.1]],
  porta: ['chegada', 1, [-1.9, 1.7, -0.6], [1.6, 0.9, 2.6], [1.2, 1.4, 2.4]], estante: ['chegada', 1, [-0.6, 1.6, 1.4], [2.9, 0.9, -0.4], [-1.5, 2.9, 0]], cama: ['chegada', 1, [0.3, 1.7, 0.3], [-2, 0.6, -1.9], [2.5, 2.6, 0]],
  astral: ['astral', 2, [1.2, 1.8, 1.9], [-1.4, 0.7, -1.7], [0.2, -0.2, 1]], dormindo: ['astral', 1, [-1.9, 1.5, -1.0], [-2.6, 0.62, -1.8], [2, 2, 0]], luz: ['astral', 1, [0.7, 1.4, -1.9], [0, 0.95, 0.4], [0, 0.4, -0.2]],
  rostoDeDia: ['manha', 2, [0.28, 1.68, -0.55], [0.02, 1.57, 0.4], [0, 0.4, 0]], maos: ['manha', 2, [0.7, 1.1, -0.7], [0.1, 0.85, 0.4], [0, 0.4, 0]], pes: ['manha', 2, [0.6, 0.6, -0.9], [0, 0.15, 0.4], [0, 0.4, 0]],
  manha: ['manha', 2, [1.55, 1.75, 2.35], [-0.75, 0.82, -2.1], [-0.05, -0.55, 1]], pijama: ['manha', 2, [0.5, 1.4, -1.9], [0, 0.95, 0.4], [0, 0.4, -0.1]], 
};
try {
  const p = await b.newPage(); p.on('pageerror', (e) => console.log('ERRO', e.message.slice(0, 500))); p.on('console', (m) => { if (m.type() === 'error') console.log(m.text().slice(0, 900)); });
  await p.setViewport({ width: 1280, height: 720 }); await p.goto(s.resolvedUrls.local[0]); await p.waitForFunction('window.astral');
  for (const [nome, v] of Object.entries(VISTAS)) {
    if (process.argv[2] && !process.argv[2].split(',').includes(nome)) continue;
    await p.evaluate(([fase, noite, cam, alvo, c]) => {
      const { jogo: j, renderer: r } = astral; j.comecar(noite, noite > 1 ? { garca: 1 } : {}); j.noite.fase = fase; j.noite.tempo = 3; j.entrarNaFase();
      const eu = j.pessoas[fase === 'chegada' ? 'trabalho' : fase === 'astral' ? 'luz' : 'pijama']; for (const x of Object.values(j.pessoas)) x.grupo.visible = x === eu; j.cena.add(eu.grupo);
      eu.grupo.rotation.y = c[2]; for (let i = 0; i < 30; i++) eu.atualizar(c[0], c[1], c[2], 0, 1 / 30); j.cordao.malha.visible = false;
      const k = j.olho.camera.clone(); k.position.set(...cam); k.lookAt(...alvo); k.fov = 50; k.updateProjectionMatrix();
      r.setAnimationLoop(null); r.shadowMap.needsUpdate = true; r.render(j.cena, k); r.shadowMap.needsUpdate = true; r.render(j.cena, k);
      document.getElementById('capa').style.display = 'none'; document.getElementById('veu').style.opacity = 0; document.getElementById('recomecar').hidden = true;
      window.foto = r.domElement.toDataURL('image/jpeg', 0.92);
    }, v);
    const d = await p.evaluate('foto'); (await import('node:fs')).writeFileSync(`${saida}/q-${nome}.jpg`, Buffer.from(d.split(',')[1], 'base64'));
  }
} finally { await b.close(); await s.close(); }
