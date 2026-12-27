import * as T from 'three';
import { mesasDoSonho, SONHO } from '../regras/lugares';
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
    const f = new Formas().caixa(L, 0.1, P, 0x5a6470, 0, -0.05, cz, { raio: 0 }).caixa(L, 0.1, P, 0x9aa2ac, 0, s.altura + 0.05, cz, { raio: 0 });
    for (const x of [s.x0 - 0.05, s.x1 + 0.05]) f.caixa(0.1, s.altura, P, 0x8b98a8, x, s.altura / 2, cz, { raio: 0 });
    for (const z of [s.z0 - 0.05, s.z1 + 0.05]) f.caixa(L, s.altura, 0.1, 0x8b98a8, 0, s.altura / 2, z, { raio: 0 });
    for (let z = 0; z > s.z0; z -= 3) for (const x of [s.x0 + 0.04, s.x1 - 0.04]) f.caixa(0.08, s.altura, 0.16, 0x76828f, x, s.altura / 2, z, { raio: 0 });
    for (const m of mesasDoSonho) {
      const d = Math.sign(m.x);
      f.caixa(1.3, 0.05, 0.75, 0xb8a58c, m.x, 0.74, m.z).caixa(1.2, 0.68, 0.04, 0x9a8a76, m.x, 0.36, m.z - 0.3)
        .caixa(0.05, 0.4, 0.62, 0x2b2d35, m.x + d * 0.3, 1.1, m.z).caixa(0.14, 0.14, 0.2, 0x2b2d35, m.x + d * 0.3, 0.83, m.z)
        .caixa(0.16, 0.02, 0.44, 0xd5d8dd, m.x - d * 0.12, 0.78, m.z).cilindro(0.035, 0.03, 0.09, 0xd9a13a, m.x - d * 0.35, 0.81, m.z + 0.26);
      for (let i = 0; i < 7; i++) f.caixa(0.22, 0.014, 0.3, 0xf0ebdf, m.x + 0.02 * (i % 3), 0.775 + i * 0.014, m.z - 0.24, { raio: 0, giro: [0, 0.12 * ((i % 3) - 1), 0] });
      const mat = brilho(0x9ccaff, 1);
      const t = new T.Mesh(new T.PlaneGeometry(0.55, 0.33), mat);
      t.position.set(m.x + d * 0.272, 1.1, m.z);
      t.rotation.y = -d * Math.PI / 2;
      this.cena.add(t);
      this.telas.push({ m: mat, z: m.z });
    }
    // a cama de casa, onde não deveria estar
    const c = s.cama;
    f.caixa(1.45, 0.24, 2.25, 0x8a5a3a, c.x, 0.22, c.z).caixa(1.53, 1.05, 0.09, 0x8a5a3a, c.x, 0.56, c.z - 1.09, { raio: 0.04 }).caixa(1.4, 0.2, 2.1, 0xe8e3d8, c.x, 0.43, c.z, { raio: 0.07 }).caixa(0.86, 0.15, 0.44, 0xf4f0e6, c.x, 0.6, c.z - 0.78, { raio: 0.07 }).caixa(1.48, 0.13, 1.5, 0x3a8293, c.x, 0.53, c.z + 0.33, { raio: 0.06 }).caixa(1.49, 0.14, 0.24, 0xe9e2d2, c.x, 0.54, c.z - 0.36, { raio: 0.06 });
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
