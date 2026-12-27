import { encosta, type Caixa, type Ponto } from './geometria';

export const RAIO = 0.26;
export const ANDAR = 1.9;
/** Cansado do trabalho (D-02), anda mais devagar. Fora do corpo, anda inseguro (D-28). */
export const RITMO = { cansado: 0.72, sonho: 1.15, inseguro: 0.8, descansado: 1 } as const;
const PASSO = 0.08;

export interface Comando { frente: number; lado: number }
export interface Corpo { x: number; z: number; vx: number; vz: number }
export const novoCorpo = (p: Ponto): Corpo => ({ x: p.x, z: p.z, vx: 0, vz: 0 });
export const rapidez = (c: Corpo): number => Math.hypot(c.vx, c.vz);

const livre = (p: Ponto, solidos: readonly Caixa[]) => !solidos.some((s) => encosta(p, RAIO, s));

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
    if (livre({ x: nx, z: c.z }, solidos)) c.x = nx; else c.vx = 0;
    const nz = c.z + dz / partes;
    if (livre({ x: c.x, z: nz }, solidos)) c.z = nz; else c.vz = 0;
  }
}
