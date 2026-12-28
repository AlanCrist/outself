// Esculpe e grava src/dados/*.bin. Sem nada: só os conjuntos dos lugares que mudaram. `corpos`: também as pessoas e o quarto. `novo`: tudo de novo.
// Um nome, como `rua`, limita a esse lugar. O trabalho se divide em processos: `PARTES=1` faz em um só.
import { spawn } from 'node:child_process';
import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { gunzipSync, gzipSync } from 'node:zlib';
import { createServer } from 'vite';
const raiz = fileURLToPath(new URL('..', import.meta.url)), t = Date.now(), pede = process.argv.slice(2), dados = `${raiz}src/dados/`, parte = process.env.PARTE?.split('/').map(Number), partes = parte || process.env.CONTA ? 1 : +(process.env.PARTES ?? 4);
const le = (n) => { const b = gunzipSync(readFileSync(dados + n)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); };
const grava = (n, b) => { const c = gzipSync(b, { level: parte ? 1 : 9 }); writeFileSync(dados + n, c); if (!parte) console.log(`${n}: ${Math.round(c.length / 1024)} KB (${Math.round(b.length / 1024)} abertos), ${Math.round((Date.now() - t) / 1000)} s`); };
const s = await createServer({ root: raiz, server: { middlewareMode: true, hmr: false, ws: false, watch: null }, appType: 'custom', logLevel: 'error' });
const pedacos = [];
try {
  if (pede.includes('corpos')) grava('esculturas.bin', await (await s.ssrLoadModule('/ferramentas/esculturas/gravar.ts')).gravar(console.log));
  const { gravarLugares } = await s.ssrLoadModule('/ferramentas/esculturas/gravarLugares.ts'), so = pede.find((p) => !['corpos', 'novo'].includes(p));
  const velhos = !pede.includes('novo') && existsSync(`${dados}lugares.bin`) ? [le('lugares.bin')] : [];
  if (partes > 1) await Promise.all(Array.from({ length: partes }, (_, i) => new Promise((ok, erro) => { pedacos.push(`lugares-${i}.bin`); spawn(process.execPath, [fileURLToPath(import.meta.url), ...pede.filter((p) => p !== 'corpos')], { env: { ...process.env, PARTE: `${i}/${partes}` }, stdio: ['ignore', 'ignore', 'inherit'] }).on('exit', (c) => (c ? erro(new Error(`a parte ${i} falhou`)) : ok())); })));
  grava(parte ? `lugares-${parte[0]}.bin` : 'lugares.bin', await gravarLugares(le('esculturas.bin'), [...velhos, ...pedacos.map(le)], so, console.log, !!process.env.CONTA, parte));
} finally { await s.close(); for (const p of pedacos) rmSync(dados + p, { force: true }); }
