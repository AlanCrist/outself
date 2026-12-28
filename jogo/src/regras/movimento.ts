import { encosta, type Caixa, type Ponto } from './geometria';

export const RAIO = 0.26;
export const ANDAR = 1.9;
/** Cansado do trabalho (D-02), anda mais devagar. Fora do corpo, anda inseguro (D-28). */
export const RITMO = { cansado: 0.72, sonho: 1.15, inseguro: 0.8, descansado: 1 } as const;
const PASSO = 0.08;

export interface Comando { frente: number; lado: number }
/** `base` é a altura do último chão pisado, e `folego`, de 0 a 1, quanto ainda dá para ficar no ar. */
export interface Corpo { x: number; z: number; vx: number; vz: number; y: number; vy: number; base: number; folego: number }
export const novoCorpo = (p: Ponto): Corpo => ({ x: p.x, z: p.z, vx: 0, vz: 0, y: 0, vy: 0, base: 0, folego: 1 });
export const rapidez = (c: Corpo): number => Math.hypot(c.vx, c.vz);

/** Um desnível deste tamanho não é parede: o pé sobe sozinho. */
const DESNIVEL = 0.05;
const livre = (p: Ponto, y: number, solidos: readonly Caixa[]) => !solidos.some((s) => encosta(p, RAIO, s, y + DESNIVEL));

/** `aceleracao` baixa deixa o corpo astral deslizar um pouco ao parar. */
export function mover(c: Corpo, cmd: Comando, giro: number, ritmo: number, aceleracao: number, dt: number, solidos: readonly Caixa[]): void {
  const tamanho = Math.hypot(cmd.frente, cmd.lado);
  const alvo = tamanho ? ANDAR * ritmo : 0;
  const f = tamanho ? cmd.frente / tamanho : 0;
  const l = tamanho ? cmd.lado / tamanho : 0;
  const cos = Math.cos(giro);
  const sen = Math.sin(giro);
  const mistura = 1 - Math.exp(-aceleracao * dt);
  c.vx += ((l * cos - f * sen) * alvo - c.vx) * mistura;
  c.vz += ((-l * sen - f * cos) * alvo - c.vz) * mistura;
  const dx = c.vx * dt;
  const dz = c.vz * dt;
  const partes = Math.max(1, Math.ceil(Math.hypot(dx, dz) / PASSO));
  for (let i = 0; i < partes; i++) {
    const nx = c.x + dx / partes;
    if (livre({ x: nx, z: c.z }, c.y, solidos)) c.x = nx; else c.vx = 0;
    const nz = c.z + dz / partes;
    if (livre({ x: c.x, z: nz }, c.y, solidos)) c.z = nz; else c.vz = 0;
  }
}

/** Até onde se sobe a partir do último chão, e por quantos segundos. */
export const SUBIDA = 2.7;
const FOLEGO = 6;
const sobre = (p: Ponto, s: Caixa) => p.x > s.x0 - RAIO && p.x < s.x1 + RAIO && p.z > s.z0 - RAIO && p.z < s.z1 + RAIO;
/** Flutuar (D-28, D-48): sobe quem está calmo. `calma` vai de 0 a 1; com medo, os pés não saem do chão. */
export function flutuar(c: Corpo, segura: boolean, calma: number, dt: number, solidos: readonly Caixa[]): void {
  const embaixo = solidos.reduce((y, s) => (s.y1 <= c.y + 0.25 && s.y1 > y && sobre(c, s) ? s.y1 : y), 0);
  const sobe = segura && c.folego > 0 && calma > 0.4;
  const alvo = sobe ? (c.y < c.base + SUBIDA ? 2 * calma : 0) : -1.7;
  c.vy += (alvo - c.vy) * (1 - Math.exp(-dt * 5));
  const y = c.y + c.vy * dt;
  if (c.vy > 0 && solidos.some((s) => s.y0 >= c.y + 1.7 && s.y0 < y + 1.8 && sobre(c, s))) c.vy = 0; else c.y = y;
  if (sobe) c.folego = Math.max(0, c.folego - dt / FOLEGO);
  if (c.y <= embaixo) { c.y = c.base = embaixo; c.vy = Math.max(0, c.vy); c.folego = 1; }
}

export const VOO = 7.5;
/** Voar (D-70): segurando a tecla, vai para onde se olha. Solta, desce sem pressa. */
export function voar(c: Corpo, segura: boolean, giro: number, inclinacao: number, calma: number, dt: number, solidos: readonly Caixa[]): void {
  const k = 1 - Math.exp(-dt * 2.4), v = segura ? VOO * (0.45 + 0.55 * calma) : 0;
  // olhando em frente, sobe um pouco: a câmera fica acima do ombro
  const sobe = Math.max(-0.9, Math.min(0.9, inclinacao + 0.16));
  if (segura) { c.vx += (-Math.sin(giro) * Math.cos(sobe) * v - c.vx) * k; c.vz += (-Math.cos(giro) * Math.cos(sobe) * v - c.vz) * k; }
  c.vy += ((segura ? Math.sin(sobe) * v : -1.5) - c.vy) * k;
  if (segura) for (const [ex, ez] of [[c.vx * dt, 0], [0, c.vz * dt]] as const) if (livre({ x: c.x + ex, z: c.z + ez }, c.y, solidos)) { c.x += ex; c.z += ez; }
  const embaixo = solidos.reduce((y, s) => (s.y1 <= c.y + 0.25 && s.y1 > y && sobre(c, s) ? s.y1 : y), 0);
  c.y = Math.min(45, c.y + c.vy * dt);
  if (c.y <= embaixo) { c.y = embaixo; c.vy = Math.max(0, c.vy); }
  c.base = embaixo; c.folego = 1;
}
