import * as T from 'three';
import type { Corpo as Fisico } from '../regras/movimento';
import { AQUARIO, ANDAR_ASTRAL, ANEIS, ARQUIVO, BAIAS, CABOS, CAIXA_DO_MAPA, CAMA_DO_FIM, CHAO_DO_DESTINO, COISA_DO_SABADO, DEGRAUS, ENFEITES, FICHARIOS, MALA, MESA_ACESA, NINHO, PAREDE_SOLTA, PEDACOS, PONTO, SUA_SALA, TELHADOS, VIZINHOS, type Cidade, type Destino, type Escritorio, type NoiteDoSabado, type SemLugar } from '../regras/noites';
import type { Passagem, Plano } from '../regras/plano';
import { Andorinha, criarCriatura, Espelho, Polvo, type Criatura } from './criaturas';
import { Formas, halo, materialDaRua, type Manchas } from './formas';
import { corpoDormindo, Pessoa } from './pessoa';
import { Teimoso } from './seres';

const PI = Math.PI;
const acaso = (i: number) => { const x = Math.sin(i * 127.1 + 3.7) * 43758.5; return x - Math.floor(x); };
const chega = (de: number, ate: number, v: number, dt: number) => de + (ate - de) * (1 - Math.exp(-dt * v));
const RAIOS = 8;

