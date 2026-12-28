import * as T from 'three';
import { COLEGA, ESCRITORIO, MESAS_DO_ESCRITORIO } from '../regras/lugares';
import { brilho, Formas, halo, materialDoMundo, type Tinta } from './formas';
import { COURO, LOUCA, METAL, PAREDE, TECIDO } from './materias';
import { cadeira, caneca, mesa, monitor, papeis, planta, teclado } from './pecas';
import { Pessoa } from './pessoa';

/** O trabalho, às 18h02: pouca cor, e o sol se pondo do lado de fora. */
export class Escritorio {
  readonly cena = new T.Scene();
  readonly tinta: Tinta = { value: 0.55 };
  private colega = new Pessoa('colega', { value: 0.9 });
  private telas: T.MeshStandardMaterial[] = [];

  constructor() {
    const q = ESCRITORIO, L = q.x1 - q.x0, P = q.z1 - q.z0, cz = (q.z0 + q.z1) / 2, H = q.altura;
    const f = new Formas().caixa(L, 0.1, P, 0x59626f, 0, -0.056, cz, { raio: 0 }).caixa(L, 0.1, P, 0xb8bec6, 0, H + 0.05, cz, { raio: 0 });
    // carpete em placas, forro em placas e rodapé
    const nx = Math.round(L / 0.62), nz = Math.round(P / 0.62); f.de(TECIDO); for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) f.caixa(L / nx - 0.006, 0.02, P / nz - 0.006, [0x6c7684, 0x667080, 0x727c8a][(i * 5 + k * 3) % 3]!, q.x0 + ((i + 0.5) * L) / nx, -0.01, q.z0 + ((k + 0.5) * P) / nz, { raio: 0.004 });
    f.de(PAREDE); for (let i = 1; i < 7; i++) f.caixa(0.03, 0.02, P, 0x98a0aa, q.x0 + (i * L) / 7, H - 0.008, cz, { raio: 0.004 }); for (let i = 1; i < 8; i++) f.caixa(L, 0.02, 0.03, 0x98a0aa, 0, H - 0.008, q.z0 + (i * P) / 8, { raio: 0.004 }); for (const x of [-1, 1]) f.caixa(0.03, 0.12, P, 0x4a5362, x * (L / 2 - 0.01), 0.06, cz, { raio: 0.008 });
    for (const x of [q.x0 - 0.05, q.x1 + 0.05]) f.caixa(0.1, H, P, 0xa8b2be, x, H / 2, cz, { raio: 0 });
    f.caixa(L, H, 0.1, 0xa8b2be, 0, H / 2, q.z1 + 0.05, { raio: 0 });
    // janelão, com a cidade e o sol
    f.caixa(L, 0.85, 0.1, 0xa8b2be, 0, 0.42, q.z0 - 0.05, { raio: 0 }).caixa(L, 0.35, 0.1, 0xa8b2be, 0, H - 0.17, q.z0 - 0.05, { raio: 0 });
    for (let i = 0; i <= 4; i++) f.caixa(0.09, H, 0.12, 0xd4d9df, q.x0 + (i * L) / 4, H / 2, q.z0, { raio: 0 });
    for (const [i, m] of MESAS_DO_ESCRITORIO.entries()) {
      f.em(m.x, 0, m.z, [0, 0, 0], (g) => {
        mesa(g, 1.5, 0.8, 0.765, 0xc8b8a0, 0xa89a86);
        g.em(0, 0.765, -0.19, [0, 0, 0], (h) => monitor(h)); g.em(0, 0.765, 0.12, [0, 0, 0], (h) => teclado(h)); g.em(0.5, 0.765, 0.1, [0, -0.6, 0], (h) => caneca(h, [0xd9a13a, 0x4fae7c, 0x5a62d0, 0xc4634f][i]!));
        g.de(COURO).esfera(0.032, 0x2b2d35, 0.32, 0.778, 0.14, { escala: [0.9, 0.5, 1.4] }).de(PAREDE).caixa(0.09, 0.012, 0.09, 0xf2d24a, 0.52, 0.772, -0.16, { raio: 0.002, giro: [0, 0.3, 0] });
        g.em(-0.56, 0.765, -0.05, [0, 0, 0], (h) => papeis(h, m.sua ? 22 : 7, i));
        g.em(0.1, 0, 0.72, [0, 0.4, 0], (h) => cadeira(h, 0x3e4c63));
        g.de(METAL).caixa(0.42, 0.5, 0.5, 0x8a94a2, 0.5, 0.27, -0.04, { raio: 0.012 }); for (let k = 0; k < 3; k++) g.caixa(0.38, 0.14, 0.02, 0x9aa4b2, 0.5, 0.12 + k * 0.155, 0.215, { raio: 0.006 }).caixa(0.12, 0.014, 0.02, 0x4a5262, 0.5, 0.15 + k * 0.155, 0.23, { raio: 0.004 });
      });
      const mat = brilho(m.sua ? 0xbfe0ff : 0x8fb8e0, 0.9);
      const t = new T.Mesh(new T.PlaneGeometry(0.62, 0.37), mat);
      t.position.set(m.x, 1.13, m.z - 0.172);
      this.telas.push(mat);
      this.cena.add(t);
    }
    // o adesivo de macaco, na sua tela (D-48)
    const s = MESAS_DO_ESCRITORIO[0]!, ax = s.x + 0.3, ay = 0.955, az = s.z - 0.165;
    const macaco = new Formas().esfera(0.052, 0x7a4fc0, ax, ay, az, { escala: [1, 1, 0.25] }).esfera(0.04, 0xf6e2cc, ax, ay - 0.01, az + 0.008, { escala: [1, 0.85, 0.3] });
    for (const d of [-1, 1]) macaco.esfera(0.022, 0xf0a2c0, ax + d * 0.056, ay + 0.006, az, { escala: [1, 1, 0.3] }).esfera(0.007, 0x1a1010, ax + d * 0.015, ay + 0.004, az + 0.021);
    this.cena.add(macaco.malha(materialDoMundo({ value: 1 }), false));
    // relógio: 18h02
    f.de(LOUCA).cilindro(0.24, 0.24, 0.05, 0x2b2d35, q.x1 - 0.03, 2.1, -0.2, { giro: [0, 0, Math.PI / 2] }).cilindro(0.21, 0.21, 0.02, 0xf8f4ea, q.x1 - 0.06, 2.1, -0.2, { giro: [0, 0, Math.PI / 2] })
      .caixa(0.01, 0.12, 0.022, 0x1a1010, q.x1 - 0.075, 2.04, -0.2, { raio: 0 }).caixa(0.01, 0.17, 0.014, 0x1a1010, q.x1 - 0.075, 2.18, -0.183, { raio: 0, giro: [0.2, 0, 0] });
    f.de(PAREDE); for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; f.caixa(0.008, i % 3 ? 0.024 : 0.045, 0.012, 0x1a1010, q.x1 - 0.073, 2.1 + Math.cos(a) * 0.17, -0.2 + Math.sin(a) * 0.17, { giro: [a, 0, 0], raio: 0 }); }
    // elevador, planta e bebedouro
    f.de(METAL);
    f.caixa(1.5, 2.3, 0.08, 0x8a94a2, 0, 1.15, q.z1 - 0.02).caixa(0.6, 2.1, 0.06, 0xc8ced6, -0.31, 1.06, q.z1 - 0.06).caixa(0.6, 2.1, 0.06, 0xc8ced6, 0.31, 1.06, q.z1 - 0.06).caixa(0.1, 0.2, 0.03, 0x2b2d35, 0.95, 1.15, q.z1 - 0.02);
    for (const d of [-1, 1]) for (let i = 0; i < 6; i++) f.caixa(0.012, 1.95, 0.012, 0xaeb6c0, d * 0.31 + (i - 2.5) * 0.09, 1.06, q.z1 - 0.092, { raio: 0.003 });
    f.em(-3.75, 0, 3.3, [0, 0, 0], (g) => planta(g, 0.2, 0.36, 0xc4634f, 0x4f8a55, 14, 0.7));
    f.de(PAREDE).caixa(0.34, 0.98, 0.34, 0xe0e3e8, 3.85, 0.49, 3.3, { raio: 0.03 }).caixa(0.26, 0.2, 0.05, 0x5a6472, 3.85, 0.76, 3.14, { raio: 0.014 }).de(LOUCA); for (const [d, c] of [[-1, 0x3a7ad8], [1, 0xd8584a]] as const) f.caixa(0.05, 0.045, 0.05, c, 3.85 + d * 0.06, 0.82, 3.11, { raio: 0.01 });
    f.de(LOUCA, 0.03).cilindro(0.15, 0.15, 0.32, 0x8ac4e0, 3.85, 1.22, 3.3).cilindro(0.15, 0.06, 0.08, 0x8ac4e0, 3.85, 1.03, 3.3); for (const y of [1.14, 1.24, 1.33]) f.por(new T.TorusGeometry(0.151, 0.008, 6, 28), 0x9ad0e8, 3.85, y, 3.3, { giro: [Math.PI / 2, 0, 0] });
    // quadro de avisos, na parede da direita
    f.de(COURO).caixa(0.04, 0.8, 1.2, 0xb88a5a, q.x1 - 0.02, 1.55, 1.7, { raio: 0.01 }).de(PAREDE); for (let i = 0; i < 9; i++) f.caixa(0.008, 0.2, 0.15, [0xf4f0e6, 0xf2d24a, 0xa8d8e0, 0xf0a0b0][i % 4]!, q.x1 - 0.046, 1.72 - (i % 3 === 2 ? 0.34 : (i % 2) * 0.26), 1.25 + i * 0.11, { giro: [((i * 5) % 4 - 1.5) * 0.06, 0, 0], raio: 0 });
    this.cena.add(f.malha(materialDoMundo(this.tinta)));
    const cidade = new Formas();
    for (let i = 0; i < 34; i++) { const a = Math.abs(Math.sin(i * 12.9) * 43758.5) % 1; cidade.longe(3).caixa(2.2, 4 + a * 13, 2, i % 2 ? 0x4a3a5a : 0x5a4260, -34 + i * 2.1, -5 + a * 4, -24 - (i % 3) * 5, { raio: 0 }); }
    this.cena.add(cidade.malha(new T.MeshBasicMaterial({ vertexColors: true, fog: false }), false));
    const sol = halo(0xffa050, 26, 0.95);
    sol.position.set(-7, 3.2, -40);
    this.cena.add(sol);
    const botao = new T.Mesh(new T.CircleGeometry(0.03, 16), brilho(0xffb060, 2));
    botao.position.set(0.95, 1.17, q.z1 - 0.045);
    botao.rotation.y = Math.PI;
    this.cena.add(botao);

    this.cena.background = new T.Color(0xf0935a);
    const luz = new T.DirectionalLight(0xffa868, 3.4);
    luz.position.set(-4, 4.4, -9);
    luz.castShadow = true;
    luz.shadow.mapSize.set(1024, 1024);
    Object.assign(luz.shadow.camera, { left: -7, right: 7, top: 6, bottom: -6, near: 1, far: 24 });
    luz.shadow.bias = -0.0008;
    luz.shadow.normalBias = 0.03;
    this.cena.add(luz, luz.target, new T.HemisphereLight(0xdfe6f0, 0xb8a49a, 2.5));
    this.cena.add(this.colega.grupo);
  }
  atualizar(t: number, dt: number, jogador: { x: number; z: number }): void {
    const perto = Math.hypot(jogador.x - COLEGA.x, jogador.z - COLEGA.z) < 2.4;
    this.colega.atualizar(COLEGA.x, COLEGA.z, perto ? Math.atan2(COLEGA.x - jogador.x, COLEGA.z - jogador.z) : 1.2, 0, dt);
    // a mensagem que não para de chegar
    this.telas[0]!.emissiveIntensity = 0.9 + (Math.sin(t * 5) > 0.75 ? 0.5 : 0);
  }
}
