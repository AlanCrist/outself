// Esculpe os corpos e o quarto de ferramentas/esculturas/, simplifica as malhas e grava src/dados/esculturas.bin.
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
const raiz = fileURLToPath(new URL('..', import.meta.url)), t = Date.now();
const s = await createServer({ root: raiz, server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' });
try {
  const { gravar } = await s.ssrLoadModule('/ferramentas/esculturas/gravar.ts'), b = await gravar(console.log);
  writeFileSync(`${raiz}src/dados/esculturas.bin`, b);
  console.log(`${Math.round(b.length / 1024)} KB em ${Math.round((Date.now() - t) / 1000)} s`);
} finally { await s.close(); }
