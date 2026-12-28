// Fotos dos seres e dos lugares, de ângulos fixos, em testes/saida/e-*.jpg. Uma lista separada por vírgulas escolhe quais.
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';
import { createServer } from 'vite';
const raiz = fileURLToPath(new URL('..', import.meta.url)), saida = `${raiz}testes/saida`; mkdirSync(saida, { recursive: true });
const porta = 5500 + (process.pid % 90), s = await createServer({ root: raiz, server: { port: porta, hmr: false, watch: null }, logLevel: 'error' }); await s.listen();
const b = await puppeteer.launch({ executablePath: process.env.CHROME ?? '/bin/google-chrome', headless: true, ignoreDefaultArgs: ['--disable-gpu'], args: ['--use-angle=gl-egl', '--ignore-gpu-blocklist', '--no-first-run'] });
// nome: [altura do centro, distância, giro da câmera, altura da câmera]
const SERES = { garca: [1.55, 5], caracol: [0.75, 3.3], gato: [0.75, 2.6], mariposa: [1.75, 4.4], bicho: [1.25, 4.1], teimoso: [0.15, 1.9], ourico: [0.5, 2.6], tartaruga: [0.6, 2.5], urso: [1, 3.6], pato: [0.75, 2.7], raposa: [0.85, 2.7], corvo: [0.4, 2.4], girafa: [1.4, 4.6], peixe: [1.25, 2.6], coruja: [1.25, 3.8], baleia: [1.1, 6.6], polvo: [1.3, 4.2], andorinha: [1, 4.6], espelho: [1.7, 4.6] };
// nome: [lugar, câmera, alvo]
const LUGARES = {
  rua: ['rua', [0.4, 1.7, 1], [0, 1.6, -9]], ruaCasas: ['rua', [-1.5, 1.7, -9], [9, 2.6, -17]], ruaCasa: ['rua', [1.5, 1.9, -6], [0, 2, 4]], ruaPraca: ['rua', [3.5, 1.8, -25], [10, 1.6, -34]], ruaPonto: ['rua', [0, 1.7, -36], [6, 1.3, -44]], ruaPortao: ['rua', [1.5, 1.6, -5.5], [6, 0.9, -9]], ruaFim: ['rua', [0, 5, -40], [0, 5, -62]], ruaAlto: ['rua', [0, 14, 6], [0, 0, -22]], ruaCinza: ['ruaCinza', [0.4, 1.7, -3], [0, 1.6, -14]],
  casa: ['casa', [-0.4, 1.7, 2.2], [-3.2, 0.8, -2.4]], casaCozinha: ['casa', [0.6, 1.7, 1.6], [3.4, 0.9, -2.6]], casaDia: ['casaDia', [-0.4, 1.7, 2.2], [-3.2, 0.8, -2.4]], casaPorta: ['casa', [-1, 1.7, -2], [-4.6, 0.8, 1.8]],
  escritorio: ['escritorio', [2.6, 1.7, 3.2], [-1, 0.9, -3]], escritorio2: ['escritorio', [-1, 1.6, -1.4], [-1, 1, 4.2]], sonho: ['sonho', [0, 1.6, 0], [0, 1.1, -9]],
  descansar: ['5descansar', [0, 1.7, 6], [0, 1, -10]], sair: ['5sair', [0, 1.7, 6], [0, 1, -10]], ver: ['5ver', [0, 1.7, 6], [0, 1, -10]], trabalhar: ['5trabalhar', [0, 1.7, 6], [0, 1, -10]],
  andar: ['6', [0, 1.7, 5], [-1, 1, -5]], arquivo: ['6', [38, 1.7, 5], [37, 1.1, -3]], suaSala: ['6', [76, 1.7, 2.6], [78.4, 1, -3]], aquario: ['6', [-3.6, 1.6, 5.2], [-6.6, 1, 3.8]], ponto: ['6', [-4.6, 1.6, -1.6], [-7, 1.4, -2.2]],
  cidade: ['7', [0, 1.7, 2], [0, 2.5, -14]], telhados: ['7', [0, 13, -20], [0, 7, -42]], vizinho0: ['7v0', [1.6, 1.7, 2.4], [-1, 0.8, -2]], vizinho1: ['7v1', [1.6, 1.7, 2.4], [-1, 0.8, -2]], vizinho2: ['7v2', [1.6, 1.7, 2.4], [-1, 0.8, -2]],
  voo: ['8', [0, 13, -20], [0, 7, -42]], mar: ['8mar', [0, 3.2, 8], [0, 1, -8]], montanha: ['8montanha', [0, 3.2, 8], [0, 1, -8]], luzes: ['8luzes', [0, 3.2, 8], [0, 1, -8]],
  sem: ['9', [0, 2.7, 7], [0, 3.2, -6]], semFim: ['9', [0, 17.4, -76.5], [0, 15.4, -88]], semAlto: ['9', [9, 12, 6], [0, 3, -14]], todos: ['10', [0.4, 10.2, 4.6], [0, 8.6, -6]], todosAlto: ['10', [15, 19, 19], [0, 7, -2]],
};
const pede = process.argv[2]?.split(','), quer = (n, g) => !pede || pede.includes(n) || pede.includes(g);
try {
  const p = await b.newPage(); p.on('pageerror', (e) => console.log('ERRO', e.message.slice(0, 500))); p.on('console', (m) => { if (m.type() === 'error') console.log(m.text().slice(0, 900)); });
  await p.setViewport({ width: 1280, height: 720 }); await p.goto(s.resolvedUrls.local[0]); await p.waitForFunction('window.astral');
  await p.evaluate(async () => {
    const T = await import('/node_modules/.vite/deps/three.js').catch(() => import('three')), r = astral.renderer; r.setAnimationLoop(null); astral.jogo.atualizar = () => {};
    const [seres, criaturas, fim, noites] = await Promise.all(['/src/visual/seres.ts', '/src/visual/criaturas.ts', '/src/visual/fim.ts', '/src/regras/noites.ts'].map((u) => import(u)));
    const foto = (cena, pos, alvo, l, a, fov) => { const k = astral.jogo.olho.camera.clone(); k.aspect = l / a; k.fov = fov; k.position.set(...pos); k.lookAt(...alvo); k.updateProjectionMatrix(); const ratio = r.getPixelRatio(); r.setPixelRatio(1); r.setSize(l, a, false); for (let i = 0; i < 2; i++) { r.shadowMap.needsUpdate = true; r.render(cena, k); } const info = r.info.render.triangles, chamadas = r.info.render.calls, d = r.domElement.toDataURL('image/jpeg', 0.9); r.setPixelRatio(ratio); return { d, info, chamadas }; };
    const s0 = (cor) => ({ x: 0, y: 0, z: 0, giro: 0, andando: 0, foge: 0, abre: 1, ativo: true, inteiro: !!cor, entendido: !!cor, entendimento: cor, desde: cor ? 9 : 0, fechado: 0, quieto: 0, treme: 0, verde: true, partes: new Set([1, 2, 3]), parte: () => cor });
    const cria = { bicho: () => new seres.Bicho(), teimoso: () => new seres.Teimoso(), ourico: () => new seres.Ourico(), tartaruga: () => new seres.Tartaruga(), polvo: () => new criaturas.Polvo(), andorinha: () => new criaturas.Andorinha(), espelho: () => new criaturas.Espelho() };
    window.ser = (nome, cor, [y, d], lado) => {
      const o = cria[nome]?.() ?? seres.criarSeres()[nome] ?? criaturas.criarCriatura(nome), e = s0(cor), cena = new T.Scene(); cena.background = new T.Color(cor ? 0x39405e : 0x0c1020);
      for (let i = 0; i < 90; i++) { const dt = 1 / 30;
        if (nome === 'bicho') o.mover({ ...e, ativo: true, inteiro: !!cor }, { x: 0, z: -4 }, dt); else if (nome === 'teimoso') { o.agarrar({ existe: true, preso: true, solto: 0, tempo: 3, visto: cor }, false, new T.Vector3(0, 0.38, 0), { x: 0, z: -3 }, false, dt); o.grupo.position.y = 0.2; o.pintar([cor, cor, cor], cor, dt); }
        else if (nome === 'ourico') o.mover(e, dt); else if (nome === 'tartaruga') o.mover(e, { regou: 1, apagou: 0 }, 1, dt); else if (nome === 'polvo') o.mover(e, 0, 0, dt); else if (nome === 'andorinha') o.mover(e, false, dt); else if (nome === 'espelho') o.mover(e, cor ? 4 : -2.1, 0, dt); else if (o.seguir) o.seguir(e, dt); else o.atualizar(e, dt); }
      const sol = new T.DirectionalLight(0xffeedd, 2.6); sol.position.set(-3, 6, -5); sol.castShadow = true; Object.assign(sol.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4 }); sol.shadow.normalBias = 0.03; sol.shadow.mapSize.set(1024, 1024);
      const chao = new T.Mesh(new T.CircleGeometry(d * 0.75, 48).rotateX(-Math.PI / 2), new T.MeshLambertMaterial({ color: cor ? 0x59618c : 0x161a2c })); chao.receiveShadow = true;
      cena.add(sol, new T.HemisphereLight(0xa8b8e8, 0x3a3a50, 1.9), chao, o.grupo); return foto(cena, [Math.sin(lado) * d * 1.05, y + d * 0.22, -Math.cos(lado) * d * 1.05], [0, y, 0], 640, 640, 42);
    };
    const ctx = (sabado) => ({ dia: { trabalho: 'ficar', gesto: 'janela', partes: [], flutua: true }, sabado, seres: [], partes: [], vistos: new Set(), atitudes: { cuidar: 0.4, reparar: 0.4, parar: 0.4, tentar: 0.4 } });
    window.lugar = (qual, pos, alvo) => {
      const j = astral.jogo; let cena;
      if (qual.startsWith('rua')) { const u = j.rua; cena = u.cena; for (const q of [...Object.values(u.seres), u.bicho, u.teimoso]) q.grupo.visible = false; const m = u.manchas.value; m.forEach((v) => v.set(0, 0, 0.01, 0)); if (qual === 'rua') { m[5].set(0, -30, 90, 1); u.geral.intensity = 1.95; u.postes.forEach((q) => { q.luz.intensity = 26; q.halo.material.opacity = 0.6; q.globo.color.set(q.cor); }); u.aurora.uniforms.uForca.value = 1; cena.fog.density = 0.018; cena.background.set(0x16163a); cena.fog.color.set(0x16163a); } else { m[0].set(0, 2, 5.5, 0.75); u.geral.intensity = 1.35; u.postes.forEach((q) => { q.luz.intensity = 0; q.halo.material.opacity = 0.05; q.globo.color.set(0x2a3040); }); u.aurora.uniforms.uForca.value = 0; cena.fog.density = 0.036; } const z = Math.round((pos[2] - 4) / 2) * 2; u.lua.position.set(-9, 17, z + 9); u.lua.target.position.set(0, 0, z); }
      else if (qual.startsWith('casa')) { j.casa.preparar(false, {}, qual === 'casaDia'); cena = j.casa.cena; }
      else if (qual === 'escritorio') { cena = j.escritorio.cena; j.escritorio.atualizar(0, 0.1, { x: 0, z: 3 }); } else if (qual === 'sonho') { cena = j.sonho.cena; for (let i = 0; i < 60; i++) j.sonho.atualizar(0, 1); }
      else { const cap = parseInt(qual), resto = qual.slice(String(cap).length), plano = noites.criarPlano(cap, ctx(cap === 5 ? resto : undefined), []); if (cap === 8 && resto) plano.destino = resto; const w = fim.criarMundo(plano), v = resto[0] === 'v' && cap === 7 ? +resto[1] : -1; if (v >= 0) { const sala = [plano].map(() => w.casas[v].dorme.grupo.position.x + 2.2)[0]; pos = [pos[0] + sala, pos[1], pos[2]]; alvo = [alvo[0] + sala, alvo[1], alvo[2]]; } if (cap === 8 && resto) { const g = w.destinos.get(resto).position; pos = pos.map((q, i) => q + g.getComponent(i)); alvo = alvo.map((q, i) => q + g.getComponent(i)); }
        const c = { x: pos[0], y: v >= 0 ? 0 : pos[1] - 1.6, z: pos[2], vx: 0, vz: 0, vy: 0 }; for (let i = 0; i < 20; i++) w.atualizar(c, new T.Vector3(...pos), false, new T.Vector3(...pos), 1 / 30); if (v < 0) w.manchas.value[7].set(0, -30, 260, 1); cena = w.cena; }
      window.pesados = () => { const l = []; cena.traverse((o) => { if (o.isMesh) l.push([Math.round((o.geometry.index?.count ?? o.geometry.getAttribute('position').count) / 3), o.visible, o.parent?.type, o.position.toArray().map((q) => +q.toFixed(1)).join()]); }); return l.sort((a, b) => b[0] - a[0]).slice(0, 12).map((q) => q.join(' ')).join(' | '); };
      return foto(cena, pos, alvo, 1280, 720, 60);
    };
    const { Formas } = await import('/src/visual/formas.ts'); window.faltas = () => [...Formas.faltas].join(" ");
  });
  const grava = (n, { d, info, chamadas }) => { writeFileSync(`${saida}/e-${n}.jpg`, Buffer.from(d.split(',')[1], 'base64')); console.log(`${n.padEnd(14)} ${info} triângulos, ${chamadas} chamadas`); };
  for (const [n, v] of Object.entries(SERES)) if (quer(n, 'seres')) { grava(n, await p.evaluate((...a) => ser(...a), n, 1, v, 0.6)); if (process.argv[3]) { grava(`${n}-lado`, await p.evaluate((...a) => ser(...a), n, 1, v, 2.2)); grava(`${n}-sombra`, await p.evaluate((...a) => ser(...a), n, 0, v, 0.6)); } }
  for (const [n, v] of Object.entries(LUGARES)) if (quer(n, 'lugares') || pede?.some((q) => q.endsWith('*') && n.startsWith(q.slice(0, -1)))) { grava(n, await p.evaluate((...a) => lugar(...a), ...v)); if (process.env.PESO) console.log('   ', await p.evaluate(() => pesados())); }
  console.log(`${await p.evaluate(() => faltas())} sem escultura (se houver algum, rode npm run esculturas)`);
} finally { await b.close(); await s.close(); }
