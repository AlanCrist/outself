import * as T from 'three';
import { mesasDoSonho, SONHO } from '../regras/lugares';
import { acaso, caneca, cama, mesa, monitor, papeis, teclado } from './pecas';
import { PAREDE, TECIDO } from './materias';
import { brilho, Formas, materialDoMundo, type Tinta } from './formas';

/** O sonho comum, antes da projeção: mesas iguais em um corredor sem fim. As telas se apagam atrás de quem passa. */
export class Sonho {
  readonly cena = new T.Scene();
  readonly tinta: Tinta = { value: 0.75 };
  private telas: { m: T.MeshStandardMaterial; z: number }[] = [];
  private luz = new T.PointLight(0xcfe0ff, 3.6, 10, 1.3);
  private luzDaCama = new T.SpotLight(0xffd9a0, 60, 14, 0.42, 0.7, 1.6);

  constructor() {
    const s = SONHO, cz = (s.z0 + s.z1) / 2, P = s.z1 - s.z0, L = s.x1 - s.x0;
    const f = new Formas().caixa(L, 0.1, P, 0x4c5560, 0, -0.056, cz, { raio: 0 }).caixa(L, 0.1, P, 0x9aa2ac, 0, s.altura + 0.05, cz, { raio: 0 });
    const nx = Math.round(L / 0.8), nz = Math.round(P / 0.8); f.de(TECIDO); for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) f.caixa(L / nx - 0.008, 0.02, P / nz - 0.008, [0x5a6470, 0x55606c, 0x606a76][(i * 5 + k * 3) % 3]!, s.x0 + ((i + 0.5) * L) / nx, -0.01, s.z0 + ((k + 0.5) * P) / nz, { raio: 0 }); f.de(PAREDE);
    for (const x of [s.x0 - 0.05, s.x1 + 0.05]) f.caixa(0.1, s.altura, P, 0x8b98a8, x, s.altura / 2, cz, { raio: 0 });
    for (const z of [s.z0 - 0.05, s.z1 + 0.05]) f.caixa(L, s.altura, 0.1, 0x8b98a8, 0, s.altura / 2, z, { raio: 0 });
    for (let z = 0; z > s.z0; z -= 3) for (const x of [s.x0 + 0.04, s.x1 - 0.04]) f.caixa(0.08, s.altura, 0.16, 0x76828f, x, s.altura / 2, z, { raio: 0 });
    for (const m of mesasDoSonho) {
      const d = Math.sign(m.x);
      f.em(m.x, 0, m.z, [0, 0, 0], (g) => {
        g.em(0, 0, 0, [0, 0, 0], (h) => mesa(h, 1.3, 0.75, 0.765, 0xb8a58c, 0x9a8a76));
        g.em(d * 0.3, 0.765, 0, [0, (-d * Math.PI) / 2, 0], (h) => monitor(h, 0.62, 0.4)); g.em(-d * 0.12, 0.765, 0, [0, (-d * Math.PI) / 2, 0], (h) => teclado(h)); g.em(-d * 0.35, 0.765, 0.26, [0, 1, 0], (h) => caneca(h, 0xd9a13a)); g.em(0.02, 0.765, -0.24, [0, 0, 0], (h) => papeis(h, 7, 1));
      });
      const mat = brilho(0x9ccaff, 1);
      const t = new T.Mesh(new T.PlaneGeometry(0.55, 0.33), mat);
      t.position.set(m.x + d * 0.272, 1.1, m.z);
      t.rotation.y = -d * Math.PI / 2;
      this.cena.add(t);
      this.telas.push({ m: mat, z: m.z });
    }
    // a cama de casa, onde não deveria estar
    const c = s.cama;
    f.em(c.x, 0, c.z, [0, -Math.PI / 2, 0], (g) => cama(g, 2.25, 1.45));
    f.de(TECIDO, 0.04).caixa(1.47, 0.11, 1.5, 0x3a8293, c.x, 0.54, c.z + 0.33, { raio: 0.05 }).caixa(1.49, 0.12, 0.26, 0xe9e2d2, c.x, 0.55, c.z - 0.4, { raio: 0.055 }); for (let i = 0; i < 7; i++) f.osso([c.x - 0.7 + acaso(i) * 0.4, 0.595, c.z - 0.2 + i * 0.17], [c.x + 0.7 - acaso(i + 4) * 0.4, 0.595, c.z - 0.12 + i * 0.18], 0.02, 0.012, 0x34788a);
    this.cena.add(f.malha(materialDoMundo(this.tinta)));
    this.cena.background = new T.Color(0x070a10);
    this.cena.fog = new T.FogExp2(0x070a10, 0.075);
    this.luzDaCama.position.set(c.x, s.altura - 0.1, c.z + 1.6);
    this.luzDaCama.target.position.set(c.x, 0.4, c.z);
    this.cena.add(this.luz, this.luzDaCama, this.luzDaCama.target, new T.HemisphereLight(0x8fa6cc, 0x2a2c34, 0.55));
  }
  atualizar(z: number, t: number): void {
    this.luz.position.set(0, 1.95, z - 1.4);
    for (const { m, z: onde } of this.telas) {
      const alvo = onde > z + 0.6 ? 0 : 1;
      m.emissiveIntensity += (alvo * (0.85 + Math.sin(t * 13 + onde * 5) * 0.06) - m.emissiveIntensity) * 0.12;
    }
  }
}
