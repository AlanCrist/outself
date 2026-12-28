import * as T from 'three';
import { ARVORE, BANCO, CABINE, CASAS, CERCAS, ILHAS, PONTO_DE_ONIBUS, PORTA_DA_RUA, PORTAO, POSTES, RUA } from '../regras/lugares';
import { Rua as Regras } from '../regras/rua';
import { PARTES } from '../regras/terceira';
import { Formas, halo, materialDaRua, materialDoMundo, type Manchas } from './formas';
import { COURO, GRAMA, LOUCA, MADEIRA, METAL, PAREDE, PEDRA, TECIDO } from './materias';
import { abrigo, acaso, arbusto, arvore, banco, canteiro, carro, casa, casinhaDeCachorro, flor, guardaChuvaFechado, ilha, lixeira, piquete, poste, raizDePedra, tufo } from './pecas';
import { Bicho, criarSeres, Teimoso } from './seres';

const PI = Math.PI;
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
    const zc = (RUA.z0 + RUA.z1) / 2, comp = RUA.z1 - RUA.z0 + 8;
    // pista, calçada e quintais, em faixas curtas para a sombra e a cor correrem bem
    f.de(PEDRA).caixa(RUA.pista * 2, 0.1, comp, 0x3b4696, 0, -0.07, zc, { raio: 0 }).de(GRAMA).caixa(46, 0.1, comp, 0x2f8a5a, 0, -0.1, zc, { raio: 0 });
    f.de(PEDRA); for (let z = RUA.z1 - 1; z > RUA.z0 - 2; z -= 2) for (const d of [-1, 1]) {
      const n = Math.round(-z) + (d > 0 ? 50 : 0);
      for (const [k, w] of [[0, 1.2], [1, 1.16]] as const) f.caixa(w - 0.02, 0.1, 1.95, [0x9a8fc4, 0x8f86ba, 0xa598cc][Math.floor(acaso(n + k * 31) * 3)]!, d * (RUA.pista + 0.62 + k * 1.18), -0.05 + acaso(n + k * 7) * 0.008, z, { raio: 0.016, giro: [(acaso(n + k) - 0.5) * 0.006, 0, 0] });
      for (const k of [-0.5, 0.5]) f.caixa(0.15, 0.17, 0.97, 0x7fc8dc, d * RUA.pista, -0.065, z + k, { raio: 0.03 });
    }
    f.de(PAREDE); for (let z = 0; z > RUA.z0; z -= 4) f.caixa(0.14, 0.012, 1.7, 0xf2d24a, 0, -0.018, z, { raio: 0.004 });
    f.de(METAL); for (const [x, z] of [[1.3, -14], [-1.4, -31], [1.2, -50]] as const) { f.cilindro(0.36, 0.36, 0.02, 0x6a6f9a, x, -0.015, z).cilindro(0.29, 0.29, 0.026, 0x565b86, x, -0.014, z); for (let i = 0; i < 6; i++) f.caixa(0.05, 0.03, 0.3, 0x7a80ac, x, -0.012, z, { giro: [0, (i * PI) / 6, 0], raio: 0.008 }); }
    // cercas de tábuas de ponta, com relva no pé
    const cores = [0xf4ead8, 0xf2c0a0, 0xa8d8d0];
    CERCAS.forEach((c, j) => {
      const longo = Math.max(c.x1 - c.x0, c.z1 - c.z0), noZ = c.z1 - c.z0 > c.x1 - c.x0;
      for (let k = 0.2; k < longo; k += 0.4) {
        const x = noZ ? (c.x0 + c.x1) / 2 : c.x0 + k, z = noZ ? c.z0 + k : (c.z0 + c.z1) / 2;
        const torta = Math.max(0, -z - 34) * 0.004 * (acaso(k * 7 + j) - 0.5);
        f.em(x, 0, z, [torta * 4, noZ ? PI / 2 : 0, torta * 3 + (acaso(k * 3 + j) - 0.5) * 0.03], (g) => piquete(g, 0.8 + acaso(k + j) * 0.12, cores[Math.floor((noZ ? z : x) / 9 + 90) % 3]!));
        if (Math.floor(k / 0.4) % 2) f.em(x + (noZ ? Math.sign(x) * 0.12 : 0), 0, z, [0, k, 0], (g) => tufo(g, 0.2 + acaso(k * 5) * 0.12, k + j));
      }
      f.de(MADEIRA); for (const y of [0.28, 0.66]) f.caixa(noZ ? 0.035 : longo, 0.075, noZ ? longo : 0.035, 0xe8dcc4, (c.x0 + c.x1) / 2 + (noZ ? Math.sign(c.x0) * 0.035 : 0), y, (c.z0 + c.z1) / 2 + (noZ ? 0 : 0.035), { raio: 0.01 });
    });
    // a sua casa, na cabeceira: a porta fica em x = 0
    const h = RUA.z1;
    f.em(0, 0, h + 2.55, [0, PI, 0], (g) => casa(g, { l: 9, a: 3.4, p: 5, parede: 0xd98a5a, telhado: 0x3a5aa8, semente: 3, acesas: [true, true], alto: 2.3, porta: 0x2f8a9c }));
    // vizinhos: os do fim da rua já se soltaram do chão
    CASAS.forEach((c, i) => {
      const x = c.lado * (7.6 + c.p / 2), e = c.sobe;
      f.em(x, e, c.z, [c.tomba, 0, c.tomba * 1.4], (g) => g.em(0, 0, 0, [0, (-c.lado * PI) / 2, 0], (q) => {
        casa(q, { l: c.l, a: c.a, p: c.p, parede: c.parede, telhado: c.telhado, semente: i, acesas: [i % 3 !== 1, i % 2 === 0], porta: [0x2f8a9c, 0xc4634f, 0x7a5ac0, 0xd8a03a][i % 4]! });
        if (e > 0.5) q.em(0, 0, 0, [0, 0, 0], (r) => raizDePedra(r, c.l * 0.56, 1.4 + e * 0.5, c.p * 0.56, 0x7a5a6a, i));
      }));
      // arbustos
      for (let k = 0; k < 3; k++) f.em(c.lado * (6.15 + acaso(i + k * 5) * 0.6), 0, c.z + 3.6 + k * 0.75, [0, 0, 0], (g) => arbusto(g, 0.42 + acaso(i * 3 + k) * 0.22, [0x3fa860, 0x5abf5a, 0x2f8f7a][k]!, i * 3 + k));
    });
    for (const [x, z, cor] of [[-4.9, -7.5, 0x3fa860], [4.95, -20, 0xf0a63c], [-4.95, -36, 0xe0508a]] as const) f.em(x, 0, z, [0, 0, 0], (g) => lixeira(g, cor));
    // carro estacionado do outro lado da cerca
    f.em(-6.75, 0, -17.2, [0, 0, 0], (g) => carro(g, 0xd8423a));
    // postes
    for (const p of POSTES) f.em(p.x, 0, p.z, [0, p.x < 0 ? 0 : PI, 0], (g) => poste(g, 3.5, 0x4a3f8a));
    // praça: árvore, banco e flores
    f.em(ARVORE.x, 0, ARVORE.z, [0, 0, 0], (g) => arvore(g, 2.7, 1.95, [0xe0508a, 0xf27aa8, 0xb84fc0, 0xf0a0c0], 2));
    f.em(BANCO.x, 0, BANCO.z, [0, PI, 0], (g) => banco(g, 1.7, 0xf0a63c, 0x4a3f8a));
    canteiro(f, 70, 5.9, 13.1, -37.6, -27.6, 0, (x, z) => Math.abs(z + 32) > 1.1 && Math.hypot(x - ARVORE.x, z - ARVORE.z) > 0.7);
    for (const d of [-1, 1]) canteiro(f, 34, d * 5.75, d * 7.2, -58, 0, d * 60 + 100);
    // pétalas no chão, embaixo da árvore
    f.de(TECIDO); for (let i = 0; i < 46; i++) { const a = i * 2.4, r = 0.5 + acaso(i) * 2.4; f.esfera(0.045, i % 2 ? 0xf27aa8 : 0xf0a0c0, ARVORE.x + Math.cos(a) * r, -0.035, ARVORE.z + Math.sin(a) * r, { escala: [1.2, 0.25, 0.8], giro: [0, i, 0.2] }); }
    f.de(PEDRA); for (let i = 0; i < 9; i++) f.cilindro(0.33 + acaso(i) * 0.05, 0.36 + acaso(i) * 0.05, 0.06, 0xe8dcc4, 5.7 + i * 0.75, -0.035, -32 - Math.sin(i * 0.8) * 0.5, { escala: [1, 1, 0.86 + acaso(i + 4) * 0.2], giro: [0, i, 0] });
    // ponto de ônibus: foi onde o guarda-chuva se perdeu (D-48)
    const o = PONTO_DE_ONIBUS;
    f.em(o.x, 0, o.z, [0, 0, 0], (g) => abrigo(g, 0x8ad8e8, 0xf0a63c, 0x4a3f8a));
    f.em(o.x + 0.36, 0.55, o.z - 0.1, [0, 0.12, 0], (g) => guardaChuvaFechado(g));
    // o portão do vizinho, com a casinha e a tigela
    f.em(PORTAO.x, 0, PORTAO.z, [0, -PI / 2, 0], (g) => {
      for (const d of [-0.75, 0.75]) { g.de(PEDRA).caixa(0.24, 1.5, 0.24, 0xf6ead2, d, 0.75, -0.12, { raio: 0.02 }).caixa(0.32, 0.08, 0.32, 0xf6ead2, d, 1.52, -0.12, { raio: 0.02 }).caixa(0.3, 0.16, 0.3, 0xd8ccb4, d, 0.08, -0.12, { raio: 0.02 }); g.de(LOUCA).esfera(0.13, 0xf2d24a, d, 1.66, -0.12); }
      g.de(MADEIRA); for (let i = 0; i < 8; i++) { const x = -0.56 + i * 0.16; g.caixa(0.145, 0.9 + Math.cos((i - 3.5) * 0.4) * 0.2, 0.045, i % 2 ? 0x2f6fc0 : 0x2a64b0, x, 0.57 + Math.cos((i - 3.5) * 0.4) * 0.1, 0, { raio: 0.012 }); }
      for (const y of [0.3, 0.88]) g.caixa(1.28, 0.09, 0.03, 0x24589c, 0, y, 0.035, { raio: 0.01 }); g.osso([-0.55, 0.3, 0.036], [0.55, 0.88, 0.036], 0.036, 0.036, 0x24589c); g.de(METAL).caixa(0.14, 0.09, 0.05, 0xf2d24a, 0.5, 0.72, 0.05, { raio: 0.014 }).esfera(0.035, 0xf2d24a, 0.5, 0.72, 0.09);
    });
    f.de(LOUCA).cilindro(0.15, 0.19, 0.08, 0xd8423a, PORTAO.x - 0.5, 0.04, PORTAO.z + 0.45).cilindro(0.125, 0.125, 0.012, 0x6ac0e0, PORTAO.x - 0.5, 0.079, PORTAO.z + 0.45).de(PAREDE).caixa(0.1, 0.03, 0.03, 0xf6ead2, PORTAO.x - 0.68, 0.04, PORTAO.z + 0.45);
    f.em(PORTAO.x + 1.25, 0, PORTAO.z + 1.1, [0, -PI / 2, 0], (g) => casinhaDeCachorro(g, 0xd8423a));
    // as ilhas por onde se sobe flutuando
    ILHAS.forEach((i, n) => f.em(i.x, i.y, i.z, [0, 0, 0], (g) => {
      ilha(g, i.r, 0x3fa860, 0x7a5a8a, n);
      for (let k = 0; k < 9; k++) { const a = k * 0.7 + n, r = i.r * 0.82; g.em(Math.cos(a) * r, 0, Math.sin(a) * r, [0, 0, 0], (q) => (k % 3 ? flor(q, 0.24, 0.085, [0xf26a8a, 0xf2d24a, 0x6ad0f0][k % 3]!, k + n) : tufo(q, 0.26, k + n))); }
    }));
    // a cabine do telefone
    const k = CABINE;
    f.em(k.x, k.y, k.z - 0.33, [0, 0, 0], (g) => {
      g.de(METAL).caixa(0.96, 0.1, 0.62, 0xb8302a, 0, 0.05, 0, { raio: 0.02 }).caixa(0.98, 0.16, 0.64, 0xd8423a, 0, 2.18, 0, { raio: 0.03 }).caixa(0.8, 0.1, 0.5, 0xd8423a, 0, 2.3, 0, { raio: 0.04 }).caixa(0.86, 2.05, 0.05, 0xd8423a, 0, 1.08, -0.26, { raio: 0.01 }).de(PAREDE).caixa(0.62, 0.11, 0.03, 0xf8f4ea, 0, 2.18, 0.32, { raio: 0.01 });
      for (const d of [-1, 1]) { g.de(METAL).caixa(0.07, 2.06, 0.07, 0xd8423a, d * 0.42, 1.08, 0.24, { raio: 0.012 }).caixa(0.05, 0.6, 0.5, 0xd8423a, d * 0.42, 0.35, 0, { raio: 0.01 }); for (let i = 0; i < 4; i++) g.caixa(0.05, 0.045, 0.5, 0xd8423a, d * 0.42, 0.85 + i * 0.4, 0, { raio: 0.01 }); g.de(LOUCA).caixa(0.015, 1.4, 0.46, 0x9fd8e8, d * 0.42, 1.4, 0, { raio: 0.004 }); }
      g.de(COURO).caixa(0.34, 0.5, 0.14, 0x24305a, 0, 1.36, -0.16, { raio: 0.03 }).de(METAL).caixa(0.24, 0.05, 0.08, 0x3a4a7a, 0, 1.52, -0.08, { raio: 0.014 }).cilindro(0.075, 0.075, 0.02, 0xf4f0e4, 0, 1.37, -0.085, { giro: [PI / 2, 0, 0] }); for (let i = 0; i < 10; i++) g.cilindro(0.011, 0.011, 0.03, 0x24305a, Math.cos(i * 0.56) * 0.052, 1.37 + Math.sin(i * 0.56) * 0.052, -0.084, { giro: [PI / 2, 0, 0] });
      g.caixa(0.1, 0.02, 0.05, 0x10162a, 0.05, 1.2, -0.085, { raio: 0.006 }).de(PAREDE).caixa(0.36, 0.05, 0.22, 0xf4ead8, 0, 0.98, -0.13, { raio: 0.014 }).caixa(0.17, 0.05, 0.13, 0xf2d24a, 0.05, 1.03, -0.13, { giro: [0, 0.2, 0], raio: 0.01 });
      g.de(COURO).tuboLiso([[-0.13, 1.45, -0.06], [-0.2, 1.2, 0.02], [-0.12, 1.02, 0.03], [-0.08, 1.16, -0.07]], 0.011, 0x1a1c28);
    });
    this.cena.add(f.blocos(m, 11));
    // o fone treme enquanto toca
    this.gancho = new T.Group();
    this.gancho.add(new Formas().de(LOUCA, 0.02).membro([[-0.13, 0, 0], [0, 0.02, 0], [0.13, 0, 0]], () => 0.03, 0xf2d24a, 6).cilindro(0.05, 0.055, 0.05, 0xf2d24a, -0.13, -0.03, 0).cilindro(0.05, 0.055, 0.05, 0xf2d24a, 0.13, -0.03, 0).malha(materialDoMundo({ value: 1 }, { emissive: 0x4a3a08 }), false));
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
    const s = new Formas().longe(4);
    for (let i = 0; i < 16; i++) {
      const d = i % 2 ? 1 : -1, z = -46 - acaso(i) * 40, x = d * (9 + acaso(i + 30) * 16), y = 4 + acaso(i + 60) * 11, r = 0.8 + acaso(i + 90) * 1.3;
      s.em(x, y + r * 0.8, z, [0, i, 0], (g) => {
        ilha(g, r, 0x3fa860, 0x7a5a8a, i);
        if (i % 3 === 0) g.de(MADEIRA).caixa(r * 0.8, r * 0.8, r * 0.8, [0xe07a55, 0x1f8a9c, 0xd9559a][i % 4 % 3]!, 0, r * 0.4, 0).de(PAREDE).caixa(r * 0.22, r * 0.4, 0.03, 0xffd97a, 0, r * 0.3, r * 0.4).de(PEDRA).telhado(r * 1.1, r * 0.6, r * 1.1, 0x5a3fa0, 0, r * 0.8, 0);
        else arvore(g, r * 1.1, r * 0.75, [0xf27aa8, 0xe0508a, 0xb84fc0], i);
      });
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
