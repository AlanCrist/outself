import * as T from 'three';
import { Formas, materialDoMundo, type Tinta } from './formas';

export type Roupa = 'trabalho' | 'pijama' | 'luz' | 'colega';
const PELE = 0xc48a64, CABELO = 0x2b1d18;
const CORES = {
  trabalho: { tronco: 0xdfe4ec, perna: 0x2f3648, pe: 0x1d1a1c },
  pijama: { tronco: 0x5f7fa6, perna: 0x4d6a90, pe: PELE },
  colega: { tronco: 0x4f9a8a, perna: 0x5a4a42, pe: 0x2a1c18 },
  luz: { tronco: 0xffffff, perna: 0xffffff, pe: 0xffffff },
} as const;

/** Luz translúcida (D-35): a borda brilha mais que o miolo. `uForca` cai com o medo. */
export function materialDeLuz(forca: { value: number }): T.ShaderMaterial {
  return new T.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { uForca: forca, uTempo: { value: 0 } },
    vertexShader: `varying vec3 vN; varying vec3 vV; varying vec3 vP;
      void main(){ vec4 p = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-p.xyz); vP = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * p; }`,
    fragmentShader: `uniform float uForca; uniform float uTempo; varying vec3 vN; varying vec3 vV; varying vec3 vP;
      void main(){
        float borda = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 1.7);
        float onda = 0.5 + 0.5 * sin(vP.y * 9.0 - uTempo * 2.2 + sin(vP.x * 5.0 + uTempo));
        vec3 cor = mix(vec3(0.03, 0.30, 0.85), vec3(0.30, 0.80, 1.0), borda + onda * 0.15);
        gl_FragColor = vec4(cor * (0.8 + borda * 1.3) * uForca, (0.55 + borda * 0.42 + onda * 0.08) * mix(0.45, 1.0, uForca));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}

/** O personagem não tem nome nem opiniões (D-26): traços simples, animados por código. */
export class Pessoa {
  readonly grupo = new T.Group();
  readonly forca = { value: 1 };
  private corpo = new T.Group();
  private tronco = new T.Group();
  private pernas: { coxa: T.Group; joelho: T.Group }[] = [];
  private bracos: { braco: T.Group; ante: T.Group }[] = [];
  private fase = 0;
  private tempo = 0;
  private luz?: T.ShaderMaterial;
  passadas = 0;
  /** De 0 a 1: solto no ar. */
  private ar = 0;

  constructor(private roupa: Roupa, tinta: Tinta) {
    const cor = CORES[roupa];
    const deLuz = roupa === 'luz';
    const material = deLuz ? (this.luz = materialDeLuz(this.forca)) : materialDoMundo(tinta);
    // grava só a profundidade antes: sem isso, os membros apareceriam uns através dos outros
    const fundo = new T.MeshBasicMaterial({ colorWrite: false });
    const osso = (pai: T.Object3D, x: number, y: number, z: number, monta: (f: Formas) => void): T.Group => {
      const g = new T.Group();
      g.position.set(x, y, z);
      const f = new Formas();
      monta(f);
      const m = f.malha(material, !deLuz);
      if (deLuz) { m.renderOrder = 6; const d = new T.Mesh(m.geometry, fundo); d.renderOrder = 5; g.add(d); }
      g.add(m);
      pai.add(g);
      return g;
    };
    this.grupo.add(this.corpo);
    this.corpo.add(this.tronco);
    this.tronco.position.y = 0.9;
    osso(this.tronco, 0, 0, 0, (f) => {
      f.capsula(0.155, 0.3, cor.tronco, 0, 0.3, 0, { escala: [1.16, 1, 0.78] })
        .capsula(0.14, 0.06, cor.perna, 0, 0.03, 0, { escala: [1.12, 1, 0.84] })
        .cilindro(0.052, 0.06, 0.12, PELE, 0, 0.62, 0)
        .esfera(0.145, PELE, 0, 0.79, 0, { escala: [0.94, 1.08, 0.98] })
        .esfera(0.158, CABELO, 0, 0.835, 0.025, { escala: [0.97, 0.94, 0.98] });
      // de luz, o rosto é só uma forma: poderia ser de qualquer um (D-26)
      if (!deLuz) f.esfera(0.022, PELE, 0, 0.77, -0.143);
      if (!deLuz) for (const d of [-1, 1]) f.esfera(0.03, PELE, d * 0.138, 0.78, 0.005, { escala: [0.5, 1, 0.8] }).esfera(0.015, 0x17110f, d * 0.05, 0.8, -0.133);
      if (roupa === 'trabalho') f.caixa(0.05, 0.36, 0.014, 0x8a2f3c, 0, 0.35, -0.125, { giro: [0.06, 0, 0] }).cilindro(0.176, 0.172, 0.045, 0x1c1614, 0, 0.135, 0, { escala: [1.1, 1, 0.84] });
    });
    for (const d of [-1, 1]) {
      const coxa = osso(this.corpo, d * 0.092, 0.88, 0, (f) => f.capsula(0.078, 0.28, cor.perna, 0, -0.19, 0));
      const joelho = osso(coxa, 0, -0.41, 0, (f) => f.capsula(0.063, 0.29, cor.perna, 0, -0.18, 0).capsula(0.05, 0.12, cor.pe, 0, -0.415, -0.055, { giro: [Math.PI / 2, 0, 0], escala: [1, 1, 0.8] }));
      this.pernas.push({ coxa, joelho });
      const braco = osso(this.tronco, d * 0.205, 0.5, 0, (f) => f.capsula(0.052, 0.2, cor.tronco, 0, -0.12, 0));
      const ante = osso(braco, 0, -0.27, 0, (f) => f.capsula(0.043, 0.18, cor.tronco, 0, -0.1, 0).esfera(0.05, PELE, 0, -0.255, 0, { escala: [0.8, 1.15, 0.6] }));
      this.bracos.push({ braco, ante });
    }
  }
  /** Quem está no automático: o mesmo gesto, sem fim (D-77). Chamado depois de `atualizar`. */
  repetir(gesto: 'prato' | 'teclado' | 'ferro', t: number): void {
    this.bracos.forEach(({ braco, ante }, i) => {
      const f = i ? 1 : -1;
      braco.rotation.x = 0.62; ante.rotation.x = 0.95; braco.rotation.z = f * 0.02;
      if (gesto === 'prato') { braco.rotation.z = -f * 0.16 + (i ? Math.sin(t * 5) * 0.1 : 0); ante.rotation.x += i ? Math.cos(t * 5) * 0.1 : 0; }
      else if (gesto === 'teclado') ante.rotation.x += Math.sin(t * 11 + i * 2) * 0.09;
      else if (i) { braco.rotation.z = Math.sin(t * 1.7) * 0.34; braco.rotation.x += Math.cos(t * 1.7) * 0.06; } else braco.rotation.x = 0.4;
    });
    // debaixo da mesa sem teclado, os pés correm
    if (gesto === 'teclado') this.pernas.forEach(({ coxa, joelho }, i) => { coxa.rotation.x = Math.max(0, Math.sin(t * 9 + i * Math.PI)) * 0.42; joelho.rotation.x = -Math.max(0, Math.sin(t * 9 + i * Math.PI)) * 0.8; });
    this.tronco.rotation.x = -0.16;
  }
  /** Larga o gesto e baixa os olhos para o que apareceu diante das mãos. */
  olharPara(quanto: number): void {
    this.bracos.forEach(({ braco, ante }, i) => { braco.rotation.x = 0.62 - quanto * 0.1; ante.rotation.x = 0.95 - quanto * 0.25; braco.rotation.z = (i ? 1 : -1) * 0.05; });
    this.tronco.rotation.x = -0.16 - quanto * 0.12;
  }
  /** De onde sai o cordão: entre os ombros. */
  costas(alvo: T.Vector3): T.Vector3 { return this.tronco.localToWorld(alvo.set(0, 0.36, 0.13)); }

  atualizar(x: number, z: number, giro: number, rapidez: number, dt: number, y = 0, noAr = false): void {
    this.tempo += dt;
    if (this.luz) this.luz.uniforms.uTempo!.value = this.tempo;
    const flutua = this.roupa === 'luz' ? 0.035 + Math.sin(this.tempo * 1.5) * 0.02 : 0;
    this.grupo.position.set(x, y + flutua, z);
    const falta = giro - this.grupo.rotation.y;
    this.grupo.rotation.y += Math.atan2(Math.sin(falta), Math.cos(falta)) * (1 - Math.exp(-dt * 9));
    const antes = Math.floor(this.fase / Math.PI);
    this.ar += ((noAr ? 1 : 0) - this.ar) * (1 - Math.exp(-dt * 6));
    if (!noAr) this.fase += rapidez * dt * 3.6;
    if (Math.floor(this.fase / Math.PI) > antes) this.passadas++;
    const forca = Math.min(1, rapidez / 1.7) * 0.48 * (1 - this.ar);
    const onda = Math.sin(this.fase);
    const respira = Math.sin(this.tempo * 1.7);
    this.pernas.forEach(({ coxa, joelho }, i) => {
      const vai = Math.max(0, i ? Math.cos(this.fase) : -Math.cos(this.fase));
      coxa.rotation.x = (i ? onda : -onda) * forca - this.ar * (0.18 + Math.sin(this.tempo * 1.3 + i * 1.6) * 0.14);
      joelho.rotation.x = -0.05 - this.ar * 0.4 - vai * forca * 1.6;
    });
    this.bracos.forEach(({ braco, ante }, i) => {
      braco.rotation.x = (i ? -onda : onda) * forca * 0.8;
      // fora do corpo, os braços procuram equilíbrio
      braco.rotation.z = (i ? 1 : -1) * (this.roupa === 'luz' ? 0.26 + respira * 0.03 + this.ar * 0.75 : 0.09);
      ante.rotation.x = 0.16 + forca * 0.5;
    });
    this.corpo.position.y = Math.abs(Math.cos(this.fase)) * forca * 0.045;
    // cansado, ele curva os ombros (D-02)
    this.tronco.rotation.x = (this.roupa === 'trabalho' ? -0.11 : -0.03) - rapidez * 0.02 + respira * 0.008;
    this.tronco.rotation.y = onda * forca * 0.12;
  }
}

/** O corpo que dorme, coberto. Fica na origem, com a cabeça para -x. */
export function corpoDormindo(tinta: Tinta): { grupo: T.Group; respirar: (t: number, ritmo: number) => void } {
  const grupo = new T.Group();
  const m = materialDoMundo(tinta);
  const cabeca = new Formas()
    .esfera(0.145, PELE, 0, 0, 0, { escala: [1.06, 0.96, 0.94] })
    .esfera(0.158, CABELO, -0.045, -0.012, 0, { escala: [0.92, 0.93, 1.02] })
    .esfera(0.023, PELE, -0.005, 0.143, 0)
    .cilindro(0.055, 0.065, 0.16, PELE, 0.17, -0.02, 0, { giro: [0, 0, Math.PI / 2] });
  for (const d of [-1, 1]) cabeca.capsula(0.006, 0.036, 0x4a2a20, -0.035, 0.13, d * 0.052, { giro: [Math.PI / 2, 0, 0] }).esfera(0.03, PELE, 0, 0, d * 0.138, { escala: [0.9, 1, 0.5] });
  cabeca.caixa(0.008, 0.008, 0.05, 0x9a5a4a, 0.07, 0.128, 0, { raio: 0.003 });
  grupo.add(cabeca.malha(m));
  const ombros = new Formas().capsula(0.13, 0.26, CORES.pijama.tronco, 0.32, -0.04, 0, { giro: [Math.PI / 2, 0, 0], escala: [1.1, 1, 0.9] }).malha(m);
  grupo.add(ombros);
  // coberta: uma malha só, moldada sobre o corpo
  const l = 1.62, p = 1.5;
  const g = new T.PlaneGeometry(l, p, 60, 48).rotateX(-Math.PI / 2);
  const pos = g.getAttribute('position');
  const cores = new Float32Array(pos.count * 3);
  const c = new T.Color();
  const lombo = (x: number, z: number, cx: number, cz: number, rx: number, rz: number, h: number) => h * Math.exp(-(((x - cx) / rx) ** 2) - (((z - cz) / rz) ** 2));
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    let y = lombo(x, z, -0.55, 0, 0.42, 0.24, 0.23) + lombo(x, z, -0.05, 0.02, 0.45, 0.2, 0.17) + lombo(x, z, 0.4, 0.1, 0.42, 0.1, 0.11) + lombo(x, z, 0.42, -0.09, 0.4, 0.1, 0.1) + lombo(x, z, 0.72, 0, 0.12, 0.2, 0.1);
    y += Math.sin(x * 11 + z * 6) * 0.006 + Math.sin(z * 17 - x * 5) * 0.005;
    const beira = Math.max(0, Math.abs(z) - 0.68);
    pos.setY(i, y - beira * 3.4);
    if (beira) pos.setZ(i, Math.sign(z) * (0.68 + beira * 0.45));
    c.set(x < -0.66 ? 0xe9e2d2 : Math.floor((x + 0.8) / 0.2) % 2 ? 0x2f6f7f : 0x3a8293).toArray(cores, i * 3);
  }
  g.setAttribute('color', new T.BufferAttribute(cores, 3));
  g.computeVertexNormals();
  const coberta = new T.Mesh(g, materialDoMundo(tinta, { side: T.DoubleSide }));
  coberta.castShadow = coberta.receiveShadow = true;
  coberta.position.set(1.1, -0.155, 0);
  grupo.add(coberta);
  return {
    grupo,
    respirar(t, ritmo) {
      const s = Math.sin(t * ritmo);
      coberta.scale.y = 1 + s * 0.055;
      ombros.position.y = s * 0.006;
    },
  };
}
