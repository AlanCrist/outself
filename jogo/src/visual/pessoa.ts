import * as T from 'three';
import { corpoComOssos, escultura } from './escultura';
import type { Tinta } from './formas';
import { materiaEsculpida } from './materia';

export type Roupa = 'trabalho' | 'pijama' | 'luz' | 'colega';
/** Os braços foram esculpidos um pouco abertos. */
const ABERTOS = 0.13;

/** Luz translúcida (D-35): a borda brilha mais que o miolo. `uForca` cai com o medo. */
export function materialDeLuz(forca: { value: number }): T.ShaderMaterial {
  return new T.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { uForca: forca, uTempo: { value: 0 } },
    vertexShader: `#include <skinning_pars_vertex>
      varying vec3 vN; varying vec3 vV; varying vec3 vP;
      void main(){
        #include <skinbase_vertex>
        #include <beginnormal_vertex>
        #include <skinnormal_vertex>
        #include <begin_vertex>
        #include <skinning_vertex>
        vec4 p = modelViewMatrix * vec4(transformed, 1.0); vN = normalize(normalMatrix * objectNormal); vV = normalize(-p.xyz); vP = (modelMatrix * vec4(transformed, 1.0)).xyz; gl_Position = projectionMatrix * p; }`,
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
  private corpo: T.Bone;
  private tronco: T.Bone;
  private cabeca: T.Bone;
  private palpebras: T.Bone;
  private pernas: { coxa: T.Bone; joelho: T.Bone }[];
  private bracos: { braco: T.Bone; ante: T.Bone }[];
  private fase = 0;
  private tempo = 0;
  private luz?: T.ShaderMaterial;
  passadas = 0;
  /** De 0 a 1: solto no ar. */
  private ar = 0;

  constructor(private roupa: Roupa, tinta: Tinta) {
    const deLuz = roupa === 'luz';
    const material = deLuz ? (this.luz = materialDeLuz(this.forca)) : materiaEsculpida(tinta);
    // de luz, grava só a profundidade antes: sem isso, os membros apareceriam uns através dos outros
    const { malhas, raiz, osso } = corpoComOssos(roupa, deLuz ? [new T.MeshBasicMaterial({ colorWrite: false }), material] : [material]);
    malhas.forEach((m, i) => { if (deLuz) m.renderOrder = 5 + i; else m.castShadow = m.receiveShadow = true; });
    this.grupo.add(raiz, ...malhas);
    this.corpo = raiz; this.tronco = osso('tronco'); this.cabeca = osso('cabeca'); this.palpebras = osso('palpebras');
    this.pernas = [0, 1].map((i) => ({ coxa: osso(`coxa${i}`), joelho: osso(`canela${i}`) }));
    this.bracos = [0, 1].map((i) => ({ braco: osso(`braco${i}`), ante: osso(`ante${i}`) }));
  }
  /** Os gestos são pensados com os braços ao longo do corpo. */
  private fechar(): void { this.bracos.forEach(({ braco }, i) => { braco.rotation.z -= (i ? 1 : -1) * ABERTOS; }); }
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
    this.tronco.rotation.x = -0.16; this.cabeca.rotation.x = -0.18; this.fechar();
  }
  /** Larga o gesto e baixa os olhos para o que apareceu diante das mãos. */
  olharPara(quanto: number): void {
    this.bracos.forEach(({ braco, ante }, i) => { braco.rotation.x = 0.62 - quanto * 0.1; ante.rotation.x = 0.95 - quanto * 0.25; braco.rotation.z = (i ? 1 : -1) * 0.05; });
    this.tronco.rotation.x = -0.16 - quanto * 0.12; this.cabeca.rotation.x = -0.18 - quanto * 0.14; this.fechar();
  }
  /** De onde sai o cordão: entre os ombros. */
  costas(alvo: T.Vector3): T.Vector3 { return this.tronco.localToWorld(alvo.set(0, 0.36, 0.12)); }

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
    // a cabeça acompanha o caminho, e não o balanço
    this.cabeca.rotation.set(-this.tronco.rotation.x * (this.roupa === 'trabalho' ? 0.25 : 0.7) + respira * 0.006, -this.tronco.rotation.y * 0.8, Math.sin(this.tempo * 0.43) * 0.02);
    // pisca de tempos em tempos
    const p = (this.tempo + 1.3) % 4.1; this.palpebras.rotation.x = p < 0.18 ? Math.sin((p / 0.18) * Math.PI) * 0.62 : 0;
    this.fechar();
  }
}

/** O corpo que dorme, coberto. Fica na origem, com a cabeça para -x. */
export function corpoDormindo(tinta: Tinta): { grupo: T.Group; respirar: (t: number, ritmo: number) => void } {
  const grupo = new T.Group();
  grupo.add(escultura('dormindo', materiaEsculpida(tinta)));
  // coberta: uma malha só, moldada sobre o corpo
  const l = 1.62, p = 1.5;
  const g = new T.PlaneGeometry(l, p, 90, 72).rotateX(-Math.PI / 2);
  const pos = g.getAttribute('position');
  const cores = new Float32Array(pos.count * 3);
  const c = new T.Color();
  const lombo = (x: number, z: number, cx: number, cz: number, rx: number, rz: number, h: number) => h * Math.exp(-(((x - cx) / rx) ** 2) - (((z - cz) / rz) ** 2));
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    let y = lombo(x, z, -0.55, 0, 0.42, 0.24, 0.23) + lombo(x, z, -0.05, 0.02, 0.45, 0.2, 0.17) + lombo(x, z, 0.4, 0.1, 0.42, 0.1, 0.11) + lombo(x, z, 0.42, -0.09, 0.4, 0.1, 0.1) + lombo(x, z, 0.72, 0, 0.12, 0.2, 0.1);
    y += Math.sin(x * 13 + z * 7 + Math.sin(z * 9) * 1.4) * 0.008 + Math.sin(x * 6 - z * 15) * 0.007 + Math.sin(x * 31 + z * 11) * 0.0025;
    const beira = Math.max(0, Math.abs(z) - 0.68);
    pos.setY(i, y - beira * 3.4);
    if (beira) pos.setZ(i, Math.sign(z) * (0.68 + beira * 0.45));
    const faixa = ((x + 0.52) % 0.25 + 0.25) % 0.25;
    c.set(x < -0.66 ? 0x55a9b4 : faixa < 0.07 ? (Math.floor((x + 0.52) / 0.25) % 2 ? 0xe9a24a : 0x7cc3c0) : 0x2f8496).toArray(cores, i * 3);
  }
  g.setAttribute('color', new T.BufferAttribute(cores, 3));
  g.setAttribute('mat', new T.BufferAttribute(new Float32Array(pos.count).fill(1), 1));
  g.setAttribute('ao', new T.BufferAttribute(new Float32Array(pos.count).fill(1), 1));
  g.computeVertexNormals();
  const coberta = new T.Mesh(g, materiaEsculpida(tinta, { side: T.DoubleSide }));
  coberta.castShadow = coberta.receiveShadow = true;
  coberta.position.set(1.1, -0.155, 0);
  grupo.add(coberta);
  return {
    grupo,
    respirar(t, ritmo) {
      const s = Math.sin(t * ritmo);
      coberta.scale.y = 1 + s * 0.055;
    },
  };
}
