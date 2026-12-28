/** Caixa alinhada aos eixos. Serve para a colisão do personagem e da câmera. */
export interface Caixa {
  x0: number; x1: number;
  y0: number; y1: number;
  z0: number; z1: number;
}

export interface Ponto { x: number; z: number }
export interface Ponto3 { x: number; y: number; z: number }

export function caixa(x: number, z: number, largura: number, profundidade: number, altura = 3, base = 0): Caixa {
  return {
    x0: x - largura / 2, x1: x + largura / 2,
    y0: base, y1: base + altura,
    z0: z - profundidade / 2, z1: z + profundidade / 2,
  };
}

/** O círculo do personagem encosta na caixa? Ignora o que está acima da cabeça ou abaixo dos pés. */
export function encosta(p: Ponto, raio: number, c: Caixa, y = 0, altura = 1.8): boolean {
  if (c.y0 >= y + altura || c.y1 <= y + 0.02) return false;
  const dx = p.x - Math.max(c.x0, Math.min(p.x, c.x1));
  const dz = p.z - Math.max(c.z0, Math.min(p.z, c.z1));
  return dx * dx + dz * dz < raio * raio;
}

/** Do ponto até a borda da caixa, vista de cima. Dentro dela, zero. */
export const distanciaDaCaixa = (p: Ponto, c: Caixa): number =>
  Math.hypot(p.x - Math.max(c.x0, Math.min(p.x, c.x1)), p.z - Math.max(c.z0, Math.min(p.z, c.z1)));

/** Distância livre a partir de um ponto, em uma direção unitária, até a primeira caixa (com folga). */
export function distanciaLivre(o: Ponto3, d: Ponto3, maximo: number, caixas: readonly Caixa[], folga = 0): number {
  let livre = maximo;
  for (const c of caixas) {
    let entra = 0;
    let sai = livre;
    const eixos: [number, number, number, number][] = [
      [o.x, d.x, c.x0 - folga, c.x1 + folga],
      [o.y, d.y, c.y0 - folga, c.y1 + folga],
      [o.z, d.z, c.z0 - folga, c.z1 + folga],
    ];
    let bate = true;
    for (const [origem, dir, min, max] of eixos) {
      if (Math.abs(dir) < 1e-9) {
        if (origem < min || origem > max) { bate = false; break; }
        continue;
      }
      const a = (min - origem) / dir;
      const b = (max - origem) / dir;
      entra = Math.max(entra, Math.min(a, b));
      sai = Math.min(sai, Math.max(a, b));
      if (entra > sai) { bate = false; break; }
    }
    if (bate) livre = Math.min(livre, entra);
  }
  return livre;
}
