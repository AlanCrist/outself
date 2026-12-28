import * as T from 'three';
import { ARVORE, BANCO, CABINE, CASAS, CERCAS, ILHAS, PONTO_DE_ONIBUS, PORTA_DA_RUA, PORTAO, POSTES, RUA } from '../regras/lugares';
import { Rua as Regras } from '../regras/rua';
import { PARTES } from '../regras/terceira';
import { Formas, halo, materialDaRua, type Manchas } from './formas';
import { Bicho, criarSeres, Teimoso } from './seres';

const PI = Math.PI;
const acaso = (i: number) => { const x = Math.sin(i * 127.1 + 3.7) * 43758.5; return x - Math.floor(x); };
const FUNDO = new T.Color(0x0a0d16), FUNDO_COM_COR = new T.Color(0x16163a);

/** A rua de casa, no astral: cinza até os seres serem entendidos. A cor é decidida na placa de vídeo. */
export class Rua {
  readonly cena = new T.Scene();
  private manchas: Manchas = { value: Array.from({ length: 6 }, () => new T.Vector4(0, 0, 0, 0)) };
  private tempo = { value: 0 };
  private lua = new T.DirectionalLight(0x9db6e8, 1.5);
  private geral = new T.HemisphereLight(0x6d84b4, 0x1a1c28, 1.15);
  private postes: { luz: T.PointLight; halo: T.Sprite; globo: T.MeshBasicMaterial; cor: number }[] = [];
  private seres = criarSeres();
  private bicho = new Bicho();
  private teimoso = new Teimoso();
  /** As lembranças que se leva, girando em volta do corpo, e a luz da próxima ilha. */
  private lembrancas = [halo(0xff9a4a, 0.55, 0), halo(0xb48aff, 0.55, 0), halo(0xff5a9a, 0.55, 0)];
  /** Os lugares de onde vieram as partes: portão, casa e ponto. */
  private lugares = [halo(0xff9a4a, 3.6, 0), halo(0xb48aff, 3.6, 0), halo(0xff5a9a, 3.6, 0)];
  private nucleos = [0, 1, 2].map(() => halo(0xffffff, 0.7, 0));
  private farol = halo(0x9fe8ff, 4.5, 0);
  private gancho: T.Group;
  private aurora: T.ShaderMaterial;
  private faiscas: T.Points;
  private soltas: T.Mesh;
  private haloDaPorta = halo(0xffc070, 3.4, 0.35);
  private tudo = 0;