/** Um trecho de parede que se atravessa: um véu de luz que ondula (D-76). */
class Veu {
  readonly grupo = new T.Group();
  private forca = { value: 0 };
  private aceso = 0;
  private clarao = halo(0x9fdcff, 3, 0);
  constructor(readonly passagem: Passagem, tempo: { value: number }) {
    const m = new T.Mesh(new T.PlaneGeometry(1.5, 2.3), new T.ShaderMaterial({
      transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { uTempo: tempo, uForca: this.forca },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform float uTempo; uniform float uForca; varying vec2 vUv;
        void main(){ vec2 p = vUv * 2.0 - 1.0; float d = length(p * vec2(1.0, 0.95));
          float onda = 0.5 + 0.5 * sin(d * 7.0 - uTempo * 1.6 + sin(p.y * 5.0 + uTempo) * 1.4 + sin(p.x * 6.0 - uTempo * 0.7) * 1.2);
          gl_FragColor = vec4(mix(vec3(0.25, 0.6, 1.0), vec3(0.8, 0.7, 1.0), onda) * (0.35 + onda * 0.5) * (1.0 - smoothstep(0.45, 1.0, d)) * uForca, 1.0);
          #include <colorspace_fragment>
        }`,
    }));
    m.position.y = 1.15;
    this.clarao.position.set(0, 1.2, 0.25);
    this.grupo.add(m, this.clarao);
    this.grupo.position.set(passagem.x, passagem.y ?? 0, passagem.z);
    this.grupo.rotation.y = passagem.normal;
    this.grupo.translateZ(0.13);
  }
  /** Com a câmera dentro do véu, ele quase some: a luz é fraca (D-76) e não pode cegar. */
  atualizar(t: number, camera: T.Vector3, dt: number): void {
    const d = Math.hypot(camera.x - this.passagem.x, camera.z - this.passagem.z), perto = Math.min(1, Math.max(0.04, (d - 0.9) / 2.2));
    this.aceso = chega(this.aceso, this.passagem.aberta?.() ?? true ? 1 : 0, 1.4, dt);
    this.forca.value = this.aceso * perto * 0.6;
    this.grupo.visible = this.aceso > 0.02;
    this.clarao.material.opacity = this.forca.value * (0.5 + Math.sin(t * 1.7) * 0.1);
  }
}

/** Um lugar das noites 5 a 9. É feito quando se entra nele, e desfeito ao sair. */
export abstract class Mundo {
  readonly cena = new T.Scene();
  protected tempo = { value: 0 };
  protected manchas: Manchas = { value: Array.from({ length: RAIOS }, () => new T.Vector4(0, 0, 0.01, 0)) };
  protected m = materialDaRua(this.manchas, this.tempo);
  protected dePe = materialDaRua(this.manchas, this.tempo, { side: T.DoubleSide });
  protected sol = new T.DirectionalLight(0x9db6e8, 1.6);
  protected geral = new T.HemisphereLight(0x7d92c0, 0x20222e, 1.5);
  private criaturas: Criatura[];
  private teimoso = new Teimoso();
  private veus: Veu[];
  private lembrancas = [halo(0xff9a4a, 0.55, 0), halo(0xb48aff, 0.55, 0), halo(0xff5a9a, 0.55, 0)];
  protected fim = 0;
  /** De onde vem a luz, a partir de quem joga. */
  protected luzDe = new T.Vector3(-7, 15, 8);

  constructor(protected plano: Plano, fundo: number, densidade: number) {
    this.cena.background = new T.Color(fundo);
    this.cena.fog = new T.FogExp2(fundo, densidade * (plano.ctx.dia.gesto === 'computador' ? 1.4 : 1));
    this.criaturas = plano.seres.map((s) => criarCriatura(s.id));
    this.veus = plano.passagens.map((p) => new Veu(p, this.tempo));
    this.sol.castShadow = true;
    this.sol.shadow.mapSize.set(1024, 1024);
    Object.assign(this.sol.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12, near: 1, far: 45 });
    this.sol.shadow.bias = -0.0008;
    this.sol.shadow.normalBias = 0.05;
    this.cena.add(this.sol, this.sol.target, this.geral, this.teimoso.grupo, ...this.lembrancas, ...this.criaturas.map((c) => c.grupo), ...this.veus.map((v) => v.grupo));
  }
  protected por(monta: (f: Formas) => void, sombra = true, material: T.Material = this.m): T.Mesh { const f = new Formas(); monta(f); const n = f.malha(material, sombra); this.cena.add(n); return n; }
  /** O que tem luz própria: janelas, telas, lâmpadas. */
  protected acesos(monta: (f: Formas) => void): T.Mesh { return this.por(monta, false, new T.MeshBasicMaterial({ vertexColors: true })); }
  protected luz(cor: number, tamanho: number, forca: number, x: number, y: number, z: number): T.Sprite { const h = halo(cor, tamanho, forca); h.position.set(x, y, z); this.cena.add(h); return h; }
  protected estrelas(quantas: number, embaixo = false): void {
    const p: T.Vector3[] = [];
    for (let i = 0; i < quantas; i++) p.push(new T.Vector3(acaso(i) - 0.5, (embaixo ? acaso(i + 2000) - 0.5 : acaso(i + 2000) * 0.55 + 0.03), acaso(i + 4000) - 0.5).normalize().multiplyScalar(170));
    const e = new T.Points(new T.BufferGeometry().setFromPoints(p), new T.PointsMaterial({ color: 0xffffff, size: 1.7, sizeAttenuation: false, fog: false, transparent: true, opacity: 0.75 }));
    this.cena.add(e);
    this.ceu = e;
  }
  protected ceu?: T.Points;
  /** As manchas de cor: x, z, raio e força. A primeira é a de quem chega. */
  protected mancha(i: number, x: number, z: number, raio: number, forca = 1): void { this.manchas.value[i]!.set(x, z, Math.max(0.01, raio), forca); }

  atualizar(corpo: Fisico, noCordao: T.Vector3, falando: boolean, camera: T.Vector3, dt: number): void {
    const { plano } = this;
    this.tempo.value += dt;
    const t = this.tempo.value;
    if (plano.fecho) this.fim = Math.min(1, this.fim + dt / 5);
    plano.seres.forEach((s, i) => {
      this.criaturas[i]!.seguir(s, dt);
      this.mancha(i + 1, s.receita.x, s.receita.z, s.entendido ? 13 * (1 - Math.exp(-s.desde * 0.5)) : 0, s.entendido ? 1 : 0);
    });
    for (const v of this.veus) v.atualizar(t, camera, dt);
    this.teimoso.agarrar(plano.obstinado, plano.obstinado.firme, noCordao, corpo, falando, dt);
    const leva = plano.importante?.lembrancas.size ?? 0;
    this.lembrancas.forEach((h, i) => { const a = t * 1.6 + i * 2.1; h.position.set(corpo.x + Math.cos(a) * 0.6, corpo.y + 1.15 + Math.sin(t * 2 + i) * 0.2, corpo.z + Math.sin(a) * 0.6); h.material.opacity = chega(h.material.opacity, i < leva ? 0.95 : 0, 4, dt); });
    // a sombra acompanha aos saltos, para não tremer
    const x = Math.round(corpo.x / 2) * 2, z = Math.round((corpo.z - 3) / 2) * 2, y = Math.round(corpo.y / 2) * 2;
    this.sol.position.set(x, y, z).add(this.luzDe);
    this.sol.target.position.set(x, y, z);
    if (this.ceu) this.ceu.position.set(corpo.x, 0, corpo.z);
    this.viver(corpo, t, dt);
  }
  protected abstract viver(corpo: Fisico, t: number, dt: number): void;
  desfazer(): void {
    this.sol.shadow.map?.dispose();
    this.cena.traverse((o) => { const n = o as T.Mesh; if (o instanceof T.Sprite) o.material.dispose(); else if (n.isMesh || (o as T.Points).isPoints) { n.geometry.dispose(); for (const m of [n.material].flat()) m.dispose(); } });
  }
}

const CEUS = { descansar: [0x1c2350, 0.017], sair: [0x122a48, 0.018], ver: [0x33224c, 0.018], trabalhar: [0x4a5160, 0.075] } as const;
/** O sábado: quatro lugares para quatro dias diferentes. */
class MundoDoSabado extends Mundo {
  private agua?: T.Mesh;
  private solta: T.Object3D[] = [];
  private luzes: T.Sprite[] = [];
  constructor(private p: NoiteDoSabado) {
    const [fundo, densidade] = CEUS[p.tipo];
    super(p, fundo, densidade);
    if (p.tipo !== 'trabalhar') this.estrelas(900);
    this[p.tipo]();
    // o trecho de parede por onde se veio
    this.por((f) => f.caixa(3, 2.6, 0.2, 0x6f86a6, 0, 1.3, 7.5, { raio: 0 }).caixa(1.1, 2.2, 0.06, 0x9a6845, 0, 1.1, 7.38).esfera(0.04, 0xd8b45a, 0.4, 1.05, 7.32));
    this.luz(0xffc070, 2.8, 0.4, 0, 1.3, 7.1);
  }
  private lua(x: number, y: number, z: number, r: number): void { const l = new T.Mesh(new T.SphereGeometry(r, 32, 20), new T.MeshBasicMaterial({ color: 0xfff4d8, fog: false })); l.position.set(x, y, z); this.cena.add(l); const h = this.luz(0xffe8b8, r * 7, 0.55, x, y, z); h.material.depthTest = true; }
  descansar(): void {
    this.lua(-22, 26, -80, 6);
    this.geral.intensity = 1.9;
    const cor = [0x7a8ad8, 0xd88a9a, 0xf0d8a0, 0x7ac0b0, 0xb48ad0, 0xf4ece0];
    this.por((f) => {
      f.caixa(80, 0.1, 80, 0x5a62a8, 0, -0.2, -14, { raio: 0 });
      // retalhos acolchoados
      for (let i = 0; i < 13; i++) for (let j = 0; j < 16; j++) f.caixa(1.98, 0.16, 1.98, cor[Math.floor(acaso(i * 17 + j) * 6)]!, -12 + i * 2, -0.08 - acaso(i + j * 9) * 0.02, 6.6 - j * 2, { raio: 0.07 });
      // morros de coberta, ao longe
      for (let i = 0; i < 18; i++) { const a = (i / 18) * PI * 2, r = 25 + acaso(i) * 9; f.esfera(7 + acaso(i + 40) * 5, cor[i % 6]!, Math.sin(a) * r, -2.2, -9 + Math.cos(a) * r, { escala: [1.4, 0.5, 1.2] }); }
      ENFEITES.forEach((e, i) => { for (let k = 0; k < 3; k++) f.caixa(1.35 - k * 0.14, 0.32, 1.1 - k * 0.1, [0xf4ece0, 0xd88a9a, 0x7ac0b0][(i + k) % 3]!, e.x, 0.16 + k * 0.3, e.z, { raio: 0.14, giro: [0, i + k * 0.4, 0] }); });
      const { x, z } = COISA_DO_SABADO;
      f.caixa(2.4, 0.4, 1.7, 0xf4ece0, x, 0.35, z - 1, { raio: 0.14 }).caixa(2.44, 0.2, 1.1, 0x7a8ad8, x, 0.55, z - 0.7, { raio: 0.09 }).caixa(0.9, 0.2, 0.42, 0xffffff, x - 0.55, 0.66, z - 1.55, { raio: 0.09 }).caixa(0.9, 0.2, 0.42, 0xffffff, x + 0.55, 0.66, z - 1.55, { raio: 0.09 });
    });
    for (let i = 0; i < 9; i++) { const g = this.por((f) => f.caixa(0.5, 0.18, 0.36, i % 2 ? 0xf4ece0 : 0xd8c8f0, 0, 0, 0, { raio: 0.08 }), false); g.position.set((acaso(i) - 0.5) * 20, 2.4 + acaso(i + 9) * 3, 2 - acaso(i + 20) * 22); this.solta.push(g); }
  }
  sair(): void {
    this.lua(18, 20, -80, 4);
    this.geral.intensity = 1.8;
    const agua = new T.ShaderMaterial({
      uniforms: { uTempo: this.tempo, uCor: { value: 0 } }, vertexShader: 'varying vec3 vP; void main(){ vP = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0); }',
      fragmentShader: `uniform float uTempo; uniform float uCor; varying vec3 vP;
        void main(){ vec2 p = vP.xz; float o = sin(p.x * 1.7 + uTempo * 0.7 + sin(p.y * 0.9) * 1.4) * sin(p.y * 2.3 - uTempo * 0.5 + sin(p.x * 0.7) * 1.7);
          float fio = smoothstep(0.62, 0.95, o); float brilho = smoothstep(9.0, 0.0, abs(p.x - 6.0 + p.y * 0.12)) * smoothstep(0.1, 0.8, o);
          vec3 c = mix(vec3(0.03, 0.055, 0.10), vec3(0.02, 0.16, 0.27), uCor) + fio * mix(vec3(0.05), vec3(0.10, 0.32, 0.38), uCor) + brilho * vec3(0.45, 0.4, 0.28);
          gl_FragColor = vec4(mix(vec3(0.02, 0.055, 0.12), c, exp(-length(vP - cameraPosition) * 0.035)), 1.0);
          #include <colorspace_fragment>
        }`,
    });
    this.agua = new T.Mesh(new T.PlaneGeometry(120, 120).rotateX(-PI / 2), agua);
    this.agua.position.set(0, -0.015, -20);
    this.cena.add(this.agua);
    this.por((f) => {
      f.caixa(13, 0.1, 6, 0x4aa060, 0, -0.04, 6, { raio: 0.03 });
      for (let i = 0; i < 26; i++) { const x = (acaso(i) - 0.5) * 24, z = 2 - acaso(i + 50) * 25; f.cilindro(0.3 + acaso(i + 9) * 0.35, 0.3 + acaso(i + 9) * 0.35, 0.02, 0x4fae6c, x, 0.0, z); if (i % 3 === 0) f.esfera(0.12, [0xf4a0c8, 0xfff0d0, 0xc8a0f0][i % 2]!, x, 0.1, z, { escala: [1, 0.8, 1] }); }
      ENFEITES.forEach((e, i) => { f.esfera(0.55, 0x7a8494, e.x, 0.15, e.z, { escala: [1.1, 0.75, 1] }); for (let k = 0; k < 9; k++) { const a = k * 2.4 + i; f.cilindro(0.015, 0.025, 1.5 + acaso(k + i) * 0.6, 0x6ab05a, e.x + Math.cos(a) * 0.5, 0.8, e.z + Math.sin(a) * 0.45, { giro: [Math.sin(a) * 0.12, 0, -Math.cos(a) * 0.12] }); if (k % 2) f.capsula(0.045, 0.2, 0x8a5a3a, e.x + Math.cos(a) * 0.6, 1.55, e.z + Math.sin(a) * 0.55); } });
      // as árvores da outra margem
      for (let i = 0; i < 46; i++) { const a = (i / 46) * PI * 2, r = 19 + acaso(i) * 11, x = Math.sin(a) * r * 1.1, z = -9 + Math.cos(a) * r, h = 3 + acaso(i + 70) * 3; if (z > 8 && Math.abs(x) < 6) continue; f.cilindro(0.16, 0.26, h, 0x7a4a34, x, h / 2, z).esfera(1.9 + acaso(i + 30), [0x3f9a5a, 0xe0944a, 0x2f8a7a, 0xd8605a][i % 4]!, x, h + 0.9, z, { escala: [1, 1.15, 1] }); }
      const { x, z } = COISA_DO_SABADO;
      for (let i = 0; i < 11; i++) f.caixa(2.4, 0.09, 0.3, i % 2 ? 0xb8804f : 0xa87040, x, 0.02, z + 1.3 - i * 0.33);
      f.caixa(2.1, 0.08, 0.5, 0xd8944a, x, 0.5, z - 0.8).caixa(2.1, 0.42, 0.07, 0xd8944a, x, 0.86, z - 1.08, { giro: [-0.15, 0, 0] });
      for (const d of [-0.85, 0.85]) f.caixa(0.09, 0.5, 0.45, 0x4a3f5a, x + d, 0.25, z - 0.8);
    });
    for (let i = 0; i < 12; i++) this.luzes.push(this.luz(0xd8f08a, 0.45, 0.5, (acaso(i) - 0.5) * 18, 1, -acaso(i + 5) * 20));
  }
  ver(): void {
    this.lua(-26, 15, -76, 5);
    this.geral.intensity = 1.9;
    this.por((f) => {
      f.caixa(110, 0.1, 110, 0x4f9a5e, 0, -0.06, -14, { raio: 0 });
      for (let i = 0; i < 230; i++) { const x = (acaso(i) - 0.5) * 34, z = 7 - acaso(i + 300) * 34; if (Math.abs(x) < 1.3 && z < -18) continue; f.cilindro(0.012, 0.012, 0.3, 0x6ac070, x, 0.14, z); if (i % 2) f.esfera(0.06, [0xf26a8a, 0xf2d24a, 0xf4ead8, 0xb070e0][i % 4]!, x, 0.31, z, { escala: [1, 0.6, 1] }); }
      for (let i = 0; i < 16; i++) { const a = (i / 16) * PI * 2, r = 32 + acaso(i) * 9; f.esfera(9, [0x3f8a5a, 0x4a9a70][i % 2]!, Math.sin(a) * r, -3, -10 + Math.cos(a) * r, { escala: [1.5, 0.6, 1.2] }); }
      ENFEITES.forEach((e, i) => { const g: [number, number, number] = [0, i * 1.3, 0], c = [0xd8584a, 0x3a88b8, 0xf0b84a, 0x7a5ac0][i % 4]!; f.caixa(0.5, 0.05, 0.5, c, e.x, 0.47, e.z, { giro: g }).caixa(0.5, 0.55, 0.05, c, e.x + Math.sin(g[1]) * 0.24, 0.8, e.z + Math.cos(g[1]) * 0.24, { giro: g }); for (const a of [-1, 1]) for (const b of [-1, 1]) f.cilindro(0.02, 0.02, 0.46, 0x5a3826, e.x + a * 0.17, 0.23, e.z + b * 0.17); });
      const { x, z } = COISA_DO_SABADO;
      f.caixa(1.9, 0.06, 5.2, 0xb8804f, x, 0.77, z - 2.4).caixa(1.2, 0.012, 5.3, 0xf4ead8, x, 0.806, z - 2.4, { raio: 0 });
      for (const a of [-0.8, 0.8]) for (const b of [0, -4.8]) f.cilindro(0.045, 0.035, 0.76, 0x8a5a3a, x + a, 0.38, z + b);
      for (let i = 0; i < 5; i++) for (const d of [-1, 1]) { const w = z - 0.4 - i; f.cilindro(0.16, 0.11, 0.025, i % 2 ? 0x8ac4c8 : 0xf4f0e6, x + d * 0.62, 0.83, w).cilindro(0.04, 0.03, 0.13, [0xd8584a, 0xf0b84a, 0x5a62d0][i % 3]!, x + d * 0.36, 0.88, w - 0.15).caixa(0.44, 0.05, 0.42, [0x3a88b8, 0xd8584a][i % 2]!, x + d * 1.35, 0.46, w).caixa(0.05, 0.5, 0.42, [0x3a88b8, 0xd8584a][i % 2]!, x + d * 1.56, 0.74, w); }
      f.cilindro(0.2, 0.15, 0.16, 0xe8a04a, x, 0.89, z - 1.5).esfera(0.14, 0x58b86a, x, 1, z - 1.5).cilindro(0.17, 0.17, 0.12, 0xc87a4a, x, 0.87, z - 3);
    });
    // luzes penduradas em nada
    const p: [number, number, number][] = [];
    for (let i = 0; i < 26; i++) p.push([-8 + (i % 13) * 1.35, 3.1 - Math.sin(((i % 13) / 12) * PI) * 0.6 + (i > 12 ? 0.5 : 0), i > 12 ? -21.5 : -16.5]);
    this.acesos((f) => { for (const [x, y, z] of p) f.esfera(0.075, 0xffe0a0, x, y, z); });
    p.forEach(([x, y, z], i) => { if (i % 2) this.luzes.push(this.luz(0xffb860, 1.1, 0.5, x, y, z)); });
  }
  trabalhar(): void {
    this.geral.intensity = 2.3;
    const arquivo = (f: Formas, x: number, z: number, i: number, alto: number) => {
      const g: [number, number, number] = [0, (acaso(i) - 0.5) * 0.7, 0];
      f.caixa(1.05, alto, 0.9, 0x6a7688, x, alto / 2, z, { giro: g });
      for (let k = 0; k * 0.42 + 0.3 < alto; k++) { const sai = acaso(i * 7 + k) > 0.45 ? acaso(i + k * 3) * 0.55 : 0, s = Math.sin(g[1]), c = Math.cos(g[1]), d = 0.45 + sai / 2, y = 0.24 + k * 0.42; f.caixa(0.95, 0.36, 0.06 + sai, 0x8a96a8, x + s * d, y, z + c * d, { giro: g }).caixa(0.3, 0.04, 0.05, 0xd8dce2, x + s * (0.5 + sai), y + 0.06, z + c * (0.5 + sai), { giro: g }); if (sai > 0.15) f.caixa(0.8, 0.12, sai * 0.8, 0xf4f0e4, x + s * d, y + 0.2, z + c * d, { giro: g, raio: 0 }); }
    };
    this.por((f) => {
      f.caixa(110, 0.1, 110, 0x7a8698, 0, -0.06, -14, { raio: 0 });
      for (let i = 0; i < 70; i++) f.caixa(0.22, 0.008, 0.3, i % 4 ? 0xf0ece0 : 0xf2d24a, (acaso(i) - 0.5) * 24, 0.0 + (i % 3) * 0.003, 6 - acaso(i + 90) * 28, { raio: 0, giro: [0, i, 0] });
      ENFEITES.forEach((e, i) => arquivo(f, e.x, e.z, i, 1.3 + (i % 3) * 0.42));
      for (let i = 0; i < 44; i++) { const a = (i / 44) * PI * 2, r = 15.5 + acaso(i + 7) * 12; arquivo(f, Math.sin(a) * r, -8 + Math.cos(a) * r * 1.15, i + 20, 2.2 + acaso(i) * 6); }
      const { x, z } = COISA_DO_SABADO;
      f.caixa(2.2, 0.06, 0.9, 0xc8b8a0, x, 0.76, z - 0.8).caixa(2.1, 0.7, 0.05, 0xa89a86, x, 0.38, z - 1.2).caixa(0.6, 0.03, 0.4, 0x3a3f4c, x, 0.81, z - 0.7).caixa(0.6, 0.4, 0.03, 0x3a3f4c, x, 1.02, z - 0.95, { giro: [-0.2, 0, 0] }).cilindro(0.045, 0.04, 0.1, 0xd9a13a, x + 0.6, 0.84, z - 0.6);
      for (let k = 0; k < 18; k++) f.caixa(0.23, 0.014, 0.31, 0xf0ebdf, x - 0.75, 0.8 + k * 0.014, z - 0.8, { raio: 0, giro: [0, (k % 3) * 0.1, 0] });
    });
    this.tela = this.acesos((f) => f.caixa(0.54, 0.34, 0.01, 0xbfe0ff, COISA_DO_SABADO.x, 1.02, COISA_DO_SABADO.z - 0.93, { giro: [-0.2, 0, 0], raio: 0 }));
    this.luzes.push(this.luz(0xbfe0ff, 2.6, 0.5, COISA_DO_SABADO.x, 1.1, COISA_DO_SABADO.z - 0.6));
    for (let i = 0; i < 12; i++) { const g = this.por((f) => f.caixa(0.3, 0.006, 0.4, 0xf4f0e4, 0, 0, 0, { raio: 0 }), false); g.position.set((acaso(i) - 0.5) * 18, 1.6 + acaso(i + 9) * 3, 3 - acaso(i + 20) * 22); this.solta.push(g); }
  }
  private tela?: T.Mesh;
  protected viver(_c: Fisico, t: number, dt: number): void {
    const s = this.p.seres[0]!, claro = s.entendido ? 1 - Math.exp(-s.desde * 0.4) : 0;
    this.mancha(0, 0, 6.4, 4.5, 0.75);
    // entendido, o lugar inteiro ganha cor, a partir dele
    this.mancha(1, s.receita.x, s.receita.z, claro * 40, claro > 0.01 ? 1 : 0);
    if (this.agua) (this.agua.material as T.ShaderMaterial).uniforms.uCor!.value = claro;
    if (this.p.tipo === 'trabalhar') (this.cena.fog as T.FogExp2).density = chega((this.cena.fog as T.FogExp2).density, 0.075 - claro * 0.035 - this.fim * 0.02, 1, dt);
    if (this.tela) this.tela.visible = this.fim === 0;
    this.solta.forEach((o, i) => { o.position.y += Math.sin(t * 0.6 + i * 1.7) * 0.0025; o.rotation.set(Math.sin(t * 0.4 + i) * 0.3, t * 0.12 + i, Math.cos(t * 0.3 + i) * 0.25); });
    const sair = this.p.tipo === 'sair';
    this.luzes.forEach((h, i) => { if (sair) { h.position.x += Math.sin(t * 0.7 + i * 2) * 0.006; h.position.y = 1 + Math.sin(t * 0.9 + i) * 0.5; } h.material.opacity = (sair ? 0.25 + Math.max(0, Math.sin(t * 1.4 + i * 1.9)) * 0.6 : 0.3 + claro * 0.3 + Math.sin(t * 1.3 + i) * 0.06) * (this.tela ? 1 - this.fim : 1); });
  }
}

/** A janela que dá para o próprio escritório. */
function janelaParaDentro(): T.CanvasTexture {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256;
  const x = c.getContext('2d')!;
  x.fillStyle = '#1d2634'; x.fillRect(0, 0, 512, 256);
  for (let n = 0; n < 4; n++) {
    const k = 1 - n * 0.22, y = 128 - 40 * k, a = 90 * k;
    x.fillStyle = `rgba(150,180,215,${0.1 + n * 0.06})`; x.fillRect(256 - 250 * k, y - a * 0.4, 500 * k, a * 2);
    x.fillStyle = '#dfeaf5'; for (let i = 0; i < 4; i++) x.fillRect(256 + (i - 1.8) * 120 * k, y - a * 0.3, 70 * k, 5 * k);
    x.fillStyle = '#39455a'; for (let i = 0; i < 5; i++) x.fillRect(256 + (i - 2.4) * 104 * k, y + a * 0.9, 74 * k, 26 * k);
    x.fillStyle = '#9fd0ff'; for (let i = 0; i < 5; i++) x.fillRect(256 + (i - 2.2) * 104 * k, y + a * 0.55, 34 * k, 22 * k);
  }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;
}
class MundoDoEscritorio extends Mundo {
  private polvo = new Polvo();
  private farois: { id: string; h: T.Sprite }[];
  private passou = 0;
  private lampada: T.Sprite;
  private luzes: T.Mesh;
  private daMesa: T.Mesh;
  private papeis: T.Mesh[] = [];
  private peixinho: T.Mesh;
  constructor(private p: Escritorio) {
    super(p, 0x10151f, 0.035);
    this.luzDe.set(-3, 12, 6);
    this.sol.color.set(0xc8dcf8); this.sol.intensity = 1.5;
    this.geral.intensity = 3; this.geral.groundColor.set(0x4a5268);
    const salas = [ANDAR_ASTRAL, ARQUIVO, SUA_SALA];
    // as paredes e o teto não fazem sombra: a luz vem de cima deles
    this.por((f) => salas.forEach((q, n) => {
      const L = q.x1 - q.x0, P = q.z1 - q.z0, x = (q.x0 + q.x1) / 2, z = (q.z0 + q.z1) / 2, H = q.altura, cor = [0x9ab0c4, 0xa8a08c, 0xb0a0b8][n]!;
      f.caixa(L, 0.1, P, [0x5a6c86, 0x7a7060, 0x6a5a74][n]!, x, -0.05, z, { raio: 0 }).caixa(L, 0.1, P, 0xb8c2ce, x, H + 0.05, z, { raio: 0 });
      f.caixa(0.1, H, P, cor, q.x0 - 0.05, H / 2, z, { raio: 0 }).caixa(0.1, H, P, cor, q.x1 + 0.05, H / 2, z, { raio: 0 }).caixa(L, H, 0.1, cor, x, H / 2, q.z0 - 0.05, { raio: 0 }).caixa(L, H, 0.1, cor, x, H / 2, q.z1 + 0.05, { raio: 0 });
      for (let i = 0; i < L; i++) for (let k = 0; k < P; k++) if ((i + k) % 2) f.caixa(0.98, 0.012, 0.98, [0x64789a, 0x867b68, 0x746480][n]!, q.x0 + 0.5 + i, 0, q.z0 + 0.5 + k, { raio: 0 });
      f.caixa(L, 0.12, 0.03, 0x3a4456, x, 0.06, q.z0 + 0.02).caixa(L, 0.12, 0.03, 0x3a4456, x, 0.06, q.z1 - 0.02).caixa(0.03, 0.12, P, 0x3a4456, q.x0 + 0.02, 0.06, z).caixa(0.03, 0.12, P, 0x3a4456, q.x1 - 0.02, 0.06, z);
    }), false);
    this.luzes = this.acesos((f) => salas.slice(0, 2).forEach((q) => { for (let i = 0; i < 3; i++) for (const k of [-3, 1.5]) f.caixa(1.5, 0.03, 0.4, 0xdfeaf5, q.x0 + (i + 0.5) * ((q.x1 - q.x0) / 3), q.altura - 0.01, k, { raio: 0 }); }));
    const vidro = new T.MeshBasicMaterial({ map: janelaParaDentro(), color: 0xa0a8b4 });
    for (const x of [-4.4, 0, 4.4]) { const j = new T.Mesh(new T.PlaneGeometry(3.6, 1.7), vidro); j.position.set(x, 1.85, -5.985); this.cena.add(j); }
    this.por((f) => {
      for (const x of [-6.2, -2.2, 2.2, 6.2]) f.caixa(0.1, 1.8, 0.06, 0xd4d9df, x, 1.85, -5.97, { raio: 0 });
      for (const y of [0.98, 2.72]) f.caixa(12.6, 0.07, 0.08, 0xd4d9df, 0, y, -5.97, { raio: 0 });
      BAIAS.forEach((m, i) => {
        const g = i < 2 ? 1 : 1;
        f.caixa(1.6, 0.05, 0.9, 0xd8bc90, m.x, 0.76, m.z).caixa(1.5, 0.7, 0.04, 0xb89a70, m.x, 0.38, m.z - 0.4).caixa(0.66, 0.42, 0.04, 0x2b3040, m.x, 1.1, m.z - 0.22).caixa(0.08, 0.14, 0.05, 0x2b3040, m.x, 0.85, m.z - 0.23).caixa(0.42, 0.02, 0.15, 0xe0e3e8, m.x, 0.795, m.z + 0.1 * g);
        for (const d of [-1, 1]) f.caixa(0.05, 1.25, 1.2, [0xd8705a, 0x4a9ab0, 0xe0a640, 0x7a68b8][i]!, m.x + d * 0.88, 0.63, m.z - 0.1);
        for (let k = 0; k < 9; k++) f.caixa(0.23, 0.014, 0.31, 0xf0ebdf, m.x - 0.55, 0.79 + k * 0.014, m.z, { raio: 0, giro: [0, (k % 3) * 0.12, 0] });
      });
      // embaixo da sua mesa, os cabos
      for (let i = 0; i < 11; i++) f.por(new T.TubeGeometry(new T.CatmullRomCurve3(Array.from({ length: 6 }, (_, k) => new T.Vector3(CABOS.x - 0.6 + acaso(i * 7 + k) * 1.3, k === 0 ? 0.7 : 0.04 + acaso(i + k * 5) * 0.12, CABOS.z - 0.3 + acaso(i * 3 + k * 11) * 0.95))), 22, 0.02, 7), [0x3a3f52, 0xd8423a, 0x3a6ad8, 0xe0a640, 0x58b86a][i % 5]!, 0, 0, 0);
      f.caixa(0.6, 0.07, 0.16, 0xe8e4d8, CABOS.x + 0.3, 0.05, CABOS.z + 0.3);
      // aquário
      const a = AQUARIO;
      f.caixa(0.75, 0.62, 1.3, 0x4a3a34, a.x, 0.31, a.z).caixa(0.72, 0.05, 1.26, 0x23283a, a.x, 1.39, a.z).caixa(0.68, 0.09, 1.22, 0xf0d890, a.x, 0.69, a.z, { raio: 0 }).caixa(0.22, 0.16, 0.26, 0x9a5a30, a.x, 0.8, a.z + 0.25).caixa(0.23, 0.04, 0.27, 0xe0b040, a.x, 0.86, a.z + 0.25);
      for (let i = 0; i < 6; i++) f.capsula(0.02, 0.28, i % 2 ? 0x4fae6c : 0xe0609a, a.x + (acaso(i) - 0.5) * 0.4, 0.88, a.z - 0.5 + i * 0.1, { giro: [0.1 * (i % 3), 0, 0.15] });
      // relógio de ponto
      const r = PONTO;
      f.caixa(0.22, 0.62, 0.46, 0x5a6272, -6.87, 1.4, r.z).cilindro(0.17, 0.17, 0.03, 0xf4f0e4, -6.75, 1.53, r.z, { giro: [0, 0, PI / 2] }).caixa(0.02, 0.13, 0.015, 0x2a1838, -6.725, 1.48, r.z).caixa(0.02, 0.02, 0.28, 0x23252e, -6.75, 1.26, r.z).caixa(0.06, 0.8, 0.5, 0x8a6a4a, -6.95, 1.35, r.z + 0.75);
      for (let i = 0; i < 10; i++) f.caixa(0.03, 0.1, 0.18, i % 3 ? 0xf4e8c0 : 0xe8a0a0, -6.9, 1.68 - Math.floor(i / 2) * 0.15, r.z + 0.63 + (i % 2) * 0.23, { raio: 0 });
      // elevador e sua porta de sempre
      f.caixa(1.7, 2.4, 0.08, 0x7a8698, 0, 1.2, 5.97).caixa(0.68, 2.2, 0.06, 0xc8ced6, -0.35, 1.1, 5.92).caixa(0.68, 2.2, 0.06, 0xc8ced6, 0.35, 1.1, 5.92).caixa(0.86, 2.05, 0.06, 0x9a6845, 2.6, 1.03, 5.95).esfera(0.04, 0xd8b45a, 2.27, 1, 5.88);
      f.cilindro(0.22, 0.17, 0.4, 0xc4634f, 6.4, 0.2, 5.3); for (let i = 0; i < 12; i++) f.capsula(0.045, 0.5, 0x4f9a55, 6.4 + Math.cos(i * 2.4) * 0.17, 0.75, 5.3 + Math.sin(i * 2.4) * 0.17, { giro: [Math.sin(i * 2.4) * 0.5, 0, -Math.cos(i * 2.4) * 0.5], escala: [1, 1, 0.5] });
      // o arquivo
      FICHARIOS.forEach((q, i) => { f.caixa(1.3, 1.9, 0.7, 0x8a7a5a, q.x, 0.95, q.z); for (let k = 0; k < 4; k++) for (const d of [-1, 1]) f.caixa(0.58, 0.4, 0.04, [0xb09a70, 0xa89060][(i + k) % 2]!, q.x + d * 0.31, 0.27 + k * 0.45, q.z + 0.35).caixa(0.16, 0.035, 0.04, 0xe8d8a0, q.x + d * 0.31, 0.32 + k * 0.45, q.z + 0.38).caixa(0.58, 0.4, 0.04, 0xa89060, q.x + d * 0.31, 0.27 + k * 0.45, q.z - 0.35); for (let k = 0; k < 6; k++) f.caixa(0.4, 0.07, 0.3, k % 2 ? 0xf0ebdf : 0xd8a878, q.x - 0.3 + acaso(i + k) * 0.6, 1.94 + (k % 3) * 0.07, q.z, { giro: [0, acaso(k * i) * 0.5, 0] }); });
      // a sua sala: uma mesa, e pilhas até o teto
      const s = MESA_ACESA;
      f.caixa(1.7, 0.05, 0.8, 0xd8bc90, s.x, 0.76, s.z).caixa(1.6, 0.7, 0.04, 0xb89a70, s.x, 0.38, s.z - 0.35).caixa(0.7, 0.45, 0.05, 0x2b2d35, s.x - 0.1, 1.12, s.z - 0.2).cilindro(0.09, 0.1, 0.03, 0xd8423a, s.x + 0.62, 0.8, s.z).cilindro(0.015, 0.015, 0.42, 0xd8423a, s.x + 0.62, 1, s.z).por(new T.ConeGeometry(0.13, 0.16, 18, 1, true), 0xd8423a, s.x + 0.54, 1.22, s.z, { giro: [0, 0, 0.5] });
      for (let i = 0; i < 22; i++) { const x = SUA_SALA.x0 + 0.4 + acaso(i) * 7.2, z = i % 2 ? -3.7 : 3.7, h = 0.5 + acaso(i + 30) * 1.9; if (Math.abs(x - s.x) < 1.4 && z < 0) continue; for (let k = 0; k * 0.12 < h; k++) f.caixa(0.36, 0.11, 0.42, [0xf0ebdf, 0xe0d8c4, 0xd8c8a0][(i + k) % 3]!, x + (acaso(i + k * 3) - 0.5) * 0.05, 0.06 + k * 0.12, z, { raio: 0.01, giro: [0, (acaso(k + i * 5) - 0.5) * 0.3, 0] }); }
    });
    this.acesos((f) => BAIAS.forEach((m) => f.caixa(0.58, 0.34, 0.01, 0x7aa8d8, m.x, 1.1, m.z - 0.195, { raio: 0 })));
    this.daMesa = this.acesos((f) => f.caixa(0.62, 0.37, 0.01, 0xbfe0ff, MESA_ACESA.x - 0.1, 1.12, MESA_ACESA.z - 0.17, { raio: 0 }).esfera(0.05, 0xffe0a0, MESA_ACESA.x + 0.53, 1.18, MESA_ACESA.z));
    this.lampada = this.luz(0xffc070, 3.4, 0.6, MESA_ACESA.x + 0.4, 1.2, MESA_ACESA.z + 0.1);
    const agua = new T.Mesh(new T.BoxGeometry(0.7, 0.68, 1.24), new T.MeshBasicMaterial({ color: 0x3aa8d0, transparent: true, opacity: 0.32, depthWrite: false }));
    agua.position.set(AQUARIO.x, 1.02, AQUARIO.z);
    this.peixinho = this.por((f) => { f.esfera(0.08, 0xe8705a, 0, 0.08, 0); for (let i = 0; i < 6; i++) f.capsula(0.014, 0.1, 0xe8705a, Math.cos(i) * 0.06, -0.03, Math.sin(i) * 0.06, { giro: [Math.sin(i) * 0.5, 0, -Math.cos(i) * 0.5] }); }, false);
    this.peixinho.position.set(AQUARIO.x, 0.95, AQUARIO.z + 0.25);
    this.cena.add(agua, this.polvo.grupo);
    this.luz(0x4ac0e8, 2, 0.35, AQUARIO.x + 0.2, 1.05, AQUARIO.z);
    this.farois = ([['cabos', CABOS.x, 0.4, CABOS.z + 0.2], ['ponto', -6.6, 1.5, PONTO.z], ['aquario', AQUARIO.x + 0.3, 1.1, AQUARIO.z]] as const).map(([id, x, y, z]) => { const h = this.luz(0xb48aff, 1.5, 0, x, y, z); h.material.depthTest = false; return { id, h }; });
    for (let i = 0; i < 10; i++) { const g = this.por((f) => f.caixa(0.22, 0.004, 0.3, 0xf4f0e4, 0, 0, 0, { raio: 0 }), false); g.position.set(i < 5 ? (acaso(i) - 0.5) * 12 : 34 + acaso(i) * 8, 1.7 + acaso(i + 5) * 1.1, (acaso(i + 50) - 0.5) * 10); this.papeis.push(g); }
    if (p.ensinou) this.passou = 1;
  }
  protected viver(_c: Fisico, t: number, dt: number): void {
    const { p } = this, i = p.importante!;
    if (p.ensinou) this.passou = Math.min(1, this.passou + dt / 4.2);
    this.polvo.mover(i, p.soltos, this.passou, dt);
    this.mancha(0, 0, 5.4, 3.4, 0.7);
    this.mancha(3, i.x, i.z, (i.partes.size + p.soltos * 0.5) * 2, i.partes.size ? 1 : 0);
    this.mancha(4, SUA_SALA.x0 + 4, 0, 1 + this.fim * 14, 1);
    this.mancha(5, ARQUIVO.x0, 0, p.ensinou ? 3 : 0, 0.8);
    const acesa = 1 - this.fim;
    this.daMesa.visible = acesa > 0.9;
    this.lampada.material.opacity = 0.6 * (acesa > 0.9 ? 1 : 0);
    // uma das luzes do teto falha, como sempre
    (this.luzes.material as T.MeshBasicMaterial).color.setScalar(p.ensinou ? 0.75 : Math.sin(t * 31) > 0.94 ? 0.45 : 0.95);
    this.peixinho.position.y = 0.95 + Math.max(0, Math.sin(t * 0.8)) * 0.2;
    for (const { id, h } of this.farois) h.material.opacity = chega(h.material.opacity, i.sabidas.has(id) && !i.partes.has(id) && !i.lembrancas.has(id) ? 0.6 + Math.sin(t * 2.4) * 0.2 : 0, 3, dt);
    this.papeis.forEach((o, n) => { o.position.y += Math.sin(t * 0.6 + n * 1.7) * 0.0018; o.rotation.set(Math.sin(t * 0.4 + n) * 0.4, t * 0.15 + n, Math.cos(t * 0.3 + n) * 0.3); });
  }
}

const OBJETOS: Record<string, (f: Formas) => unknown> = {
  violao: (f) => f.esfera(0.2, 0xc87a3a, 0, 0.24, 0, { escala: [1, 1, 0.35] }).esfera(0.15, 0xc87a3a, 0, 0.48, 0, { escala: [1, 1, 0.4] }).cilindro(0.05, 0.05, 0.02, 0x2a1a14, 0, 0.38, -0.07, { giro: [PI / 2, 0, 0] }).caixa(0.05, 0.6, 0.03, 0x5a3420, 0, 0.88, 0).caixa(0.09, 0.14, 0.03, 0x5a3420, 0, 1.22, 0),
  conta: (f) => { for (let i = 0; i < 6; i++) f.caixa(0.2, 0.006, 0.28, i % 2 ? 0xf4f0e4 : 0xf0c8a0, 0, 0.8 + i * 0.007, 0, { raio: 0, giro: [0, i * 0.2, 0] }); },
  jarra: (f) => f.cilindro(0.08, 0.1, 0.26, 0x8ad0e0, 0, 0.92, 0).por(new T.TorusGeometry(0.07, 0.015, 8, 16), 0x8ad0e0, 0.11, 0.93, 0),
  tenis: (f) => { for (const d of [-0.09, 0.09]) f.caixa(0.12, 0.09, 0.3, 0x3aa86a, d, 0.07, 0, { raio: 0.04 }).caixa(0.13, 0.03, 0.32, 0xf4f0e4, d, 0.02, 0).caixa(0.125, 0.025, 0.1, 0x8a6a40, d, 0.03, -0.1); },
  caneca: (f) => f.cilindro(0.06, 0.05, 0.13, 0xd9a13a, 0, 0.86, 0).por(new T.TorusGeometry(0.04, 0.012, 8, 14), 0xd9a13a, 0.075, 0.86, 0),
  agenda: (f) => f.caixa(0.22, 0.05, 0.3, 0x5a62a0, 0, 0.82, 0).caixa(0.2, 0.052, 0.02, 0xf0c850, 0, 0.82, 0.05),
  foto: (f) => f.caixa(0.26, 0.02, 0.34, 0x8a5a3a, 0, 0.8, 0).caixa(0.2, 0.024, 0.27, 0xf0d8a8, 0, 0.8, 0, { raio: 0 }).esfera(0.035, 0x5a3a2a, -0.04, 0.812, -0.02, { escala: [1, 0.2, 1] }).esfera(0.035, 0xc87a4a, 0.045, 0.812, -0.03, { escala: [1, 0.2, 1] }),
  cabide: (f) => f.capsula(0.012, 0.36, 0xb8804f, 0, 1.3, 0, { giro: [0, 0, PI / 2] }).capsula(0.01, 0.2, 0xb8804f, -0.09, 1.36, 0, { giro: [0, 0, 2.05] }).capsula(0.01, 0.2, 0xb8804f, 0.09, 1.36, 0, { giro: [0, 0, -2.05] }).cilindro(0.006, 0.006, 0.12, 0xc8ced6, 0, 1.46, 0),
  radio: (f) => f.caixa(0.36, 0.2, 0.12, 0xd8584a, 0, 0.9, 0, { raio: 0.03 }).cilindro(0.06, 0.06, 0.02, 0x3a3440, -0.08, 0.9, 0.065, { giro: [PI / 2, 0, 0] }).cilindro(0.004, 0.004, 0.3, 0xc8ced6, 0.14, 1.1, -0.03, { giro: [0, 0, -0.4] }),
};
/** Onde a coisa já está baixa: o que fica na mão sobe até ela. */
const ALTURA: Record<string, number> = { violao: 0.5, tenis: 0.05, cabide: 1.35 };
class MundoDaCidade extends Mundo {
  private andorinha?: Andorinha;
  private aneis: T.Mesh[] = [];
  private destinos = new Map<Destino, T.Group>();
  private casas: { id: string; pessoa: Pessoa; dorme: ReturnType<typeof corpoDormindo>; objetos: Map<string, { g: T.Group; casa: T.Vector3 }>; luz: T.Sprite; giro: number }[] = [];
  private nuvens: T.Mesh;
  private farois: { id: string; h: T.Sprite }[] = [];
  private apagam: { m: T.Mesh; id: string }[] = [];
  private longe: T.Sprite;
  /** A luz que fica na porta das casas em que se entrou, e a da sala em que se está. */
  private portas: { id: string; luz: T.Sprite; k: number }[] = [];
  private lustre = new T.PointLight(0xffd8a0, 0, 9, 1.2);
  private dentro = 0;
  constructor(private p: Cidade) {
    super(p, p.voo ? 0x171c44 : 0x11162c, p.voo ? 0.0085 : 0.017);
    this.estrelas(1100);
    this.geral.intensity = 2.3; this.geral.groundColor.set(0x2c3048);
    const cores = [0xe0805a, 0x3a90a8, 0xe0b04a, 0x9a68c0, 0x58a878, 0xd8608a];
    this.por((f) => {
      f.caixa(48, 0.1, 58, 0x3c5a72, 0, -0.1, -24, { raio: 0 }).caixa(5.6, 0.1, 25, 0x3b4696, 0, -0.05, -8, { raio: 0 });
      for (let z = 3; z > -52; z -= 2) for (const d of [-1, 1]) if (z > -20) f.caixa(2.5, 0.1, 1.96, [0x9a8fc4, 0x8f86ba, 0xa598cc][Math.floor(acaso(z + d * 9) * 3)]!, d * 4.1, -0.02, z, { raio: 0.01 });
      for (let z = 2; z > -20; z -= 3) f.caixa(0.14, 0.02, 1.4, 0xf2d24a, 0, 0.004, z, { raio: 0 });
      // a praça depois da rua, com pedras claras que levam aos telhados
      for (let i = 0; i < 120; i++) f.caixa(1.5, 0.05, 1.5, [0x6a88a0, 0x7a94ac, 0x5f7c94][i % 3]!, -9 + (i % 12) * 1.62, -0.03, -21.4 - Math.floor(i / 12) * 1.62, { raio: 0.02 });
      // a sua casa
      f.caixa(34, 5, 2.9, 0xd98a5a, 0, 2.5, 5.2, { raio: 0 }).caixa(1.06, 2.2, 0.12, 0xf6ead2, 0, 1.1, 3.72).caixa(0.86, 2.05, 0.1, 0x2f8a9c, 0, 1.03, 3.67).esfera(0.04, 0xf2d24a, 0.32, 1, 3.6);
      for (const d of [-1, 1]) f.caixa(1.7, 1.4, 0.1, 0xf6ead2, d * 2.4, 1.8, 3.7);
      // sobrados dos dois lados
      for (const d of [-1, 1]) for (let i = 0; i < 4; i++) {
        const z = 1 - i * 6, h = 5.2 + acaso(i * 3 + d) * 2.6, x = d * 8.4, frente = d * 5.4, cor = cores[(i * 2 + (d > 0 ? 1 : 0)) % 6]!;
        f.caixa(6, h, 5.9, cor, x, h / 2, z, { raio: 0.03 }).por(new T.ConeGeometry(1, 1.8, 4).rotateY(PI / 4), 0x3a4a8a, x, h + 0.88, z, { escala: [5, 1, 4.8] });
        f.caixa(0.1, 0.16, 5.9, 0xf6ead2, frente, 2.8, z).caixa(0.12, 0.3, 5.9, 0x6a6078, frente, 0.15, z);
        for (const dz of [-1.9, 1.9]) for (const y of [1.55, 3.9]) if (y + 0.8 < h) f.caixa(0.12, 1.2, 1.2, 0xf6ead2, frente, y, z + dz).caixa(0.3, 0.07, 1.3, 0xf6ead2, frente - d * 0.08, y - 0.62, z + dz);
      }
      for (const [x, z] of [[3.1, -1], [-3.1, -13], [3.1, -18]] as const) f.cilindro(0.06, 0.09, 3.4, 0x4a3f8a, x, 1.7, z).caixa(0.6, 0.07, 0.07, 0x4a3f8a, x - Math.sign(x) * 0.27, 3.4, z);
      // telhados soltos do chão, com um pedaço do prédio pendurado
      TELHADOS.forEach((t, i) => {
        const l = t.r * 1.8, c = cores[(i + 2) % 6]!;
        f.caixa(l, 0.2, l, 0xc87058, t.x, t.y - 0.1, t.z, { raio: 0.02 }).caixa(l + 0.16, 0.16, 0.16, 0xf6ead2, t.x, t.y - 0.02, t.z + l / 2 - 0.02).caixa(l + 0.16, 0.16, 0.16, 0xf6ead2, t.x, t.y - 0.02, t.z - l / 2 + 0.02).caixa(0.16, 0.16, l, 0xf6ead2, t.x - l / 2 + 0.02, t.y - 0.02, t.z).caixa(0.16, 0.16, l, 0xf6ead2, t.x + l / 2 - 0.02, t.y - 0.02, t.z);
        for (let k = 0; k < 3; k++) f.caixa(l * (0.96 - k * 0.17), 0.8, l * (0.94 - k * 0.2), k ? 0x8a6a6a : c, t.x + k * 0.1, t.y - 0.6 - k * 0.75, t.z - k * 0.08, { giro: [0, k * 0.16, 0], raio: 0.03 });
        for (let n = 0; n < l / 0.45 - 1; n++) f.caixa(l - 0.2, 0.03, 0.05, 0xa85a48, t.x, t.y + 0.006, t.z - l / 2 + 0.4 + n * 0.45, { raio: 0 });
        if (i < 4) f.caixa(0.4, 0.8, 0.4, 0x9a5a4a, t.x - l * 0.36, t.y + 0.36, t.z - l * 0.34).caixa(0.5, 0.1, 0.5, 0xf6ead2, t.x - l * 0.36, t.y + 0.78, t.z - l * 0.34);
      });
      const topo = TELHADOS[4]!;
      f.cilindro(0.03, 0.03, 3, 0x9aa4b4, topo.x + 3, topo.y + 1.5, topo.z - 3); for (let k = 0; k < 4; k++) f.caixa(1.1 - k * 0.2, 0.03, 0.03, 0x9aa4b4, topo.x + 3, topo.y + 2.2 + k * 0.22, topo.z - 3);
      f.cilindro(0.8, 0.8, 1.2, 0x8a6048, topo.x - 2.6, topo.y + 1.3, topo.z - 2.6).por(new T.ConeGeometry(0.95, 0.5, 16), 0x5a4a6a, topo.x - 2.6, topo.y + 2.1, topo.z - 2.6); for (const a of [0, 1, 2, 3]) f.cilindro(0.04, 0.04, 0.8, 0x5a4a3a, topo.x - 2.6 + Math.cos(a * 1.57) * 0.55, topo.y + 0.38, topo.z - 2.6 + Math.sin(a * 1.57) * 0.55);
    });
    // a cidade em volta, com as janelas de quem não dorme
    const predios = Array.from({ length: 34 }, (_, i) => ({ x: (i % 2 ? 1 : -1) * (15 + acaso(i) * 26), z: -14 - acaso(i + 40) * 60, h: 7 + acaso(i + 80) * 16, l: 3.4 + acaso(i + 120) * 2.6, y: -3 + acaso(i + 160) * 5 }));
    if (!p.voo) for (let i = 0; i < 12; i++) predios.push({ x: -33 + i * 6, z: -66 - acaso(i) * 12, h: 9 + acaso(i + 9) * 12, l: 4.5, y: -4 });
    this.por((f) => predios.forEach((q, i) => f.caixa(q.l, q.h, q.l, cores[i % 6]!, q.x, q.y + q.h / 2, q.z, { raio: 0 }).caixa(q.l + 0.3, 0.3, q.l + 0.3, 0x4a4468, q.x, q.y + q.h, q.z, { raio: 0 })), false);
    const janelas = (de: number) => this.acesos((f) => predios.forEach((q, i) => { for (let k = 0; k < 9; k++) if (acaso(i * 31 + k * 7) > 0.4 && (i * 3 + k) % 4 === de) { const lado = Math.sign(-q.x), y = q.y + 1.5 + acaso(i + k * 13) * (q.h - 2.5), u = (acaso(i * 5 + k) - 0.5) * (q.l - 1); f.caixa(0.05, 0.75, 0.55, [0xffd98a, 0xffc070, 0xbfe0ff][(i + k) % 3]!, q.x + lado * (q.l / 2 + 0.02), y, q.z + u, { raio: 0 }).caixa(0.55, 0.75, 0.05, 0xffd98a, q.x + u, y + 0.9 < q.y + q.h ? y + 0.9 : y, q.z + q.l / 2 + 0.02, { raio: 0 }); } }));
    VIZINHOS.forEach((v, i) => this.apagam.push({ m: janelas(i), id: v.id }));
    janelas(3);
    // janelas dos sobrados: as dos vizinhos ficam acesas até alguém despertar
    this.acesos((f) => { for (const d of [-1, 1]) f.caixa(1.45, 1.15, 0.04, 0xffdf90, d * 2.4, 1.8, 3.64, { raio: 0 }); for (const d of [-1, 1]) for (let i = 0; i < 4; i++) for (const dz of [-1.9, 1.9]) { const z = 1 - i * 6 + dz; if (VIZINHOS.some((v) => v.porta.lado === d && Math.abs(v.porta.z - z) < 1.3)) continue; f.caixa(0.04, 1, 1, (i + d + (dz > 0 ? 1 : 0)) % 3 === 0 ? 0xffd070 : 0x26345e, d * 5.33, 1.55, z, { raio: 0 }).caixa(0.04, 1, 1, (i * 2 + d) % 3 ? 0x26345e : 0xffc070, d * 5.33, 3.9, z, { raio: 0 }); } });
    for (const [x, z] of [[2.6, -1], [-2.6, -13], [2.6, -18]] as const) this.luz(0xffb060, 3, 0.55, x, 3.3, z);
    this.luz(0xffc070, 3, 0.35, 0, 1.4, 3.4);
    this.longe = this.luz(0xffb878, 16, 0.32, 0, -4, -54);
    this.portas = VIZINHOS.map((v) => ({ id: v.id, k: 0, luz: this.luz(0xffc070, 5, 0, v.porta.x - v.porta.lado * 0.3, 2.5, v.porta.z) }));
    this.cena.add(this.lustre);
    if (!p.voo) this.vizinhos();
    // nuvens embaixo, para quem voa
    this.nuvens = this.por((f) => { for (let i = 0; i < 90; i++) f.esfera(4 + acaso(i) * 5, 0x8a94c8, (acaso(i + 100) - 0.5) * 110, -3.4 - acaso(i + 7) * 3, -62 - acaso(i + 200) * 130, { escala: [1.5, 0.34, 1.1] }); }, false, new T.MeshLambertMaterial({ vertexColors: true, emissive: 0x1c2450 }));
    this.nuvens.visible = p.voo;
    if (p.voo) this.noVoo();
  }
  private vizinhos(): void {
    this.por((f) => VIZINHOS.forEach((v, n) => {
      const { x } = v.sala, cor = [0xd8a878, 0x8ab0a8, 0xc8a0b0][n]!;
      f.caixa(6.4, 0.1, 6, [0x9a6a4a, 0x7a6858, 0x8a5a4a][n]!, x, -0.05, 0, { raio: 0 }).caixa(6.4, 0.1, 6, 0xd0ccc4, x, 2.85, 0, { raio: 0 }).caixa(0.1, 2.8, 6, cor, x - 3.25, 1.4, 0, { raio: 0 }).caixa(0.1, 2.8, 6, cor, x + 3.25, 1.4, 0, { raio: 0 }).caixa(6.4, 2.8, 0.1, cor, x, 1.4, -3.05, { raio: 0 }).caixa(6.4, 2.8, 0.1, cor, x, 1.4, 3.05, { raio: 0 });
    }), false);
    this.por((f) => VIZINHOS.forEach((v, n) => {
      const { x } = v.sala;
      f.caixa(6.4, 0.1, 0.03, 0xf0e8d8, x, 0.05, -2.98).caixa(1, 0.02, 1.6, [0xc4634f, 0x3a7a8a, 0x7a62a8][n]!, x + 0.4, 0.01, 0.6, { raio: 0 });
      // cama, com o corpo que dorme
      f.caixa(1, 0.36, 1.95, 0x8a5a3a, x - 2.2, 0.2, 0.4).caixa(0.94, 0.16, 1.85, 0xf0ece0, x - 2.2, 0.44, 0.4, { raio: 0.06 });
      // a bancada do gesto
      f.caixa(2.2, 0.06, 0.8, n === 1 ? 0xb8804f : 0xe4dece, x, 0.84, -2.4).caixa(2.1, 0.8, n === 1 ? 0.05 : 0.7, [0x4a8a98, 0x9a6845, 0x8a7a98][n]!, x, 0.41, n === 1 ? -2.74 : -2.4);
      // onde ficam as outras coisas
      for (const o of v.objetos) if (!ALTURA[o.id]) f.caixa(0.6, 0.05, 0.5, 0x9a6845, x + o.dx * 1.06, 0.77, o.dz).caixa(0.5, 0.75, 0.4, 0x7a5038, x + o.dx * 1.06, 0.38, o.dz);
      if (n === 0) { f.caixa(0.6, 0.03, 0.45, 0x9aa4ac, x, 0.875, -2.35).cilindro(0.016, 0.016, 0.3, 0xc8ced6, x, 1.02, -2.68).cilindro(0.014, 0.014, 0.2, 0xc8ced6, x, 1.17, -2.58, { giro: [PI / 2, 0, 0] }); for (let i = 0; i < 9; i++) f.cilindro(0.13, 0.09, 0.02, 0xf4f0e6, x + 0.75, 0.88 + i * 0.022, -2.45); }
      if (n === 1) f.caixa(0.7, 0.45, 0.05, 0x2b2d35, x, 1.2, -2.62).caixa(0.1, 0.16, 0.06, 0x2b2d35, x, 0.93, -2.62);
      if (n === 2) { f.caixa(1.3, 0.03, 0.4, 0xd8e0f0, x - 0.1, 0.89, -2.4, { raio: 0.01 }).caixa(0.6, 0.015, 0.34, 0xf4f8ff, x - 0.1, 0.912, -2.4); for (let i = 0; i < 8; i++) f.caixa(0.36, 0.035, 0.26, [0xf4f8ff, 0xd8e0f0][i % 2]!, x + 0.8, 0.89 + i * 0.036, -2.4); f.cilindro(0.008, 0.008, 0.07, 0xc8ced6, x + 0.2, 1.75, -2.98, { giro: [PI / 2, 0, 0] }); }
      f.caixa(1.1, 0.85, 0.06, 0xf6ead2, x + 1.9, 1.75, -2.98).caixa(0.5, 0.65, 0.05, [0xe0a640, 0x58a878, 0x5a8ad0][n]!, x - 2, 1.7, -2.98);
    }));
    this.acesos((f) => VIZINHOS.forEach((v, n) => { f.caixa(0.95, 0.7, 0.02, 0x3a4a86, v.sala.x + 1.9, 1.75, -2.94, { raio: 0 }).cilindro(0.16, 0.16, 0.04, 0xffe8b8, v.sala.x, 2.78, -0.6); if (n === 1) f.caixa(0.62, 0.37, 0.01, 0x9ac8f0, v.sala.x, 1.2, -2.59, { raio: 0 }); }));
    for (const [n, v] of VIZINHOS.entries()) {
      const pessoa = new Pessoa('colega', { value: 0.75 }), dorme = corpoDormindo({ value: 0.8 }), objetos = new Map<string, { g: T.Group; casa: T.Vector3 }>();
      dorme.grupo.position.set(v.sala.x - 2.2, 0.62, -0.32); dorme.grupo.rotation.y = -PI / 2; dorme.grupo.scale.z = 0.68;
      for (const o of v.objetos) {
        const g = new T.Group(), f = new Formas(); OBJETOS[o.id]!(f); g.add(f.malha(this.dePe));
        const casa = new T.Vector3(v.sala.x + o.dx * 1.06, 0, o.dz); g.position.copy(casa); if (o.id === 'violao') g.rotation.set(0, 0.6, 0.12);
        this.cena.add(g); objetos.set(o.id, { g, casa });
      }
      this.cena.add(pessoa.grupo, dorme.grupo);
      this.casas.push({ id: v.id, pessoa, dorme, objetos, giro: n, luz: this.luz(0xffdca0, 2.4, 0.4, v.sala.x, 2.6, -0.6) });
    }
  }
  private noVoo(): void {
    this.andorinha = new Andorinha();
    this.cena.add(this.andorinha.grupo);
    this.por((f) => {
      // o ponto de ônibus, com a mala
      f.caixa(0.08, 2.3, 2.6, 0x8ad8e8, 5.1, 1.15, MALA.z).caixa(1.5, 0.09, 2.9, 0xf0a63c, 4.5, 2.35, MALA.z).caixa(0.4, 0.07, 2, 0x4a3f8a, 4.8, 0.46, MALA.z);
      f.caixa(0.34, 0.62, 0.84, 0xa8603a, MALA.x + 0.1, 0.36, MALA.z, { raio: 0.06 }).caixa(0.36, 0.04, 0.86, 0xd8b45a, MALA.x + 0.1, 0.36, MALA.z).por(new T.TorusGeometry(0.1, 0.022, 8, 18, PI), 0x5a3018, MALA.x + 0.1, 0.67, MALA.z, { giro: [0, PI / 2, 0] }).caixa(0.01, 0.13, 0.1, 0xf4f0e4, MALA.x - 0.08, 0.5, MALA.z + 0.2, { raio: 0 });
      // o ninho e a caixa da mudança
      const n = NINHO, c = CAIXA_DO_MAPA;
      for (let i = 0; i < 30; i++) { const a = i * 0.7; f.capsula(0.016, 0.3, [0x9a6a3a, 0xb88a4a, 0x7a5030][i % 3]!, n.x + 1 + Math.cos(a) * 0.3, n.y + 0.08 + (i % 4) * 0.055, n.z + Math.sin(a) * 0.3, { giro: [PI / 2, 0, a + 0.3] }); }
      for (const [x, z] of [[0, 0], [0.12, 0.08], [-0.05, 0.13]] as const) f.esfera(0.07, 0xd0e8f0, n.x + 1 + x, n.y + 0.13, n.z + z, { escala: [0.85, 1.1, 0.85] });
      f.caixa(0.7, 0.5, 0.6, 0xc79a62, c.x - 0.8, c.y + 0.25, c.z).caixa(0.3, 0.03, 0.56, 0xd8ac74, c.x - 1.28, c.y + 0.5, c.z, { giro: [0, 0, 0.5] }).caixa(0.3, 0.03, 0.56, 0xd8ac74, c.x - 0.33, c.y + 0.5, c.z, { giro: [0, 0, -0.5] }).caixa(0.36, 0.05, 0.4, 0xf4ecd0, c.x - 0.8, c.y + 0.53, c.z, { giro: [0.1, 0.3, 0] }).caixa(0.3, 0.052, 0.03, 0xe8584f, c.x - 0.8, c.y + 0.532, c.z, { giro: [0.1, 0.9, 0] });
    });
    this.farois = ([['mala', MALA.x, 0.6, MALA.z], ['ninho', NINHO.x + 1, NINHO.y + 0.4, NINHO.z], ['mapa', CAIXA_DO_MAPA.x - 0.8, CAIXA_DO_MAPA.y + 0.6, CAIXA_DO_MAPA.z]] as const).map(([id, x, y, z]) => { const h = this.luz(0xb48aff, 2.2, 0, x, y, z); h.material.depthTest = false; return { id, h }; });
    ANEIS.forEach((a, i) => { const g = new T.Mesh(new T.TorusGeometry(3.4, 0.07, 8, 56), new T.MeshBasicMaterial({ color: [0x9fe8ff, 0xffd08a, 0xff9ac8][i % 3]!, transparent: true, opacity: 0, fog: false })); g.position.set(a.x, a.y, a.z); this.cena.add(g); this.aneis.push(g); });
    const { x, y, z } = CHAO_DO_DESTINO, B = new T.MeshLambertMaterial({ vertexColors: true, emissive: 0x141a34 });
    const lugar = (id: Destino, monta: (f: Formas) => void, acesos: (f: Formas) => void, luzes: [number, number, number, number, number][]) => {
      const g = new T.Group(), f = new Formas(), b = new Formas(); monta(f); acesos(b);
      g.add(f.malha(B, false), b.malha(new T.MeshBasicMaterial({ vertexColors: true }), false), ...luzes.map(([cor, t, hx, hy, hz]) => { const h = halo(cor, t, 0.55); h.position.set(hx, hy, hz); return h; }));
      g.position.set(x, y, z); g.visible = false; this.cena.add(g); this.destinos.set(id, g);
    };
    const pedra = (f: Formas, cor: number) => f.cilindro(11.4, 10.4, 0.7, cor, 0, -0.35, 0).por(new T.ConeGeometry(10.4, 13, 12), 0x5a4a70, 0, -7.2, 0, { giro: [PI, 0, 0] });
    lugar('mar', (f) => {
      pedra(f, 0xf0d8a0); f.caixa(120, 0.2, 60, 0x1f6fa8, 0, -0.32, -37, { raio: 0 });
      for (let i = 0; i < 16; i++) f.capsula(0.12, 3 + acaso(i) * 5, 0xd8f0f8, (acaso(i + 3) - 0.5) * 46, -0.18, -9.5 - i * 1.6, { giro: [0, 0, PI / 2], escala: [0.4, 1, 1] });
      for (let i = 0; i < 9; i++) f.esfera(0.2 + acaso(i) * 0.5, 0x8a8498, -8 + acaso(i + 60) * 16, 0.05, -4 + acaso(i + 70) * 11, { escala: [1.2, 0.6, 1] });
      f.caixa(0.9, 0.04, 1.8, 0xd8584a, -3, 0.03, -2, { giro: [0, 0.3, 0] }).cilindro(0.03, 0.03, 2.2, 0xf4ead8, 3.2, 1.1, -2.4).por(new T.ConeGeometry(1.3, 0.5, 12), 0xf0a63c, 3.2, 2.2, -2.4);
    }, (f) => f.esfera(4, 0xfff0d0, 8, 13, -48), [[0xffe8b8, 30, 8, 13, -47]]);
    lugar('montanha', (f) => {
      pedra(f, 0x9ab8c8); for (let i = 0; i < 11; i++) { const a = (i / 11) * PI * 2; f.por(new T.ConeGeometry(3 + acaso(i) * 2, 7 + acaso(i + 5) * 9, 7), i % 2 ? 0x6a6a9a : 0x7a80b0, Math.sin(a) * 17, -3, -9 + Math.cos(a) * -13, { giro: [0, i, 0] }).por(new T.ConeGeometry(1.4, 3, 7), 0xf4f8ff, Math.sin(a) * 17, 1.6 + acaso(i + 5) * 4.2, -9 + Math.cos(a) * -13, { giro: [0, i, 0] }); }
      for (let i = 0; i < 14; i++) { const px = -8 + acaso(i + 20) * 16, pz = -7 + acaso(i + 31) * 14; if (Math.abs(px) < 2.4) continue; for (let k = 0; k < 3; k++) f.por(new T.ConeGeometry(0.8 - k * 0.2, 1, 9), 0x3a8a6a, px, 0.9 + k * 0.55, pz); f.cilindro(0.09, 0.12, 0.6, 0x7a4a34, px, 0.3, pz); }
      f.cilindro(0.04, 0.05, 2.6, 0x8a5a3a, 2.4, 1.3, -3.4).caixa(0.9, 0.5, 0.03, 0xe8584f, 2.85, 2.3, -3.4).esfera(0.5, 0x8a8498, -1.2, 0.1, -4, { escala: [2, 0.6, 1] });
    }, (f) => { for (let i = 0; i < 26; i++) f.caixa(0.05, 0.05, 0.05, 0xffd98a, (acaso(i) - 0.5) * 26, -9 - acaso(i + 3) * 3, 14 + acaso(i + 6) * 12, { raio: 0 }); }, [[0xbfe0ff, 22, 0, 9, -26]]);
    lugar('luzes', (f) => {
      pedra(f, 0xb88a6a); for (let i = 0; i < 7; i++) { const a = -1.9 + i * 0.64, c = cores2[i % 5]!; f.caixa(2.6, 2.4, 2.2, c, Math.sin(a) * 9, 1.2, -Math.cos(a) * 8, { giro: [0, -a, 0] }).por(new T.ConeGeometry(2.2, 1.3, 4), 0x5a3f8a, Math.sin(a) * 9, 3, -Math.cos(a) * 8, { giro: [0, -a + PI / 4, 0] }); }
      f.caixa(3.2, 0.3, 1.8, 0x9a6845, 0, 0.15, -5).cilindro(0.3, 0.3, 0.5, 0xe8584f, 0.9, 0.55, -5); for (const [px, pz] of [[-3.6, -2], [3.8, -1.4], [-4.4, 2.4]] as const) f.cilindro(0.7, 0.7, 0.05, 0xb8804f, px, 0.8, pz).cilindro(0.05, 0.05, 0.8, 0x5a3826, px, 0.4, pz).cilindro(0.05, 0.05, 0.14, 0xf0c850, px, 0.9, pz);
      for (let i = 0; i < 8; i++) { const px = -3 + (i % 4) * 2 + acaso(i) * 0.7, pz = -3.4 + Math.floor(i / 4) * 1.6; if (Math.abs(px) < 1) continue; f.capsula(0.17, 0.5, cores2[(i * 2) % 5]!, px, 1, pz).esfera(0.15, 0xc48a64, px, 1.6, pz).capsula(0.06, 0.6, 0x3a3f52, px - 0.08, 0.36, pz).capsula(0.06, 0.6, 0x3a3f52, px + 0.08, 0.36, pz); }
    }, (f) => { for (let i = 0; i < 30; i++) f.esfera(0.11, [0xffd08a, 0xff9ac8, 0x9fe8ff][i % 3]!, -8 + (i % 10) * 1.75, 3.4 - Math.sin(((i % 10) / 9) * PI) * 0.7, -6 + Math.floor(i / 10) * 4); }, [[0xffb060, 12, 0, 3, -5], [0xff8ac0, 8, -5, 3, -2], [0x9fd0ff, 8, 5, 3, 1]]);
  }
  protected viver(corpo: Fisico, t: number, dt: number): void {
    const { p } = this;
    this.mancha(0, 0, 3, 5, 0.75);
    const tudo = (p.seres.filter((s) => s.entendido).length + p.despertos.size) / 5;
    this.mancha(4, 0, -46, p.voo ? 14 + (p.importante!.partes.size) * 16 : this.fim * 70, p.voo || this.fim ? 1 : 0);
    // no voo, a cidade já se conhece
    if (p.voo) this.mancha(5, 0, -14, 26, 0.6);
    this.longe.material.opacity = 0.25 + tudo * 0.25;
    for (const { m, id } of this.apagam) { const a = p.despertos.has(id) ? 0.14 : 1; const c = (m.material as T.MeshBasicMaterial).color; c.setScalar(chega(c.r, this.fim ? a : 1, 0.9, dt)); }
    const dentro = p.dentro(corpo);
    // a casa visitada acende, e a rua em volta dela ganha cor; quem despertou ilumina mais longe
    this.portas.forEach((q, i) => {
      const sim = p.visitados.has(q.id), acordou = p.despertos.has(q.id), { porta } = VIZINHOS[i]!;
      q.k = chega(q.k, !sim ? 0 : acordou ? 1 : 0.6, 0.8, dt);
      q.luz.material.opacity = q.k * 0.75;
      if (!p.voo && !dentro) this.mancha([3, 5, 6][i]!, porta.x, porta.z, 0.01 + q.k * 10, sim ? 1 : 0);
    });
    this.dentro = dentro ? this.dentro + dt : 0;
    const rua = dentro ? undefined : VIZINHOS.filter((v) => p.visitados.has(v.id)).sort((a, b) => Math.hypot(a.porta.x - corpo.x, a.porta.z - corpo.z) - Math.hypot(b.porta.x - corpo.x, b.porta.z - corpo.z))[0];
    if (dentro) this.lustre.position.set(dentro.sala.x, 2.3, -0.2); else if (rua) this.lustre.position.set(rua.porta.x - rua.porta.lado * 1.2, 2.5, rua.porta.z);
    this.lustre.intensity = chega(this.lustre.intensity, dentro ? (p.despertos.has(dentro.id) ? 9 : 5) : rua ? 9 : 0, 1.6, dt);
    this.casas.forEach((c, n) => {
      const v = VIZINHOS[n]!, d = p.despertos.get(c.id), x = v.sala.x, perto = dentro === v;
      c.pessoa.grupo.visible = c.dorme.grupo.visible = perto;
      c.luz.visible = perto;
      if (!perto) return;
      // cada casa tem a sua cor, que chega quando alguém desperta
      this.mancha(6, x, -1.4, d === undefined ? 2.2 + Math.min(1, this.dentro / 2.5) * (p.observados.has(c.id) ? 4.6 : 3) : 5.2 + Math.min(6, d * 2.2), d === undefined ? 0.8 : 1);
      c.dorme.respirar(t, d === undefined ? 2.4 : 1.1);
      const deitou = d !== undefined && v.muda && d > 5.5, para = d !== undefined && (v.muda || d < 5);
      c.pessoa.grupo.visible = !deitou;
      c.pessoa.atualizar(x, -1.75, para && d! > 1.4 ? (v.certo === 'tenis' ? 0 : 0.0) : 0, 0, dt);
      if (!para) c.pessoa.repetir(v.gesto, t); else c.pessoa.olharPara(Math.min(1, d! * 1.4));
      c.luz.material.opacity = chega(c.luz.material.opacity, deitou ? 0.05 : 0.4, 1.4, dt);
      for (const [id, { g, casa }] of c.objetos) {
        const naMao = p.leva?.vizinho === c.id && p.leva.objeto === id, posto = d !== undefined && id === v.certo;
        const y = 0.95 - (ALTURA[id] ?? 0.82);
        const alvo = naMao ? new T.Vector3(corpo.x - Math.sin(this.giro) * 0.55, corpo.y + y + 0.15 + Math.sin(t * 2) * 0.04, corpo.z - Math.cos(this.giro) * 0.55) : posto ? (id === 'tenis' ? new T.Vector3(x - 1.55, 0, 0.9) : id === 'violao' ? new T.Vector3(x + 0.35, 0.72, -2.3) : new T.Vector3(x + 0.35, 0.44, -2.56)) : casa;
        g.position.lerp(alvo, 1 - Math.exp(-dt * 7));
        if (posto && id === 'foto') g.rotation.x = chega(g.rotation.x, 1.25, 3, dt);
        if (posto && id === 'violao') g.rotation.set(-0.12, 0.2, 0.1);
      }
    });
    if (this.andorinha) this.andorinha.mover(p.importante!, !!p.destino, dt);
    for (const { id, h } of this.farois) { const i = p.importante!; h.material.opacity = chega(h.material.opacity, i.sabidas.has(id) && !i.partes.has(id) && !i.lembrancas.has(id) ? 0.7 + Math.sin(t * 2.4) * 0.2 : 0, 3, dt); }
    this.aneis.forEach((a, i) => { const m = a.material as T.MeshBasicMaterial; m.opacity = chega(m.opacity, p.destino ? (i < p.anel ? 0.12 : i === p.anel ? 0.95 : 0.4) : 0, 3, dt); a.visible = m.opacity > 0.01; a.rotation.z = t * 0.2 + i; a.scale.setScalar(1 + (i === p.anel ? Math.sin(t * 3) * 0.03 : 0)); });
    for (const [id, g] of this.destinos) g.visible = p.destino === id;
    this.nuvens.position.x = Math.sin(t * 0.05) * 3;
    this.giro = corpo.vx || corpo.vz ? Math.atan2(-corpo.vx, -corpo.vz) : this.giro;
  }
  private giro = 0;
}
const cores2 = [0xe0805a, 0x3a90a8, 0xe0b04a, 0x9a68c0, 0xd8608a];

/** O que não existe acordado: um pedaço de cada lugar, e nada entre eles. */
class MundoSemLugar extends Mundo {
  private espelho = new Espelho();
  private degraus: T.Mesh[] = [];
  private soltos: T.Mesh[] = [];
  private dorme = corpoDormindo({ value: 1 });
  private clarao: T.Sprite;
  private longe: T.Sprite;
  constructor(private p: SemLugar) {
    super(p, 0x1a1238, 0.0125);
    this.estrelas(1600, true);
    this.geral.color.set(0xa898e0); this.geral.groundColor.set(0x3a2a5a); this.geral.intensity = 1.9;
    this.sol.color.set(0xd8c8ff);
    const base = (f: Formas, i: number, cor: number, terra = 0x6a5080) => { const q = PEDACOS[i]!, l = q.r * 1.8; f.caixa(l, 0.3, l, cor, q.x, q.y - 0.15, q.z, { raio: 0.03 }); for (let k = 0; k < 4; k++) f.caixa(l * (0.9 - k * 0.2), 0.5 + q.r * 0.12, l * (0.88 - k * 0.19), terra, q.x + (acaso(i + k) - 0.5) * 0.4, q.y - 0.5 - k * (0.45 + q.r * 0.1), q.z + (acaso(i * 3 + k) - 0.5) * 0.4, { giro: [0, k * 0.3 + i, 0], raio: 0.05 }); return q; };
    this.por((f) => {
      // 0: o quarto. 1: o escritório. 2: a parede do quarto. 3: a rua. 4: a sala. 5: o que há no fim
      let q = base(f, 0, 0x81563c);
      for (let i = 0; i < 12; i++) f.caixa(0.58, 0.02, 7.1, [0x7a5038, 0x81563c, 0x734a34][i % 3]!, q.x - 3.3 + i * 0.6, q.y, q.z, { raio: 0 });
      f.cilindro(1.2, 1.2, 0.03, 0xb8574a, q.x, q.y + 0.01, q.z - 0.4).cilindro(0.9, 0.9, 0.035, 0xe3c08a, q.x, q.y + 0.01, q.z - 0.4).cilindro(0.5, 0.5, 0.04, 0x3a7382, q.x, q.y + 0.01, q.z - 0.4).caixa(0.5, 0.5, 0.45, 0x8a5a3a, q.x - 2.7, q.y + 0.25, q.z + 1.6).cilindro(0.08, 0.14, 0.18, 0xffd890, q.x - 2.7, q.y + 0.78, q.z + 1.6).cilindro(0.03, 0.04, 0.2, 0x2f6f7f, q.x - 2.7, q.y + 0.6, q.z + 1.6);
      f.caixa(0.95, 2.1, 0.08, 0x9a6845, q.x, q.y + 1.05, q.z + 3.5).caixa(1.15, 0.1, 0.1, 0xd9d3c4, q.x, q.y + 2.15, q.z + 3.5);
      q = base(f, 1, 0x5a6c86, 0x5a607a);
      f.caixa(1.3, 0.05, 0.6, 0xc8b8a0, q.x - 0.9, q.y + 0.74, q.z - 1.4, { giro: [0, 0.2, 0] }).caixa(0.6, 0.4, 0.05, 0x2b2d35, q.x - 0.9, q.y + 1.1, q.z - 1.5, { giro: [0, 0.2, 0] }).caixa(1.1, 0.7, 0.04, 0xa89a86, q.x - 0.9, q.y + 0.37, q.z - 1.6, { giro: [0, 0.2, 0] });
      q = base(f, 2, 0x81563c);
      const w = PAREDE_SOLTA; f.caixa(4.4, 3.4, 0.24, 0x6f86a6, w.x, w.y + 1.7, w.z - 0.2, { raio: 0.02 }).caixa(4.4, 0.12, 0.3, 0xd9d3c4, w.x, w.y + 0.06, w.z - 0.2);
      for (let i = 0; i < 7; i++) if (Math.abs(i - 3) > 1) f.caixa(0.34, 0.44, 0.02, 0xf3ecdb, w.x - 1.8 + i * 0.6, w.y + 1.5 + (i % 2) * 0.5, w.z - 0.07, { raio: 0, giro: [0, 0, (acaso(i) - 0.5) * 0.2] }).esfera(0.09, [0xb06ae0, 0xe08a3c, 0x2f9c8c, 0xd8326a][i % 4]!, w.x - 1.8 + i * 0.6, w.y + 1.5 + (i % 2) * 0.5, w.z - 0.06, { escala: [1, 1.2, 0.15] });
      q = base(f, 3, 0x3b4696);
      f.caixa(0.16, 0.03, 1.6, 0xf2d24a, q.x, q.y, q.z, { raio: 0 }).caixa(1, 0.1, 5.3, 0x9a8fc4, q.x - 2.1, q.y + 0.03, q.z).cilindro(0.06, 0.09, 3.4, 0x4a3f8a, q.x - 2.1, q.y + 1.7, q.z - 1.6).caixa(0.7, 0.07, 0.07, 0x4a3f8a, q.x - 1.8, q.y + 3.4, q.z - 1.6);
      for (let i = 0; i < 7; i++) f.caixa(0.13, 0.85, 0.04, 0xf4ead8, q.x + 2.4, q.y + 0.43, q.z - 2.2 + i * 0.7, { giro: [0, PI / 2, 0] });
      q = base(f, 4, 0x7a5038);
      f.caixa(0.9, 0.42, 2, 0x5a6fa8, q.x - 2, q.y + 0.25, q.z, { raio: 0.08 }).caixa(0.26, 0.6, 2, 0x4f639a, q.x - 2.4, q.y + 0.55, q.z, { raio: 0.08 }).cilindro(0.16, 0.12, 0.24, 0xc4623c, q.x + 2.1, q.y + 0.12, q.z - 1.8); for (let i = 0; i < 8; i++) f.capsula(0.03, 0.22, 0x4fae5c, q.x + 2.1 + Math.cos(i * 2.4) * 0.08, q.y + 0.4, q.z - 1.8 + Math.sin(i * 2.4) * 0.08, { giro: [Math.sin(i * 2.4) * 0.5, 0, -Math.cos(i * 2.4) * 0.5], escala: [1, 1, 0.5] });
      q = base(f, 5, 0x4a6aa0, 0x5a4a88);
      for (let i = 0; i < 11; i++) f.por(new T.TorusGeometry(0.9 + i * 0.62, 0.035, 6, 60), i % 2 ? 0x9fd8f8 : 0xc8a8f0, q.x, q.y + 0.012, q.z - 3, { giro: [PI / 2, 0, 0], escala: [1, 1, 0.3] });
      for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 3 + acaso(i) * 4; const x = q.x + Math.cos(a) * r, z = q.z - 1 + Math.sin(a) * r; if (Math.abs(x) > 6.8 || Math.abs(z - q.z) > 6.8 || Math.abs(x) < 1.6) continue; f.cilindro(0.015, 0.015, 0.4, 0x4fae8c, x, q.y + 0.2, z).esfera(0.1, [0xf26a8a, 0xf2d24a, 0x6ad0f0, 0xb070e0][i % 4]!, x, q.y + 0.42, z, { escala: [1, 0.6, 1] }); }
      const c = CAMA_DO_FIM;
      f.caixa(2.1, 0.24, 1.3, 0x8a5a3a, c.x, c.y + 0.22, c.z).caixa(0.09, 1.05, 1.38, 0x8a5a3a, c.x - 1.03, c.y + 0.56, c.z, { raio: 0.04 }).caixa(1.96, 0.2, 1.25, 0xe8e3d8, c.x, c.y + 0.43, c.z, { raio: 0.07 }).caixa(0.44, 0.15, 0.86, 0xf4f0e6, c.x - 0.78, c.y + 0.6, c.z, { raio: 0.07 });
    });
    this.dorme.grupo.position.set(CAMA_DO_FIM.x - 0.72, CAMA_DO_FIM.y + 0.78, CAMA_DO_FIM.z);
    for (let i = 0; i < DEGRAUS; i++) { const g = new T.Mesh(new T.BoxGeometry(1.9, 0.14, 1.5), new T.MeshBasicMaterial({ color: 0x9fd8ff, transparent: true, opacity: 0, depthWrite: false })); g.position.set(0, 5.31, -37.4 - i * 1.65); this.cena.add(g); this.degraus.push(g); }
    const coisas: ((f: Formas) => unknown)[] = [
      (f) => f.caixa(1, 2.1, 0.08, 0x2f8a9c, 0, 0, 0).esfera(0.05, 0xf2d24a, 0.35, 0, 0.06), (f) => f.caixa(1.2, 1.2, 0.1, 0xf6ead2, 0, 0, 0).caixa(1, 1, 0.12, 0xffdf90, 0, 0, 0), (f) => f.caixa(0.8, 0.9, 0.8, 0xc79a62, 0, 0, 0).caixa(0.1, 0.92, 0.82, 0xe8d8b0, 0, 0, 0),
      (f) => f.cilindro(0.5, 0.5, 0.1, 0xf4f0e4, 0, 0, 0, { giro: [PI / 2, 0, 0] }).caixa(0.04, 0.35, 0.14, 0x2a1838, 0, -0.14, 0), (f) => f.caixa(0.5, 0.05, 0.5, 0xc4634f, 0, 0, 0).caixa(0.5, 0.6, 0.05, 0xc4634f, 0, 0.3, 0.24), (f) => f.caixa(1.8, 1.6, 1.8, 0xe07a55, 0, 0, 0).por(new T.ConeGeometry(1.6, 1.1, 4), 0x5a3fa0, 0, 1.3, 0, { giro: [0, PI / 4, 0] }),
    ];
    for (let i = 0; i < 30; i++) { const g = this.por((f) => void coisas[i % 6]!(f), false); const d = i % 2 ? 1 : -1; g.position.set(d * (7 + acaso(i) * 13), -5 + acaso(i + 8) * 25, 4 - acaso(i + 33) * 104); g.scale.setScalar(0.8 + acaso(i + 50) * 1.3); this.soltos.push(g); }
    this.clarao = this.luz(0xffd0a0, 5, 0.4, CAMA_DO_FIM.x, CAMA_DO_FIM.y + 1, CAMA_DO_FIM.z);
    this.longe = this.luz(0xc8a8ff, 14, 0.4, 0, 18, -86);
    this.luz(0xffb060, 3, 0.6, PEDACOS[3]!.x - 1.45, PEDACOS[3]!.y + 3.3, PEDACOS[3]!.z - 1.6); this.luz(0xffc070, 2, 0.6, -2.7, 1.8, 5.6);
    this.cena.add(this.espelho.grupo, this.dorme.grupo);
  }
  protected viver(corpo: Fisico, t: number, dt: number): void {
    const { p } = this;
    // aqui a cor já vem de dentro: tudo o que se aprendeu está neste lugar
    this.mancha(0, 0, 4, 9, 0.9); this.mancha(1, 0, -8, 9, 0.8); this.mancha(2, 0, -34, 9, 0.8); this.mancha(3, 0, -50, 9, 0.8); this.mancha(4, 0, -84, 4 + p.olhar * 5 + 4, 1); this.mancha(5, corpo.x, corpo.z, 5, 0.7);
    this.espelho.mover(p.importante!, p.olhar, p.recolhido, dt);
    const sopro = 0.5 - 0.5 * Math.cos((t / 5.4) * PI * 2);
    this.dorme.respirar(t, 1.16);
    this.degraus.forEach((g, i) => { const k = Math.min(1, Math.max(0, p.ponte * DEGRAUS - i)), m = g.material as T.MeshBasicMaterial; m.opacity = p.ponte === 1 ? 0.5 + sopro * 0.3 : Math.max(k * (0.35 + sopro * 0.35), sopro * 0.07); g.position.y = 5.31 - (1 - k) * 0.9 + (p.ponte < 1 ? sopro * 0.12 * k : 0); });
    this.soltos.forEach((o, i) => { o.rotation.set(Math.sin(t * 0.13 + i) * 0.5, t * 0.06 + i, Math.cos(t * 0.11 + i * 2) * 0.4); o.position.y += Math.sin(t * 0.3 + i) * 0.002; });
    this.clarao.material.opacity = (p.olhar >= 4 ? 0.55 : 0.15) + sopro * 0.15;
    this.longe.material.opacity = corpo.z < -72 ? 0.12 : 0.35 + sopro * 0.15;
  }
}

export function criarMundo(p: Plano): Mundo {
  return p.nome === 'sabado' ? new MundoDoSabado(p as NoiteDoSabado) : p.nome === 'escritorio' ? new MundoDoEscritorio(p as Escritorio) : p.nome === 'sem' ? new MundoSemLugar(p as SemLugar) : new MundoDaCidade(p as Cidade);
}