  constructor() {
    const m = materialDaRua(this.manchas, this.tempo);
    const f = new Formas();
    const zc = (RUA.z0 + RUA.z1) / 2, comp = RUA.z1 - RUA.z0 + 8, x2 = RUA.cerca;
    // pista, calçada e quintais, em faixas curtas para a sombra e a cor correrem bem
    f.caixa(RUA.pista * 2, 0.1, comp, 0x3b4696, 0, -0.07, zc, { raio: 0 }).caixa(46, 0.1, comp, 0x2f8a5a, 0, -0.1, zc, { raio: 0 });
    for (let z = RUA.z1 - 1; z > RUA.z0 - 2; z -= 2) for (const d of [-1, 1]) {
      const n = Math.round(-z) + (d > 0 ? 50 : 0);
      f.caixa(x2 - RUA.pista - 0.02, 0.1, 1.96, [0x9a8fc4, 0x8f86ba, 0xa598cc][Math.floor(acaso(n) * 3)]!, d * (RUA.pista + x2) / 2, -0.05, z, { raio: 0 });
      f.caixa(0.12, 0.13, 1.98, 0x7fe0f0, d * RUA.pista, -0.05, z, { raio: 0 });
    }
    for (let z = 0; z > RUA.z0; z -= 4) f.caixa(0.14, 0.02, 1.7, 0xf2d24a, 0, -0.015, z, { raio: 0 });
    // cercas
    const cores = [0xf4ead8, 0xf2c0a0, 0xa8d8d0];
    CERCAS.forEach((c, j) => {
      const longo = Math.max(c.x1 - c.x0, c.z1 - c.z0), noZ = c.z1 - c.z0 > c.x1 - c.x0;
      for (let k = 0.2; k < longo; k += 0.4) {
        const x = noZ ? (c.x0 + c.x1) / 2 : c.x0 + k, z = noZ ? c.z0 + k : (c.z0 + c.z1) / 2;
        const torta = Math.max(0, -z - 34) * 0.004 * (acaso(k * 7 + j) - 0.5);
        f.caixa(noZ ? 0.04 : 0.13, 0.85 + acaso(k + j) * 0.12, noZ ? 0.13 : 0.04, cores[Math.floor((noZ ? z : x) / 9 + 90) % 3]!, x, 0.45, z, { raio: 0, giro: [torta * 4, 0, torta * 3] });
      }
      for (const y of [0.28, 0.66]) f.caixa(noZ ? 0.03 : longo, 0.07, noZ ? longo : 0.03, 0xe8dcc4, (c.x0 + c.x1) / 2, y, (c.z0 + c.z1) / 2, { raio: 0 });
    });
    // a sua casa, na cabeceira
    const h = RUA.z1;
    f.caixa(9, 3.4, 5, 0xd98a5a, 0, 1.7, h + 2.5, { raio: 0.03 }).por(new T.ConeGeometry(7, 2.4, 4), 0x3a5aa8, 0, 4.55, h + 2.5, { giro: [0, PI / 4, 0], escala: [1, 1, 0.72] })
      .caixa(1.06, 2.2, 0.12, 0xf6ead2, 0, 1.1, h - 0.02).caixa(0.86, 2.05, 0.1, 0x2f8a9c, 0, 1.03, h - 0.07).esfera(0.04, 0xf2d24a, 0.32, 1, h - 0.14).caixa(1.6, 0.12, 0.8, 0xa598cc, 0, 0.02, h - 0.3).caixa(1.9, 0.09, 1, 0x3a5aa8, 0, 2.42, h - 0.42, { giro: [-0.16, 0, 0] });
    for (const d of [-1, 1]) f.caixa(1.7, 1.45, 0.08, 0xf6ead2, d * 2.6, 1.7, h - 0.02).caixa(1.5, 1.25, 0.08, 0xffdf90, d * 2.6, 1.7, h - 0.05).caixa(0.06, 1.25, 0.1, 0xf6ead2, d * 2.6, 1.7, h - 0.07).caixa(1.9, 0.22, 0.26, 0xc4634f, d * 2.6, 0.85, h - 0.14);
    for (let i = 0; i < 16; i++) f.esfera(0.09, [0xf26a8a, 0xf2d24a, 0xf4ead8][i % 3]!, (i % 2 ? 1 : -1) * (1.8 + (i >> 1) * 0.22), 1.02 + acaso(i) * 0.08, h - 0.2);
    // vizinhos: os do fim da rua já se soltaram do chão
    CASAS.forEach((c, i) => {
      const x = c.lado * (7.6 + c.p / 2), frente = c.lado * 7.6, e = c.sobe, g: [number, number, number] = [c.tomba, 0, c.tomba * 1.4];
      const peca = (l: number, a: number, p: number, cor: number, px: number, py: number, pz: number, raio = 0.02) => {
        const v = new T.Vector3(px - x, py, pz - c.z).applyEuler(new T.Euler(...g));
        f.caixa(l, a, p, cor, x + v.x, e + v.y, c.z + v.z, { giro: g, raio });
      };
      peca(c.p, c.a, c.l, c.parede, x, c.a / 2, c.z, 0.03);
      f.por(new T.ConeGeometry(1, 2, 4).rotateY(PI / 4), c.telhado, x, e + c.a + 0.98, c.z, { giro: g, escala: [c.p * 0.85, 1, c.l * 0.82] });
      peca(0.1, 2.05, 1, c.telhado, frente, 1.02, c.z - 0.2);
      for (const dz of [-2, 1.9]) { peca(0.08, 1.25, 1.35, 0xf6ead2, frente, 1.75, c.z + dz); peca(0.12, 1.05, 1.15, (i + dz) % 3 < 1 ? 0xffd97a : 0x24305a, frente, 1.75, c.z + dz); peca(0.15, 0.05, 1.15, 0xf6ead2, frente, 1.75, c.z + dz); }
      peca(0.5, 1.1, 0.5, c.telhado, x + c.lado, c.a + 1.5, c.z + 1.4);
      if (e > 0.5) f.por(new T.ConeGeometry(1, 1, 7), 0x6a4a3a, x, e - 0.5 - e * 0.1, c.z, { giro: [PI, i, 0], escala: [c.p * 0.6, 1 + e * 0.35, c.l * 0.55] });
      // arbustos e lixeiras
      for (let k = 0; k < 3; k++) f.esfera(0.42 + acaso(i * 3 + k) * 0.25, [0x3fa860, 0x5abf5a, 0x2f8f7a][k]!, c.lado * (6.1 + acaso(i + k * 5) * 0.7), 0.3, c.z + 3.6 + k * 0.75, { escala: [1, 0.85, 1] });
    });
    for (const [x, z, cor] of [[-4.9, -7.5, 0x3fa860], [4.95, -20, 0xf0a63c], [-4.95, -36, 0xe0508a]] as const) f.cilindro(0.26, 0.22, 0.8, cor, x, 0.4, z).cilindro(0.29, 0.29, 0.07, 0xf4ead8, x, 0.83, z);
    // carro estacionado do outro lado da cerca
    f.caixa(1.7, 0.62, 3.7, 0xd8423a, -6.6, 0.55, -17.2, { raio: 0.18 }).caixa(1.45, 0.55, 1.9, 0xa8e0f0, -6.6, 1.05, -17.1, { raio: 0.2 });
    // postes
    for (const p of POSTES) { const d = Math.sign(-p.x) || 1; f.cilindro(0.06, 0.09, 3.5, 0x4a3f8a, p.x, 1.75, p.z).cilindro(0.16, 0.2, 0.3, 0x4a3f8a, p.x, 0.15, p.z).caixa(0.7, 0.07, 0.07, 0x4a3f8a, p.x + d * 0.3, 3.5, p.z).por(new T.ConeGeometry(0.26, 0.2, 18), 0x4a3f8a, p.x + d * 0.6, 3.48, p.z); }
    // praça: árvore, banco e flores
    f.cilindro(0.2, 0.32, 2.6, 0x8a4f3a, ARVORE.x, 1.3, ARVORE.z);
    for (let i = 0; i < 11; i++) f.esfera(0.75 + acaso(i) * 0.45, [0xe0508a, 0xf27aa8, 0xb84fc0, 0xf0a0c0][i % 4]!, ARVORE.x + Math.sin(i * 2.4) * 1.15, 3.2 + acaso(i + 9) * 1.5, ARVORE.z + Math.cos(i * 2.4) * 1.15);
    f.caixa(1.7, 0.07, 0.45, 0xf0a63c, BANCO.x, 0.45, BANCO.z).caixa(1.7, 0.4, 0.06, 0xf0a63c, BANCO.x, 0.78, BANCO.z + 0.22, { giro: [0.15, 0, 0] });
    for (const d of [-1, 1]) f.caixa(0.08, 0.45, 0.4, 0x4a3f8a, BANCO.x + d * 0.7, 0.22, BANCO.z);
    for (let i = 0; i < 90; i++) {
      const praca = i < 55;
      const x = praca ? 5.9 + acaso(i) * 7.2 : (i % 2 ? 1 : -1) * (5.75 + acaso(i) * 1.4), z = praca ? -27.6 - acaso(i + 200) * 10 : -acaso(i + 200) * 58;
      f.cilindro(0.012, 0.012, 0.28, 0x3fa860, x, 0.12, z).esfera(0.07, [0xf26a8a, 0xf2d24a, 0xb070e0, 0x6ad0f0, 0xf4ead8][i % 5]!, x, 0.28, z, { escala: [1, 0.6, 1] });
    }
    for (let i = 0; i < 9; i++) f.cilindro(0.34, 0.34, 0.03, 0xe8dcc4, 5.7 + i * 0.75, -0.035, -32 - Math.sin(i * 0.8) * 0.5);
    // ponto de ônibus: foi onde o guarda-chuva se perdeu (D-48)
    const o = PONTO_DE_ONIBUS;
    f.caixa(0.08, 2.3, 2.6, 0x8ad8e8, o.x + 0.7, 1.15, o.z).caixa(1.5, 0.09, 2.9, 0xf0a63c, o.x + 0.1, 2.35, o.z).caixa(0.4, 0.07, 2, 0x4a3f8a, o.x + 0.42, 0.46, o.z).cilindro(0.04, 0.04, 2.7, 0x4a3f8a, o.x - 0.5, 1.35, o.z + 1.7).caixa(0.06, 0.5, 0.5, 0xd8423a, o.x - 0.5, 2.5, o.z + 1.7);
    // o guarda-chuva esquecido, no banco do ponto
    f.capsula(0.045, 0.62, 0xd8326a, o.x + 0.34, 0.55, o.z - 0.1, { giro: [PI / 2, 0, 0.12] }).cilindro(0.014, 0.014, 0.95, 0x2f5fd0, o.x + 0.34, 0.55, o.z - 0.06, { giro: [PI / 2, 0, 0.12] });
    // o portão do vizinho, com a casinha e a tigela
    for (const d of [-0.75, 0.75]) f.caixa(0.2, 1.5, 0.2, 0xf6ead2, PORTAO.x + 0.12, 0.75, PORTAO.z + d).esfera(0.13, 0xf2d24a, PORTAO.x + 0.12, 1.6, PORTAO.z + d);
    f.caixa(0.09, 1.1, 1.3, 0x2f6fc0, PORTAO.x + 0.02, 0.62, PORTAO.z).cilindro(0.15, 0.18, 0.08, 0xd8423a, PORTAO.x - 0.5, 0.04, PORTAO.z + 0.45).caixa(0.8, 0.7, 0.8, 0xd8423a, PORTAO.x + 1.25, 0.35, PORTAO.z + 1.1).por(new T.ConeGeometry(0.72, 0.5, 4), 0xf6ead2, PORTAO.x + 1.25, 0.95, PORTAO.z + 1.1, { giro: [0, PI / 4, 0] });
    // as ilhas por onde se sobe flutuando
    ILHAS.forEach((i, n) => {
      f.cilindro(i.r, i.r * 0.92, 0.3, 0x3fa860, i.x, i.y - 0.15, i.z).por(new T.ConeGeometry(i.r * 0.92, i.r * 1.1, 9), 0x7a5a8a, i.x, i.y - 0.3 - i.r * 0.55, i.z, { giro: [PI, n, 0] });
      for (let k = 0; k < 7; k++) { const a = k * 0.9 + n, r = i.r * 0.82; f.cilindro(0.012, 0.012, 0.26, 0x2f8f5a, i.x + Math.cos(a) * r, i.y + 0.12, i.z + Math.sin(a) * r).esfera(0.07, [0xf26a8a, 0xf2d24a, 0x6ad0f0][k % 3]!, i.x + Math.cos(a) * r, i.y + 0.27, i.z + Math.sin(a) * r, { escala: [1, 0.6, 1] }); }
    });
    const k = CABINE;
    f.caixa(0.86, 0.12, 0.5, 0xd8423a, k.x, k.y + 2.14, k.z - 0.35).caixa(0.86, 2.1, 0.06, 0xd8423a, k.x, k.y + 1.05, k.z - 0.58).caixa(0.06, 2.1, 0.46, 0xd8423a, k.x - 0.4, k.y + 1.05, k.z - 0.35).caixa(0.06, 2.1, 0.46, 0xd8423a, k.x + 0.4, k.y + 1.05, k.z - 0.35).caixa(0.34, 0.46, 0.14, 0x24305a, k.x, k.y + 1.35, k.z - 0.48);
    this.cena.add(f.blocos(m, 11));
    // o fone treme enquanto toca
    this.gancho = new T.Group();
    this.gancho.add(new Formas().capsula(0.035, 0.22, 0xf2d24a, 0, 0, 0, { giro: [0, 0, PI / 2] }).esfera(0.055, 0xf2d24a, -0.13, -0.025, 0).esfera(0.055, 0xf2d24a, 0.13, -0.025, 0).malha(new T.MeshLambertMaterial({ vertexColors: true, emissive: 0x4a3a08 }), false));
    this.gancho.position.set(k.x, k.y + 1.5, k.z - 0.38);
    const luzDaCabine = halo(0xffd070, 2.6, 0.5);
    luzDaCabine.position.set(k.x, k.y + 1.7, k.z - 0.1);
    this.cena.add(this.gancho, luzDaCabine, this.teimoso.grupo, this.farol, ...this.lembrancas, ...this.lugares, ...this.nucleos);
    this.lugares[0]!.position.set(PORTAO.x - 0.8, 1.5, PORTAO.z);
    this.lugares[1]!.position.set(0, 1.7, h - 0.6);
    this.lugares[2]!.position.set(o.x, 1.4, o.z);
    // veem-se de longe, mesmo atrás de alguma coisa
    this.nucleos.forEach((n, i) => { n.position.copy(this.lugares[i]!.position); n.material.depthTest = this.lugares[i]!.material.depthTest = false; });

    // pedaços da rua que flutuam no fim, e o que há além
    const s = new Formas();
    for (let i = 0; i < 16; i++) {
      const d = i % 2 ? 1 : -1, z = -46 - acaso(i) * 40, x = d * (9 + acaso(i + 30) * 16), y = 4 + acaso(i + 60) * 11, r = 0.8 + acaso(i + 90) * 1.3;
      s.por(new T.ConeGeometry(r, r * 1.5, 7), 0x7a5a8a, x, y, z, { giro: [PI, i, 0.1] }).cilindro(r * 1.02, r, 0.16, 0x3fa860, x, y + r * 0.75, z);
      if (i % 3 === 0) s.caixa(r * 0.8, r * 0.8, r * 0.8, [0xe07a55, 0x1f8a9c, 0xd9559a][i % 4 % 3]!, x, y + r * 1.2, z).por(new T.ConeGeometry(r * 0.7, r * 0.6, 4), 0x5a3fa0, x, y + r * 1.9, z, { giro: [0, PI / 4, 0] });
      else s.cilindro(0.05, 0.08, r, 0x8a4f3a, x, y + r * 1.2, z).esfera(r * 0.5, 0xf27aa8, x, y + r * 1.9, z);
    }
    this.soltas = s.malha(m, false);
    this.cena.add(this.soltas);

    for (const [i, p] of POSTES.entries()) {
      const d = Math.sign(-p.x) || 1, pos = new T.Vector3(p.x + d * 0.6, 3.32, p.z);
      const globo = new T.MeshBasicMaterial({ color: 0x2a3040 });
      const g = new T.Mesh(new T.SphereGeometry(0.13, 14, 10), globo);
      g.position.copy(pos);
      const cor = [0xffb060, 0xff8fc0, 0xffd070, 0x8fd0ff, 0xffb060][i]!;
      const luz = new T.PointLight(cor, 0, 12, 1.5);
      luz.position.copy(pos).setY(3);
      const h = halo(cor, 3.2, 0);
      h.position.copy(pos);
      this.cena.add(g, h);
      // o último poste só tem o halo: cada luz pesa na placa de vídeo
      if (i < 4) this.cena.add(luz);
      this.postes.push({ luz, halo: h, globo, cor });
    }
    for (const c of Object.values(this.seres)) this.cena.add(c.grupo);
    this.cena.add(this.bicho.grupo);
    this.haloDaPorta.position.set(0, 1.4, h - 0.3);
    this.cena.add(this.haloDaPorta);

    const ceu: T.Vector3[] = [];
    for (let i = 0; i < 1100; i++) ceu.push(new T.Vector3(acaso(i) - 0.5, acaso(i + 2000) * 0.55 + 0.03, acaso(i + 4000) - 0.5).normalize().multiplyScalar(150));
    this.estrelas = new T.Points(new T.BufferGeometry().setFromPoints(ceu), new T.PointsMaterial({ color: 0xffffff, size: 1.7, sizeAttenuation: false, fog: false, transparent: true, opacity: 0.55 }));
    this.cena.add(this.estrelas);
    this.aurora = new T.ShaderMaterial({
      transparent: true, depthWrite: false, side: T.BackSide, blending: T.AdditiveBlending, uniforms: { uTempo: this.tempo, uForca: { value: 0 } },
      vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform float uTempo; uniform float uForca; varying vec3 vP;
        void main(){ vec3 d = normalize(vP); float a = atan(d.x, -d.z);
          float y = d.y - 0.34 - sin(a * 3.0 + uTempo * 0.07) * 0.09 - sin(a * 7.0 - uTempo * 0.11) * 0.035;
          float faixa = smoothstep(-0.03, 0.02, y) * exp(-max(y, 0.0) * 6.5);
          float fios = 0.65 + 0.35 * sin(a * 42.0 + sin(a * 9.0 + uTempo * 0.3) * 3.0);
          vec3 cor = mix(vec3(0.05, 0.75, 0.55), vec3(0.55, 0.18, 0.85), smoothstep(0.0, 0.28, y + sin(a * 2.0) * 0.08));
          gl_FragColor = vec4(cor * faixa * fios * uForca * 0.6, 1.0);
          #include <colorspace_fragment>
        }`,
    });
    const domo = new T.Mesh(new T.SphereGeometry(140, 32, 18, 0, PI * 2, 0, PI / 2), this.aurora);
    domo.frustumCulled = false;
    this.cena.add(domo);
    const po: T.Vector3[] = [];
    for (let i = 0; i < 260; i++) po.push(new T.Vector3((acaso(i) - 0.5) * 22, acaso(i + 500) * 5, (acaso(i + 900) - 0.5) * 26));
    this.faiscas = new T.Points(new T.BufferGeometry().setFromPoints(po), new T.PointsMaterial({ color: 0x9fd8ff, size: 0.035, transparent: true, opacity: 0.4, depthWrite: false }));
    this.cena.add(this.faiscas);

    this.lua.castShadow = true;
    this.lua.shadow.mapSize.set(1024, 1024);
    Object.assign(this.lua.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 1, far: 45 });
    this.lua.shadow.bias = -0.0008;
    this.lua.shadow.normalBias = 0.05;
    this.cena.add(this.lua, this.lua.target, this.geral);
    this.cena.background = FUNDO.clone();
    this.cena.fog = new T.FogExp2(FUNDO, 0.034);
  }
  private estrelas: T.Points;

  atualizar(r: Regras, jogador: { x: number; y: number; z: number }, noCordao: T.Vector3, falando: boolean, dt: number): void {
    this.tempo.value += dt;
    const t = this.tempo.value, m = this.manchas.value;
    m[0]!.set(PORTA_DA_RUA.x, PORTA_DA_RUA.z + 0.6, 5.5, 0.75);
    r.seres.forEach((s, i) => { m[i + 1]!.set(s.receita.x, s.receita.z, Math.max(0.01, Regras.raio(s)), s.entendido ? 1 : 0); this.seres[s.id].atualizar(s, dt); });
    // com os quatro entendidos, a rua inteira tem cor
    const alvo = r.entendidos / r.seres.length;
    this.tudo += (alvo - this.tudo) * (1 - Math.exp(-dt * 0.6));
    const cheia = Math.max(0, (this.tudo - 0.78) / 0.22);
    m[5]!.set(0, -30, cheia * 75, cheia > 0.01 ? 1 : 0);
    this.postes.forEach((p, i) => {
      const s = r.seres[i], k = s ? (s.entendido ? Math.min(1, s.desde / 1.8) : 0) : cheia;
      p.luz.intensity = k * 26;
      p.halo.material.opacity = 0.05 + k * 0.6;
      p.globo.color.set(0x2a3040).lerp(new T.Color(p.cor), k);
    });
    const fundo = this.cena.background as T.Color;
    fundo.lerpColors(FUNDO, FUNDO_COM_COR, this.tudo);
    const nevoa = this.cena.fog as T.FogExp2;
    nevoa.color.copy(fundo);
    // quem abriu o trabalho antes de dormir encontra névoa (D-34)
    nevoa.density = (0.036 - this.tudo * 0.018) * (r.dia.gesto === 'computador' ? 2 : 1);
    this.geral.intensity = 1.35 + this.tudo * 0.6;
    this.aurora.uniforms.uForca!.value = this.tudo;
    this.estrelas.material = Object.assign(this.estrelas.material, { opacity: 0.45 + this.tudo * 0.5 });
    this.haloDaPorta.material.opacity = 0.32 + Math.sin(t * 1.4) * 0.05;
    this.soltas.position.y = Math.sin(t * 0.3) * 0.5;
    this.faiscas.position.set(jogador.x + Math.sin(t * 0.1), Math.sin(t * 0.2) * 0.3, Math.round(jogador.z / 6) * 6);
    // a sombra acompanha quem joga, aos saltos, para não tremer
    const x = Math.round(jogador.x / 2) * 2, z = Math.round((jogador.z - 4) / 2) * 2;
    this.lua.position.set(x - 9, 17, z + 9);
    this.lua.target.position.set(x, 0, z);
    this.bicho.grupo.visible = r.entendidos === 4;
    this.bicho.mover(r.bicho, jogador, dt);
    this.teimoso.agarrar(r.obstinado, r.dia.trabalho === 'ficar' || r.dia.gesto === 'computador', noCordao, jogador, falando, dt);
    PARTES.forEach((p, i) => {
      const h = this.lembrancas[i]!, tem = r.bicho.lembrancas.has(p.id), falta = r.bicho.sabidas.has(p.id) && !tem && !r.bicho.partes.has(p.id), a = t * 1.6 + i * 2.1;
      h.position.set(jogador.x + Math.cos(a) * 0.6, jogador.y + 1.15 + Math.sin(t * 2 + i) * 0.2, jogador.z + Math.sin(a) * 0.6);
      const brilha = falta ? 0.8 + Math.sin(t * 2.4) * 0.2 : 0;
      this.lugares[i]!.material.opacity = this.nucleos[i]!.material.opacity = brilha;
      h.material.opacity += ((tem ? 0.95 : 0) - h.material.opacity) * Math.min(1, dt * 4);
    });
    const ilha = ILHAS[Math.min(r.ilha, ILHAS.length - 1)]!;
    this.farol.position.set(ilha.x, ilha.y + 0.3, ilha.z);
    this.farol.material.opacity = r.bicho.inteiro && r.ilha < ILHAS.length ? 0.3 + Math.sin(t * 2.4) * 0.12 : 0;
    this.gancho.rotation.z = r.bicho.inteiro && t % 3 < 1 ? Math.sin(t * 60) * 0.09 : 0;
  }
}
